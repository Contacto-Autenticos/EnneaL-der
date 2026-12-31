import React from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Send,
  Check,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  Save,
  RotateCcw,
  Loader2,
} from 'lucide-react';
import '../pages/Test360Espejo.css';
import '../pages/BusinessScan.css';
import '../pages/FinanzasUnified.css';

const FinanzasShell = ({
  levelTag = 'FINANZAS',
  title,
  steps = [],
  step = 0,
  maxStepReached = 1,
  onSelectStep,
  hasDraft = false,
  onResetDraft,
  errorMsg = '',
  loading = false,
  isWelcome = false,
  isSuccess = false,
  acceptedPrivacy = false,
  onTogglePrivacy,
  onStart,
  onBackToLevels,
  welcomeContent,
  successContent,
  onPrev,
  onNext,
  onSubmit,
  submitLabel = 'Enviar evaluación',
  compactNav = false,
  children,
}) => {
  const stepCount = steps.length;
  const activeStepMeta = steps[Math.max(0, Math.min(step - 1, stepCount - 1))] || {};
  const progressPct = isWelcome ? 0 : isSuccess ? 100 : Math.round((step / stepCount) * 100);

  if (isSuccess) {
    return (
      <div className="t360-shell">
        <div className="t360-topbar bs-topbar">
          <img src="/marca/logo-azul.png" alt="Auténticos" className="t360-topbar-logo" />
          <span className="bs-topbar-meta">{levelTag} · Completado</span>
        </div>

        <main className="t360-main bs-main">
          <div className="bs-success-wrap fn-success-wide bs-animate">
            <div className="bs-success-card">
              <span className="bs-success-icon" aria-hidden="true">
                <CheckCircle2 size={34} />
              </span>
              {successContent}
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
  }

  return (
    <div className="t360-shell">
      <div className="t360-topbar bs-topbar">
        <img src="/marca/logo-azul.png" alt="Auténticos" className="t360-topbar-logo" />
        <span className="bs-topbar-meta">
          {isWelcome ? (
            'Bienvenida'
          ) : (
            <>
              Paso <strong>{step} de {stepCount}</strong>
            </>
          )}
        </span>
      </div>

      <main className="t360-main t360-main-wide bs-main">
        <div className="t360-split-card bs-split-card">
          <aside className="t360-split-aside bs-aside">
            <div className="bs-aside-inner">
              <div className="bs-brand-row">
                <img src="/marca/logo-moneda.png" alt="Auténticos" className="bs-aside-coin" />
                <div>
                  <span className="bs-aside-eyebrow">{levelTag}</span>
                  <h2 className="bs-aside-heading">{title}</h2>
                </div>
              </div>

              <div className="bs-progress-box">
                <div className="bs-progress-top">
                  <span>Progreso</span>
                  <strong>{progressPct}%</strong>
                </div>
                <div className="bs-progress-track">
                  <div className="bs-progress-fill" style={{ width: `${progressPct}%` }} />
                </div>
              </div>

              {!isWelcome && (
                <div className="bs-mobile-progress">
                  <span>Bloque {step}: {activeStepMeta.short}</span>
                  <strong>{step}/{stepCount}</strong>
                </div>
              )}

              <nav
                className={`bs-steps-nav ${compactNav ? 'fn-steps-compact' : ''}`}
                aria-label="Bloques del diagnóstico"
              >
                {steps.map((s) => {
                  const isActive = !isWelcome && s.id === step;
                  const isDone = !isWelcome && (s.id < step || (s.id <= maxStepReached && s.id !== step));
                  const canClick = !isWelcome && s.id <= maxStepReached && s.id !== step && Boolean(onSelectStep);
                  return (
                    <button
                      key={s.id}
                      type="button"
                      className={`bs-step-item ${isActive ? 'is-active' : ''} ${isDone ? 'is-done' : ''} ${canClick ? 'is-clickable' : ''}`}
                      disabled={!canClick}
                      onClick={() => canClick && onSelectStep(s.id)}
                    >
                      <span className="bs-step-dot">
                        {!isWelcome && s.id < step ? <Check size={12} strokeWidth={3} /> : s.id}
                      </span>
                      <span>{s.short}</span>
                    </button>
                  );
                })}
              </nav>

              <div className="bs-aside-note">
                <ShieldCheck size={15} />
                <span>Tus respuestas se guardan automáticamente como borrador en este navegador.</span>
              </div>
            </div>
          </aside>

          <div className="t360-split-content bs-content fn-scope">
            {hasDraft && !isWelcome && (
              <div className="bs-draft-bar">
                <span>
                  <Save size={14} /> Borrador restaurado automáticamente.
                </span>
                <button type="button" className="bs-draft-reset" onClick={onResetDraft}>
                  <RotateCcw size={12} /> Reiniciar
                </button>
              </div>
            )}

            {isWelcome ? (
              <div className="bs-animate">
                <span className="bs-step-eyebrow">{levelTag} · Diagnóstico financiero</span>
                <h1 className="bs-step-title">{title}</h1>

                {welcomeContent}

                <div className="bs-privacy-box" style={{ marginBottom: 20 }}>
                  <label className="t360-checkbox-row">
                    <input
                      type="checkbox"
                      checked={acceptedPrivacy}
                      onChange={(e) => onTogglePrivacy?.(e.target.checked)}
                    />
                    <span>
                      Autorizo a <strong>Auténticos (DO IT COLOMBIA SAS)</strong> a tratar estos datos según la Ley 1581 de 2012 para generar mi diagnóstico financiero.{' '}
                      <a href="/politica-privacidad" target="_blank" rel="noopener noreferrer">
                        Ver política de privacidad
                      </a>.
                    </span>
                  </label>
                </div>

                {errorMsg && (
                  <div className="t360-alert-error" role="alert" style={{ marginBottom: 16 }}>
                    <AlertCircle size={16} />
                    <span>{errorMsg}</span>
                  </div>
                )}

                <div className="bs-nav-row">
                  <button type="button" className="t360-btn-secondary" onClick={onBackToLevels}>
                    <ChevronLeft size={16} /> Volver a niveles
                  </button>
                  <button
                    type="button"
                    className="t360-btn-primary bs-btn-next"
                    onClick={onStart}
                  >
                    Comenzar evaluación <ChevronRight size={17} />
                  </button>
                </div>
              </div>
            ) : (
              <>
                <span className="bs-step-eyebrow">Bloque {step} de {stepCount}</span>
                <h1 className="bs-step-title">{activeStepMeta.title || activeStepMeta.short}</h1>

                {errorMsg && (
                  <div className="t360-alert-error" role="alert" style={{ marginBottom: 18 }}>
                    <AlertCircle size={16} />
                    <span>{errorMsg}</span>
                  </div>
                )}

                <form
                  className="bs-form"
                  onSubmit={step === stepCount ? onSubmit : (e) => { e.preventDefault(); onNext?.(); }}
                  noValidate
                >
                  {children}

                  <div className="bs-nav-row">
                    <button
                      key={`prev-${step}`}
                      type="button"
                      className="t360-btn-secondary"
                      onClick={onPrev}
                    >
                      <ChevronLeft size={16} /> {step > 1 ? 'Anterior' : 'Volver'}
                    </button>

                    {step < stepCount ? (
                      <button
                        key={`next-${step}`}
                        type="button"
                        className="t360-btn-primary bs-btn-next"
                        onClick={onNext}
                      >
                        Siguiente <ChevronRight size={17} />
                      </button>
                    ) : (
                      <button
                        key="submit-final"
                        type="submit"
                        className="t360-btn-primary bs-btn-next"
                        disabled={loading}
                      >
                        {loading ? (
                          <>
                            <Loader2 size={16} className="t360-spin" /> Enviando...
                          </>
                        ) : (
                          <>
                            {submitLabel} <Send size={16} />
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </form>
              </>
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

export default FinanzasShell;
