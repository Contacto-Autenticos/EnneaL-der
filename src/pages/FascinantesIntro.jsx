import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Clock, ShieldCheck, Compass } from 'lucide-react';
import './Test360Espejo.css';
import './DominiosUnified.css';

const FascinantesIntro = () => {
  const navigate = useNavigate();

  useEffect(() => {
    document.title = 'Instrucciones · 6 Dominios | Auténticos';
    const isLocalDemo =
      import.meta.env.DEV &&
      new URLSearchParams(window.location.search).get('demo') === '1';
    if (isLocalDemo) return;
    const isPaid = localStorage.getItem('autodiagPaid') === 'true';
    const hasUser = localStorage.getItem('tempAutodiagUser');
    if (!isPaid || !hasUser) {
      navigate('/dominios');
    }
  }, [navigate]);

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
        <div className="t360-split-card">
          <aside className="t360-split-aside">
            <div className="t360-aside-top">
              <img
                src="/Moneda_test_6_dominios/Autodiagnostico_6_dominios.webp"
                alt="Autodiagnóstico 6 Dominios"
                className="t360-aside-faro dom-aside-coin"
              />
              <div className="t360-brand-lockup">
                <span className="t360-aside-eyebrow">TEST DE</span>
                <h2 className="t360-aside-title dom-aside-title">6 DOMINIOS</h2>
                <span className="t360-brand-rule" aria-hidden="true" />
                <p className="t360-aside-subtitle dom-aside-subtitle">
                  6 ÁREAS · 84 PREGUNTAS
                </p>
              </div>
              <p className="t360-aside-desc">
                Basado en la metodología Master Live Training (MLT). Un espejo práctico de tu equilibrio vital.
              </p>
            </div>

            <div className="t360-aside-pillars">
              <div className="t360-pillar-item">
                <span className="t360-pillar-icon"><Clock size={17} /></span>
                <div className="t360-pillar-copy">
                  <strong>A tu ritmo</strong>
                  <span>Avanza con pausas breves entre dominios</span>
                </div>
              </div>
              <div className="t360-pillar-item">
                <span className="t360-pillar-icon"><ShieldCheck size={17} /></span>
                <div className="t360-pillar-copy">
                  <strong>Últimos 90 días</strong>
                  <span>Sin respuestas buenas ni malas</span>
                </div>
              </div>
              <div className="t360-pillar-item">
                <span className="t360-pillar-icon"><Compass size={17} /></span>
                <div className="t360-pillar-copy">
                  <strong>Reporte + PDF</strong>
                  <span>Análisis detallado por cada dominio</span>
                </div>
              </div>
            </div>
          </aside>

          <div className="t360-split-content">
            <h1 className="t360-title">
              Antes de <span className="t360-title-gold">comenzar</span>
            </h1>

            <div className="t360-consent-text">
              <p>
                Esto no es un examen: es un espacio para observar cómo están hoy las seis áreas fundamentales de tu vida.
              </p>
              <p>
                Responde desde lo que ha sido real en tus <strong>últimos 90 días</strong>, no desde tu mejor versión ni desde lo que te gustaría que fuera.
              </p>
              <p>
                Elige un número del <strong>1 al 5</strong> en cada afirmación según tu experiencia habitual. Tómate el tiempo que necesites; incluimos pausas breves al cambiar de dominio y tu progreso se guarda solo.
              </p>
            </div>

            <div className="t360-how-to-box" style={{ marginBottom: 20 }}>
              <strong>Duración sugerida:</strong> entre 15 y 25 minutos en un lugar tranquilo. Puedes usar las teclas <strong>1–5</strong> para responder más rápido.
            </div>

            <button
              type="button"
              className="t360-btn-primary t360-btn-full"
              onClick={() => navigate('/dominios-test')}
            >
              Comenzar test <ArrowRight size={18} />
            </button>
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

export default FascinantesIntro;
