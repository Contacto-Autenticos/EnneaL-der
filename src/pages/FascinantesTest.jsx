import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight, CheckCircle2, RotateCcw } from 'lucide-react';
import { fascinantesQuestions, fascinantesDomains } from '../data/fascinantesData';
import './Test360Espejo.css';
import './DominiosUnified.css';

const DOMAIN_BLOCKS = [
  { id: 1, key: 'corporal', label: 'Corporal' },
  { id: 2, key: 'mental', label: 'Mental' },
  { id: 3, key: 'emocional', label: 'Emocional' },
  { id: 4, key: 'social', label: 'Social' },
  { id: 5, key: 'espiritual', label: 'Espiritual' },
  { id: 6, key: 'financiero', label: 'Financiero' },
];

const SCALE_OPTIONS = [
  { value: 1, label: 'Casi nunca' },
  { value: 2, label: 'Pocas veces' },
  { value: 3, label: 'A veces' },
  { value: 4, label: 'Con frecuencia' },
  { value: 5, label: 'Casi siempre' },
];

const PROGRESS_SCREENS = {
  7: {
    type: 'motivation',
    title: 'Estás reconociendo aspectos importantes de tu dominio corporal.',
    text: 'Recuerda contestar de la forma más honesta posible.',
    button: 'Continuar',
  },
  21: {
    type: 'motivation',
    title: 'El cambio comienza cuando te observas con honestidad.',
    text: 'Continúa el ejercicio consciente de que este resultado es tu punto de partida.',
    button: 'Seguir avanzando',
  },
  35: {
    type: 'motivation',
    title: 'Vas avanzando con buen ritmo.',
    text: 'Sigue respondiendo según lo que ha sido real en tus últimos 90 días.',
    button: 'Continuar',
  },
  49: {
    type: 'motivation',
    title: 'Las relaciones influyen en cada área de tu vida.',
    text: 'Mantén la misma concentración para esta segunda mitad.',
    button: 'Continuar',
  },
  63: {
    type: 'motivation',
    title: 'Conocerte a ti mismo es una base práctica para crecer.',
    text: 'Sigue con ese mismo enfoque en las últimas afirmaciones.',
    button: 'Seguir',
  },
  77: {
    type: 'motivation',
    title: 'Ya estás a pocas preguntas de terminar.',
    text: 'Pronto verás el mapa completo de tus seis dominios.',
    button: 'Ir al cierre',
  },
  14: {
    type: 'rest',
    title: 'Tómate un momento para respirar.',
    text: 'Este proceso no es una carrera, es un espacio para ti.',
    instruction: 'Respira profundo 3 veces antes de continuar.',
    subtext: 'Cuando estés listo, seguimos con el dominio mental.',
    button: 'Continuar',
  },
  28: {
    type: 'rest',
    title: 'Estás avanzando muy bien.',
    text: 'Detenerte unos segundos también ayuda a responder con claridad.',
    instruction: 'Respira profundo 3 veces antes de continuar.',
    subtext: 'Cuando estés enfocado, pasamos al dominio emocional.',
    button: 'Seguir',
  },
  42: {
    type: 'rest',
    title: 'Llegaste a la mitad del recorrido.',
    text: 'Lo que has respondido ya muestra patrones valiosos sobre tu momento actual.',
    instruction: 'Respira profundo 3 veces antes de continuar.',
    subtext: 'Pasemos ahora al dominio social.',
    button: 'Continuar',
  },
  56: {
    type: 'rest',
    title: 'Sostener la atención también hace parte del proceso.',
    text: 'Tómate un respiro breve antes de entrar al siguiente bloque.',
    instruction: 'Respira profundo 3 veces antes de continuar.',
    subtext: 'Seguimos con el dominio espiritual.',
    button: 'Seguir',
  },
  70: {
    type: 'rest',
    title: 'Estás por completar el diagnóstico.',
    text: 'Este último bloque integrará la mirada completa de tus dominios.',
    instruction: 'Respira profundo 3 veces antes de continuar.',
    subtext: 'Pasaremos ahora al dominio financiero.',
    button: 'Continuar',
  },
};

const readInitialProgress = () => {
  try {
    const saved = localStorage.getItem('fascinantesProgress');
    if (saved) {
      const { index, answers } = JSON.parse(saved);
      const count = answers ? Object.keys(answers).length : 0;
      if (count > 0) {
        return {
          index: Math.min(index || 0, fascinantesQuestions.length - 1),
          answers,
          resume: (index || 0) > 0,
        };
      }
    }
  } catch {
    // ignorar
  }
  return { index: 0, answers: {}, resume: false };
};

const FascinantesTest = () => {
  const navigate = useNavigate();
  const [initial] = useState(readInitialProgress);
  const [currentIndex, setCurrentIndex] = useState(initial.index);
  const [answers, setAnswers] = useState(initial.answers);
  const [hasResumePrompt, setHasResumePrompt] = useState(initial.resume);
  const [activeScreen, setActiveScreen] = useState(null);
  const answerTimerRef = useRef(null);

  const isLocalDemo =
    import.meta.env.DEV &&
    new URLSearchParams(window.location.search).get('demo') === '1';

  const clearPendingTimer = useCallback(() => {
    if (answerTimerRef.current) {
      clearTimeout(answerTimerRef.current);
      answerTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => clearPendingTimer();
  }, [clearPendingTimer]);

  useEffect(() => {
    document.title = 'Test de 6 Dominios | Auténticos';
    if (isLocalDemo) return;
    const isPaid = localStorage.getItem('autodiagPaid') === 'true';
    const hasUser = localStorage.getItem('tempAutodiagUser');
    if (!isPaid || !hasUser) {
      navigate('/dominios');
    }
  }, [navigate, isLocalDemo]);

  const totalQuestions = fascinantesQuestions.length;
  const currentQuestion = fascinantesQuestions[currentIndex] || fascinantesQuestions[0];
  const currentValue = answers[currentQuestion.id] || null;
  const activeBlock = Math.floor(currentIndex / 14) + 1;
  const currentDomain = fascinantesDomains.find((d) => d.id === currentQuestion.domain) || {
    name: 'Dominio',
  };

  const finishTest = useCallback(
    (finalAnswers) => {
      clearPendingTimer();
      localStorage.setItem('fascinantesAnswers', JSON.stringify(finalAnswers));
      localStorage.setItem('fascinantes_needs_save', 'true');
      localStorage.removeItem('fascinantesProgress');
      navigate('/dominios-result');
    },
    [clearPendingTimer, navigate]
  );

  const advanceFromIndex = useCallback(
    (idx, answersMap) => {
      if (idx >= totalQuestions - 1) {
        finishTest(answersMap);
        return;
      }
      const qNum = idx + 1;
      if (PROGRESS_SCREENS[qNum]) {
        setActiveScreen({ ...PROGRESS_SCREENS[qNum], nextIndex: idx + 1 });
        window.scrollTo({ top: 0, behavior: 'instant' });
        return;
      }
      setCurrentIndex(idx + 1);
      window.scrollTo({ top: 0, behavior: 'instant' });
    },
    [totalQuestions, finishTest]
  );

  const handleAnswer = useCallback(
    (val) => {
      if (hasResumePrompt || activeScreen) return;
      clearPendingTimer();
      const updated = { ...answers, [currentQuestion.id]: val };
      setAnswers(updated);
      localStorage.setItem(
        'fascinantesProgress',
        JSON.stringify({
          index: Math.min(currentIndex + 1, totalQuestions - 1),
          answers: updated,
          timestamp: Date.now(),
        })
      );

      answerTimerRef.current = setTimeout(() => {
        answerTimerRef.current = null;
        advanceFromIndex(currentIndex, updated);
      }, 240);
    },
    [answers, currentQuestion.id, currentIndex, totalQuestions, hasResumePrompt, activeScreen, clearPendingTimer, advanceFromIndex]
  );

  const handlePrev = useCallback(() => {
    clearPendingTimer();
    if (activeScreen) {
      setActiveScreen(null);
      window.scrollTo({ top: 0, behavior: 'instant' });
      return;
    }
    if (currentIndex > 0) {
      setCurrentIndex((prev) => prev - 1);
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
  }, [clearPendingTimer, activeScreen, currentIndex]);

  const handleNext = useCallback(() => {
    clearPendingTimer();
    if (!answers[currentQuestion.id]) return;
    advanceFromIndex(currentIndex, answers);
  }, [clearPendingTimer, answers, currentQuestion.id, currentIndex, advanceFromIndex]);

  const handleContinueScreen = useCallback(() => {
    if (!activeScreen) return;
    const nextIdx = activeScreen.nextIndex;
    setActiveScreen(null);
    if (typeof nextIdx === 'number' && nextIdx < totalQuestions) {
      setCurrentIndex(nextIdx);
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [activeScreen, totalQuestions]);

  const handleRestartProgress = () => {
    clearPendingTimer();
    localStorage.removeItem('fascinantesProgress');
    setAnswers({});
    setCurrentIndex(0);
    setActiveScreen(null);
    setHasResumePrompt(false);
  };

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
      if (hasResumePrompt) return;

      if (activeScreen) {
        if (e.key === 'Enter' || e.key === 'ArrowRight') {
          e.preventDefault();
          handleContinueScreen();
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault();
          handlePrev();
        }
        return;
      }

      if (/^[1-5]$/.test(e.key)) {
        handleAnswer(parseInt(e.key, 10));
      } else if (e.key === 'ArrowLeft' && currentIndex > 0) {
        handlePrev();
      } else if ((e.key === 'ArrowRight' || e.key === 'Enter') && answers[currentQuestion.id]) {
        handleNext();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    hasResumePrompt,
    activeScreen,
    currentIndex,
    answers,
    currentQuestion.id,
    handleAnswer,
    handlePrev,
    handleNext,
    handleContinueScreen,
  ]);

  const progressPct = Math.round(((currentIndex + 1) / totalQuestions) * 100);
  const completedCount = Object.keys(answers).length;
  const displayedBlock = activeScreen?.type === 'rest' && activeScreen.nextIndex
    ? Math.floor(activeScreen.nextIndex / 14) + 1
    : activeBlock;

  return (
    <div className="t360-shell">
      <div className="t360-topbar">
        <img src="/logo-azul.png" alt="Auténticos" className="t360-topbar-logo" />
        <div className="t360-stepper t360-stepper-top" aria-label="Pasos del test de 6 dominios">
          {[
            { num: 1, label: 'Privacidad' },
            { num: 2, label: 'Tus datos' },
            { num: 3, label: 'Preguntas' },
            { num: 4, label: 'Tu resultado' },
          ].map((s) => (
            <span
              key={s.num}
              className={`t360-step-pill ${
                s.num === 3 ? 'is-active' : s.num < 3 ? 'is-done' : ''
              }`}
            >
              <span className="t360-step-num">{s.num}</span>
              <span className="t360-step-label">{s.label}</span>
            </span>
          ))}
        </div>
      </div>

      <main className="t360-main t360-main-wide">
        <div className="t360-split-card t360-split-quiz">
          <aside className="t360-split-aside t360-quiz-aside">
            <div>
              <div className="t360-quiz-brand-row">
                <img
                  src="/Moneda_test_6_dominios/Autodiagnostico_6_dominios.webp"
                  alt="6 Dominios"
                  className="t360-quiz-iso dom-quiz-coin"
                />
                <div>
                  <div className="t360-quiz-brand-title">6 DOMINIOS</div>
                  <div className="t360-quiz-brand-sub">84 preguntas</div>
                </div>
              </div>

              <div className="t360-quiz-progress-box" style={{ marginTop: 18 }}>
                <div className="t360-quiz-progress-top">
                  <span>
                    Pregunta {currentIndex + 1} de {totalQuestions}
                  </span>
                  <strong>{progressPct}%</strong>
                </div>
                <div className="t360-quiz-bar">
                  <div className="t360-quiz-bar-fill" style={{ width: `${progressPct}%` }} />
                </div>
              </div>
            </div>

            <div className="t360-blocks-nav" aria-label="Dominios del test">
              {DOMAIN_BLOCKS.map((b) => {
                const isActive = displayedBlock === b.id;
                const isDone = displayedBlock > b.id;
                return (
                  <div
                    key={b.id}
                    className={`t360-block-row ${isActive ? 'is-active' : ''} ${isDone ? 'is-done' : ''}`}
                  >
                    <span className="t360-block-dot">
                      {isDone ? <CheckCircle2 size={14} /> : b.id}
                    </span>
                    <span>{b.label}</span>
                  </div>
                );
              })}
            </div>

            <div className="t360-quiz-shortcuts">
              <span className="t360-shortcut-pair">
                <span className="t360-kbd-dark">1–5</span> responder
              </span>
              <span className="t360-shortcut-pair">
                <span className="t360-kbd-dark">←</span> anterior
              </span>
            </div>
          </aside>

          <div className="t360-split-content">
            {hasResumePrompt ? (
              <div className="dom-resume-box t360-step-animate">
                <span className="dom-milestone-eyebrow">Progreso guardado</span>
                <h2>Retoma donde quedaste</h2>
                <p>
                  Tienes <strong>{completedCount} de {totalQuestions}</strong> preguntas respondidas en este navegador. Puedes continuar o reiniciar el cuestionario.
                </p>
                <div className="dom-inline-actions">
                  <button
                    type="button"
                    className="t360-btn-primary"
                    onClick={() => setHasResumePrompt(false)}
                  >
                    Continuar <ChevronRight size={17} />
                  </button>
                  <button
                    type="button"
                    className="t360-btn-secondary"
                    onClick={handleRestartProgress}
                  >
                    <RotateCcw size={15} /> Empezar de nuevo
                  </button>
                </div>
              </div>
            ) : activeScreen ? (
              <div className="dom-milestone-box t360-step-animate" key={`screen-${activeScreen.nextIndex}`}>
                <span className={`dom-milestone-eyebrow ${activeScreen.type === 'rest' ? 'is-rest' : ''}`}>
                  {activeScreen.type === 'rest' ? 'Momento de descanso' : 'Momento de reflexión'}
                </span>
                <h2>{activeScreen.title}</h2>
                <p>{activeScreen.text}</p>
                {activeScreen.type === 'rest' && activeScreen.instruction && (
                  <div className="dom-breath-box">{activeScreen.instruction}</div>
                )}
                {activeScreen.subtext && <p>{activeScreen.subtext}</p>}
                <div className="dom-inline-actions">
                  <button
                    type="button"
                    className="t360-btn-secondary"
                    onClick={handlePrev}
                  >
                    <ChevronLeft size={16} /> Revisar anterior
                  </button>
                  <button
                    type="button"
                    className="t360-btn-primary"
                    onClick={handleContinueScreen}
                  >
                    {activeScreen.button} <ChevronRight size={17} />
                  </button>
                </div>
              </div>
            ) : (
              <div className="t360-step-animate" key={currentQuestion.id}>
                <p className="t360-question-context">
                  DOMINIO {activeBlock} DE 6 · {currentDomain.name.replace(/^Dominio\s+/i, '').toUpperCase()}
                </p>
                <h2 className="t360-question-text">{currentQuestion.text}</h2>

                <div className="t360-options-list">
                  {SCALE_OPTIONS.map((opt) => {
                    const isSelected = currentValue === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        className={`t360-option-btn ${isSelected ? 'is-selected' : ''}`}
                        onClick={() => handleAnswer(opt.value)}
                      >
                        <span className="t360-opt-num">{opt.value}</span>
                        <span className="t360-opt-copy">
                          <span className="dom-option-label">{opt.label}</span>
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="t360-nav-row">
                  <button
                    type="button"
                    className="t360-btn-secondary"
                    disabled={currentIndex === 0}
                    onClick={handlePrev}
                  >
                    <ChevronLeft size={16} /> Anterior
                  </button>
                  {answers[currentQuestion.id] && (
                    <button
                      type="button"
                      className="t360-btn-secondary t360-btn-next-subtle"
                      onClick={handleNext}
                    >
                      Siguiente <ChevronRight size={16} />
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </main>

      <footer className="t360-micro-footer">
        © {new Date().getFullYear()} Auténticos ·{' '}
        <a href="/politica-privacidad" style={{ color: 'inherit', textDecoration: 'underline' }}>Privacidad</a> ·{' '}
        <a href="/terminos-y-condiciones" style={{ color: 'inherit', textDecoration: 'underline' }}>Términos</a>
      </footer>
    </div>
  );
};

export default FascinantesTest;
