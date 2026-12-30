import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight, CheckCircle2, RotateCcw } from 'lucide-react';
import { liderazgoQuestions, liderazgoDimensions } from '../data/liderazgoData';
import './Test360Espejo.css';
import './LiderazgoUnified.css';

const DIM_BLOCKS = [
  { id: 1, key: 'personal', label: 'Personal' },
  { id: 2, key: 'estrategico', label: 'Estratégico' },
  { id: 3, key: 'relacional', label: 'Relacional' },
  { id: 4, key: 'multiplicador', label: 'Multiplicador' },
  { id: 5, key: 'trascendente', label: 'Trascendente' },
];

const SCALE_OPTIONS = [
  { value: 1, label: 'Nunca' },
  { value: 2, label: 'Rara vez' },
  { value: 3, label: 'Algunas veces' },
  { value: 4, label: 'Frecuentemente' },
  { value: 5, label: 'Consistentemente' },
];

const readInitialProgress = () => {
  try {
    const saved = localStorage.getItem('liderazgo_test_progress');
    if (saved) {
      const parsed = JSON.parse(saved);
      const count = Object.keys(parsed || {}).length;
      if (count > 0) {
        return {
          answers: parsed,
          index: Math.min(count, liderazgoQuestions.length - 1),
          resume: true,
        };
      }
    }
  } catch {
    // ignorar error de parseo
  }
  return { answers: {}, index: 0, resume: false };
};

const LiderazgoTest = () => {
  const navigate = useNavigate();
  const [initialProgress] = useState(readInitialProgress);
  const [currentIndex, setCurrentIndex] = useState(initialProgress.index);
  const [answers, setAnswers] = useState(initialProgress.answers);
  const [hasResumePrompt, setHasResumePrompt] = useState(initialProgress.resume);
  const [milestone, setMilestone] = useState(null);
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
    document.title = 'Test de Liderazgo | Auténticos';

    if (!isLocalDemo) {
      try {
        const savedData =
          localStorage.getItem('liderazgo_user_data') ||
          localStorage.getItem('autenticos_user_data') ||
          localStorage.getItem('temperamento_user_data') ||
          localStorage.getItem('tempAutodiagUser');
        if (!savedData) {
          navigate('/liderazgo-test-intro');
        }
      } catch {
        navigate('/liderazgo-test-intro');
      }
    }
  }, [navigate, isLocalDemo]);

  const totalQuestions = liderazgoQuestions.length;
  const currentQuestion = liderazgoQuestions[currentIndex] || liderazgoQuestions[0];
  const currentValue = answers[currentQuestion.id] || null;
  const activeBlock = Math.floor(currentIndex / 11) + 1;
  const currentDimInfo = liderazgoDimensions[currentQuestion.domain] || {
    name: 'Liderazgo',
    subtext: '',
  };

  const finishTest = useCallback(
    (finalAnswers) => {
      clearPendingTimer();
      localStorage.removeItem('liderazgo_test_progress');
      localStorage.setItem('liderazgo_results', JSON.stringify(finalAnswers));
      sessionStorage.removeItem('liderazgo_saved_id');
      navigate('/liderazgo-results');
    },
    [clearPendingTimer, navigate]
  );

  const advanceFromIndex = useCallback(
    (idx, answersMap) => {
      if (idx >= totalQuestions - 1) {
        finishTest(answersMap);
        return;
      }
      const nextIdx = idx + 1;
      if (nextIdx % 11 === 0 && nextIdx < totalQuestions) {
        const nextBlockIdx = Math.floor(nextIdx / 11);
        const prevBlock = DIM_BLOCKS[nextBlockIdx - 1];
        const nextBlock = DIM_BLOCKS[nextBlockIdx];
        if (prevBlock && nextBlock) {
          const prevDim = liderazgoDimensions[prevBlock.key];
          const nextDim = liderazgoDimensions[nextBlock.key];
          setMilestone({
            completedName: prevDim?.name || prevBlock.label,
            nextIndex: nextIdx,
            nextBlockNum: nextBlock.id,
            nextName: nextDim?.name || nextBlock.label,
            nextSubtext: nextDim?.subtext || '',
          });
          window.scrollTo({ top: 0, behavior: 'instant' });
          return;
        }
      }
      setCurrentIndex(nextIdx);
      window.scrollTo({ top: 0, behavior: 'instant' });
    },
    [totalQuestions, finishTest]
  );

  const handleAnswer = useCallback(
    (val) => {
      if (hasResumePrompt || milestone) return;
      clearPendingTimer();
      const newAnswers = { ...answers, [currentQuestion.id]: val };
      setAnswers(newAnswers);
      localStorage.setItem('liderazgo_test_progress', JSON.stringify(newAnswers));

      answerTimerRef.current = setTimeout(() => {
        answerTimerRef.current = null;
        advanceFromIndex(currentIndex, newAnswers);
      }, 240);
    },
    [answers, currentQuestion.id, currentIndex, hasResumePrompt, milestone, clearPendingTimer, advanceFromIndex]
  );

  const handlePrev = useCallback(() => {
    clearPendingTimer();
    if (milestone) {
      setMilestone(null);
      window.scrollTo({ top: 0, behavior: 'instant' });
      return;
    }
    if (currentIndex > 0) {
      setCurrentIndex((prev) => prev - 1);
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
  }, [clearPendingTimer, milestone, currentIndex]);

  const handleNext = useCallback(() => {
    clearPendingTimer();
    if (!answers[currentQuestion.id]) return;
    advanceFromIndex(currentIndex, answers);
  }, [clearPendingTimer, answers, currentQuestion.id, currentIndex, advanceFromIndex]);

  const handleContinueMilestone = useCallback(() => {
    if (!milestone) return;
    const target = milestone.nextIndex;
    setMilestone(null);
    setCurrentIndex(target);
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [milestone]);

  const handleRestartProgress = () => {
    clearPendingTimer();
    setAnswers({});
    setCurrentIndex(0);
    setMilestone(null);
    localStorage.removeItem('liderazgo_test_progress');
    setHasResumePrompt(false);
  };

  // Atajos de teclado: 1-5 responder, flechas navegar, Enter continuar transición
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
      if (hasResumePrompt) return;

      if (milestone) {
        if (e.key === 'Enter' || e.key === 'ArrowRight') {
          e.preventDefault();
          handleContinueMilestone();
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
    milestone,
    currentIndex,
    answers,
    currentQuestion.id,
    handleAnswer,
    handlePrev,
    handleNext,
    handleContinueMilestone,
  ]);

  const progressPct = Math.round(((currentIndex + 1) / totalQuestions) * 100);
  const completedCount = Object.keys(answers).length;

  return (
    <div className="t360-shell">
      <div className="t360-topbar">
        <img src="/marca/logo-azul.png" alt="Auténticos" className="t360-topbar-logo" />
        <div className="t360-stepper t360-stepper-top" aria-label="Pasos del test de liderazgo">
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
                  src="/test-liderazgo/Faro blanco.png"
                  alt="Liderazgo"
                  className="t360-quiz-iso lid-quiz-faro"
                />
                <div>
                  <div className="t360-quiz-brand-title">LIDERAZGO</div>
                  <div className="t360-quiz-brand-sub">5 dimensiones</div>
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

            <div className="t360-blocks-nav" aria-label="Dimensiones del test">
              {DIM_BLOCKS.map((b) => {
                const isActive = milestone ? milestone.nextBlockNum === b.id : activeBlock === b.id;
                const isDone = milestone ? milestone.nextBlockNum > b.id : activeBlock > b.id;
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
              <div className="lid-resume-box t360-step-animate">
                <span className="lid-milestone-eyebrow">Progreso guardado</span>
                <h2>Retoma donde quedaste</h2>
                <p>
                  Tienes <strong>{completedCount} de {totalQuestions}</strong> preguntas respondidas en este navegador. Puedes continuar desde la siguiente o empezar desde cero.
                </p>
                <div className="lid-inline-actions">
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
            ) : milestone ? (
              <div className="lid-milestone-box t360-step-animate" key={`milestone-${milestone.nextBlockNum}`}>
                <span className="lid-milestone-eyebrow">Dimensión completada</span>
                <h2>Completaste {milestone.completedName}</h2>
                <p>
                  Ahora seguimos con el bloque {milestone.nextBlockNum} de 5: <strong>{milestone.nextName}</strong>
                  {milestone.nextSubtext ? ` (${milestone.nextSubtext}).` : '.'}
                </p>
                <div className="lid-inline-actions">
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
                    onClick={handleContinueMilestone}
                  >
                    Continuar <ChevronRight size={17} />
                  </button>
                </div>
              </div>
            ) : (
              <div className="t360-step-animate" key={currentQuestion.id}>
                <p className="t360-question-context">
                  DIMENSIÓN {activeBlock} DE 5 · {currentDimInfo.name.toUpperCase()}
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
                          <span className="lid-option-label">{opt.label}</span>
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

export default LiderazgoTest;
