import React, { forwardRef } from 'react';
import {
  FAMILIAS_T360,
  COMPONENT_SHORT_LABELS,
  formatScore1,
  formatScore2,
} from '../utils/test360Utils';
import { CATEGORIAS_BRECHA } from '../utils/test360Engine';
import './Test360PdfTemplate.css';

const PREGUNTAS_REFLEXION_PDF = [
  {
    titulo: '1. Conciencia',
    texto: '¿Qué diferencia entre tu mirada y la de los demás te sorprendió más, y qué situación reciente podría explicarla?',
  },
  {
    titulo: '2. Apalancamiento',
    texto: '¿Qué conducta que ya se nota, o que no te reconocías, puedes usar esta semana en un reto real?',
  },
  {
    titulo: '3. Compromiso',
    texto: 'Elige una competencia y dos conductas concretas para practicar durante los próximos 30 días. Define situaciones reales y a quién le pedirás retroalimentación.',
  },
];

const LISTAS_META = [
  { key: 'FORTALEZA_VISIBLE', css: 't360-pdf-cat-FORTALEZA_VISIBLE' },
  { key: 'PUNTO_CIEGO', css: 't360-pdf-cat-PUNTO_CIEGO' },
  { key: 'FORTALEZA_OCULTA', css: 't360-pdf-cat-FORTALEZA_OCULTA' },
  { key: 'AREA_PRIORITARIA', css: 't360-pdf-cat-AREA_PRIORITARIA' },
];

const toPercent = (val) => {
  if (val === null || val === undefined) return 0;
  const clamped = Math.max(1, Math.min(5, Number(val)));
  return ((clamped - 1) / 4) * 100;
};

function computeBlockSummaries(filas = [], is360 = false) {
  return [1, 2, 3, 4]
    .map((bloqueId) => {
      const fRows = filas.filter((f) => f.bloque === bloqueId);
      if (fRows.length === 0) return null;
      const liderVals = fRows.map((r) => r.pLider).filter((v) => v !== null && v !== undefined);
      const tercerosVals = is360
        ? fRows
            .filter((r) => !r.evidenciaInsuficiente && r.pTerceros !== null && r.pTerceros !== undefined)
            .map((r) => r.pTerceros)
        : [];
      const avgL = liderVals.length
        ? liderVals.reduce((a, b) => a + Number(b), 0) / liderVals.length
        : null;
      const avgT = tercerosVals.length
        ? tercerosVals.reduce((a, b) => a + Number(b), 0) / tercerosVals.length
        : null;
      return {
        bloqueId,
        nombre: FAMILIAS_T360[bloqueId]?.nombre || `Bloque ${bloqueId}`,
        avgL,
        avgT,
      };
    })
    .filter(Boolean);
}

/**
 * Pagina comentarios abiertos de longitud variable para que nunca se recorten al final de una hoja A4.
 */
function paginateCommentBlocks(entries = [], maxCharsPerPage = 1350, maxItemsPerPage = 8) {
  if (!entries.length) return [];
  const pages = [];
  let current = [];
  let charCount = 0;

  for (const entry of entries) {
    const len = String(entry.text || '').length + 80;
    if (
      current.length > 0 &&
      (current.length >= maxItemsPerPage || charCount + len > maxCharsPerPage)
    ) {
      pages.push(current);
      current = [];
      charCount = 0;
    }
    current.push(entry);
    charCount += len;
  }
  if (current.length > 0) pages.push(current);
  return pages;
}

const RunningHeader = ({ eyebrow, leaderName }) => (
  <header className="t360-pdf-runhead">
    <div className="t360-pdf-runhead-left">
      <img src="/marca/Logo-Blanco.png" alt="Auténticos" className="t360-pdf-runhead-logo" />
      <span className="t360-pdf-runhead-divider" aria-hidden="true" />
      <span className="t360-pdf-runhead-label">{eyebrow}</span>
    </div>
    <span className="t360-pdf-runhead-name">{leaderName}</span>
  </header>
);

const PageFooter = ({ pageNum, totalPages }) => (
  <footer className="t360-pdf-footer">
    <span>Auténticos · Test 360 de Competencias de Liderazgo</span>
    <span>Página {pageNum} de {totalPages}</span>
  </footer>
);

const MapBlockTable = ({ bloqueId, filas = [], is360 = false }) => {
  const familyRows = filas.filter((f) => f.bloque === bloqueId);
  if (familyRows.length === 0) return null;

  return (
    <div className="t360-pdf-block">
      <div className="t360-pdf-block-head">
        <span className="t360-pdf-block-tag">Bloque {bloqueId}</span>
        <h4 className="t360-pdf-block-title">{FAMILIAS_T360[bloqueId]?.nombre}</h4>
      </div>

      <div className="t360-pdf-sheet">
        <div className="t360-pdf-scale-head">
          <span>Conducta</span>
          <div className="t360-pdf-scale-nums">
            <span>1</span>
            <span>2</span>
            <span>3</span>
            <span>4</span>
            <span>5</span>
          </div>
          <span style={{ textAlign: 'right' }}>{is360 ? 'Puntaje' : 'Nota'}</span>
        </div>

        {familyRows.map((row) => {
          const jefeVal = row.seriesGrupos?.J?.valor ?? null;
          const hasRange =
            is360 &&
            !row.evidenciaInsuficiente &&
            row.minTerceros !== null &&
            row.maxTerceros !== null &&
            row.minTerceros !== undefined;
          const hasGap =
            is360 &&
            !row.evidenciaInsuficiente &&
            row.pLider !== null &&
            row.pLider !== undefined &&
            row.pTerceros !== null &&
            row.pTerceros !== undefined;

          return (
            <div key={row.id} className="t360-pdf-row">
              <div className="t360-pdf-row-name-col">
                <div className="t360-pdf-row-title-line">
                  <span className="t360-pdf-row-code">{row.id}</span>
                  <span className="t360-pdf-row-name">
                    {COMPONENT_SHORT_LABELS[row.id] || row.nombre}
                  </span>
                </div>
                {is360 && row.etiqueta && (
                  <span className={`t360-pdf-row-badge t360-pdf-cat-${row.categoria}`}>
                    {row.etiqueta}
                  </span>
                )}
              </div>

              <div className="t360-pdf-track-wrap">
                <div className="t360-pdf-track">
                  {[0, 25, 50, 75, 100].map((tick) => (
                    <span key={tick} className="t360-pdf-tick" style={{ left: `${tick}%` }} />
                  ))}

                  {!is360 && row.pLider !== null && row.pLider !== undefined && (
                    <span
                      className="t360-pdf-fill-gold"
                      style={{ width: `${toPercent(row.pLider)}%` }}
                    />
                  )}

                  {hasRange && (
                    <span
                      className="t360-pdf-range-bar"
                      style={{
                        left: `${toPercent(row.minTerceros)}%`,
                        width: `${Math.max(1, toPercent(row.maxTerceros) - toPercent(row.minTerceros))}%`,
                      }}
                    />
                  )}

                  {hasGap && (
                    <span
                      className="t360-pdf-gap-bar"
                      style={{
                        left: `${Math.min(toPercent(row.pLider), toPercent(row.pTerceros))}%`,
                        width: `${Math.max(1, Math.abs(toPercent(row.pLider) - toPercent(row.pTerceros)))}%`,
                      }}
                    />
                  )}

                  {is360 && row.pPersonal !== null && row.pPersonal !== undefined && (
                    <span
                      className="t360-pdf-marker t360-pdf-m-personal t360-pdf-dot"
                      style={{ left: `${toPercent(row.pPersonal)}%` }}
                    />
                  )}

                  {is360 && row.pLaboral !== null && row.pLaboral !== undefined && (
                    <span
                      className="t360-pdf-marker t360-pdf-m-laboral t360-pdf-dot"
                      style={{ left: `${toPercent(row.pLaboral)}%` }}
                    />
                  )}

                  {is360 && jefeVal !== null && jefeVal !== undefined && (
                    <span
                      className="t360-pdf-marker t360-pdf-m-jefe t360-pdf-dot"
                      style={{ left: `${toPercent(jefeVal)}%` }}
                    />
                  )}

                  {row.pLider !== null && row.pLider !== undefined && (
                    <span
                      className="t360-pdf-marker t360-pdf-m-lider t360-pdf-dot"
                      style={{ left: `${toPercent(row.pLider)}%` }}
                    />
                  )}
                </div>
              </div>

              <div className="t360-pdf-row-score">
                {is360 ? (
                  row.evidenciaInsuficiente ? (
                    <span className="t360-pdf-row-score-muted">Evid. insuf.</span>
                  ) : (
                    <>L: {formatScore1(row.pLider)} · T: {formatScore1(row.pTerceros)}</>
                  )
                ) : row.pLider !== null && row.pLider !== undefined ? (
                  <>{formatScore1(row.pLider)} <span className="t360-pdf-row-score-muted">/ 5</span></>
                ) : (
                  <span className="t360-pdf-row-score-muted">N/A</span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

const Test360PdfTemplate = forwardRef(
  ({ mode = 'espejo', reporte, lider, recursos = [], plan = null }, ref) => {
    if (!reporte) return null;

    const is360 = mode === '360';
    const eyebrow = is360 ? 'REPORTE INDIVIDUAL · TEST 360' : 'ESPEJO INMEDIATO · TEST 360';
    const leaderFullName = `${lider?.nombre || ''} ${lider?.apellido || ''}`.trim() || 'Líder';
    const fecha = new Date(reporte.calculadoEn || Date.now()).toLocaleDateString('es-CO', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });

    const filas = reporte.filas || [];
    const blockSummaries = computeBlockSummaries(filas, is360);

    // ── MODO ESPEJO ────────────────────────────────────────────────────
    if (!is360) {
      const condiciones = reporte.condiciones || [];
      const totalCondChars = condiciones.reduce((acc, c) => acc + String(c.texto || '').length, 0);
      const condicionesFitPage3 = condiciones.length > 0 && totalCondChars <= 360;
      const condEntries = condiciones.map((c) => ({
        sectionTitle: 'Condiciones del entorno que anotaste',
        groupTag: c.familia,
        text: c.texto,
      }));
      const condOverflowPages = condicionesFitPage3 ? [] : paginateCommentBlocks(condEntries);
      const totalPages = 3 + condOverflowPages.length;

      return (
        <div ref={ref} className="t360-pdf-root">
          {/* Página 1: Portada + Resumen + Top 3 + Bloques */}
          <section className="t360-pdf-page">
            <header className="t360-pdf-hero">
              <img src="/marca/Logo-Blanco.png" alt="Auténticos" className="t360-pdf-hero-logo" />
              <span className="t360-pdf-eyebrow">{eyebrow}</span>
              <h1 className="t360-pdf-hero-title">
                Tu espejo de liderazgo{lider?.nombre ? <>, <span>{lider.nombre}</span></> : ''}
              </h1>
              <p className="t360-pdf-hero-date">{fecha}</p>
            </header>

            <div className="t360-pdf-body">
              <div className="t360-pdf-callout">
                <p className="t360-pdf-callout-title">
                  Esta es solo tu mirada. Las personas que te conocen pueden ver cosas distintas, y de eso trata el siguiente paso.
                </p>
                <p className="t360-pdf-callout-sub">
                  Este espejo describe cómo percibes tus conductas en los últimos tres meses. No es una calificación ni una etiqueta: es un punto de partida para conversar.
                </p>
              </div>

              <div className="t360-pdf-grid-2">
                <div className="t360-pdf-card t360-pdf-card-navy">
                  <h3 className="t360-pdf-card-title">
                    Las {(reporte.masReconocidas || []).length} conductas que más te reconoces
                  </h3>
                  {(reporte.masReconocidas || []).length > 0 ? (
                    <ul className="t360-pdf-hl-list">
                      {reporte.masReconocidas.map((row) => (
                        <li key={row.id} className="t360-pdf-hl-item">
                          <div>
                            <span className="t360-pdf-hl-name">{row.nombre}</span>
                            <span className="t360-pdf-hl-fam">{row.familia}</span>
                          </div>
                          <strong className="t360-pdf-score-pill">{formatScore1(row.pLider)}</strong>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="t360-pdf-empty">Sin datos suficientes para destacar.</p>
                  )}
                </div>

                <div className="t360-pdf-card t360-pdf-card-gold">
                  <h3 className="t360-pdf-card-title">
                    Las {(reporte.menosReconocidas || []).length} conductas que menos te reconoces
                  </h3>
                  {(reporte.menosReconocidas || []).length > 0 ? (
                    <ul className="t360-pdf-hl-list">
                      {reporte.menosReconocidas.map((row) => (
                        <li key={row.id} className="t360-pdf-hl-item">
                          <div>
                            <span className="t360-pdf-hl-name">{row.nombre}</span>
                            <span className="t360-pdf-hl-fam">{row.familia}</span>
                          </div>
                          <strong className="t360-pdf-score-pill">{formatScore1(row.pLider)}</strong>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="t360-pdf-empty">Sin datos suficientes para destacar.</p>
                  )}
                </div>
              </div>

              <div>
                <h2 className="t360-pdf-sec-title">Resumen por bloque</h2>
                <p className="t360-pdf-sec-sub">
                  Frecuencia promedio autopercibida en cada familia de conductas (escala de 1 a 5).
                </p>
                <div className="t360-pdf-grid-2">
                  {blockSummaries.map((b) => (
                    <div key={b.bloqueId} className="t360-pdf-bs-card">
                      <div className="t360-pdf-bs-top">
                        <span className="t360-pdf-bs-tag">Bloque {b.bloqueId}</span>
                        <span className="t360-pdf-bs-scores">{formatScore1(b.avgL)} <span>/ 5</span></span>
                      </div>
                      <p className="t360-pdf-bs-title">{b.nombre}</p>
                      <div className="t360-pdf-bs-track">
                        <span
                          className="t360-pdf-bs-fill-gold"
                          style={{ width: `${b.avgL !== null ? (Math.min(5, Math.max(0, b.avgL)) / 5) * 100 : 0}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <PageFooter pageNum={1} totalPages={totalPages} />
          </section>

          {/* Página 2: Mapa Bloques 1 y 2 */}
          <section className="t360-pdf-page">
            <RunningHeader eyebrow={eyebrow} leaderName={leaderFullName} />
            <div className="t360-pdf-body">
              <div>
                <h2 className="t360-pdf-sec-title">Mapa de tus 23 conductas y componentes</h2>
                <p className="t360-pdf-sec-sub">
                  Cada fila muestra tu frecuencia promedio de 1 (Nunca) a 5 (Siempre). Las competencias dobles se presentan separadas.
                </p>
              </div>
              <div className="t360-pdf-legend">
                <div className="t360-pdf-legend-items">
                  <span className="t360-pdf-legend-item">
                    <span className="t360-pdf-marker t360-pdf-m-lider" aria-hidden="true" />
                    <span>Tu autoevaluación (Líder)</span>
                  </span>
                </div>
                <span>1 · Nunca &nbsp;|&nbsp; 3 · A veces &nbsp;|&nbsp; 5 · Siempre</span>
              </div>
              <MapBlockTable bloqueId={1} filas={filas} is360={false} />
              <MapBlockTable bloqueId={2} filas={filas} is360={false} />
            </div>
            <PageFooter pageNum={2} totalPages={totalPages} />
          </section>

          {/* Página 3: Mapa Bloques 3 y 4 + B4-11 (+ Condiciones si caben) */}
          <section className="t360-pdf-page">
            <RunningHeader eyebrow={eyebrow} leaderName={leaderFullName} />
            <div className="t360-pdf-body">
              <MapBlockTable bloqueId={3} filas={filas} is360={false} />
              <MapBlockTable bloqueId={4} filas={filas} is360={false} />

              {reporte.autopercepcionB411 && (
                <div>
                  <h2 className="t360-pdf-sec-title">Reconocimiento de lo que sientes (autopercepción)</h2>
                  <div className="t360-pdf-b411">
                    <p className="t360-pdf-b411-quote">«{reporte.autopercepcionB411.textoLider}»</p>
                    <span className="t360-pdf-b411-val">
                      {reporte.autopercepcionB411.valor === null
                        ? 'No se me ha presentado'
                        : `Tu respuesta: ${formatScore2(reporte.autopercepcionB411.valor)} / 5`}
                    </span>
                  </div>
                </div>
              )}

              {condicionesFitPage3 && (
                <div>
                  <h2 className="t360-pdf-sec-title">Condiciones del entorno que anotaste</h2>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {condiciones.map((c) => (
                      <div key={c.bloque} className="t360-pdf-comment-box">
                        <span className="t360-pdf-comment-tag">{c.familia}</span>
                        <p className="t360-pdf-comment-text">{c.texto}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
            <PageFooter pageNum={3} totalPages={totalPages} />
          </section>

          {/* Páginas extra si hay condiciones largas */}
          {condOverflowPages.map((entries, pIdx) => (
            <section key={`cond-p-${pIdx}`} className="t360-pdf-page">
              <RunningHeader eyebrow={eyebrow} leaderName={leaderFullName} />
              <div className="t360-pdf-body">
                <h2 className="t360-pdf-sec-title">
                  Condiciones del entorno que anotaste{condOverflowPages.length > 1 ? ` (${pIdx + 1}/${condOverflowPages.length})` : ''}
                </h2>
                {entries.map((entry, idx) => (
                  <div key={idx} className="t360-pdf-comment-box">
                    <span className="t360-pdf-comment-tag">{entry.groupTag}</span>
                    <p className="t360-pdf-comment-text">{entry.text}</p>
                  </div>
                ))}
              </div>
              <PageFooter pageNum={4 + pIdx} totalPages={totalPages} />
            </section>
          ))}
        </div>
      );
    }

    // ── MODO 360 COMPLETO ──────────────────────────────────────────────
    const grupos = reporte.gruposVisibles || {};
    const gruposResumen = [
      grupos.J ? `Jefe: ${grupos.J}` : null,
      grupos.P ? `Pares: ${grupos.P}` : null,
      grupos.E ? `Equipo directo: ${grupos.E}` : null,
      grupos.A ? `Aliados: ${grupos.A}` : null,
      grupos.F ? `Personal: ${grupos.F}` : null,
    ].filter(Boolean);

    const filasSostenibilidad = filas.filter((f) =>
      ['C16', 'C17', 'C18'].includes(f.competenciaCodigo)
    );

    const commentEntries = [];
    [1, 2, 3, 4].forEach((b) => {
      const list = reporte.comentariosCondiciones?.[`CB-${b}`];
      if (Array.isArray(list)) {
        list.forEach((txt) => {
          commentEntries.push({
            sectionTitle: 'Condiciones del entorno',
            groupTag: `Condiciones · ${FAMILIAS_T360[b].nombre}`,
            text: `«${txt}»`,
          });
        });
      }
    });
    const ab01 = reporte.comentariosVozEntorno?.['AB-01'];
    if (Array.isArray(ab01)) {
      ab01.forEach((txt) => {
        commentEntries.push({
          sectionTitle: 'Voz del entorno',
          groupTag: 'Lo que haces muy bien y deberías seguir haciendo',
          text: `«${txt}»`,
        });
      });
    }
    const ab02 = reporte.comentariosVozEntorno?.['AB-02'];
    if (Array.isArray(ab02)) {
      ab02.forEach((txt) => {
        commentEntries.push({
          sectionTitle: 'Voz del entorno',
          groupTag: 'Consejos prácticos para potenciar tu liderazgo este año',
          text: `«${txt}»`,
        });
      });
    }

    const commentPages = paginateCommentBlocks(commentEntries, 1350, 8);
    const totalPages = 4 + commentPages.length;

    const compFila = plan?.competencia_codigo
      ? filas.find((f) => f.id === plan.competencia_codigo)
      : null;

    return (
      <div ref={ref} className="t360-pdf-root">
        {/* Página 1: Portada 360 + Resumen por bloque + Lo que conviene conversar */}
        <section className="t360-pdf-page">
          <header className="t360-pdf-hero">
            <img src="/marca/Logo-Blanco.png" alt="Auténticos" className="t360-pdf-hero-logo" />
            <span className="t360-pdf-eyebrow">{eyebrow}</span>
            <h1 className="t360-pdf-hero-title">{leaderFullName}</h1>
            <p className="t360-pdf-hero-date">{fecha}</p>
            <div className="t360-pdf-groups">
              <span className="t360-pdf-group-chip">
                Evaluadores totales: {grupos.totalTerceros ?? 0}
              </span>
              {gruposResumen.map((g) => (
                <span key={g} className="t360-pdf-group-chip">{g}</span>
              ))}
            </div>
          </header>

          <div className="t360-pdf-body">
            <div className="t360-pdf-callout">
              <p className="t360-pdf-callout-title">Cómo leer este reporte</p>
              <p className="t360-pdf-callout-sub">
                Este reporte describe cómo se vieron tus conductas en los últimos tres meses. No mide tu capacidad ni tu valor como persona. Es un punto de partida para conversar.
              </p>
            </div>

            <div>
              <h2 className="t360-pdf-sec-title">Resumen por bloque</h2>
              <div className="t360-pdf-grid-2">
                {blockSummaries.map((b) => (
                  <div key={b.bloqueId} className="t360-pdf-bs-card">
                    <div className="t360-pdf-bs-top">
                      <span className="t360-pdf-bs-tag">Bloque {b.bloqueId}</span>
                      <span className="t360-pdf-bs-scores">
                        L: {formatScore1(b.avgL)}
                        {b.avgT !== null && <span> · T: {formatScore1(b.avgT)}</span>}
                      </span>
                    </div>
                    <p className="t360-pdf-bs-title">{b.nombre}</p>
                    <div className="t360-pdf-bs-bars">
                      <div className="t360-pdf-bs-track">
                        <span
                          className="t360-pdf-bs-fill-gold"
                          style={{ width: `${b.avgL !== null ? (Math.min(5, Math.max(0, b.avgL)) / 5) * 100 : 0}%` }}
                        />
                      </div>
                      {b.avgT !== null && (
                        <div className="t360-pdf-bs-track">
                          <span
                            className="t360-pdf-bs-fill-navy"
                            style={{ width: `${(Math.min(5, Math.max(0, b.avgT)) / 5) * 100}%` }}
                          />
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {reporte.tieneMatrizBrechas && (
              <div>
                <h2 className="t360-pdf-sec-title">Lo que conviene conversar</h2>
                <div className="t360-pdf-grid-2">
                  {LISTAS_META.map(({ key, css }) => {
                    const meta = CATEGORIAS_BRECHA[key];
                    const rows = (reporte.listasConversacion?.[key] || []).slice(0, 3);
                    if (!meta || rows.length === 0) return null;
                    return (
                      <div key={key} className="t360-pdf-card">
                        <span className={`t360-pdf-conv-pill ${css}`}>{meta.etiqueta}</span>
                        <ul className="t360-pdf-hl-list">
                          {rows.map((r) => (
                            <li key={r.id} className="t360-pdf-hl-item">
                              <span className="t360-pdf-hl-name">
                                {COMPONENT_SHORT_LABELS[r.id] || r.nombre}
                              </span>
                              <span className="t360-pdf-pair-pill">
                                L:{formatScore1(r.pLider)} · T:{formatScore1(r.pTerceros)}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          <PageFooter pageNum={1} totalPages={totalPages} />
        </section>

        {/* Página 2: Mapa 360 Bloques 1 y 2 */}
        <section className="t360-pdf-page">
          <RunningHeader eyebrow={eyebrow} leaderName={leaderFullName} />
          <div className="t360-pdf-body">
            <div>
              <h2 className="t360-pdf-sec-title">Mapa de tus 23 competencias y componentes</h2>
              <p className="t360-pdf-sec-sub">
                Compara tu mirada con las series visibles de tu entorno. Cada serie tiene una forma distinta para lectura clara incluso en blanco y negro.
              </p>
            </div>
            <div className="t360-pdf-legend">
              <div className="t360-pdf-legend-items">
                <span className="t360-pdf-legend-item">
                  <span className="t360-pdf-marker t360-pdf-m-lider" /> Líder
                </span>
                <span className="t360-pdf-legend-item">
                  <span className="t360-pdf-marker t360-pdf-m-jefe" /> Jefe
                </span>
                <span className="t360-pdf-legend-item">
                  <span className="t360-pdf-marker t360-pdf-m-laboral" /> Laboral
                </span>
                <span className="t360-pdf-legend-item">
                  <span className="t360-pdf-marker t360-pdf-m-personal" /> Personal
                </span>
                <span className="t360-pdf-legend-item">
                  <span className="t360-pdf-legend-range" /> Rango mín–máx
                </span>
              </div>
            </div>
            <MapBlockTable bloqueId={1} filas={filas} is360={true} />
            <MapBlockTable bloqueId={2} filas={filas} is360={true} />
          </div>
          <PageFooter pageNum={2} totalPages={totalPages} />
        </section>

        {/* Página 3: Mapa 360 Bloques 3 y 4 */}
        <section className="t360-pdf-page">
          <RunningHeader eyebrow={eyebrow} leaderName={leaderFullName} />
          <div className="t360-pdf-body">
            <MapBlockTable bloqueId={3} filas={filas} is360={true} />
            <MapBlockTable bloqueId={4} filas={filas} is360={true} />
          </div>
          <PageFooter pageNum={3} totalPages={totalPages} />
        </section>

        {/* Página 4: Sostenibilidad + Reflexión + Plan 30 días + Recursos */}
        <section className="t360-pdf-page">
          <RunningHeader eyebrow={eyebrow} leaderName={leaderFullName} />
          <div className="t360-pdf-body">
            <div>
              <h2 className="t360-pdf-sec-title">Cómo sostienes tu forma de liderar</h2>
              <p className="t360-pdf-sec-sub">
                Lo que los demás ven de estas conductas es solo una parte. Lo que te cuesta y lo que necesitas para sostenerlo no se ve desde fuera.
              </p>
              <div className="t360-pdf-sustain-list" style={{ marginBottom: 10 }}>
                {filasSostenibilidad.map((f) => (
                  <div key={f.id} className="t360-pdf-sustain-row">
                    <span>{COMPONENT_SHORT_LABELS[f.id] || f.nombre}</span>
                    <strong>
                      L: {formatScore1(f.pLider)}
                      {!f.evidenciaInsuficiente ? ` · T: ${formatScore1(f.pTerceros)}` : ''}
                    </strong>
                  </div>
                ))}
              </div>
              {reporte.autopercepcionB411 && (
                <div className="t360-pdf-b411">
                  <p className="t360-pdf-b411-quote">«{reporte.autopercepcionB411.textoLider}»</p>
                  <span className="t360-pdf-b411-val">
                    {reporte.autopercepcionB411.valor === null
                      ? 'No se me ha presentado'
                      : `Tu respuesta: ${formatScore2(reporte.autopercepcionB411.valor)} / 5`}
                  </span>
                </div>
              )}
            </div>

            <div>
              <h2 className="t360-pdf-sec-title">Guía de acción y reflexión</h2>
              {PREGUNTAS_REFLEXION_PDF.map((p) => (
                <div key={p.titulo} className="t360-pdf-ref-item">
                  <strong>{p.titulo}</strong>
                  <p>{p.texto}</p>
                </div>
              ))}
            </div>

            <div>
              <h2 className="t360-pdf-sec-title">Plan de práctica a 30 días</h2>
              <table className="t360-pdf-plan-table">
                <tbody>
                  <tr>
                    <th>Competencia o componente</th>
                    <td>
                      {compFila
                        ? `${compFila.id} — ${compFila.nombre}`
                        : '____________________________________________'}
                    </td>
                  </tr>
                  <tr>
                    <th>Conductas elegidas (1 y 2)</th>
                    <td>
                      {plan?.item_1_id
                        ? `${plan.item_1_id}${plan.item_2_id ? `, ${plan.item_2_id}` : ''}`
                        : '1) ____________________   2) ____________________'}
                    </td>
                  </tr>
                  <tr>
                    <th>Desafío y resultado a observar</th>
                    <td>{plan?.desafio_resultado || '\u00A0'}</td>
                  </tr>
                  <tr>
                    <th>Situación y fecha</th>
                    <td>{plan?.situacion_fecha || '\u00A0'}</td>
                  </tr>
                  <tr>
                    <th>Autoridad, recursos y apoyos</th>
                    <td>{plan?.autoridad_recursos || '\u00A0'}</td>
                  </tr>
                </tbody>
              </table>
            </div>

            {recursos.length > 0 && (
              <div>
                <h2 className="t360-pdf-sec-title">Recursos recomendados</h2>
                {recursos.slice(0, 4).map((rec) => (
                  <div key={rec.id} className="t360-pdf-rec-item">
                    <div>
                      <span className="t360-pdf-hl-name">{rec.titulo}</span>
                      <span className="t360-pdf-hl-fam">{rec.competencia_codigo} · {rec.tipo}</span>
                    </div>
                    {rec.url && (
                      <a
                        href={rec.url}
                        data-pdf-link={rec.url}
                        className="t360-pdf-rec-link"
                      >
                        Abrir recurso
                      </a>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
          <PageFooter pageNum={4} totalPages={totalPages} />
        </section>

        {/* Páginas 5+: Comentarios abiertos paginados dinámicamente */}
        {commentPages.map((entries, pIdx) => (
          <section key={`cmt-p-${pIdx}`} className="t360-pdf-page">
            <RunningHeader eyebrow={eyebrow} leaderName={leaderFullName} />
            <div className="t360-pdf-body">
              <h2 className="t360-pdf-sec-title">
                Condiciones y voz del entorno{commentPages.length > 1 ? ` (${pIdx + 1}/${commentPages.length})` : ''}
              </h2>
              <p className="t360-pdf-sec-sub">
                Comentarios agregados sin identificación personal ni orden de envío.
              </p>
              {entries.map((entry, idx) => (
                <div key={idx} className="t360-pdf-comment-box">
                  <span className="t360-pdf-comment-tag">{entry.groupTag}</span>
                  <p className="t360-pdf-comment-text">{entry.text}</p>
                </div>
              ))}
            </div>
            <PageFooter pageNum={5 + pIdx} totalPages={totalPages} />
          </section>
        ))}
      </div>
    );
  }
);

Test360PdfTemplate.displayName = 'Test360PdfTemplate';

export default Test360PdfTemplate;
