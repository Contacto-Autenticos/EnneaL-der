import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight, CheckCircle2, RotateCcw, Loader2 } from 'lucide-react';
import { questions as localQuestions } from '../data/questions';
import { supabase } from '../supabaseClient';
import './Test360Espejo.css';
import './EneagramaUnified.css';

const PROGRESS_KEY = 'eneagramaBasicProgress';
const ANSWER_LABELS = { 1: 'Muy poco', 2: 'Algo', 3: 'Mucho', 4: 'Totalmente' };

const SCALE_OPTIONS = [
  { value: 1, label: 'Muy poco' },
  { value: 2, label: 'Algo' },
  { value: 3, label: 'Mucho' },
  { value: 4, label: 'Totalmente' },
];

const QUIZ_BLOCKS = [
  { id: 1, label: 'Tendencias base' },
  { id: 2, label: 'Reacción bajo presión' },
];

function getSessionId() {
  let id = sessionStorage.getItem('anon_session_id');
  if (!id) {
    id = crypto.randomUUID();
    sessionStorage.setItem('anon_session_id', id);
  }
  return id;
}

async function saveAnonymousResponses(answers, allQuestions) {
  const session_id = getSessionId();
  const rows = Object.entries(answers).map(([question_id, answer]) => {
    const id = parseInt(question_id, 10);
    const question = allQuestions.find((q) => q.id === id);
    const isSpecial = question?.type === 'special';

    return {
      session_id,
      question_id: id,
      answer: isSpecial ? answer : (ANSWER_LABELS[answer] ?? answer),
    };
  });
  const { error } = await supabase.from('basic_test_responses').insert(rows);
  if (error) {
    console.error('Error saving anonymous responses:', error);
  }
}

function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function combineWithSpecial(data) {
  const combinedData = [...data];
  [19, 20].forEach((id) => {
    if (!combinedData.find((q) => q.id === id)) {
      const localQ = localQuestions.find((q) => q.id === id);
      if (localQ) combinedData.push(localQ);
    }
  });
  const standardQs = combinedData.filter((q) => q.type !== 'special');
  const specialQs = combinedData.filter((q) => q.type === 'special');
  return { standardQs, specialQs, allById: new Map(combinedData.map((q) => [q.id, q])) };
}

const Test = ({ onComplete }) => {
  const navigate = useNavigate();
  const [shuffledQuestions, setShuffledQuestions] = useState([]);
  const [loadingQuestions, setLoadingQuestions] = useState(true);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [hasResumePrompt, setHasResumePrompt] = useState(false);
  const isSavingRef = useRef(false);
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
    document.title = 'Test Base de Eneagrama | Auténticos';

    let cancelled = false;

    const loadAndInit = async () => {
      let baseData = localQuestions;
      try {
        const { data, error } = await supabase
          .from('questions')
          .select('*')
          .order('id', { ascending: true });
        if (error) throw error;
        if (Array.isArray(data) && data.length > 0) {
          baseData = data;
        }
      } catch (err) {
        console.error('Error fetching questions from Supabase, using fallback:', err);
      }

      if (cancelled) return;

      const { standardQs, specialQs, allById } = combineWithSpecial(baseData);
      let ordered = [...shuffleArray(standardQs), ...specialQs];
      let restoredAnswers = {};
      let restoredIndex = 0;
      let shouldPromptResume = false;

      try {
        const raw = localStorage.getItem(PROGRESS_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          const savedIds = Array.isArray(parsed?.questionIds) ? parsed.questionIds : [];
          const savedAnswers = parsed?.answers && typeof parsed.answers === 'object' ? parsed.answers : {};
          const count = Object.keys(savedAnswers).length;
          if (count > 0 && savedIds.length === ordered.length) {
            const restoredOrder = savedIds.map((id) => allById.get(id)).filter(Boolean);
            if (restoredOrder.length === ordered.length) {
              ordered = restoredOrder;
              restoredAnswers = savedAnswers;
              restoredIndex = Math.min(Math.max(parsed.index || 0, 0), ordered.length - 1);
              shouldPromptResume = restoredIndex > 0;
            }
          }
        }
      } catch {
        // ignorar errores de parseo en progreso guardado
      }

      setShuffledQuestions(ordered);
      setAnswers(restoredAnswers);
      setCurrentQuestionIndex(restoredIndex);
      setHasResumePrompt(shouldPromptResume);
      setLoadingQuestions(false);
    };

    loadAndInit();

    return () => {
      cancelled = true;
      document.title = prevTitle;
    };
  }, []);

  const totalQuestions = shuffledQuestions.length;
  const currentQuestion = shuffledQuestions[currentQuestionIndex] || null;
  const isSpecialQuestion = currentQuestion?.type === 'special';
  const currentValue = currentQuestion ? answers[currentQuestion.id] ?? null : null;

  const finishTest = useCallback(
    async (finalAnswers) => {
      if (isSavingRef.current) return;
      isSavingRef.current = true;
      clearPendingTimer();
      try {
        await saveAnonymousResponses(finalAnswers, shuffledQuestions);
      } finally {
        localStorage.removeItem(PROGRESS_KEY);
        onComplete(finalAnswers, shuffledQuestions);
        navigate('/eneagrama-result');
      }
    },
    [clearPendingTimer, shuffledQuestions, onComplete, navigate]
  );

  const handleAnswer = useCallback(
    (value) => {
      if (!currentQuestion || hasResumePrompt || isSavingRef.current) return;
      clearPendingTimer();
      const newAnswers = { ...answers, [currentQuestion.id]: value };
      setAnswers(newAnswers);

      const nextIdx = Math.min(currentQuestionIndex + 1, totalQuestions - 1);
      try {
        localStorage.setItem(
          PROGRESS_KEY,
          JSON.stringify({
            questionIds: shuffledQuestions.map((q) => q.id),
            index: nextIdx,
            answers: newAnswers,
            timestamp: Date.now(),
          })
        );
      } catch {
        // ignorar si localStorage no está disponible
      }

      answerTimerRef.current = setTimeout(() => {
        answerTimerRef.current = null;
        if (currentQuestionIndex < totalQuestions - 1) {
          setCurrentQuestionIndex((prev) => prev + 1);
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
      currentQuestionIndex,
      totalQuestions,
      shuffledQuestions,
      finishTest,
    ]
  );

  const handlePrev = useCallback(() => {
    clearPendingTimer();
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex((prev) => prev - 1);
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
  }, [clearPendingTimer, currentQuestionIndex]);

  const handleNext = useCallback(() => {
    clearPendingTimer();
    if (!currentQuestion || answers[currentQuestion.id] === undefined) return;
    if (currentQuestionIndex < totalQuestions - 1) {
      setCurrentQuestionIndex((prev) => prev + 1);
      window.scrollTo({ top: 0, behavior: 'instant' });
    } else {
      finishTest(answers);
    }
  }, [clearPendingTimer, currentQuestion, answers, currentQuestionIndex, totalQuestions, finishTest]);

  const handleRestartProgress = () => {
    clearPendingTimer();
    localStorage.removeItem(PROGRESS_KEY);
    setAnswers({});
    setCurrentQuestionIndex(0);
    setHasResumePrompt(false);
  };

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
      if (loadingQuestions || !currentQuestion || hasResumePrompt) return;

      const maxKey = isSpecialQuestion
        ? (currentQuestion.options?.length || 5)
        : SCALE_OPTIONS.length;

      if (/^[1-9]$/.test(e.key)) {
        const num = parseInt(e.key, 10);
        if (num >= 1 && num <= maxKey) {
          if (isSpecialQuestion && currentQuestion.options?.[num - 1]) {
            handleAnswer(currentQuestion.options[num - 1].value);
          } else if (!isSpecialQuestion) {
            handleAnswer(SCALE_OPTIONS[num - 1].value);
          }
        }
      } else if (e.key === 'ArrowLeft' && currentQuestionIndex > 0) {
        handlePrev();
      } else if (
        (e.key === 'ArrowRight' || e.key === 'Enter') &&
        answers[currentQuestion.id] !== undefined
      ) {
        handleNext();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    loadingQuestions,
    currentQuestion,
    hasResumePrompt,
    isSpecialQuestion,
    currentQuestionIndex,
    answers,
    handleAnswer,
    handlePrev,
    handleNext,
  ]);

  const progressPct = totalQuestions > 0 ? Math.round(((currentQuestionIndex + 1) / totalQuestions) * 100) : 0;
  const activeBlock = isSpecialQuestion ? 2 : 1;
  const completedCount = Object.keys(answers).length;

  return (
    <div className="t360-shell">
      <div className="t360-topbar">
        <img src="/marca/logo-azul.png" alt="Auténticos" className="t360-topbar-logo" />
        <div className="t360-stepper t360-stepper-top" aria-label="Pasos del test de Eneagrama">
          {[
            { num: 1, label: 'Inicio' },
            { num: 2, label: 'Test base' },
            { num: 3, label: 'Resultado' },
          ].map((s) => (
            <span
              key={s.num}
              className={`t360-step-pill ${
                s.num === 2 ? 'is-active' : s.num < 2 ? 'is-done' : ''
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
                  <div className="t360-quiz-brand-title">ENEAGRAMA</div>
                  <div className="t360-quiz-brand-sub">
                    {totalQuestions > 0 ? `${totalQuestions} preguntas` : 'Test base'}
                  </div>
                </div>
              </div>

              <div className="t360-quiz-progress-box" style={{ marginTop: 18 }}>
                <div className="t360-quiz-progress-top">
                  <span>
                    Pregunta {totalQuestions > 0 ? currentQuestionIndex + 1 : 0} de {totalQuestions || 20}
                  </span>
                  <strong>{progressPct}%</strong>
                </div>
                <div className="t360-quiz-bar">
                  <div className="t360-quiz-bar-fill" style={{ width: `${progressPct}%` }} />
                </div>
              </div>
            </div>

            <div className="t360-blocks-nav" aria-label="Bloques del test">
              {QUIZ_BLOCKS.map((b) => {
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
                <span className="t360-kbd-dark">{isSpecialQuestion ? '1–5' : '1–4'}</span> responder
              </span>
              <span className="t360-shortcut-pair">
                <span className="t360-kbd-dark">←</span> anterior
              </span>
            </div>
          </aside>

          <div className="t360-split-content">
            {loadingQuestions || !currentQuestion ? (
              <div className="en-loading-box">
                <Loader2 size={28} className="t360-spin" style={{ color: '#c9a227' }} />
                <span>Preparando preguntas...</span>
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
                  {isSpecialQuestion
                    ? 'BLOQUE 2 DE 2 · REACCIÓN BAJO PRESIÓN'
                    : 'BLOQUE 1 DE 2 · ¿EN QUÉ MEDIDA TE DESCRIBE?'}
                </p>
                <h2 className="t360-question-text">{currentQuestion.text}</h2>

                <div className="t360-options-list">
                  {isSpecialQuestion
                    ? (currentQuestion.options || []).map((opt, idx) => {
                        const isSelected = currentValue === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            className={`t360-option-btn ${isSelected ? 'is-selected' : ''}`}
                            onClick={() => handleAnswer(opt.value)}
                          >
                            <span className="t360-opt-num">{idx + 1}</span>
                            <span className="t360-opt-copy">
                              <span className="en-option-label">{opt.label}</span>
                            </span>
                          </button>
                        );
                      })
                    : SCALE_OPTIONS.map((opt) => {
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
                              <span className="en-option-label">{opt.label}</span>
                            </span>
                            <span className="en-scale-meter" aria-hidden="true">
                              {[1, 2, 3, 4].map((level) => (
                                <span
                                  key={level}
                                  className={`en-scale-bar ${level <= opt.value ? 'is-filled' : ''}`}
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
                    disabled={currentQuestionIndex === 0}
                    onClick={handlePrev}
                  >
                    <ChevronLeft size={16} /> Anterior
                  </button>
                  {currentValue !== null && (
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

export default Test;
