/**
 * Motor reutilizable de exportación PDF A4 para Test 360 (Espejo Inmediato y Reporte Individual 360).
 * Sigue la estrategia madura de 6 Dominios:
 * - Importación dinámica de html2canvas + jsPDF para no engrosar el bundle inicial.
 * - Captura página por página ocultando las demás en el clon para cuidar memoria en móviles.
 * - Inyección del CSS same-origin + espera de fuentes e imágenes antes de capturar.
 * - Escala adaptativa según viewport (1.35 móvil / 1.75 escritorio) + enlaces clicables.
 */

export function sanitizePdfFilename(baseName) {
  const cleaned = String(baseName || 'Reporte-Test-360')
    .replace(/\.pdf$/i, '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9\s_-]+/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
  return `${cleaned || 'Reporte-Test-360'}.pdf`;
}

function collectSameOriginCss() {
  const chunks = [];
  for (const sheet of Array.from(document.styleSheets)) {
    try {
      const rules = sheet.cssRules;
      if (!rules) continue;
      for (const rule of Array.from(rules)) {
        chunks.push(rule.cssText);
      }
    } catch {
      // Hojas cross-origin (ej. Google Fonts) no permiten leer cssRules.
    }
  }
  return chunks.join('\n');
}

async function waitForTemplateAssets(container) {
  const fontPromise = document.fonts?.ready
    ? Promise.race([
        document.fonts.ready,
        new Promise((resolve) => setTimeout(resolve, 2000)),
      ])
    : Promise.resolve();

  const imgs = Array.from(container.querySelectorAll('img'));
  const imgPromises = imgs.map((img) => {
    if (img.complete && img.naturalWidth > 0) {
      return typeof img.decode === 'function' ? img.decode().catch(() => {}) : Promise.resolve();
    }
    return new Promise((resolve) => {
      const done = () => resolve();
      img.addEventListener('load', done, { once: true });
      img.addEventListener('error', done, { once: true });
      setTimeout(done, 4000);
    });
  });

  await Promise.all([fontPromise, ...imgPromises]);
  await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
}

export async function buildTest360Pdf(templateEl, options = {}) {
  if (!templateEl) {
    throw new Error('No se encontró la plantilla del informe para generar el PDF.');
  }

  const pages = Array.from(templateEl.querySelectorAll('.t360-pdf-page'));
  if (pages.length === 0) {
    throw new Error('La plantilla del informe no tiene páginas para exportar.');
  }

  const [{ default: html2canvas }, { jsPDF }] = await Promise.all([
    import('html2canvas'),
    import('jspdf'),
  ]);

  await waitForTemplateAssets(templateEl);
  const inlinedCss = collectSameOriginCss();

  const pdf = new jsPDF('p', 'mm', 'a4');
  const pdfWidth = 210;
  const pdfHeight = 297;
  const defaultScale = typeof window !== 'undefined' && window.innerWidth < 768 ? 1.35 : 1.75;
  const scale = typeof options.scale === 'number' ? options.scale : defaultScale;
  const quality = typeof options.quality === 'number' ? options.quality : 0.9;

  const addLinksToPdf = (pageEl) => {
    const pageRect = pageEl.getBoundingClientRect();
    if (!pageRect.width || !pageRect.height) return;
    const links = pageEl.querySelectorAll('[data-pdf-link]');
    links.forEach((linkEl) => {
      const href = linkEl.getAttribute('data-pdf-link');
      if (!href) return;
      const rect = linkEl.getBoundingClientRect();
      const px = (rect.left - pageRect.left) / pageRect.width;
      const py = (rect.top - pageRect.top) / pageRect.height;
      const pw = rect.width / pageRect.width;
      const ph = rect.height / pageRect.height;
      if (pw <= 0 || ph <= 0) return;
      pdf.link(px * pdfWidth, py * pdfHeight, pw * pdfWidth, ph * pdfHeight, { url: href });
    });
  };

  for (let i = 0; i < pages.length; i++) {
    const page = pages[i];
    if (i > 0) pdf.addPage();

    page.setAttribute('data-t360-pdf-active', 'true');
    let canvas;
    try {
      canvas = await html2canvas(page, {
        backgroundColor: '#ffffff',
        scale,
        useCORS: true,
        allowTaint: false,
        logging: false,
        width: 800,
        height: 1131,
        scrollX: 0,
        scrollY: 0,
        windowWidth: 800,
        windowHeight: 1131,
        onclone: (clonedDoc) => {
          if (inlinedCss) {
            const styleEl = clonedDoc.createElement('style');
            styleEl.setAttribute('data-t360-pdf-inlined', 'true');
            styleEl.textContent = inlinedCss;
            clonedDoc.head.appendChild(styleEl);
          }

          const wrapper = clonedDoc.querySelector('.t360-pdf-offscreen');
          if (wrapper) {
            wrapper.style.position = 'fixed';
            wrapper.style.left = '0';
            wrapper.style.top = '0';
            wrapper.style.width = '800px';
            wrapper.style.opacity = '1';
            wrapper.style.visibility = 'visible';
            wrapper.style.overflow = 'visible';
            wrapper.style.zIndex = '99999';
          }

          clonedDoc.querySelectorAll('.t360-pdf-page').forEach((p) => {
            if (p.getAttribute('data-t360-pdf-active') !== 'true') {
              p.style.display = 'none';
            } else {
              p.style.display = 'flex';
            }
          });
        },
      });
    } finally {
      page.removeAttribute('data-t360-pdf-active');
    }

    if (!canvas || canvas.width === 0 || canvas.height === 0) {
      throw new Error(`No se pudo renderizar la página ${i + 1} del PDF.`);
    }

    const imgData = canvas.toDataURL('image/jpeg', quality);
    pdf.addImage(imgData, 'JPEG', 0, 0, pdfWidth, pdfHeight, undefined, 'FAST');
    addLinksToPdf(page);

    await new Promise((resolve) => setTimeout(resolve, 0));
  }

  return { pdf, pages: pages.length };
}

export async function exportTest360Pdf(templateEl, fileName = 'Reporte-Test-360.pdf', options = {}) {
  const { pdf, pages } = await buildTest360Pdf(templateEl, options);
  pdf.save(sanitizePdfFilename(fileName));
  return { pages };
}
