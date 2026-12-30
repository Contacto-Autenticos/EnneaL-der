import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  BarChart3,
  ListChecks,
  X,
  Star,
  Info,
  AlertCircle,
} from 'lucide-react';
import { calculateResults, getEnneagramInfo } from '../utils/calculator';
import { questions, options } from '../data/questions';
import '../components/Test360EspejoReport.css';
import './EneagramaUnified.css';

const clarityMessages = {
  clear: 'Según tus respuestas, este resultado refleja con gran probabilidad tu tipo de personalidad.',
  nuanced: 'Esta es una primera aproximación a los que podrían ser tus rasgos de personalidad.',
  low: 'Esta es una primera aproximación a los que podrían ser tus rasgos de personalidad.',
  tie: 'Esta es una primera aproximación a los que podrían ser tus rasgos de personalidad.',
};

const clarityLabels = {
  clear: 'Resultado claro',
  nuanced: 'Resultado con matices',
  low: 'Baja claridad',
  tie: 'Empate técnico',
};

const getClarityBadgeClass = (clarity) => {
  if (clarity === 'clear') return 'en-det-badge-high';
  if (clarity === 'nuanced') return 'en-det-badge-mid';
  return 'en-det-badge-low';
};

const getCoinPng = (type) => (type ? `/test-eneagrama/eneatipo-${type}.png` : '/marca/logo-moneda.png');

const buildDemoResult = () => {
  const demoAnswers = {
    1: 4, 2: 4, 3: 4,
    4: 2, 5: 1, 6: 2,
    7: 3, 8: 2, 9: 3,
    10: 3, 11: 2, 12: 3,
    13: 2, 14: 2, 15: 1,
    16: 4, 17: 4, 18: 3,
    19: 1,
    20: 2,
  };
  return { ...calculateResults(demoAnswers, questions), questionsUsed: questions };
};

const ViewAnswersModal = ({ isOpen, onClose, answers }) => {
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const groupedQuestions = { A: [], B: [], C: [], X: [], Y: [], Z: [] };
  questions.forEach((q) => {
    if (groupedQuestions[q.type]) {
      const answerValue = answers && answers[q.id];
      const answerLabel = options.find((o) => o.value == answerValue)?.label || 'Sin responder';
      groupedQuestions[q.type].push({ ...q, answerLabel, answerValue });
    }
  });

  const bonusQuestions = questions
    .filter((q) => q.type === 'special')
    .map((q) => {
      const answerValue = answers && answers[q.id];
      const answerLabel = q.options?.find((o) => o.value == answerValue)?.label || 'Sin responder';
      return { ...q, answerLabel, answerValue };
    });

  return (
    <div
      className="en-ans-modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="en-ans-modal-title"
      onClick={onClose}
    >
      <div className="en-ans-modal-card" onClick={(e) => e.stopPropagation()}>
        <header className="en-ans-modal-head">
          <div>
            <h2 id="en-ans-modal-title">Tus respuestas</h2>
            <span className="en-ans-modal-sub">Resumen de las 20 preguntas del test base</span>
          </div>
          <button
            type="button"
            className="en-ans-modal-close"
            aria-label="Cerrar respuestas"
            onClick={onClose}
          >
            <X size={18} />
          </button>
        </header>

        <div className="en-ans-modal-body">
          {['A', 'B', 'C', 'X', 'Y', 'Z'].map((group) => (
            <div key={group} className="en-ans-group">
              <h3 className="en-ans-group-title">Grupo {group}</h3>
              {groupedQuestions[group].map((q) => (
                <div key={q.id} className="en-ans-item">
                  <p>{q.text}</p>
                  <span className="en-ans-pill">{q.answerLabel}</span>
                </div>
              ))}
            </div>
          ))}

          {bonusQuestions.length > 0 && (
            <div className="en-ans-group">
              <h3 className="en-ans-group-title">Reacción bajo presión</h3>
              {bonusQuestions.map((q) => (
                <div key={q.id} className="en-ans-item is-stacked">
                  <p>{q.text}</p>
                  <span className="en-ans-pill">{q.answerLabel}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <footer className="en-ans-modal-foot">
          <button type="button" className="en-det-btn-back" onClick={onClose}>
            Cerrar
          </button>
        </footer>
      </div>
    </div>
  );
};

const DetailedResult = ({ result }) => {
  const navigate = useNavigate();
  const isLocalDemo =
    import.meta.env.DEV &&
    new URLSearchParams(window.location.search).get('demo') === '1';

  const [demoResult] = useState(() => (isLocalDemo && !result ? buildDemoResult() : null));
  const activeResult = result || demoResult;
  const [isAnswersModalOpen, setIsAnswersModalOpen] = useState(false);

  useEffect(() => {
    const prevTitle = document.title;
    document.title = 'Resultado Detallado · Eneagrama | Auténticos';
    return () => {
      document.title = prevTitle;
    };
  }, []);

  if (!activeResult) {
    return (
      <div
        className="t360-report-page"
        style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}
      >
        <div className="t360-section-card" style={{ maxWidth: 460, textAlign: 'center', padding: '32px 24px' }}>
          <h2 style={{ margin: '0 0 10px', color: '#002d44' }}>No hay resultados disponibles</h2>
          <p style={{ margin: '0 0 20px', color: '#475569', fontSize: '0.94rem' }}>
            Completa el test base de Eneagrama para consultar el desglose de puntajes.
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

  const { enneatypes = [], clarity, clarityText, answers } = activeResult;
  const maxScore = Math.max(18, ...enneatypes.map((e) => Number(e.score || 0)));
  const backTarget = isLocalDemo && !result ? '/eneagrama-result?demo=1' : '/eneagrama-result';

  return (
    <div className="t360-report-page">
      <header className="t360-report-header en-report-header">
        <div className="t360-report-header-inner en-report-header-inner">
          <img src="/marca/Logo-Blanco.png" alt="Auténticos" className="t360-report-logo" />
          <span className="t360-report-pill">TEST DE ENEAGRAMA · RESULTADO DETALLADO</span>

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
            Puntajes por <span>eneatipo</span>
          </h1>
          <p className="t360-report-date">
            <strong className="en-hero-primary-text">
              {clarityText || 'Desglose comparativo de tus nueve eneatipos'}
            </strong>
          </p>

          <button
            type="button"
            className="t360-espejo-print-btn no-print"
            onClick={() => navigate(backTarget)}
          >
            <ArrowLeft size={16} /> Regresar al resumen
          </button>
        </div>
      </header>

      <main className="t360-report-main">
        {/* 1. Lectura de claridad */}
        <section className="t360-section-card">
          <div className="en-det-clarity-head">
            <span className={`en-det-badge ${getClarityBadgeClass(clarity)}`}>
              <Info size={13} />
              {clarityLabels[clarity] || 'Lectura inicial'}
            </span>
          </div>
          <p className="en-det-clarity-msg">
            {clarityMessages[clarity] || clarityMessages.nuanced}
          </p>
          {clarity !== 'clear' && (
            <div className="en-det-tip">
              <AlertCircle size={17} />
              <p>
                Te invitamos a revisar tus respuestas con calma y, si es posible, evitar elegir <strong>“Algo”</strong> o <strong>“Mucho”</strong> para que el resultado refleje mejor quién eres.
              </p>
            </div>
          )}
        </section>

        {/* 2. Puntajes por eneatipo */}
        <section className="t360-section-card">
          <div className="en-det-card-top">
            <div className="t360-card-head" style={{ marginBottom: 0 }}>
              <BarChart3 size={18} />
              <h3>Puntajes por eneatipo</h3>
            </div>
            <button
              type="button"
              className="en-det-btn-answers"
              onClick={() => setIsAnswersModalOpen(true)}
            >
              <ListChecks size={16} /> Ver respuestas
            </button>
          </div>

          <div className="en-det-list">
            {enneatypes.map((item, index) => {
              const isTop3 = index < 3;
              const isFirst = index === 0;
              const barPercent = Math.max((Number(item.score || 0) / maxScore) * 100, 4);
              const info = getEnneagramInfo(item.type);

              return (
                <div
                  key={item.type}
                  className={`en-det-row ${isTop3 ? 'is-top' : ''} ${isFirst ? 'is-first' : ''}`}
                >
                  <div className="en-det-label">
                    <img
                      src={getCoinPng(item.type)}
                      alt={`Eneatipo ${item.type}`}
                      className="en-det-coin-mini"
                      onError={(e) => {
                        e.currentTarget.src = info.image || '/marca/logo-moneda.png';
                      }}
                    />
                    <div className="en-det-meta">
                      <span className="en-det-type">
                        Tipo {item.type}
                        {isFirst && (
                          <span className="en-top3-badge">
                            <Star size={10} fill="#002d44" /> Más probable
                          </span>
                        )}
                      </span>
                      <span className="en-det-name">{info.name}</span>
                    </div>
                  </div>

                  <div className="en-det-bar-track">
                    <div
                      className={`en-det-bar-fill ${isTop3 ? 'is-top' : ''}`}
                      style={{ width: `${barPercent}%` }}
                    />
                  </div>

                  <div className="en-det-score">{item.score} pts</div>
                </div>
              );
            })}
          </div>
        </section>

        {/* 3. Nota reflexiva */}
        <p className="en-det-note">
          Este resultado no busca encasillarte, sino ofrecerte un punto de partida para la reflexión. El autoconocimiento es un proceso, no una etiqueta.
        </p>

        {/* 4. Acciones inferiores */}
        <div className="en-secondary-actions no-print">
          <button
            type="button"
            className="en-btn-email"
            onClick={() => setIsAnswersModalOpen(true)}
          >
            <ListChecks size={16} /> Ver respuestas
          </button>
          <button
            type="button"
            className="en-det-btn-back"
            onClick={() => navigate(backTarget)}
          >
            <ArrowLeft size={16} /> Regresar
          </button>
        </div>
      </main>

      <ViewAnswersModal
        isOpen={isAnswersModalOpen}
        onClose={() => setIsAnswersModalOpen(false)}
        answers={answers}
      />
    </div>
  );
};

export default DetailedResult;
