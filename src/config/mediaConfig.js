// Configuración de multimedia dedicada en Cloudflare R2 (bucket: enesencia-media).
export const R2_PUBLIC_BASE_URL =
  import.meta.env.VITE_R2_PUBLIC_URL || 'https://pub-77df7529c38149bf80ace209ac2f837f.r2.dev';

export const USE_R2_MEDIA = true;

/**
 * Resuelve la URL de un recurso multimedia pesado (PDFs / videos).
 * Cuando USE_R2_MEDIA es true, sirve desde la raíz del bucket `enesencia-media` en Cloudflare R2 (egress $0).
 */
export function getEnesenciaMediaUrl(relativePath) {
  const clean = String(relativePath || '').replace(/^\/+/, '');
  if (USE_R2_MEDIA) {
    const objectKey = clean.split('/').pop();
    return `${R2_PUBLIC_BASE_URL.replace(/\/+$/, '')}/${encodeURIComponent(objectKey)}`;
  }
  return `/${clean}`;
}
