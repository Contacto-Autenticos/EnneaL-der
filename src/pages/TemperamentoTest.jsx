import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight, CheckCircle2 } from 'lucide-react';
import { supabase } from '../supabaseClient';
import './Test360Espejo.css';
import './TemperamentoTest.css';

const temperamentQuestions = [
  {
    id: 1,
    text: 'Cuando llegas a un grupo nuevo, naturalmente tiendes a:',
    options: [
      { value: 'A', label: 'Conversar, conectar y romper el hielo.' },
      { value: 'B', label: 'Observar, escuchar y entrar poco a poco.' },
      { value: 'C', label: 'Entender qué hay que lograr.' },
      { value: 'D', label: 'Identificar cómo se debe organizar todo.' },
    ],
  },
  {
    id: 2,
    text: 'En un proyecto, te preocupa más:',
    options: [
      { value: 'A', label: 'Que las personas estén motivadas y conectadas.' },
      { value: 'B', label: 'Que haya armonía y buen ambiente.' },
      { value: 'C', label: 'Que se logren los resultados.' },
      { value: 'D', label: 'Que el proceso esté bien hecho y no haya errores.' },
    ],
  },
  {
    id: 3,
    text: 'Bajo presión, sueles:',
    options: [
      { value: 'A', label: 'Hablar más, moverte rápido y buscar apoyo.' },
      { value: 'B', label: 'Guardar calma, evitar conflicto y esperar.' },
      { value: 'C', label: 'Tomar el control y empujar la decisión.' },
      { value: 'D', label: 'Analizar, revisar detalles y preocuparte por hacerlo bien.' },
    ],
  },
  {
    id: 4,
    text: '¿Qué te molesta más?',
    options: [
      { value: 'A', label: 'La rutina, el aburrimiento o la falta de emoción.' },
      { value: 'B', label: 'El conflicto, la presión o la tensión innecesaria.' },
      { value: 'C', label: 'La lentitud, la indecisión o la falta de acción.' },
      { value: 'D', label: 'La improvisación, el desorden o la superficialidad.' },
    ],
  },
  {
    id: 5,
    text: 'Cuando comunicas una idea, normalmente:',
    options: [
      { value: 'A', label: 'La cuentas con entusiasmo y expresividad.' },
      { value: 'B', label: 'La dices con calma y prudencia.' },
      { value: 'C', label: 'Vas directo al punto y buscas impacto.' },
      { value: 'D', label: 'La explicas con profundidad, orden y detalle.' },
    ],
  },
  {
    id: 6,
    text: 'En una decisión importante, tiendes a priorizar:',
    options: [
      { value: 'A', label: 'Lo que entusiasma, conecta o genera posibilidades.' },
      { value: 'B', label: 'Lo que conserva la paz y evita problemas.' },
      { value: 'C', label: 'Lo que permite avanzar y conseguir el objetivo.' },
      { value: 'D', label: 'Lo que tiene más sentido, coherencia y precisión.' },
    ],
  },
  {
    id: 7,
    text: 'Las personas suelen decir que eres más:',
    options: [
      { value: 'A', label: 'Alegre, espontáneo y sociable.' },
      { value: 'B', label: 'Tranquilo, paciente y conciliador.' },
      { value: 'C', label: 'Fuerte, decidido y directo.' },
      { value: 'D', label: 'Profundo, sensible y analítico.' },
    ],
  },
  {
    id: 8,
    text: 'Cuando algo no sale como esperabas, normalmente tiendes a:',
    options: [
      { value: 'A', label: 'Buscar otra opción rápidamente y recuperar el ánimo.' },
      { value: 'B', label: 'Mantener la calma, adaptarte y no hacer demasiado ruido.' },
      { value: 'C', label: 'Presionar, corregir y hacer que las cosas avancen.' },
      { value: 'D', label: 'Revisar qué falló, analizarlo y pensar cómo evitar que vuelva a pasar.' },
    ],
  },
  {
    id: 9,
    text: 'En un equipo, naturalmente aportas más desde:',
    options: [
      { value: 'A', label: 'La energía, la motivación y la capacidad de conectar personas.' },
      { value: 'B', label: 'La serenidad, la escucha y la capacidad de mantener la armonía.' },
      { value: 'C', label: 'La dirección, la decisión y la capacidad de mover al equipo hacia el resultado.' },
      { value: 'D', label: 'La profundidad, el criterio y la capacidad de cuidar la calidad del trabajo.' },
    ],
  },
];

const tieBreakerQuestion = {
  id: 10,
  text: 'Para desempatar: Si tuvieras que elegir una sola frase que te defina en tu esencia, ¿cuál sería?',
  options: [
    { value: 'A', label: 'Disfruto el momento, conecto con la gente y me motiva la novedad.' },
    { value: 'B', label: 'Busco la paz, evito los problemas y valoro la estabilidad.' },
    { value: 'C', label: 'Tomo el control, voy directo a la meta y me motivan los retos.' },
    { value: 'D', label: 'Analizo a profundidad, busco la perfección y valoro el orden.' },
  ],
};

const TYPES = {
  A: 'Sanguíneo',
  B: 'Flemático',
  C: 'Colérico',
  D: 'Melancólico',
};

const BLOCKS = [
  { id: 1, label: 'Inicio (1–3)' },
  { id: 2, label: 'Decisiones (4–6)' },
  { id: 3, label: 'Equipo (7–9)' },
];

const TemperamentoTest = () => {
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [tiedTypes, setTiedTypes] = useState(null);
  const isSavingRef = useRef(false);
  const answerTimerRef = useRef(null);
  const navigate = useNavigate();

  const clearPendingTimer = () => {
    if (answerTimerRef.current) {
      clearTimeout(answerTimerRef.current);
      answerTimerRef.current = null;
    }
  };

  useEffect(() => {
    return () => clearPendingTimer();
  }, []);

  const isLocalDemo =
    import.meta.env.DEV &&
    new URLSearchParams(window.location.search).get('demo') === '1';

  useEffect(() => {
    document.title = 'Test de Temperamento | Auténticos';
    if (isLocalDemo) return;
    try {
      const savedData =
        localStorage.getItem('temperamento_user_data') ||
        localStorage.getItem('autenticos_user_data') ||
        localStorage.getItem('liderazgo_user_data') ||
        localStorage.getItem('tempAutodiagUser');
      if (!savedData) {
        navigate('/test-temperamento-intro');
      }
    } catch {
      navigate('/test-temperamento-intro');
    }
  }, [navigate, isLocalDemo]);

  const currentQuestion = tiedTypes
    ? tieBreakerQuestion
    : temperamentQuestions[currentQuestionIndex];
  const totalQuestions = temperamentQuestions.length;
  const currentValue = answers[currentQuestion.id] || null;
  const activeBlock = tiedTypes ? 3 : Math.floor(currentQuestionIndex / 3) + 1;

  const computeCounts = (answersMap) => {
    const counts = { A: 0, B: 0, C: 0, D: 0 };
    Object.entries(answersMap).forEach(([qId, ans]) => {
      if (qId !== '10' && counts[ans] !== undefined) counts[ans]++;
    });
    return counts;
  };

  const checkTieAndCalculate = (finalAnswers) => {
    const counts = computeCounts(finalAnswers);
    const maxCount = Math.max(...Object.values(counts));
    return Object.keys(counts).filter((type) => counts[type] === maxCount);
  };

  const saveAndFinishTest = async (result, answersMap) => {
    if (isSavingRef.current) return;
    isSavingRef.current = true;

    const rawCounts = computeCounts(answersMap);
    const countsByName = {
      Sanguíneo: rawCounts.A,
      Flemático: rawCounts.B,
      Colérico: rawCounts.C,
      Melancólico: rawCounts.D,
    };

    localStorage.setItem('temperamentResult', result);
    localStorage.setItem('autenticos_temperamento', result);
    localStorage.setItem('temperamento_counts', JSON.stringify(countsByName));

    if (!isLocalDemo) {
      let parsedUser = null;
      try {
        const savedStr =
          localStorage.getItem('temperamento_user_data') ||
          localStorage.getItem('autenticos_user_data') ||
          localStorage.getItem('tempAutodiagUser') ||
          localStorage.getItem('liderazgo_user_data');
        if (savedStr) parsedUser = JSON.parse(savedStr);
      } catch {
        // ignorar
      }

      const userEmail =
        parsedUser?.email?.trim()?.toLowerCase() ||
        localStorage.getItem('autenticos_user_email');

      if (userEmail) {
        try {
          await supabase
            .from('user_leads')
            .update({
              temperamento: result,
              updated_at: new Date().toISOString(),
            })
            .eq('email', userEmail);
        } catch (leadErr) {
          console.warn('Aviso al actualizar temperamento en user_leads:', leadErr);
        }

        try {
          await supabase.from('temperamento_results').insert([
            {
              full_name: parsedUser?.full_name || parsedUser?.name || null,
              email: userEmail,
              phone: parsedUser?.phone || null,
              birth_date: parsedUser?.birth_date || null,
              temperamento: result,
              user_answers: answersMap,
            },
          ]);
        } catch (resErr) {
          console.warn('Aviso al insertar en temperamento_results:', resErr);
        }
      }
    }

    navigate('/test-temperamento-resultado');
  };

  const handleAnswer = (value) => {
    clearPendingTimer();
    const newAnswers = { ...answers, [currentQuestion.id]: value };
    setAnswers(newAnswers);

    answerTimerRef.current = setTimeout(() => {
      answerTimerRef.current = null;
      if (tiedTypes) {
        saveAndFinishTest(TYPES[value], newAnswers);
      } else if (currentQuestionIndex < totalQuestions - 1) {
        setCurrentQuestionIndex((prev) => prev + 1);
        window.scrollTo({ top: 0, behavior: 'instant' });
      } else {
        const topTypes = checkTieAndCalculate(newAnswers);
        if (topTypes.length > 1) {
          setTiedTypes(topTypes);
          window.scrollTo({ top: 0, behavior: 'instant' });
        } else {
          saveAndFinishTest(TYPES[topTypes[0]], newAnswers);
        }
      }
    }, 240);
  };

  const handlePrev = () => {
    clearPendingTimer();
    if (tiedTypes) {
      setTiedTypes(null);
      window.scrollTo({ top: 0, behavior: 'instant' });
    } else if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex((prev) => prev - 1);
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
  };

  const handleNext = () => {
    clearPendingTimer();
    if (!answers[currentQuestion.id]) return;
    if (tiedTypes) {
      saveAndFinishTest(TYPES[answers[10]], answers);
    } else if (currentQuestionIndex < totalQuestions - 1) {
      setCurrentQuestionIndex((prev) => prev + 1);
      window.scrollTo({ top: 0, behavior: 'instant' });
    } else {
      const topTypes = checkTieAndCalculate(answers);
      if (topTypes.length > 1) {
        setTiedTypes(topTypes);
        window.scrollTo({ top: 0, behavior: 'instant' });
      } else {
        saveAndFinishTest(TYPES[topTypes[0]], answers);
      }
    }
  };

  // Atajos de teclado: 1-4 o A-D para elegir, flechas para navegar
  useEffect(() => {
    const keyMap = { '1': 'A', '2': 'B', '3': 'C', '4': 'D', a: 'A', b: 'B', c: 'C', d: 'D' };
    const onKeyDown = (e) => {
      if (e.target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
      const mapped = keyMap[e.key.toLowerCase()];
      if (mapped && (!tiedTypes || tiedTypes.includes(mapped))) {
        handleAnswer(mapped);
      } else if (e.key === 'ArrowLeft' && (currentQuestionIndex > 0 || tiedTypes)) {
        handlePrev();
      } else if (e.key === 'ArrowRight' && answers[currentQuestion.id]) {
        handleNext();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [currentQuestionIndex, answers, tiedTypes]);

  const progressPct = tiedTypes
    ? 100
    : Math.round(((currentQuestionIndex + 1) / totalQuestions) * 100);

  return (
    <div className="t360-shell">
      <div className="t360-topbar">
        <img src="/logo-azul.png" alt="Auténticos" className="t360-topbar-logo" />
        <div className="t360-stepper t360-stepper-top" aria-label="Pasos del test de temperamento">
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
                  src="/Iconos de programas/Programa_genuinos_huella_icono.png"
                  alt="Temperamento"
                  className="t360-quiz-iso"
                />
                <div>
                  <div className="t360-quiz-brand-title">TEMPERAMENTO</div>
                  <div className="t360-quiz-brand-sub">Conducta natural</div>
                </div>
              </div>

              <div className="t360-quiz-progress-box" style={{ marginTop: 18 }}>
                <div className="t360-quiz-progress-top">
                  <span>{tiedTypes ? 'Desempate' : `Pregunta ${currentQuestionIndex + 1} de ${totalQuestions}`}</span>
                  <strong>{progressPct}%</strong>
                </div>
                <div className="t360-quiz-bar">
                  <div className="t360-quiz-bar-fill" style={{ width: `${progressPct}%` }} />
                </div>
              </div>
            </div>

            <div className="t360-blocks-nav" aria-label="Etapas del test">
              {BLOCKS.map((b) => {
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
            <div className="t360-step-animate" key={tiedTypes ? 'tiebreaker' : currentQuestionIndex}>
              <p className="t360-question-context">
                {tiedTypes
                  ? 'Pregunta de desempate'
                  : `Pregunta ${currentQuestionIndex + 1} de ${totalQuestions} · Elige la más cercana a ti`}
              </p>
              <h2 className="t360-question-text">{currentQuestion.text}</h2>

              <div className="t360-options-list">
                {currentQuestion.options.map((opt) => {
                  if (tiedTypes && !tiedTypes.includes(opt.value)) return null;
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
                        <span className="temp-option-label">{opt.label}</span>
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="t360-nav-row">
                <button
                  type="button"
                  className="t360-btn-secondary"
                  disabled={currentQuestionIndex === 0 && !tiedTypes}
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

export default TemperamentoTest;
