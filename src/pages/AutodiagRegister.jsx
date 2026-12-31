import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  ChevronLeft,
  Clock,
  Compass,
  ShieldCheck,
  User,
  Mail,
  Phone,
  Calendar,
  Key,
  AlertCircle,
  Loader2,
  RotateCcw,
  ChevronRight,
} from 'lucide-react';
import { supabase } from '../supabaseClient';
import { DOMINIOS_FREE_ACCESS } from '../config/dominiosConfig';
import './Test360Espejo.css';
import './DominiosUnified.css';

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
const TOTAL_QUESTIONS = 84;

const readInitialUser = () => {
  let nombre = '';
  let apellido = '';
  let email = '';
  let phone = '';
  let day = '';
  let month = '';
  let year = '';

  const applyName = (raw) => {
    if (!raw) return;
    const parts = String(raw).trim().split(/\s+/);
    if (!nombre && parts[0]) nombre = parts[0];
    if (!apellido && parts.length > 1) apellido = parts.slice(1).join(' ');
  };

  const applyBirth = (raw) => {
    if (!raw) return;
    const [y, m, d] = String(raw).split('-');
    if (!year && y) year = y;
    if (!month && m) month = m.padStart(2, '0');
    if (!day && d) day = d.padStart(2, '0');
  };

  try {
    const params = new URLSearchParams(window.location.search);
    applyName(params.get('name') || params.get('full_name'));
    if (params.get('email')) email = params.get('email');
    if (params.get('phone')) phone = params.get('phone');
    applyBirth(params.get('birth_date') || params.get('birthDate'));
  } catch {
    // ignorar
  }

  try {
    const savedStr =
      localStorage.getItem('tempAutodiagUser') ||
      localStorage.getItem('autenticos_user_data') ||
      localStorage.getItem('liderazgo_user_data') ||
      localStorage.getItem('temperamento_user_data');
    if (savedStr) {
      const parsed = JSON.parse(savedStr);
      applyName(parsed.full_name || parsed.name);
      if (!email && parsed.email) email = parsed.email;
      if (!phone && parsed.phone) phone = parsed.phone;
      applyBirth(parsed.birth_date);
    }
  } catch {
    // ignorar
  }

  return { nombre, apellido, email, phone, day, month, year };
};

const readResumeInfo = () => {
  try {
    const isPaid = localStorage.getItem('autodiagPaid') === 'true';
    const hasUser = localStorage.getItem('tempAutodiagUser');
    const saved = localStorage.getItem('fascinantesProgress');
    if (isPaid && hasUser && saved) {
      const { index, answers } = JSON.parse(saved);
      const count = answers ? Object.keys(answers).length : 0;
      if (index > 0 && count > 0) {
        return { hasResume: true, count };
      }
    }
  } catch {
    // ignorar
  }
  return { hasResume: false, count: 0 };
};

const AutodiagRegister = () => {
  const navigate = useNavigate();
  const [initialUser] = useState(readInitialUser);
  const [resumeInfo, setResumeInfo] = useState(readResumeInfo);

  // Fases: 'privacidad' (Paso 1) | 'datos' (Paso 2)
  const [stage, setStage] = useState('privacidad');
  const [acceptedPrivacy, setAcceptedPrivacy] = useState(false);

  const [nombre, setNombre] = useState(initialUser.nombre);
  const [apellido, setApellido] = useState(initialUser.apellido);
  const [email, setEmail] = useState(initialUser.email);
  const [phone, setPhone] = useState(initialUser.phone);
  const [day, setDay] = useState(initialUser.day);
  const [month, setMonth] = useState(initialUser.month);
  const [year, setYear] = useState(initialUser.year);

  // Código de acceso (solo visible cuando !DOMINIOS_FREE_ACCESS)
  const [showAccessCode, setShowAccessCode] = useState(false);
  const [accessCode, setAccessCode] = useState('');
  const [codeError, setCodeError] = useState('');

  const [formError, setFormError] = useState('');
  const [isValidating, setIsValidating] = useState(false);

  const nombreRef = useRef(null);
  const apellidoRef = useRef(null);
  const emailRef = useRef(null);
  const phoneRef = useRef(null);

  const focusField = (ref) => {
    if (ref?.current) ref.current.focus();
  };

  const handleFieldKeyDown = (e, nextRef, prevRef = null) => {
    if ((e.key === 'Enter' || e.key === 'ArrowDown') && nextRef) {
      e.preventDefault();
      focusField(nextRef);
    } else if (e.key === 'ArrowUp' && prevRef) {
      e.preventDefault();
      focusField(prevRef);
    }
  };

  useEffect(() => {
    const prevTitle = document.title;
    document.title = 'Autodiagnóstico 6 Dominios | Auténticos';
    return () => {
      document.title = prevTitle;
    };
  }, []);

  const handleResumeTest = () => {
    navigate('/dominios-test');
  };

  const handleRestartFromBanner = () => {
    localStorage.removeItem('fascinantesProgress');
    setResumeInfo({ hasResume: false, count: 0 });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isValidating) return;
    setFormError('');
    setCodeError('');

    const cleanNombre = nombre.trim();
    const cleanApellido = apellido.trim();
    const fullName = `${cleanNombre} ${cleanApellido}`.trim();
    const cleanEmail = email.trim().toLowerCase();
    const cleanPhone = phone.trim();

    if (!cleanNombre) {
      setFormError('Por favor ingresa tu nombre.');
      return;
    }
    if (!cleanEmail || !cleanEmail.includes('@') || !cleanEmail.includes('.')) {
      setFormError('Por favor ingresa un correo electrónico válido.');
      return;
    }

    const birthDate = day && month && year ? `${year}-${month}-${day}` : null;

    const userData = {
      name: fullName,
      full_name: fullName,
      email: cleanEmail,
      phone: cleanPhone || null,
      birth_date: birthDate,
    };

    const persistUser = () => {
      localStorage.setItem('tempAutodiagUser', JSON.stringify(userData));
      localStorage.setItem('autenticos_user_data', JSON.stringify(userData));
      localStorage.setItem('autenticos_user_email', cleanEmail);
    };

    // 1. Código de acceso (si hay cobro activo y el usuario ingresó código)
    if (!DOMINIOS_FREE_ACCESS && accessCode.trim()) {
      setIsValidating(true);
      try {
        const cleanCode = accessCode.trim().toUpperCase();
        const { data: redeemData, error: redeemError } = await supabase.rpc('redeem_access_code', {
          p_code: cleanCode,
          p_email: userData.email,
          p_program: 'Fascinantes',
        });

        if (redeemError) {
          throw new Error('Error al procesar el código. Intenta de nuevo.');
        }

        if (!redeemData?.ok) {
          throw new Error(redeemData?.message || 'El código ingresado no es válido.');
        }

        await supabase.from('user_leads').insert([
          {
            full_name: userData.name,
            email: userData.email,
            phone: userData.phone,
            birth_date: userData.birth_date,
            source: 'fascinantes_access_code',
          },
        ]);

        persistUser();
        localStorage.setItem('autodiagPaid', 'true');
        navigate('/dominios-test');
        return;
      } catch (err) {
        setCodeError(err.message);
        setIsValidating(false);
        return;
      }
    }

    // 2. Alianza (ruta oculta)
    const partnerSource = localStorage.getItem('partner_source_dominios');
    if (partnerSource) {
      setIsValidating(true);
      try {
        await supabase.from('user_leads').insert([
          {
            full_name: userData.name,
            email: userData.email,
            phone: userData.phone,
            birth_date: userData.birth_date,
            source: partnerSource,
          },
        ]);
      } catch (err) {
        console.warn('Aviso registrando lead de alianza 6 Dominios:', err);
      } finally {
        setIsValidating(false);
      }

      persistUser();
      localStorage.setItem('autodiagPaid', 'true');
      navigate('/dominios-test');
      return;
    }

    // 3. Acceso gratuito habilitado
    if (DOMINIOS_FREE_ACCESS) {
      setIsValidating(true);
      try {
        const { error: dbError } = await supabase.from('user_leads').insert([
          {
            full_name: userData.name,
            email: userData.email,
            phone: userData.phone,
            birth_date: userData.birth_date,
            source: 'dominios_free_access',
          },
        ]);
        if (dbError) {
          console.warn('Aviso registrando lead gratuito de 6 Dominios:', dbError.message);
        }
      } catch (err) {
        console.warn('Error registrando lead gratuito de 6 Dominios:', err);
      } finally {
        setIsValidating(false);
      }

      persistUser();
      localStorage.setItem('autodiagPaid', 'true');
      navigate('/dominios-test');
      return;
    }

    // 4. Cobro activo
    persistUser();
    navigate('/dominios-payment');
  };

  const currentStepNum = stage === 'privacidad' ? 1 : 2;

  return (
    <div className="t360-shell">
      <div className="t360-topbar">
        <img src="/marca/logo-azul.png" alt="Auténticos" className="t360-topbar-logo" />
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
                src="/test-6-dominios/Autodiagnostico_6_dominios.webp"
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
                Evalúa tu equilibrio actual en las dimensiones corporal, mental, emocional, social, espiritual y financiera.
              </p>
            </div>

            <div className="t360-aside-pillars">
              <div className="t360-pillar-item">
                <span className="t360-pillar-icon"><Clock size={17} /></span>
                <div className="t360-pillar-copy">
                  <strong>15 a 25 minutos</strong>
                  <span>Tu progreso se guarda automáticamente</span>
                </div>
              </div>
              <div className="t360-pillar-item">
                <span className="t360-pillar-icon"><ShieldCheck size={17} /></span>
                <div className="t360-pillar-copy">
                  <strong>Últimos 90 días</strong>
                  <span>Responde con honestidad, sin afán</span>
                </div>
              </div>
              <div className="t360-pillar-item">
                <span className="t360-pillar-icon"><Compass size={17} /></span>
                <div className="t360-pillar-copy">
                  <strong>Reporte + PDF 6 dominios</strong>
                  <span>Mapa radial, análisis y recomendaciones</span>
                </div>
              </div>
            </div>
          </aside>

          <div className="t360-split-content">
            {resumeInfo.hasResume ? (
              <div className="dom-resume-box t360-step-animate">
                <span className="dom-milestone-eyebrow">Progreso guardado</span>
                <h2>Retoma tu autodiagnóstico</h2>
                <p>
                  Tienes <strong>{resumeInfo.count} de {TOTAL_QUESTIONS}</strong> preguntas respondidas en este navegador. Puedes seguir desde donde quedaste o empezar de cero.
                </p>
                <div className="dom-inline-actions">
                  <button
                    type="button"
                    className="t360-btn-primary"
                    onClick={handleResumeTest}
                  >
                    Continuar donde quedé <ChevronRight size={17} />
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
            ) : stage === 'privacidad' ? (
              <>
                <h1 className="t360-title">
                  Consentimiento y <span className="t360-title-gold">privacidad</span>
                </h1>

                <div className="t360-consent-text">
                  <p>
                    <strong>Auténticos (DO IT COLOMBIA SAS, NIT 901160468-7)</strong> usará tus datos y tus respuestas para calcular tu perfil en los seis dominios fundamentales, generar tu informe en PDF y enviarte una copia a tu correo electrónico.
                  </p>
                  <p>
                    Este ejercicio es un instrumento de autoconocimiento y no reemplaza acompañamiento médico ni psicológico profesional. No compartimos tu información con terceros no autorizados.
                  </p>
                  <p>
                    Puedes conocer, actualizar, rectificar o suprimir tus datos y revocar esta autorización escribiendo a{' '}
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
                  Tus datos para el <span className="t360-title-gold">reporte</span>
                </h1>

                <div className="t360-welcome-copy">
                  <p>
                    Ingresa tus datos para personalizar tu informe de los 6 dominios, descargarlo en PDF y consultarlo cuando lo necesites.
                  </p>
                  <div className="t360-how-to-box">
                    <strong>Cómo responder:</strong> Piensa en lo que ha sido real en tus <strong>últimos 90 días</strong>. Elige de 1 a 5 en cada afirmación según tu experiencia habitual, sin idealizar tus respuestas.
                  </div>
                </div>

                {formError && (
                  <div className="t360-alert-error" role="alert">
                    <AlertCircle size={16} />
                    <span>{formError}</span>
                  </div>
                )}

                <form onSubmit={handleSubmit} className="t360-form" noValidate>
                  <div className="t360-form-grid">
                    <div className="t360-float-field">
                      <span className="t360-float-icon"><User size={18} /></span>
                      <input
                        ref={nombreRef}
                        id="dom-nombre"
                        type="text"
                        className="t360-float-input"
                        placeholder=" "
                        autoComplete="given-name"
                        enterKeyHint="next"
                        value={nombre}
                        onChange={(e) => setNombre(e.target.value)}
                        onKeyDown={(e) => handleFieldKeyDown(e, apellidoRef)}
                        required
                      />
                      <label htmlFor="dom-nombre" className="t360-float-label">Nombre *</label>
                      <button
                        type="button"
                        className="t360-field-next-btn"
                        onClick={() => focusField(apellidoRef)}
                        aria-label="Pasar al campo Apellido"
                      >
                        <ArrowRight size={16} />
                      </button>
                    </div>

                    <div className="t360-float-field">
                      <span className="t360-float-icon"><User size={18} /></span>
                      <input
                        ref={apellidoRef}
                        id="dom-apellido"
                        type="text"
                        className="t360-float-input"
                        placeholder=" "
                        autoComplete="family-name"
                        enterKeyHint="next"
                        value={apellido}
                        onChange={(e) => setApellido(e.target.value)}
                        onKeyDown={(e) => handleFieldKeyDown(e, emailRef, nombreRef)}
                      />
                      <label htmlFor="dom-apellido" className="t360-float-label">Apellido</label>
                      <button
                        type="button"
                        className="t360-field-next-btn"
                        onClick={() => focusField(emailRef)}
                        aria-label="Pasar al campo Correo"
                      >
                        <ArrowRight size={16} />
                      </button>
                    </div>
                  </div>

                  <div className="t360-float-field">
                    <span className="t360-float-icon"><Mail size={18} /></span>
                    <input
                      ref={emailRef}
                      id="dom-email"
                      type="email"
                      inputMode="email"
                      className="t360-float-input"
                      placeholder=" "
                      autoComplete="email"
                      enterKeyHint="next"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      onKeyDown={(e) => handleFieldKeyDown(e, phoneRef, apellidoRef)}
                      required
                    />
                    <label htmlFor="dom-email" className="t360-float-label">Correo electrónico *</label>
                    <button
                      type="button"
                      className="t360-field-next-btn"
                      onClick={() => focusField(phoneRef)}
                      aria-label="Pasar al campo Celular"
                    >
                      <ArrowRight size={16} />
                    </button>
                  </div>

                  <div className="t360-float-field">
                    <span className="t360-float-icon"><Phone size={18} /></span>
                    <input
                      ref={phoneRef}
                      id="dom-phone"
                      type="tel"
                      inputMode="tel"
                      className="t360-float-input"
                      placeholder=" "
                      autoComplete="tel"
                      enterKeyHint="go"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      onKeyDown={(e) => handleFieldKeyDown(e, null, emailRef)}
                    />
                    <label htmlFor="dom-phone" className="t360-float-label">Celular / WhatsApp (opcional)</label>
                  </div>

                  <div className="dom-birth-group">
                    <span className="dom-birth-label">
                      <Calendar size={14} /> Fecha de nacimiento (opcional)
                    </span>
                    <div className="dom-birth-grid">
                      <select
                        className="dom-birth-select"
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
                        className="dom-birth-select"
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
                        className="dom-birth-select"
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

                  {!DOMINIOS_FREE_ACCESS && (
                    <div className="dom-code-box">
                      {!showAccessCode ? (
                        <button
                          type="button"
                          className="dom-code-toggle"
                          onClick={() => setShowAccessCode(true)}
                        >
                          <Key size={15} /> ¿Tienes un código de acceso?
                        </button>
                      ) : (
                        <>
                          <input
                            type="text"
                            className="dom-code-input"
                            placeholder="Ej. LIDER-XXXXXX"
                            aria-label="Código de acceso"
                            value={accessCode}
                            onChange={(e) => {
                              setAccessCode(e.target.value.toUpperCase());
                              if (codeError) setCodeError('');
                            }}
                          />
                          {codeError && (
                            <p className="dom-code-error" role="alert">{codeError}</p>
                          )}
                          {accessCode.trim() && !codeError && (
                            <p className="dom-code-hint">
                              Se validará este código para habilitar el test sin pago.
                            </p>
                          )}
                        </>
                      )}
                    </div>
                  )}

                  <div className="t360-keyboard-hint">
                    <span>Usa</span>
                    <span className="t360-kbd">→</span>
                    <span>o</span>
                    <span className="t360-kbd">Enter</span>
                    <span>para pasar al siguiente campo</span>
                  </div>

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
                      disabled={isValidating}
                    >
                      {isValidating ? (
                        <>
                          <Loader2 size={17} className="t360-spin" /> Iniciando...
                        </>
                      ) : (
                        'Comenzar test'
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

export default AutodiagRegister;
