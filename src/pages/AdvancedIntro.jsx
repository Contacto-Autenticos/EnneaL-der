import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  ChevronLeft,
  Clock,
  ShieldCheck,
  Compass,
  User,
  Mail,
  Calendar,
  Building2,
  Key,
  AlertCircle,
  Loader2,
  MessageCircle,
} from 'lucide-react';
import { supabase } from '../supabaseClient';
import './Test360Espejo.css';
import './EneagramaUnified.css';

const DAYS = Array.from({ length: 31 }, (_, i) => String(i + 1).padStart(2, '0'));
const MONTHS = [
  { value: '01', label: 'Enero' },
  { value: '02', label: 'Febrero' },
  { value: '03', label: 'Marzo' },
  { value: '04', label: 'Abril' },
  { value: '05', label: 'Mayo' },
  { value: '06', label: 'Junio' },
  { value: '07', label: 'Julio' },
  { value: '08', label: 'Agosto' },
  { value: '09', label: 'Septiembre' },
  { value: '10', label: 'Octubre' },
  { value: '11', label: 'Noviembre' },
  { value: '12', label: 'Diciembre' },
];
const CURRENT_YEAR = new Date().getFullYear();
const YEARS = Array.from({ length: 95 }, (_, i) => String(CURRENT_YEAR - 14 - i));

const AdvancedIntro = ({
  onRegister,
  user: existingUser,
  targetRoute = '/advanced-test',
  showOrganization = false,
  requireAccessCode = false,
  initialEnneatype,
}) => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [stage, setStage] = useState('privacidad');
  const [acceptedPrivacy, setAcceptedPrivacy] = useState(false);

  const [name, setName] = useState(existingUser?.name || '');
  const [email, setEmail] = useState(existingUser?.email || '');
  const [day, setDay] = useState('');
  const [month, setMonth] = useState('');
  const [year, setYear] = useState('');
  const [organization, setOrganization] = useState('');
  const [accessCode, setAccessCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState('');
  const [codeError, setCodeError] = useState(null);

  const emailRef = useRef(null);

  useEffect(() => {
    const prevTitle = document.title;
    document.title = showOrganization
      ? 'Eneagrama Empresas | Auténticos'
      : 'Análisis Avanzado de Eneagrama | Auténticos';
    return () => {
      document.title = prevTitle;
    };
  }, [showOrganization]);

  useEffect(() => {
    const codeFromUrl = searchParams.get('code');
    if (codeFromUrl) {
      setAccessCode(codeFromUrl.toUpperCase());
    }

    try {
      const qEmail = searchParams.get('email');
      const qName = searchParams.get('name') || searchParams.get('full_name');
      const qBirthDate = searchParams.get('birth_date') || searchParams.get('birthDate');

      let preName = qName || existingUser?.name || '';
      let preEmail = qEmail || existingUser?.email || '';
      let preBirthDate = qBirthDate || existingUser?.birth_date || '';

      if (!preName || !preEmail || !preBirthDate) {
        const savedStr =
          localStorage.getItem('tempAutodiagUser') ||
          localStorage.getItem('autenticos_user_data');
        if (savedStr) {
          const parsed = JSON.parse(savedStr);
          if (!preName) preName = parsed.full_name || parsed.name || '';
          if (!preEmail) preEmail = parsed.email || '';
          if (!preBirthDate) preBirthDate = parsed.birth_date || '';
        }
      }

      if (preName) setName(preName);
      if (preEmail) setEmail(preEmail);
      if (preBirthDate) {
        const [y, m, d] = String(preBirthDate).split('-');
        if (y) setYear(String(parseInt(y, 10)));
        if (m) setMonth(String(parseInt(m, 10)).padStart(2, '0'));
        if (d) setDay(String(parseInt(d, 10)).padStart(2, '0'));
      }
    } catch (e) {
      console.warn('Error precargando datos en AdvancedIntro:', e);
    }
  }, [existingUser, searchParams]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading) return;
    setFormError('');
    setCodeError(null);

    const cleanName = name.trim();
    const normalizedEmail = email.trim().toLowerCase();

    if (!cleanName) {
      setFormError('Por favor ingresa tu nombre y apellido.');
      return;
    }
    if (!normalizedEmail || !normalizedEmail.includes('@') || !normalizedEmail.includes('.')) {
      setFormError('Por favor ingresa un correo electrónico válido.');
      return;
    }
    if (requireAccessCode && !accessCode.trim()) {
      setCodeError({ type: 'invalid', message: 'Por favor, ingresa un código de acceso.' });
      return;
    }

    setLoading(true);

    if (requireAccessCode || accessCode.trim()) {
      try {
        const cleanCode = accessCode.trim().toUpperCase();
        const { data: redeemData, error: redeemError } = await supabase.rpc('redeem_access_code', {
          p_code: cleanCode,
          p_email: normalizedEmail,
          p_program: 'Genuinos',
        });

        if (redeemError) {
          console.error('Error redeeming access code:', redeemError);
          setCodeError({ type: 'invalid', message: 'Error procesando el código. Intenta nuevamente.' });
          setLoading(false);
          return;
        }

        if (!redeemData?.ok) {
          setCodeError({
            type: redeemData?.error_type === 'used' ? 'used' : 'invalid',
            message:
              redeemData?.error_type === 'used'
                ? 'Este código de acceso ya fue utilizado. Puedes adquirir un nuevo acceso aquí.'
                : redeemData?.message || 'El código de acceso ingresado no existe o es inválido.',
          });
          setLoading(false);
          return;
        }
      } catch (err) {
        console.error('Code validation error:', err);
        setCodeError({ type: 'invalid', message: 'Ocurrió un error al validar el código.' });
        setLoading(false);
        return;
      }
    }

    const formattedDate = day && month && year ? `${year}-${month}-${day}` : null;

    const userData = {
      name: cleanName,
      email: normalizedEmail,
      birth_date: formattedDate,
      id: existingUser?.id || Date.now().toString(),
      organization: showOrganization ? organization : null,
      access_code: accessCode.trim() ? accessCode.trim().toUpperCase() : null,
    };

    const partnerSource = localStorage.getItem('partner_source');

    try {
      const { error } = await supabase.from('user_leads').insert([
        {
          full_name: cleanName,
          email: normalizedEmail,
          birth_date: formattedDate,
          source: partnerSource ? `alianza_${partnerSource}` : 'advanced_analysis',
          organization: showOrganization ? organization : null,
          enneatype: initialEnneatype,
        },
      ]);
      if (error) console.error('Error storing lead:', error);
    } catch (err) {
      console.error('Submission error:', err);
    } finally {
      onRegister(userData);
      setLoading(false);
      navigate(targetRoute);
    }
  };

  const currentStep = stage === 'privacidad' ? 1 : 2;
  const isFullTest = showOrganization || targetRoute.includes('full');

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
                s.num === currentStep ? 'is-active' : s.num < currentStep ? 'is-done' : ''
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
                src="/test-eneagrama/eneagrama_gold.png"
                alt="Símbolo del Eneagrama"
                className="t360-aside-faro en-aside-emblem"
              />
              <div className="t360-brand-lockup">
                <span className="t360-aside-eyebrow">
                  {showOrganization ? 'ENEAGRAMA EMPRESAS' : 'ANÁLISIS AVANZADO'}
                </span>
                <h2 className="t360-aside-title en-aside-title">ENEAGRAMA</h2>
                <span className="t360-brand-rule" aria-hidden="true" />
                <p className="t360-aside-subtitle en-aside-subtitle">
                  {isFullTest ? '9 ENEATIPOS · 135 PREGUNTAS' : 'TOP 3 · 45 PREGUNTAS'}
                </p>
              </div>
              <p className="t360-aside-desc">
                Personaliza tu informe profundo con motivaciones, crecimiento, liderazgo y PDF ejecutivo.
              </p>
            </div>

            <div className="t360-aside-pillars">
              <div className="t360-pillar-item">
                <span className="t360-pillar-icon"><Clock size={17} /></span>
                <div className="t360-pillar-copy">
                  <strong>Progreso guardado</strong>
                  <span>Retoma si recargas la página</span>
                </div>
              </div>
              <div className="t360-pillar-item">
                <span className="t360-pillar-icon"><ShieldCheck size={17} /></span>
                <div className="t360-pillar-copy">
                  <strong>Datos protegidos</strong>
                  <span>Uso confidencial según Ley 1581</span>
                </div>
              </div>
              <div className="t360-pillar-item">
                <span className="t360-pillar-icon"><Compass size={17} /></span>
                <div className="t360-pillar-copy">
                  <strong>Informe + PDF</strong>
                  <span>Video de tu eneatipo y reporte A4</span>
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
                    <strong>Auténticos (DO IT COLOMBIA SAS, NIT 901160468-7)</strong> usará tus datos y tus respuestas para calcular tu eneatipo dominante, generar tu informe ejecutivo en PDF y enviarte una copia a tu correo electrónico.
                  </p>
                  <p>
                    Este ejercicio es un instrumento de autoconocimiento y desarrollo de liderazgo; no reemplaza acompañamiento médico ni psicológico. No compartimos tu información con terceros no autorizados.
                  </p>
                  <p>
                    Puedes conocer, actualizar, rectificar o suprimir tus datos escribiendo a{' '}
                    <a href="mailto:contacto@autenticos.co">contacto@autenticos.co</a>.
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
                  onClick={() => {
                    setStage('datos');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                >
                  Continuar
                </button>
              </>
            ) : (
              <>
                <h1 className="t360-title">
                  Personalicemos tu <span className="t360-title-gold">informe</span>
                </h1>

                <div className="t360-welcome-copy">
                  <p>
                    Solo necesitamos tus datos básicos antes de comenzar el análisis profundo.
                  </p>
                </div>

                {formError && (
                  <div className="t360-alert-error" role="alert">
                    <AlertCircle size={16} />
                    <span>{formError}</span>
                  </div>
                )}

                <form onSubmit={handleSubmit} className="t360-form" noValidate>
                  <div className="t360-float-field">
                    <span className="t360-float-icon"><User size={18} /></span>
                    <input
                      id="adv-name"
                      type="text"
                      className="t360-float-input"
                      placeholder=" "
                      autoComplete="name"
                      enterKeyHint="next"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          emailRef.current?.focus();
                        }
                      }}
                      required
                    />
                    <label htmlFor="adv-name" className="t360-float-label">Nombre y apellido *</label>
                  </div>

                  <div className="t360-float-field">
                    <span className="t360-float-icon"><Mail size={18} /></span>
                    <input
                      ref={emailRef}
                      id="adv-email"
                      type="email"
                      inputMode="email"
                      className="t360-float-input"
                      placeholder=" "
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                    />
                    <label htmlFor="adv-email" className="t360-float-label">Correo electrónico *</label>
                  </div>

                  <div className="en-birth-group">
                    <span className="en-birth-label">
                      <Calendar size={14} /> Fecha de nacimiento (opcional)
                    </span>
                    <div className="en-birth-grid">
                      <select
                        className="en-birth-select"
                        aria-label="Día de nacimiento"
                        value={day}
                        onChange={(e) => setDay(e.target.value)}
                      >
                        <option value="">Día</option>
                        {DAYS.map((d) => (
                          <option key={d} value={d}>{d}</option>
                        ))}
                      </select>
                      <select
                        className="en-birth-select"
                        aria-label="Mes de nacimiento"
                        value={month}
                        onChange={(e) => setMonth(e.target.value)}
                      >
                        <option value="">Mes</option>
                        {MONTHS.map((m) => (
                          <option key={m.value} value={m.value}>{m.label}</option>
                        ))}
                      </select>
                      <select
                        className="en-birth-select"
                        aria-label="Año de nacimiento"
                        value={year}
                        onChange={(e) => setYear(e.target.value)}
                      >
                        <option value="">Año</option>
                        {YEARS.map((y) => (
                          <option key={y} value={y}>{y}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {showOrganization && (
                    <div className="en-adv-code-box">
                      <div className="t360-float-field" style={{ background: '#fff' }}>
                        <span className="t360-float-icon"><Building2 size={18} /></span>
                        <input
                          id="adv-org"
                          type="text"
                          className="t360-float-input"
                          placeholder=" "
                          value={organization === 'NO_CODE' ? '' : organization}
                          disabled={organization === 'NO_CODE'}
                          onChange={(e) => setOrganization(e.target.value)}
                        />
                        <label htmlFor="adv-org" className="t360-float-label">
                          Código organización (opcional)
                        </label>
                      </div>
                      <label className="en-adv-no-code">
                        <input
                          type="checkbox"
                          checked={organization === 'NO_CODE'}
                          onChange={(e) => setOrganization(e.target.checked ? 'NO_CODE' : '')}
                        />
                        <span>No tengo código de organización</span>
                      </label>
                    </div>
                  )}

                  {requireAccessCode && (
                    <div className={`en-adv-code-box ${codeError ? 'is-error' : ''}`}>
                      <div className="t360-float-field" style={{ background: '#fff' }}>
                        <span className="t360-float-icon"><Key size={18} /></span>
                        <input
                          id="adv-access-code"
                          type="text"
                          className="t360-float-input"
                          placeholder=" "
                          style={{ textTransform: 'uppercase' }}
                          value={accessCode}
                          onChange={(e) => {
                            setAccessCode(e.target.value.toUpperCase());
                            if (codeError) setCodeError(null);
                          }}
                          required
                        />
                        <label htmlFor="adv-access-code" className="t360-float-label">
                          Código de acceso *
                        </label>
                      </div>

                      {codeError && (
                        <>
                          <div className="t360-alert-error" role="alert" style={{ marginBottom: 0 }}>
                            <AlertCircle size={16} />
                            <span>{codeError.message}</span>
                          </div>
                          <div className="en-adv-error-actions">
                            {codeError.type === 'used' && (
                              <button
                                type="button"
                                className="en-adv-btn-buy"
                                onClick={() => navigate('/eneagrama-payment')}
                              >
                                Adquirir nuevo acceso
                              </button>
                            )}
                            <a
                              href="https://wa.me/573164287586?text=Hola,%20tengo%20un%20problema%20con%20mi%20c%C3%B3digo%20de%20acceso%20en%20la%20plataforma%20y%20necesito%20ayuda."
                              target="_blank"
                              rel="noopener noreferrer"
                              className="en-adv-btn-wa"
                            >
                              <MessageCircle size={15} /> Contactar soporte
                            </a>
                          </div>
                        </>
                      )}
                    </div>
                  )}

                  <div className="t360-form-actions">
                    <button
                      type="button"
                      className="t360-btn-secondary"
                      onClick={() => setStage('privacidad')}
                    >
                      <ChevronLeft size={16} /> Volver
                    </button>
                    <button
                      type="submit"
                      className="t360-btn-primary"
                      disabled={loading}
                    >
                      {loading ? (
                        <>
                          <Loader2 size={17} className="t360-spin" /> Procesando...
                        </>
                      ) : (
                        <>
                          Continuar con mi análisis <ArrowRight size={17} />
                        </>
                      )}
                    </button>
                  </div>
                </form>
              </>
            )}
          </div>
        </div>

        {stage === 'privacidad' && (
          <div className="t360-back-home-wrap">
            <button
              type="button"
              className="t360-back-home-btn"
              onClick={() => navigate('/')}
            >
              <ChevronLeft size={15} /> Volver al inicio
            </button>
          </div>
        )}
      </main>

      <footer className="t360-micro-footer">
        © {new Date().getFullYear()} Auténticos ·{' '}
        <a href="/politica-privacidad" style={{ color: 'inherit', textDecoration: 'underline' }}>Privacidad</a> ·{' '}
        <a href="/terminos-y-condiciones" style={{ color: 'inherit', textDecoration: 'underline' }}>Términos</a>
      </footer>
    </div>
  );
};

export default AdvancedIntro;
