import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Clock, ShieldCheck, Compass, RotateCcw, ChevronLeft, ChevronRight } from 'lucide-react';
import './Test360Espejo.css';
import './EneagramaUnified.css';

const PROGRESS_KEY = 'eneagramaBasicProgress';

const readSavedProgress = () => {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    if (!raw) return { hasResume: false, count: 0 };
    const parsed = JSON.parse(raw);
    const count = parsed?.answers ? Object.keys(parsed.answers).length : 0;
    if (count > 0) {
      return { hasResume: true, count };
    }
  } catch {
    // ignorar
  }
  return { hasResume: false, count: 0 };
};

const Home = () => {
  const navigate = useNavigate();
  const [resumeInfo, setResumeInfo] = useState(readSavedProgress);

  useEffect(() => {
    const prevTitle = document.title;
    document.title = 'Test de Eneagrama | Auténticos';
    return () => {
      document.title = prevTitle;
    };
  }, []);

  const handleRestartFromBanner = () => {
    localStorage.removeItem(PROGRESS_KEY);
    setResumeInfo({ hasResume: false, count: 0 });
  };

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
              className={`t360-step-pill ${s.num === 1 ? 'is-active' : ''}`}
            >
              <span className="t360-step-num">{s.num}</span>
              <span className="t360-step-label">{s.label}</span>
            </span>
          ))}
        </div>
      </div>

      <main className="t360-main t360-main-wide">
        <div className="t360-split-card">
          <aside className="t360-split-aside">
            <div className="t360-aside-top">
              <img
                src="/test-eneagrama/eneagrama_gold.png"
                alt="Símbolo del Eneagrama"
                className="t360-aside-faro en-aside-emblem"
              />
              <div className="t360-brand-lockup">
                <span className="t360-aside-eyebrow">TEST DE</span>
                <h2 className="t360-aside-title en-aside-title">ENEAGRAMA</h2>
                <span className="t360-brand-rule" aria-hidden="true" />
                <p className="t360-aside-subtitle en-aside-subtitle">
                  9 ENEATIPOS · 20 PREGUNTAS
                </p>
              </div>
              <p className="t360-aside-desc">
                Descubre tus patrones automáticos de pensamiento, emoción y liderazgo.
              </p>
            </div>

            <div className="t360-aside-pillars">
              <div className="t360-pillar-item">
                <span className="t360-pillar-icon"><Clock size={17} /></span>
                <div className="t360-pillar-copy">
                  <strong>3 a 5 minutos</strong>
                  <span>Rápido y directo en 20 preguntas</span>
                </div>
              </div>
              <div className="t360-pillar-item">
                <span className="t360-pillar-icon"><ShieldCheck size={17} /></span>
                <div className="t360-pillar-copy">
                  <strong>Reacción espontánea</strong>
                  <span>Sin respuestas buenas ni malas</span>
                </div>
              </div>
              <div className="t360-pillar-item">
                <span className="t360-pillar-icon"><Compass size={17} /></span>
                <div className="t360-pillar-copy">
                  <strong>Top 3 + radar</strong>
                  <span>Tus tres tendencias principales</span>
                </div>
              </div>
            </div>
          </aside>

          <div className="t360-split-content">
            {resumeInfo.hasResume ? (
              <div className="en-resume-box t360-step-animate">
                <span className="en-resume-eyebrow">Progreso guardado</span>
                <h2>Retoma tu test donde quedaste</h2>
                <p>
                  Tienes <strong>{resumeInfo.count} de 20</strong> preguntas respondidas en este navegador. Puedes continuar o empezar de nuevo.
                </p>
                <div className="en-inline-actions">
                  <button
                    type="button"
                    className="t360-btn-primary"
                    onClick={() => navigate('/eneagrama-test')}
                  >
                    Continuar <ChevronRight size={17} />
                  </button>
                  <button
                    type="button"
                    className="t360-btn-secondary"
                    onClick={handleRestartFromBanner}
                  >
                    <RotateCcw size={15} /> Empezar de nuevo
                  </button>
                </div>
              </div>
            ) : null}

            <h1 className="t360-title">
              Descubre tu perfil en <span className="t360-title-gold">Eneagrama</span>
            </h1>

            <div className="t360-consent-text">
              <p>
                Este test analiza tus tendencias naturales de pensamiento, reacción y comportamiento para mostrarte cómo lideras en el mundo.
              </p>
              <p>
                No pienses en cómo te gustaría ser, sino en <strong>cómo reaccionas en automático</strong>, especialmente <strong>bajo presión o cansancio</strong>. No hay respuestas correctas ni incorrectas.
              </p>
              <p>
                Al terminar recibirás un gráfico circular con los nueve eneatipos y <strong>tus 3 tendencias principales</strong>.
              </p>
            </div>

            <div className="t360-how-to-box" style={{ marginBottom: 22 }}>
              <strong>Duración aproximada:</strong> 3 a 5 minutos. Puedes usar las teclas <strong>1–4</strong> (y <strong>1–5</strong> en las dos preguntas finales) para responder más rápido.
            </div>

            <button
              type="button"
              className="t360-btn-primary t360-btn-full"
              onClick={() => navigate('/eneagrama-test')}
            >
              Comenzar test <ArrowRight size={18} />
            </button>
          </div>
        </div>

        <div className="t360-back-home-wrap">
          <button
            type="button"
            className="t360-back-home-btn"
            onClick={() => navigate('/')}
          >
            <ChevronLeft size={15} /> Volver al inicio
          </button>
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

export default Home;
