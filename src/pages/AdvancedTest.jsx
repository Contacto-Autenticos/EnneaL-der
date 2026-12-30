import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight, RotateCcw, Loader2, CheckCircle2 } from 'lucide-react';
import { advancedQuestions } from '../data/advancedQuestions';
import { supabase } from '../supabaseClient';
import './Test360Espejo.css';
import './EneagramaUnified.css';

// Valores psicométricos exactos: 0, 1, 2, 3
const ADV_SCALE_OPTIONS = [
  { keyNum: 1, value: 0, label: 'Muy poco' },
  { keyNum: 2, value: 1, label: 'Algo' },
  { keyNum: 3, value: 2, label: 'Mucho' },
  { keyNum: 4, value: 3, label: 'Totalmente' },
];

function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

const AdvancedTest = ({ topTypes, onComplete, fullTest = false }) => {
  const navigate = useNavigate();
  const topTypesKey = (topTypes || []).join('_');
  const progressKey = `eneagramaAdvProgress_${fullTest ? 'full' : topTypesKey || 'filtered'}`;

  const [questionsList, setQuestionsList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [hasResumePrompt, setHasResumePrompt] = useState(false);
  const isFinishingRef = useRef(false);
  const answerTimerRef = useRef(null);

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
    const prevTitle = document.title;
    document.title = 'Análisis Avanzado de Eneagrama | Auténticos';

    let cancelled = false;
    const loadQuestions = async () => {
      let baseQs = advancedQuestions;
      try {
        const { data, error } = await supabase
          .from('advanced_questions')
          .select('*')
          .order('id', { ascending: true });
        if (error) throw error;
        if (Array.isArray(data) && data.length > 0) {
          baseQs = data;
        }
      } catch (err) {
        console.error('Error fetching advanced questions, using fallback:', err);
      }

      if (cancelled) return;

      const targetTypes = topTypesKey ? topTypesKey.split('_') : [];
      const relevant = fullTest
        ? baseQs
        : targetTypes.length > 0
        ? baseQs.filter((q) => targetTypes.includes(q.enneatype))
        : [];

      const byId = new Map(relevant.map((q) => [q.id, q]));
      let ordered = shuffleArray(relevant);
      let restoredAnswers = {};
      let restoredIndex = 0;
      let shouldPrompt = false;

      try {
        const raw = localStorage.getItem(progressKey);
        if (raw && relevant.length > 0) {
          const parsed = JSON.parse(raw);
          const savedIds = Array.isArray(parsed?.questionIds) ? parsed.questionIds : [];
          const savedAnswers = parsed?.answers && typeof parsed.answers === 'object' ? parsed.answers : {};
          const count = Object.keys(savedAnswers).length;
          if (count > 0 && savedIds.length === relevant.length) {
            const restoredOrder = savedIds.map((id) => byId.get(id)).filter(Boolean);
            if (restoredOrder.length === relevant.length) {
              ordered = restoredOrder;
              restoredAnswers = savedAnswers;
              restoredIndex = Math.min(Math.max(parsed.index || 0, 0), ordered.length - 1);
              shouldPrompt = restoredIndex > 0;
            }
          }
        }
      } catch {
        // ignorar errores de parseo
      }

      setQuestionsList(ordered);
      setAnswers(restoredAnswers);
      setCurrentIndex(restoredIndex);
      setHasResumePrompt(shouldPrompt);
      setLoading(false);
    };

    loadQuestions();

    return () => {
      cancelled = true;
      document.title = prevTitle;
    };
  }, [fullTest, topTypesKey, progressKey]);

  const totalQuestions = questionsList.length;
  const currentQuestion = questionsList[currentIndex] || null;
  const currentValue = currentQuestion ? answers[currentQuestion.id] : undefined;

  const finishTest = useCallback(
    (finalAnswers) => {
      if (isFinishingRef.current) return;
      isFinishingRef.current = true;
      clearPendingTimer();
      localStorage.removeItem(progressKey);
      onComplete(finalAnswers, questionsList);
      navigate('/eneagrama-advanced-transition');
    },
    [clearPendingTimer, progressKey, onComplete, questionsList, navigate]
  );

  const handleAnswer = useCallback(
    (value) => {
      if (!currentQuestion || hasResumePrompt || isFinishingRef.current) return;
      clearPendingTimer();
      const newAnswers = { ...answers, [currentQuestion.id]: value };
      setAnswers(newAnswers);

      const nextIdx = Math.min(currentIndex + 1, totalQuestions - 1);
      try {
        localStorage.setItem(
          progressKey,
          JSON.stringify({
            questionIds: questionsList.map((q) => q.id),
            index: nextIdx,
            answers: newAnswers,
            timestamp: Date.now(),
          })
        );
      } catch {
        // ignorar
      }

      answerTimerRef.current = setTimeout(() => {
        answerTimerRef.current = null;
        if (currentIndex < totalQuestions - 1) {
          setCurrentIndex((prev) => prev + 1);
          window.scrollTo({ top: 0, behavior: 'instant' });
        } else {
          finishTest(newAnswers);
        }
      }, 220);
    },
    [
      currentQuestion,
      hasResumePrompt,
      clearPendingTimer,
      answers,
      currentIndex,
      totalQuestions,
      progressKey,
      questionsList,
      finishTest,
    ]
  );

  const handlePrev = useCallback(() => {
    clearPendingTimer();
    if (currentIndex > 0) {
      setCurrentIndex((prev) => prev - 1);
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
  }, [clearPendingTimer, currentIndex]);

  const handleNext = useCallback(() => {
    clearPendingTimer();
    if (!currentQuestion || answers[currentQuestion.id] === undefined) return;
    if (currentIndex < totalQuestions - 1) {
      setCurrentIndex((prev) => prev + 1);
      window.scrollTo({ top: 0, behavior: 'instant' });
    } else {
      finishTest(answers);
    }
  }, [clearPendingTimer, currentQuestion, answers, currentIndex, totalQuestions, finishTest]);

  const handleRestartProgress = () => {
    clearPendingTimer();
    localStorage.removeItem(progressKey);
    setAnswers({});
    setCurrentIndex(0);
    setHasResumePrompt(false);
  };

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
      if (loading || !currentQuestion || hasResumePrompt) return;

      if (/^[1-4]$/.test(e.key)) {
        const idx = parseInt(e.key, 10) - 1;
        handleAnswer(ADV_SCALE_OPTIONS[idx].value);
      } else if (e.key === 'ArrowLeft' && currentIndex > 0) {
        handlePrev();
      } else if ((e.key === 'ArrowRight' || e.key === 'Enter') && answers[currentQuestion.id] !== undefined) {
        handleNext();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [loading, currentQuestion, hasResumePrompt, currentIndex, answers, handleAnswer, handlePrev, handleNext]);

  const progressPct = totalQuestions > 0 ? Math.round(((currentIndex + 1) / totalQuestions) * 100) : 0;
  const completedCount = Object.keys(answers).length;
  const activeBlock = totalQuestions > 0 ? Math.min(3, Math.floor((currentIndex / totalQuestions) * 3) + 1) : 1;

  return (
    <div className="t360-shell">
      <div className="t360-topbar">
        <img src="/marca/logo-azul.png" alt="Auténticos" className="t360-topbar-logo" />
        <div className="t360-stepper t360-stepper-top" aria-label="Pasos del análisis avanzado">
          {[
            { num: 1, label: 'Privacidad' },
            { num: 2, label: 'Tus datos' },
            { num: 3, label: 'Análisis' },
            { num: 4, label: 'Tu informe' },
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
                  src="/test-eneagrama/eneagrama_gold.png"
                  alt="Eneagrama"
                  className="t360-quiz-iso en-quiz-emblem"
                />
                <div>
                  <div className="t360-quiz-brand-title">ANÁLISIS AVANZADO</div>
                  <div className="t360-quiz-brand-sub">
                    {totalQuestions > 0 ? `${totalQuestions} preguntas` : 'Cargando...'}
                  </div>
                </div>
              </div>

              <div className="t360-quiz-progress-box" style={{ marginTop: 18 }}>
                <div className="t360-quiz-progress-top">
                  <span>
                    Pregunta {totalQuestions > 0 ? currentIndex + 1 : 0} de {totalQuestions}
                  </span>
                  <strong>{progressPct}%</strong>
                </div>
                <div className="t360-quiz-bar">
                  <div className="t360-quiz-bar-fill" style={{ width: `${progressPct}%` }} />
                </div>
              </div>
            </div>

            <div className="t360-blocks-nav" aria-label="Etapas del análisis">
              {[
                { id: 1, label: 'Tramo 1 · Inicio' },
                { id: 2, label: 'Tramo 2 · Profundidad' },
                { id: 3, label: 'Tramo 3 · Cierre' },
              ].map((b) => {
                const isActive = activeBlock === b.id;
                const isDone = activeBlock > b.id;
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
                <span className="t360-kbd-dark">1–4</span> responder
              </span>
              <span className="t360-shortcut-pair">
                <span className="t360-kbd-dark">←</span> anterior
              </span>
            </div>
          </aside>

          <div className="t360-split-content">
            {loading ? (
              <div className="en-loading-box">
                <Loader2 size={28} className="t360-spin" style={{ color: '#c9a227' }} />
                <span>Cargando análisis avanzado...</span>
              </div>
            ) : !currentQuestion ? (
              <div className="en-resume-box">
                <span className="en-resume-eyebrow">Sin preguntas</span>
                <h2>No hay preguntas para mostrar</h2>
                <p>Realiza primero el test base para activar tu análisis personalizado.</p>
                <button
                  type="button"
                  className="t360-btn-primary"
                  onClick={() => navigate('/eneagrama-test')}
                >
                  Ir al test base <ChevronRight size={17} />
                </button>
              </div>
            ) : hasResumePrompt ? (
              <div className="en-resume-box t360-step-animate">
                <span className="en-resume-eyebrow">Progreso guardado</span>
                <h2>Retoma donde quedaste</h2>
                <p>
                  Tienes <strong>{completedCount} de {totalQuestions}</strong> preguntas respondidas en este navegador. Puedes continuar o empezar de nuevo.
                </p>
                <div className="en-inline-actions">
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
            ) : (
              <div className="t360-step-animate" key={currentQuestion.id}>
                <p className="t360-question-context">
                  ANÁLISIS AVANZADO · ME DESCRIBE
                </p>
                <h2 className="t360-question-text">{currentQuestion.text}</h2>

                <div className="t360-options-list">
                  {ADV_SCALE_OPTIONS.map((opt) => {
                    const isSelected = currentValue === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        className={`t360-option-btn ${isSelected ? 'is-selected' : ''}`}
                        onClick={() => handleAnswer(opt.value)}
                      >
                        <span className="t360-opt-num">{opt.keyNum}</span>
                        <span className="t360-opt-copy">
                          <span className="en-option-label">{opt.label}</span>
                        </span>
                        <span className="en-scale-meter" aria-hidden="true">
                          {[1, 2, 3, 4].map((level) => (
                            <span
                              key={level}
                              className={`en-scale-bar ${level <= opt.keyNum ? 'is-filled' : ''}`}
                            />
                          ))}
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
                  {currentValue !== undefined && (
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

export default AdvancedTest;
