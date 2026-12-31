import React, { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Layers, ShieldCheck, Save } from 'lucide-react';
import './Test360Espejo.css';
import './BusinessScan.css';
import './FinanzasUnified.css';

const PRIVACY_SESSION_KEY = 'finanzas_privacy_ok';

const LEVELS = [
  {
    num: 1,
    title: 'Nivel 1 · Punto de partida',
    desc: 'Cómo vives hoy tus finanzas, tus preocupaciones y prioridades.',
    meta: '6 bloques · ~6 min',
    to: '/diagnostico-financiero/nivel-1',
    draftKey: 'finanzasDraft_n1_v1',
  },
  {
    num: 2,
    title: 'Nivel 2 · Mapa financiero',
    desc: 'Ingresos, gastos, deudas, liquidez, activos y flujo mensual.',
    meta: '7 bloques · ~10 min',
    to: '/diagnostico-financiero/nivel-2',
    draftKey: 'finanzasDraft_n2_v1',
  },
  {
    num: 3,
    title: 'Nivel 3 · Diagnóstico profundo',
    desc: 'Patrimonio, inversiones, protección, jubilación y relación con el dinero.',
    meta: '13 bloques · ~15 min',
    to: '/diagnostico-financiero/nivel-3',
    draftKey: 'finanzasDraft_n3_v1',
  },
];

const FinanzasHome = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const [stage, setStage] = useState(() =>
    location.state?.skipConsent === true ? 'niveles' : 'privacidad'
  );
  const [acceptedPrivacy, setAcceptedPrivacy] = useState(() => {
    if (location.state?.skipConsent === true) return true;
    try {
      return sessionStorage.getItem(PRIVACY_SESSION_KEY) === 'true';
    } catch {
      return false;
    }
  });
  const [drafts] = useState(() => {
    const found = {};
    LEVELS.forEach((lvl) => {
      try {
        if (localStorage.getItem(lvl.draftKey)) found[lvl.num] = true;
      } catch {
        // ignorar
      }
    });
    return found;
  });

  useEffect(() => {
    const prev = document.title;
    document.title = 'Diagnóstico Financiero | Auténticos';
    return () => {
      document.title = prev;
    };
  }, []);

  const handleAcceptPrivacy = () => {
    if (!acceptedPrivacy) return;
    try {
      sessionStorage.setItem(PRIVACY_SESSION_KEY, 'true');
    } catch {
      // ignorar
    }
    setStage('niveles');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const currentStepNum = stage === 'privacidad' ? 1 : 2;

  return (
    <div className="t360-shell">
      <div className="t360-topbar">
        <img src="/marca/logo-azul.png" alt="Auténticos" className="t360-topbar-logo" />
        <div className="t360-stepper t360-stepper-top" aria-label="Pasos del diagnóstico financiero">
          {[
            { num: 1, label: 'Privacidad' },
            { num: 2, label: 'Nivel' },
            { num: 3, label: 'Evaluación' },
            { num: 4, label: 'Envío' },
          ].map((s) => (
            <span
              key={s.num}
              className={`t360-step-pill ${
                currentStepNum === s.num ? 'is-active' : currentStepNum > s.num ? 'is-done' : ''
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
                src="/marca/logo-moneda.png"
                alt="Diagnóstico Financiero"
                className="t360-aside-faro fn-intro-emblem"
              />
              <div className="t360-brand-lockup">
                <span className="t360-aside-eyebrow">DIAGNÓSTICO</span>
                <h2 className="t360-aside-title fn-intro-title">FINANCIERO</h2>
                <span className="t360-brand-rule" aria-hidden="true" />
                <p className="t360-aside-subtitle fn-intro-subtitle">
                  3 NIVELES · CLARIDAD Y ORDEN
                </p>
              </div>
              <p className="t360-aside-desc">
                Tres evaluaciones progresivas para entender tu punto de partida, ordenar tus números y tomar decisiones con calma.
              </p>
            </div>

            <div className="t360-aside-pillars">
              <div className="t360-pillar-item">
                <span className="t360-pillar-icon"><Layers size={17} /></span>
                <div className="t360-pillar-copy">
                  <strong>3 niveles progresivos</strong>
                  <span>Avanza a tu ritmo o elige uno</span>
                </div>
              </div>
              <div className="t360-pillar-item">
                <span className="t360-pillar-icon"><Save size={17} /></span>
                <div className="t360-pillar-copy">
                  <strong>Borrador automático</strong>
                  <span>Tu progreso se guarda al instante</span>
                </div>
              </div>
              <div className="t360-pillar-item">
                <span className="t360-pillar-icon"><ShieldCheck size={17} /></span>
                <div className="t360-pillar-copy">
                  <strong>Información privada</strong>
                  <span>Confidencialidad según Ley 1581</span>
                </div>
              </div>
            </div>
          </aside>

          <div className="t360-split-content">
            {stage === 'privacidad' ? (
              <>
                <h1 className="t360-title">
                  Consentimiento y <span className="t360-title-gold">privacidad</span>
                </h1>

                <div className="t360-consent-text">
                  <p>
                    <strong>Auténticos (DO IT COLOMBIA SAS, NIT 901160468-7)</strong> usará tus datos y tus respuestas exclusivamente para generar tu diagnóstico financiero y recomendaciones personalizadas para tu proceso de acompañamiento.
                  </p>
                  <p>
                    No compartimos tu información con terceros no autorizados. Los valores que compartas pueden ser aproximados y se manejan bajo estricta confidencialidad conforme a la Ley 1581 de 2012.
                  </p>
                  <p>
                    Puedes conocer, actualizar, rectificar o suprimir tus datos y revocar esta autorización escribiendo a{' '}
                    <a href="mailto:contacto@autenticos.co">contacto@autenticos.co</a>. Consulta nuestra{' '}
                    <a href="/politica-privacidad" target="_blank" rel="noopener noreferrer">política de privacidad</a>.
                  </p>
                </div>

                <label className="t360-checkbox-row">
                  <input
                    type="checkbox"
                    checked={acceptedPrivacy}
                    onChange={(e) => setAcceptedPrivacy(e.target.checked)}
                  />
                  <span>Autorizo el tratamiento de mis datos en los términos descritos.</span>
                </label>

                <button
                  type="button"
                  className="t360-btn-primary t360-btn-full"
                  disabled={!acceptedPrivacy}
                  onClick={handleAcceptPrivacy}
                >
                  Continuar
                </button>
              </>
            ) : (
              <>
                <span className="bs-step-eyebrow">Selecciona tu nivel</span>
                <h1 className="bs-step-title">¿Por dónde quieres empezar?</h1>
                <p className="bs-step-desc" style={{ marginBottom: 18 }}>
                  Elige el nivel que te indicó tu asesor o avanza en orden del 1 al 3. Puedes pausar y retomar en el mismo navegador.
                </p>

                <div className="fn-home-levels">
                  {LEVELS.map((lvl) => (
                    <button
                      key={lvl.num}
                      type="button"
                      className="fn-level-card"
                      onClick={() => navigate(lvl.to)}
                    >
                      <span className="fn-level-badge">{lvl.num}</span>
                      <div className="fn-level-body">
                        <div className="fn-level-top">
                          <span className="fn-level-title">{lvl.title}</span>
                          {drafts[lvl.num] && (
                            <span className="fn-level-draft-pill">En progreso</span>
                          )}
                        </div>
                        <span className="fn-level-desc">{lvl.desc}</span>
                        <span className="fn-level-meta">{lvl.meta}</span>
                      </div>
                      <ChevronRight size={18} className="fn-level-arrow" aria-hidden="true" />
                    </button>
                  ))}
                </div>
              </>
            )}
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

export default FinanzasHome;
