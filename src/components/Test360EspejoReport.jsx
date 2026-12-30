import React, { useState, useRef } from 'react';
import {
  Sparkles,
  Compass,
  Users,
  Eye,
  MessageCircle,
  CheckCircle2,
  RotateCcw,
  HeartHandshake,
  Download,
  Loader2,
} from 'lucide-react';
import Test360DotMap from './Test360DotMap';
import Test360InvitePanel from './Test360InvitePanel';
import Test360PdfTemplate from './Test360PdfTemplate';
import { exportTest360Pdf } from '../utils/test360PdfExport';
import { formatScore1, formatScore2 } from '../utils/test360Utils';
import './Test360EspejoReport.css';

/**
 * Reporte Espejo Inmediato (Ruta del QR del libro / autoevaluación previa al 360).
 * - Sin puntaje total, sin promedio por familia, sin matriz de brechas ni etiquetas (T23).
 * - Muestra las 23 filas con la serie del líder, Top 3 más y menos reconocidas,
 *   bloque de autopercepción B4-11 aparte, y puerta al 360 completo.
 */
const Test360EspejoReport = ({ reporte, lider, params, token, onReset }) => {
  const [showInvitePanel, setShowInvitePanel] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const pdfRef = useRef(null);

  if (!reporte) return null;

  const handleDownloadPdf = async () => {
    if (!pdfRef.current || downloadingPdf) return;
    try {
      setDownloadingPdf(true);
      await exportTest360Pdf(pdfRef.current, `Espejo-360-${lider?.nombre || 'Lider'}.pdf`);
    } catch (err) {
      console.error('Error generando PDF del Espejo:', err);
      alert('No pudimos generar el PDF en este momento. Intenta de nuevo.');
    } finally {
      setDownloadingPdf(false);
    }
  };

  const vigenciaDias = params?.ESPEJO_VIGENCIA_DIAS ?? 30;
  const fechaFormateada = new Date(reporte.calculadoEn || Date.now()).toLocaleDateString('es-CO', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  return (
    <div className="t360-report-page">
      <header className="t360-report-header">
        <div className="t360-report-header-inner">
          <img src="/marca/Logo-Blanco.png" alt="Auténticos" className="t360-report-logo" />
          <span className="t360-report-pill">ESPEJO INMEDIATO · TEST 360</span>
          <h1>
            Tu espejo de liderazgo{lider?.nombre ? <>, <span>{lider.nombre}</span></> : ''}
          </h1>
          <p className="t360-report-date">{fechaFormateada}</p>
          <button
            type="button"
            className="t360-espejo-print-btn no-print"
            disabled={downloadingPdf}
            onClick={handleDownloadPdf}
          >
            {downloadingPdf ? (
              <>
                <Loader2 size={16} className="t360-spin" /> Generando PDF...
              </>
            ) : (
              <>
                <Download size={16} /> Descargar PDF
              </>
            )}
          </button>
        </div>
      </header>

      <main className="t360-report-main">
        {/* Aviso obligatorio de la spec (pág. 25) */}
        <section className="t360-espejo-banner">
          <Eye size={22} className="t360-banner-icon" />
          <div>
            <p className="t360-banner-title">
              Esta es solo tu mirada. Las personas que te conocen pueden ver cosas distintas, y de eso trata el siguiente paso.
            </p>
            <p className="t360-banner-sub">
              Este espejo describe cómo percibes tus conductas en los últimos tres meses. No es una calificación ni una etiqueta: es un punto de partida para conversar.
            </p>
          </div>
        </section>

        {/* Top 3 más y menos reconocidas */}
        <section className="t360-highlights-grid">
          <div className="t360-highlight-card t360-card-high">
            <div className="t360-card-head">
              <Sparkles size={18} />
              <h3>Las {reporte.masReconocidas.length} conductas que más te reconoces</h3>
            </div>
            {reporte.masReconocidas.length > 0 ? (
              <ul className="t360-highlight-list">
                {reporte.masReconocidas.map((row) => (
                  <li key={row.id}>
                    <div>
                      <span className="t360-hl-name">{row.nombre}</span>
                      <span className="t360-hl-family">{row.familia}</span>
                    </div>
                    <strong className="t360-hl-score">{formatScore1(row.pLider)}</strong>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="t360-empty-note">No hubo suficientes conductas respondidas para destacar.</p>
            )}
          </div>

          <div className="t360-highlight-card t360-card-low">
            <div className="t360-card-head">
              <Compass size={18} />
              <h3>Las {reporte.menosReconocidas.length} conductas que menos te reconoces</h3>
            </div>
            {reporte.menosReconocidas.length > 0 ? (
              <ul className="t360-highlight-list">
                {reporte.menosReconocidas.map((row) => (
                  <li key={row.id}>
                    <div>
                      <span className="t360-hl-name">{row.nombre}</span>
                      <span className="t360-hl-family">{row.familia}</span>
                    </div>
                    <strong className="t360-hl-score">{formatScore1(row.pLider)}</strong>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="t360-empty-note">No hubo suficientes conductas respondidas para destacar.</p>
            )}
          </div>
        </section>

        {/* Mapa de las 23 filas */}
        <section className="t360-section-card">
          <div className="t360-section-head">
            <h2>Mapa de tus 23 conductas y componentes</h2>
            <p>
              Cada fila muestra tu frecuencia promedio de 1 (Nunca) a 5 (Siempre). Las competencias dobles aparecen separadas para que no se oculten diferencias.
            </p>
          </div>
          <Test360DotMap filas={reporte.filas} />
        </section>

        {/* Bloque aparte: B4-11 autopercepción (pág. 18 y 23) */}
        {reporte.autopercepcionB411 && (
          <section className="t360-section-card t360-sustain-card">
            <div className="t360-card-head">
              <HeartHandshake size={19} />
              <h3>Reconocimiento de lo que sientes (autopercepción)</h3>
            </div>
            <p className="t360-sustain-intro">
              Lo que los demás ven de tus conductas es solo una parte. Lo que te cuesta y lo que necesitas para sostenerlo no se ve desde fuera.
            </p>
            <div className="t360-b411-box">
              <p className="t360-b411-text">«{reporte.autopercepcionB411.textoLider}»</p>
              <span className="t360-b411-val">
                {reporte.autopercepcionB411.valor === null
                  ? 'No se me ha presentado'
                  : `Tu respuesta: ${formatScore2(reporte.autopercepcionB411.valor)} / 5`}
              </span>
            </div>
          </section>
        )}

        {/* Condiciones registradas por el líder (CB-1..4) */}
        {reporte.condiciones?.length > 0 && (
          <section className="t360-section-card">
            <div className="t360-card-head">
              <MessageCircle size={18} />
              <h3>Condiciones del entorno que anotaste</h3>
            </div>
            <div className="t360-condiciones-list">
              {reporte.condiciones.map((c) => (
                <div key={c.bloque} className="t360-condicion-item">
                  <span className="t360-condicion-tag">{c.familia}</span>
                  <p>{c.texto}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Siguiente paso: Invitar evaluadores para el 360 completo (pág. 25) */}
        <section className="t360-cta-360-card no-print">
          <div className="t360-cta-360-content">
            <span className="t360-cta-eyebrow">SIGUIENTE PASO · TEST 360 COMPLETO</span>
            <h2>Compara tu mirada con la de quienes te conocen</h2>
            <p>
              Tus respuestas del espejo ya quedaron guardadas durante <strong>{vigenciaDias} días</strong> y se reutilizan automáticamente como tu autoevaluación del 360, sin volver a responderlas.
            </p>

            {!showInvitePanel && (
              <button
                type="button"
                className="t360-btn-gold"
                onClick={() => setShowInvitePanel(true)}
              >
                <Users size={18} />
                Invitar a quienes te conocen para ver la comparación
              </button>
            )}
          </div>
        </section>

        {showInvitePanel && token && (
          <div className="no-print">
            <Test360InvitePanel token={token} params={params} />
          </div>
        )}

        <div className="t360-report-footer-actions no-print">
          <button type="button" className="t360-btn-ghost" onClick={onReset}>
            <RotateCcw size={15} /> Iniciar un nuevo espejo
          </button>
        </div>
      </main>

      {/* Plantilla A4 dedicada fuera de pantalla para generar el PDF descargable */}
      <div className="t360-pdf-offscreen no-print" aria-hidden="true">
        <Test360PdfTemplate ref={pdfRef} mode="espejo" reporte={reporte} lider={lider} />
      </div>
    </div>
  );
};

export default Test360EspejoReport;
