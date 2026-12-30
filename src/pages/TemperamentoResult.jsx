import React, { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Download,
  Loader2,
  RefreshCw,
  ExternalLink,
  MessageCircle,
  Compass,
  Sparkles,
  BarChart3,
  ChevronRight,
} from 'lucide-react';
import TemperamentoPdfTemplate from '../components/TemperamentoPdfTemplate';
import { exportTest360Pdf } from '../utils/test360PdfExport';
import '../components/Test360EspejoReport.css';
import './TemperamentoTest.css';

const TEMPERAMENT_DESCRIPTIONS = {
  Sanguíneo: {
    key: 'sanguineo',
    title: 'Sanguíneo',
    tagline: 'Entusiasmo, conexión y expresión',
    coinImage: '/Monedas_Test_de_temperamento/Sanguineo.webp',
    coinGlowRgb: '238, 124, 68',
    description:
      'A las personas sanguíneas conviene hablarles con entusiasmo, cercanía y claridad. Suelen responder mejor cuando sienten conexión, reconocimiento y posibilidad de participar.',
    leadThem: (
      <>
        <strong>Conviene canalizar su energía, darles espacios de expresión</strong> y ayudarles a convertir sus ideas en compromisos concretos.
      </>
    ),
    leadThemPlain:
      'Conviene canalizar su energía, darles espacios de expresión y ayudarles a convertir sus ideas en compromisos concretos.',
    leadership:
      'Como líder, inspiras a tu equipo con energía, entusiasmo y optimismo. Para crecer en tu liderazgo, mantén el enfoque, da seguimiento a los detalles y estructura los compromisos para convertirlos en resultados concretos.',
  },
  Colérico: {
    key: 'colerico',
    title: 'Colérico',
    tagline: 'Dirección, decisión y orientación a metas',
    coinImage: '/Monedas_Test_de_temperamento/Colerico.webp',
    coinGlowRgb: '236, 178, 52',
    description:
      'A las personas coléricas conviene hablarles de forma directa, clara y orientada a resultados. Suelen valorar la autonomía, los retos y las decisiones oportunas.',
    leadThem: (
      <>
        <strong>Conviene darles objetivos definidos, margen de acción</strong> y retroalimentación firme sin caer en confrontaciones innecesarias.
      </>
    ),
    leadThemPlain:
      'Conviene darles objetivos definidos, margen de acción y retroalimentación firme sin caer en confrontaciones innecesarias.',
    leadership:
      'Como líder, impulsas a tu equipo hacia la acción y los resultados de forma rápida y decidida. Para crecer en tu liderazgo, cultiva la paciencia, escucha activamente a los demás y equilibra la firmeza con la empatía.',
  },
  Melancólico: {
    key: 'melancolico',
    title: 'Melancólico',
    tagline: 'Profundidad, orden y alto criterio',
    coinImage: '/Monedas_Test_de_temperamento/Melancolico.webp',
    coinGlowRgb: '150, 184, 92',
    description:
      'A las personas melancólicas conviene hablarles con profundidad, respeto y precisión. Suelen responder mejor cuando entienden el sentido, los detalles y la coherencia de lo que se les propone.',
    leadThem: (
      <>
        <strong>Conviene darles tiempo para analizar, cuidar la calidad del proceso</strong> y reconocer su sensibilidad y criterio.
      </>
    ),
    leadThemPlain:
      'Conviene darles tiempo para analizar, cuidar la calidad del proceso y reconocer su sensibilidad y criterio.',
    leadership:
      'Como líder, aportas profundidad, orden y un alto estándar de calidad al trabajo. Para crecer en tu liderazgo, evita frenarte por el perfeccionismo, confía más al delegar tareas y celebra los pequeños avances del equipo.',
  },
  Flemático: {
    key: 'flematico',
    title: 'Flemático',
    tagline: 'Calma, estabilidad y conciliación',
    coinImage: '/Monedas_Test_de_temperamento/Flematico.webp',
    coinGlowRgb: '118, 204, 218',
    description:
      'A las personas flemáticas conviene hablarles con calma, paciencia y confianza. Suelen valorar la estabilidad, la armonía y los ambientes donde no se sienten presionadas innecesariamente.',
    leadThem: (
      <>
        <strong>Conviene acompañarlas con claridad, invitarlas a tomar posición</strong> y ayudarles a avanzar sin romper su serenidad.
      </>
    ),
    leadThemPlain:
      'Conviene acompañarlas con claridad, invitarlas a tomar posición y ayudarles a avanzar sin romper su serenidad.',
    leadership:
      'Como líder, creas un ambiente de confianza, estabilidad y armonía, con buena capacidad de mediación. Para crecer en tu liderazgo, atrévete a tomar decisiones difíciles más rápido e impulsa al equipo a salir de su zona de confort.',
  },
};

const DEMO_MAP = {
  sanguineo: 'Sanguíneo',
  colerico: 'Colérico',
  melancolico: 'Melancólico',
  flematico: 'Flemático',
};

const TemperamentoResult = () => {
  const navigate = useNavigate();
  const [result, setResult] = useState(null);
  const [counts, setCounts] = useState(null);
  const [userName, setUserName] = useState('');
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const pdfRef = useRef(null);

  useEffect(() => {
    document.title = 'Tu Temperamento | Auténticos';

    // Soporte de vista previa local (?demo=Colerico)
    if (import.meta.env.DEV) {
      const demoParam = new URLSearchParams(window.location.search).get('demo');
      if (demoParam) {
        const normalized = demoParam
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .toLowerCase();
        const match = DEMO_MAP[normalized] || 'Colérico';
        setResult(match);
        setUserName('Carlos Orozco');
        setCounts({
          Sanguíneo: match === 'Sanguíneo' ? 5 : match === 'Colérico' ? 2 : 1,
          Colérico: match === 'Colérico' ? 5 : match === 'Sanguíneo' ? 2 : 1,
          Melancólico: match === 'Melancólico' ? 5 : match === 'Flemático' ? 2 : 1,
          Flemático: match === 'Flemático' ? 5 : match === 'Melancólico' ? 2 : 1,
        });
        return;
      }
    }

    const savedResult = localStorage.getItem('temperamentResult');
    if (savedResult && TEMPERAMENT_DESCRIPTIONS[savedResult]) {
      setResult(savedResult);
      localStorage.setItem('autenticos_temperamento', savedResult);
    }

    try {
      const savedCounts = localStorage.getItem('temperamento_counts');
      if (savedCounts) setCounts(JSON.parse(savedCounts));
    } catch {
      // ignorar
    }

    try {
      const savedUser =
        localStorage.getItem('temperamento_user_data') ||
        localStorage.getItem('autenticos_user_data') ||
        localStorage.getItem('tempAutodiagUser') ||
        localStorage.getItem('liderazgo_user_data');
      if (savedUser) {
        const parsed = JSON.parse(savedUser);
        setUserName(parsed.full_name || parsed.name || '');
      }
    } catch {
      // ignorar
    }
  }, []);

  if (!result) {
    return (
      <div className="t360-report-page" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
        <div className="t360-section-card" style={{ maxWidth: 460, textAlign: 'center', padding: '32px 24px' }}>
          <h2 style={{ margin: '0 0 10px', color: '#002d44' }}>No encontramos un resultado</h2>
          <p style={{ margin: '0 0 20px', color: '#475569', fontSize: '0.94rem' }}>
            Completa el test de temperamento para ver tu informe personalizado y descargarlo en PDF.
          </p>
          <button
            type="button"
            className="t360-espejo-print-btn"
            style={{ marginTop: 0 }}
            onClick={() => navigate('/test-temperamento-intro')}
          >
            Ir al test <ChevronRight size={16} />
          </button>
        </div>
      </div>
    );
  }

  const data = TEMPERAMENT_DESCRIPTIONS[result];
  const fechaFormateada = new Date().toLocaleDateString('es-CO', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const totalCount = counts
    ? Object.values(counts).reduce((sum, n) => sum + Number(n || 0), 0)
    : 0;
  const orderedDist =
    counts && totalCount > 0
      ? Object.entries(counts)
          .map(([label, value]) => ({
            label,
            value: Number(value || 0),
            pct: Math.round((Number(value || 0) / totalCount) * 100),
          }))
          .sort((a, b) => b.value - a.value)
      : [];

  const handleDownloadPdf = async () => {
    if (!pdfRef.current || downloadingPdf) return;
    try {
      setDownloadingPdf(true);
      await exportTest360Pdf(pdfRef.current, `Temperamento-${data.title}.pdf`);
    } catch (err) {
      console.error('Error generando PDF de Temperamento:', err);
      alert('No pudimos generar el PDF en este momento. Intenta de nuevo.');
    } finally {
      setDownloadingPdf(false);
    }
  };

  return (
    <div className="t360-report-page">
      <header className="t360-report-header temp-report-header">
        <div className="t360-report-header-inner temp-report-header-inner">
          <img src="/Logo-Blanco.png" alt="Auténticos" className="t360-report-logo" />
          <span className="t360-report-pill">TEST DE TEMPERAMENTO</span>
          <div
            className="temp-coin-stage"
            style={{ '--temp-coin-glow-rgb': data.coinGlowRgb }}
          >
            <img
              src={data.coinImage}
              alt={`Moneda conmemorativa temperamento ${data.title}`}
              className="temp-coin-img"
              crossOrigin="anonymous"
              width="168"
              height="168"
            />
          </div>
          <h1>
            Tu perfil es <span>{data.title}</span>
          </h1>
          <p className="t360-report-date">
            {userName ? `${userName} · ` : ''}{fechaFormateada}
          </p>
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
        <section className="t360-espejo-banner">
          <div>
            <span className={`temp-trait-badge temp-trait-${data.key}`}>
              {data.tagline}
            </span>
            <p className="t360-banner-sub">
              Tu temperamento describe la forma natural en que tiendes a responder, comunicarte y tomar decisiones. No es una etiqueta rígida: es un punto de partida para liderarte con mayor conciencia.
            </p>
          </div>
        </section>

        {orderedDist.length > 0 && (
          <section className="t360-section-card">
            <div className="t360-card-head">
              <BarChart3 size={18} />
              <h3>Distribución de tus respuestas</h3>
            </div>
            <div className="temp-dist-list">
              {orderedDist.map((item) => {
                const isTop = item.label === data.title;
                return (
                  <div key={item.label} className="temp-dist-row">
                    <div className="temp-dist-head">
                      <span style={{ fontWeight: isTop ? 700 : 500, color: isTop ? '#002d44' : '#334155' }}>
                        {item.label}
                      </span>
                      <strong>
                        {item.pct}% ({item.value}/{totalCount})
                      </strong>
                    </div>
                    <div className="temp-dist-track">
                      <span
                        className={`temp-dist-fill ${isTop ? 'is-top' : ''}`}
                        style={{ width: `${Math.max(4, item.pct)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        <section className="t360-highlights-grid">
          <div className="t360-highlight-card t360-card-high">
            <div className="t360-card-head">
              <MessageCircle size={18} />
              <h3>¿Cómo comunicarte contigo?</h3>
            </div>
            <p className="t360-banner-sub">{data.description}</p>
          </div>

          <div className="t360-highlight-card t360-card-low">
            <div className="t360-card-head">
              <Compass size={18} />
              <h3>¿Cómo liderar este perfil?</h3>
            </div>
            <p className="t360-banner-sub">{data.leadThem}</p>
          </div>
        </section>

        <section className="t360-section-card">
          <div className="t360-card-head">
            <Sparkles size={18} />
            <h3>Consejos prácticos para tu liderazgo</h3>
          </div>
          <div className="t360-b411-box">
            <p className="t360-banner-sub" style={{ color: '#0f172a' }}>
              {data.leadership}
            </p>
          </div>
        </section>

        <section className="t360-cta-360-card no-print">
          <span className="t360-cta-eyebrow">SIGUIENTE PASO · ACADEMIA AUTÉNTICOS</span>
          <h2>Consulta tu perfil cuando lo necesites</h2>
          <p>
            Tu temperamento quedó guardado en tu navegador. Si tienes cuenta en la Academia Auténticos, puedes revisarlo junto con tus demás resultados.
          </p>
          <div className="temp-actions-row">
            <a
              href="https://academia.autenticos.co/perfil"
              className="temp-btn-academia"
            >
              Ver en mi perfil de Academia <ExternalLink size={16} />
            </a>
          </div>
        </section>

        <div className="t360-report-footer-actions no-print">
          <button
            type="button"
            className="t360-btn-ghost"
            onClick={() => {
              localStorage.removeItem('temperamentResult');
              localStorage.removeItem('temperamento_counts');
              navigate('/test-temperamento');
            }}
          >
            <RefreshCw size={15} /> Repetir test
          </button>
        </div>
      </main>

      <div className="t360-pdf-offscreen no-print" aria-hidden="true">
        <TemperamentoPdfTemplate
          ref={pdfRef}
          data={data}
          userName={userName}
          counts={counts}
          dateStr={fechaFormateada}
        />
      </div>
    </div>
  );
};

export default TemperamentoResult;
