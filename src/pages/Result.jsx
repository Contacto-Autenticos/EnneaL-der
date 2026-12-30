import React, { useMemo, useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  RotateCcw,
  X,
  Share2,
  ArrowLeft,
  MousePointerClick,
  Mail,
  Star,
  ChevronsRight,
  Compass,
  BarChart3,
  Target,
} from 'lucide-react';
import html2canvas from 'html2canvas';
import EnneagramChart from '../components/EnneagramChart';
import EmailResultModal from '../components/EmailResultModal';
import { questions as defaultQuestions } from '../data/questions';
import { calculateResults, getEnneagramInfo } from '../utils/calculator';
import '../components/Test360EspejoReport.css';
import './EneagramaUnified.css';

const getCoinPng = (type) => (type ? `/test-eneagrama/eneatipo-${type}.png` : '/marca/logo-moneda.png');

const buildDemoResult = () => {
  const demoAnswers = {
    1: 4, 2: 4, 3: 4, // A alto
    4: 2, 5: 1, 6: 2, // B bajo
    7: 3, 8: 2, 9: 3, // C medio
    10: 3, 11: 2, 12: 3, // X medio
    13: 2, 14: 2, 15: 1, // Y bajo
    16: 4, 17: 4, 18: 3, // Z alto -> 3 (A+Z) top, 7 (A+X), 1 (C+Z)
    19: 1,
    20: 2,
  };
  return { ...calculateResults(demoAnswers, defaultQuestions), questionsUsed: defaultQuestions };
};

const getNumberColor = (num) => {
  const t = parseInt(num, 10);
  if ([8, 9, 1].includes(t)) return '#c0392b';
  if ([2, 3, 4].includes(t)) return '#1f7a4c';
  if ([5, 6, 7].includes(t)) return '#1e5f8c';
  return '#002d44';
};

const EnneatypeModal = ({ isOpen, onClose, type }) => {
  const modalRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen || !type) return null;
  const info = getEnneagramInfo(type);

  const handleShare = async () => {
    if (!modalRef.current) return;

    try {
      const canvas = await html2canvas(modalRef.current, {
        backgroundColor: '#ffffff',
        scale: 3,
        useCORS: true,
        onclone: (clonedDoc) => {
          const clonedModal = clonedDoc.querySelector('.ennea-modal-content');
          if (clonedModal) {
            clonedModal.style.background = '#ffffff';
            clonedModal.style.boxShadow = 'none';
            clonedModal.style.transform = 'none';
            clonedModal.style.animation = 'none';
            clonedModal.style.borderRadius = '0';
          }
          const clonedImg = clonedDoc.querySelector('.ennea-modal-coin img');
          if (clonedImg) {
            clonedImg.style.mixBlendMode = 'normal';
          }
        },
      });

      const imageBlob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
      const imageFile = new File([imageBlob], `eneatipo-${type}.png`, { type: 'image/png' });

      const shareData = {
        title: `Mi Eneatipo es ${type} - ${info.name}`,
        text: `He descubierto que soy Eneatipo ${type} en el Test de Eneagrama. ${info.role}\n\nDescubre el tuyo en https://enesencia.autenticos.co`,
        files: [imageFile],
      };

      if (navigator.share && navigator.canShare && navigator.canShare({ files: [imageFile] })) {
        await navigator.share(shareData);
      } else {
        const link = document.createElement('a');
        link.href = canvas.toDataURL('image/png');
        link.download = `eneatipo-${type}.png`;
        link.click();
        alert('La imagen se ha descargado porque tu navegador no soporta compartir imágenes directamente.');
      }
    } catch (error) {
      console.error('Error sharing image:', error);
      const shareUrl = `${window.location.origin}/eneagrama-result/${type}`;
      if (navigator.share) {
        navigator.share({
          title: `Mi Eneatipo es ${type} - ${info.name}`,
          text: `He descubierto que soy Eneatipo ${type} en el Test de Eneagrama. ${info.role}\n\nDescubre el tuyo en https://enesencia.autenticos.co`,
          url: shareUrl,
        }).catch(console.error);
      } else {
        navigator.clipboard?.writeText(shareUrl);
        alert('Enlace copiado al portapapeles.');
      }
    }
  };

  return (
    <div
      className="ennea-modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ennea-modal-title"
      onClick={onClose}
    >
      <div className="ennea-modal-content" onClick={(e) => e.stopPropagation()} ref={modalRef}>
        <button
          type="button"
          className="modal-close-btn"
          aria-label="Cerrar detalle"
          onClick={onClose}
          data-html2canvas-ignore
        >
          <X size={20} />
        </button>

        <div className="ennea-modal-header">
          <h2 id="ennea-modal-title" className="ennea-modal-title" style={{ color: getNumberColor(type) }}>
            Eneatipo {type} — {info.name}
          </h2>
          <p className="ennea-modal-role">{info.role}</p>
        </div>

        <div className="ennea-modal-coin">
          <div className="ennea-modal-coin-wrapper">
            <img
              src={getCoinPng(type)}
              alt={`Eneatipo ${type}`}
              crossOrigin="anonymous"
              onError={(e) => {
                e.currentTarget.src = info.image || '/marca/logo-moneda.png';
              }}
            />
          </div>
        </div>

        <div className="ennea-modal-description">
          <p>{info.description}</p>
          <p className="ennea-modal-disclaimer" data-html2canvas-ignore>
            Este resultado no busca encasillarte, sino ofrecerte un punto de partida para la reflexión. El autoconocimiento es un proceso, no una etiqueta.
          </p>
        </div>

        <div className="ennea-modal-footer" data-html2canvas-ignore>
          <button type="button" className="modal-btn-back" onClick={onClose}>
            <ArrowLeft size={16} /> Regresar
          </button>
          <button type="button" className="modal-btn-share" onClick={handleShare}>
            Compartir <Share2 size={16} />
          </button>
        </div>
      </div>
    </div>
  );
};

const Result = ({ result, user, onReset }) => {
  const navigate = useNavigate();
  const isLocalDemo =
    import.meta.env.DEV &&
    new URLSearchParams(window.location.search).get('demo') === '1';

  const [demoResult] = useState(() => (isLocalDemo && !result ? buildDemoResult() : null));
  const activeResult = result || demoResult;

  const [selectedType, setSelectedType] = useState(null);
  const [activePhase, setActivePhase] = useState(isLocalDemo ? 6 : 1);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEmailModalOpen, setIsEmailModalOpen] = useState(false);
  const [chartImageBlob, setChartImageBlob] = useState(null);
  const [selectedPerception, setSelectedPerception] = useState(null);
  const chartRef = useRef(null);

  useEffect(() => {
    const prevTitle = document.title;
    document.title = 'Resultado Base · Eneagrama | Auténticos';
    return () => {
      document.title = prevTitle;
    };
  }, []);

  useEffect(() => {
    if (!activeResult || isLocalDemo) return;
    const timers = [
      setTimeout(() => setActivePhase(2), 200),
      setTimeout(() => setActivePhase(3), 480),
      setTimeout(() => setActivePhase(4), 760),
      setTimeout(() => setActivePhase(5), 980),
      setTimeout(() => setActivePhase(6), 1200),
    ];
    return () => timers.forEach((t) => clearTimeout(t));
  }, [activeResult, isLocalDemo]);

  const enneatypeScores = activeResult?.enneatypeScores;

  const top3 = useMemo(() => {
    if (!enneatypeScores) return [];
    const validTypes = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];
    return Object.entries(enneatypeScores)
      .filter(([type]) => validTypes.includes(type))
      .sort(([, a], [, b]) => b - a)
      .slice(0, 3)
      .map(([type, score], index) => {
        const affinity = index === 0 ? 'Muy Alta' : index === 1 ? 'Alta' : 'Media';
        const info = getEnneagramInfo(type) || { name: 'Indeterminado' };
        return { type, score, affinity, title: info.name };
      });
  }, [enneatypeScores]);

  if (!activeResult || top3.length === 0) {
    return (
      <div
        className="t360-report-page"
        style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}
      >
        <div className="t360-section-card" style={{ maxWidth: 460, textAlign: 'center', padding: '32px 24px' }}>
          <h2 style={{ margin: '0 0 10px', color: '#002d44' }}>No hay resultados disponibles</h2>
          <p style={{ margin: '0 0 20px', color: '#475569', fontSize: '0.94rem' }}>
            Completa el test base de Eneagrama para ver tus tres tendencias principales.
          </p>
          <button
            type="button"
            className="t360-espejo-print-btn"
            style={{ marginTop: 0 }}
            onClick={() => navigate('/eneagrama-test')}
          >
            Realizar test
          </button>
        </div>
      </div>
    );
  }

  const primaryType = top3[0];
  const openModal = (type) => {
    setSelectedType(type);
    setIsModalOpen(true);
  };

  const handleOpenEmailModal = async () => {
    if (!chartRef.current) return;
    try {
      await new Promise((resolve) => setTimeout(resolve, 80));
      const canvas = await html2canvas(chartRef.current, {
        backgroundColor: '#ffffff',
        scale: 2,
        useCORS: true,
        onclone: (clonedDoc) => {
          const clonedChart = clonedDoc.querySelector('.en-chart-surface');
          if (clonedChart) {
            clonedChart.style.background = '#ffffff';
            clonedChart.style.padding = '20px';
            clonedChart.style.borderRadius = '16px';
            clonedChart.style.border = 'none';
          }
        },
      });
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
      setChartImageBlob(blob);
      setIsEmailModalOpen(true);
    } catch (error) {
      console.error('Error capturing chart:', error);
      alert('No se pudo preparar el gráfico para enviar.');
    }
  };

  const handleChartClick = () => {
    if (isLocalDemo && !result) {
      navigate('/eneagrama-detailed-result?demo=1');
      return;
    }
    navigate('/eneagrama-detailed-result');
  };

  const handleDetailedAnalysis = () => {
    const partnerSource = localStorage.getItem('partner_source');
    const topTypes = top3.map((t) => t.type).join(',');
    if (partnerSource) {
      navigate('/eneagrama-advanced-register');
    } else {
      navigate(`/eneagrama-advanced-test-landing?t=${topTypes}`);
    }
  };

  const fechaFormateada = new Date().toLocaleDateString('es-CO', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
  const metaParts = [user?.name, fechaFormateada].filter(Boolean);

  return (
    <div className="t360-report-page">
      <header className="t360-report-header en-report-header">
        <div className="t360-report-header-inner en-report-header-inner">
          <img src="/marca/Logo-Blanco.png" alt="Auténticos" className="t360-report-logo" />
          <span className="t360-report-pill">TEST DE ENEAGRAMA · RESULTADO BASE</span>

          <div className="en-hero-coin-stage">
            <div className="en-hero-coin-halo">
              <img
                src="/test-eneagrama/eneagrama_new.png"
                alt="Símbolo del Eneagrama con los nueve eneatipos"
                className="en-hero-coin-img en-hero-ring-img"
                width="212"
                height="212"
                onError={(e) => {
                  e.currentTarget.src = '/test-eneagrama/eneagrama_gold.png';
                }}
              />
            </div>
          </div>

          <h1>
            Tus tres tendencias <span>principales</span>
          </h1>
          <p className="t360-report-date">
            <strong className="en-hero-primary-text">
              Más probable: Eneatipo {primaryType.type} — {primaryType.title}
            </strong>
            {metaParts.length > 0 ? ` · ${metaParts.join(' · ')}` : ''}
          </p>

          <button
            type="button"
            className="t360-espejo-print-btn no-print"
            onClick={handleDetailedAnalysis}
          >
            Continuar al análisis avanzado <ChevronsRight size={16} />
          </button>
        </div>
      </header>

      <main className="t360-report-main">
        {/* 1. Radar + Top 3 */}
        <section className="t360-section-card">
          <div className="t360-card-head" style={{ marginBottom: 16 }}>
            <BarChart3 size={18} />
            <h3>Mapa inicial de los 9 eneatipos</h3>
          </div>

          <div className="en-base-grid">
            <div className="en-chart-col">
              <div
                className="en-chart-surface"
                onClick={handleChartClick}
                ref={chartRef}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') handleChartClick();
                }}
              >
                <EnneagramChart
                  scores={enneatypeScores || {}}
                  phase={activePhase}
                  top3Types={top3.map((t) => parseInt(t.type, 10))}
                />
              </div>

              <p className="en-chart-hint">
                <MousePointerClick size={14} />
                Toca el gráfico para ver el detalle o cada tarjeta para conocer el eneatipo.
              </p>
            </div>

            <div className={`en-top3-col en-fade-block ${activePhase >= 5 ? 'is-visible' : ''}`}>
              <p className="en-top3-label">
                <Target size={14} /> Tres eneatipos con mayor afinidad
              </p>

              {top3.map((item, index) => (
                <button
                  key={item.type}
                  type="button"
                  onClick={() => openModal(item.type)}
                  className={`en-top3-card ${index === 0 ? 'is-primary' : ''}`}
                >
                  <div className="en-top3-left">
                    <img
                      src={getCoinPng(item.type)}
                      alt={`Eneatipo ${item.type}`}
                      className="en-top3-coin-mini"
                      onError={(e) => {
                        e.currentTarget.src = getEnneagramInfo(item.type)?.image || '/marca/logo-moneda.png';
                      }}
                    />
                    <div className="en-top3-info">
                      <div className="en-top3-eyebrow">
                        <span className="en-top3-type">Eneatipo {item.type}</span>
                        {index === 0 && (
                          <span className="en-top3-badge">
                            <Star size={11} fill="#002d44" /> Más probable
                          </span>
                        )}
                      </div>
                      <span className="en-top3-name">{item.title}</span>
                    </div>
                  </div>

                  <div className="en-top3-right">
                    <span className="en-top3-affinity">{item.affinity}</span>
                    <span className="en-top3-affinity-lbl">Afinidad</span>
                  </div>
                </button>
              ))}

              <div className={`en-precision-box en-fade-block ${activePhase >= 4 ? 'is-visible' : ''}`}>
                <div className="en-precision-head">
                  <span>Precisión del resultado inicial</span>
                  <span className="en-precision-pct">70%</span>
                </div>
                <div className="en-precision-track">
                  <div className="en-precision-fill" />
                </div>
                <p className="en-precision-note">
                  Muestra qué tan cerca se encuentran los nueve patrones según tus respuestas rápidas.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* 2. Encuesta rápida de autopercepción */}
        <section className={`t360-section-card en-fade-block ${activePhase >= 6 ? 'is-visible' : ''}`}>
          <div className="t360-card-head">
            <Compass size={18} />
            <h3>¿Cuál de estos tres crees que se parece más a ti?</h3>
          </div>
          <p style={{ margin: '6px 0 0', fontSize: '0.9rem', color: '#475569', lineHeight: 1.55 }}>
            En algunas personas varios eneatipos aparecen próximos entre sí cuando comparten conductas externas parecidas.
          </p>

          <div className="en-survey-grid">
            {top3.map((item) => (
              <button
                key={item.type}
                type="button"
                className={`en-survey-opt ${selectedPerception === item.type ? 'is-selected' : ''}`}
                onClick={() => setSelectedPerception(item.type)}
              >
                <span className="en-survey-radio" aria-hidden="true" />
                <span>Eneatipo {item.type} — {item.title}</span>
              </button>
            ))}
            <button
              type="button"
              className={`en-survey-opt ${selectedPerception === 'none' ? 'is-selected' : ''}`}
              onClick={() => setSelectedPerception('none')}
            >
              <span className="en-survey-radio" aria-hidden="true" />
              <span>No estoy seguro</span>
            </button>
          </div>

          <p className="en-survey-foot">
            Identificar cuál representa realmente tu estructura de personalidad requiere analizar motivaciones y patrones más profundos.
          </p>
        </section>

        {/* 3. CTA Análisis Avanzado */}
        <section className={`t360-cta-360-card no-print en-fade-block ${activePhase >= 6 ? 'is-visible' : ''}`}>
          <span className="t360-cta-eyebrow">SIGUIENTE PASO · ENEAGRAMA</span>
          <h2>Confirma tu eneatipo dominante</h2>
          <p>
            El análisis avanzado compara tus tres tendencias principales con preguntas profundas para darte un informe completo con motivaciones, crecimiento y liderazgo.
          </p>
          <button
            type="button"
            className="en-cta-btn"
            onClick={handleDetailedAnalysis}
          >
            Continuar con el análisis avanzado <ChevronsRight size={19} />
          </button>
        </section>

        {/* 4. Acciones secundarias */}
        <div className="en-secondary-actions no-print">
          <button
            type="button"
            className="en-btn-email"
            onClick={handleOpenEmailModal}
          >
            <Mail size={16} /> Enviar resultados por correo
          </button>
          <button
            type="button"
            className="t360-btn-ghost"
            onClick={() => {
              if (onReset) onReset();
              else navigate('/eneagrama');
            }}
          >
            <RotateCcw size={15} /> Repetir test
          </button>
        </div>
      </main>

      <EnneatypeModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        type={selectedType}
      />

      <EmailResultModal
        isOpen={isEmailModalOpen}
        onClose={() => setIsEmailModalOpen(false)}
        userEmail={user?.email || ''}
        imageBlob={chartImageBlob}
        top3={top3}
      />
    </div>
  );
};

export default Result;
