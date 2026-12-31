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
  Building2,
  AlertCircle,
  CheckCircle2,
  Loader2,
} from 'lucide-react';
import { supabase } from '../supabaseClient';
import './Test360Espejo.css';
import './LiderazgoUnified.css';

const VALID_ORG_CODES = {
  RESILIENTES: 'RESILIENTES',
  CCC: 'CCC',
};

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
const YEARS = Array.from({ length: 90 }, (_, i) => String(CURRENT_YEAR - 14 - i));

const LiderazgoTestIntro = () => {
  const navigate = useNavigate();

  // Fases: 'privacidad' (Paso 1) | 'datos' (Paso 2)
  const [stage, setStage] = useState('privacidad');
  const [acceptedPrivacy, setAcceptedPrivacy] = useState(false);

  // Datos de quien realiza el diagnóstico
  const [nombre, setNombre] = useState('');
  const [apellido, setApellido] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [day, setDay] = useState('');
  const [month, setMonth] = useState('');
  const [year, setYear] = useState('');

  // Código de organización opcional (inline)
  const [showOrgInput, setShowOrgInput] = useState(false);
  const [orgInput, setOrgInput] = useState('');
  const [currentOrg, setCurrentOrg] = useState('');
  const [orgError, setOrgError] = useState('');
  const [orgSuccess, setOrgSuccess] = useState('');

  const [formError, setFormError] = useState('');
  const [isStarting, setIsStarting] = useState(false);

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
    document.title = 'Diagnóstico de Competencias de Liderazgo | Auténticos';

    const updateMeta = (name, content) => {
      let element =
        document.querySelector(`meta[name="${name}"]`) ||
        document.querySelector(`meta[property="${name}"]`);
      if (element) {
        element.setAttribute('content', content);
      } else {
        element = document.createElement('meta');
        if (name.startsWith('og:') || name.startsWith('twitter:')) {
          element.setAttribute('property', name);
        } else {
          element.setAttribute('name', name);
        }
        element.setAttribute('content', content);
        document.head.appendChild(element);
      }
    };

    const prevDesc = document.querySelector('meta[name="description"]')?.getAttribute('content');
    const prevOgTitle = document.querySelector('meta[property="og:title"]')?.getAttribute('content');
    const prevOgDesc = document.querySelector('meta[property="og:description"]')?.getAttribute('content');
    const prevOgImg = document.querySelector('meta[property="og:image"]')?.getAttribute('content');
    const prevTwTitle = document.querySelector('meta[property="twitter:title"]')?.getAttribute('content');
    const prevTwDesc = document.querySelector('meta[property="twitter:description"]')?.getAttribute('content');
    const prevTwImg = document.querySelector('meta[property="twitter:image"]')?.getAttribute('content');

    const desc =
      'Reconoce cómo estás liderando y descubre tus áreas de mayor impacto. Evaluación integral en 5 dimensiones clave con reporte inmediato (5 a 7 min).';
    updateMeta('description', desc);
    updateMeta('og:title', 'Diagnóstico de Competencias de Liderazgo | Auténticos');
    updateMeta('og:description', desc);
    updateMeta('og:image', 'https://enesencia.autenticos.co/test-liderazgo/og-liderazgo.jpg');
    updateMeta('twitter:title', 'Diagnóstico de Competencias de Liderazgo | Auténticos');
    updateMeta('twitter:description', desc);
    updateMeta('twitter:image', 'https://enesencia.autenticos.co/test-liderazgo/og-liderazgo.jpg');

    const applyFullName = (rawName) => {
      if (!rawName) return;
      const parts = String(rawName).trim().split(/\s+/);
      if (parts[0]) setNombre((prev) => prev || parts[0]);
      if (parts.length > 1) setApellido((prev) => prev || parts.slice(1).join(' '));
    };

    const applyBirthDate = (rawDate) => {
      if (!rawDate) return;
      const [y, m, d] = String(rawDate).split('-');
      if (y) setYear((prev) => prev || y);
      if (m) setMonth((prev) => prev || m.padStart(2, '0'));
      if (d) setDay((prev) => prev || d.padStart(2, '0'));
    };

    // Precarga desde URL (incluyendo Academia y organización)
    try {
      const params = new URLSearchParams(window.location.search);
      applyFullName(params.get('name') || params.get('full_name'));
      if (params.get('email')) setEmail((prev) => prev || params.get('email'));
      if (params.get('phone')) setPhone((prev) => prev || params.get('phone'));
      applyBirthDate(params.get('birth_date') || params.get('birthDate'));
      const rawOrg = (params.get('org') || params.get('organization') || '').trim().toUpperCase();
      if (rawOrg && VALID_ORG_CODES[rawOrg]) {
        setCurrentOrg(VALID_ORG_CODES[rawOrg]);
        setOrgInput(VALID_ORG_CODES[rawOrg]);
        localStorage.setItem('liderazgo_organization', VALID_ORG_CODES[rawOrg]);
      }
    } catch {
      // ignorar errores de URL
    }

    // Precarga desde localStorage
    try {
      const savedOrg = localStorage.getItem('liderazgo_organization');
      if (savedOrg) {
        setCurrentOrg((prev) => prev || savedOrg);
        setOrgInput((prev) => prev || savedOrg);
      }

      const savedStr =
        localStorage.getItem('liderazgo_user_data') ||
        localStorage.getItem('autenticos_user_data') ||
        localStorage.getItem('temperamento_user_data') ||
        localStorage.getItem('tempAutodiagUser');
      if (savedStr) {
        const parsed = JSON.parse(savedStr);
        applyFullName(parsed.full_name || parsed.name);
        if (parsed.email) setEmail((prev) => prev || parsed.email);
        if (parsed.phone) setPhone((prev) => prev || parsed.phone);
        applyBirthDate(parsed.birth_date);
      }
    } catch {
      // ignorar errores de parseo
    }

    return () => {
      document.title = prevTitle;
      if (prevDesc) updateMeta('description', prevDesc);
      if (prevOgTitle) updateMeta('og:title', prevOgTitle);
      if (prevOgDesc) updateMeta('og:description', prevOgDesc);
      if (prevOgImg) updateMeta('og:image', prevOgImg);
      if (prevTwTitle) updateMeta('twitter:title', prevTwTitle);
      if (prevTwDesc) updateMeta('twitter:description', prevTwDesc);
      if (prevTwImg) updateMeta('twitter:image', prevTwImg);
    };
  }, []);

  const validateOrgCode = (rawCode) => {
    const clean = String(rawCode || '').trim().toUpperCase();
    if (!clean) {
      setOrgError('Ingresa un código de organización.');
      setOrgSuccess('');
      return null;
    }
    const matched = VALID_ORG_CODES[clean];
    if (!matched) {
      setOrgError('El código ingresado no es válido. Verifica e intenta de nuevo.');
      setOrgSuccess('');
      return null;
    }
    setOrgError('');
    setOrgSuccess(`Organización vinculada: ${matched}`);
    setCurrentOrg(matched);
    setOrgInput(matched);
    setShowOrgInput(false);
    localStorage.setItem('liderazgo_organization', matched);
    return matched;
  };

  const handleValidateOrgClick = () => {
    validateOrgCode(orgInput);
  };

  const handleRemoveOrg = () => {
    setCurrentOrg('');
    setOrgInput('');
    setOrgError('');
    setOrgSuccess('');
    setShowOrgInput(false);
    localStorage.removeItem('liderazgo_organization');
  };

  const handleStartTest = async (e) => {
    e.preventDefault();
    if (isStarting) return;
    setFormError('');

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
    if (!cleanPhone || cleanPhone.replace(/\D/g, '').length < 7) {
      setFormError('Por favor ingresa un número de celular o WhatsApp válido.');
      return;
    }

    // Si el usuario escribió un código sin presionar "Validar", validarlo antes de avanzar
    let activeOrg = currentOrg || null;
    if (showOrgInput && orgInput.trim()) {
      const validated = validateOrgCode(orgInput);
      if (!validated) {
        setFormError('Verifica el código de organización o déjalo vacío para continuar.');
        return;
      }
      activeOrg = validated;
    }

    const birthDate = day && month && year ? `${year}-${month}-${day}` : null;

    setIsStarting(true);
    try {
      const { error: dbError } = await supabase.from('user_leads').insert([
        {
          full_name: fullName,
          email: cleanEmail,
          phone: cleanPhone,
          birth_date: birthDate,
          organization: activeOrg,
          source: 'liderazgo_registro',
        },
      ]);

      if (dbError) {
        console.warn('Aviso al guardar en user_leads:', dbError.message);
      }

      const userData = {
        full_name: fullName,
        name: fullName,
        email: cleanEmail,
        phone: cleanPhone,
        birth_date: birthDate,
      };

      localStorage.setItem('liderazgo_lead_registered', 'true');
      localStorage.setItem('liderazgo_user_data', JSON.stringify(userData));
      localStorage.setItem('tempAutodiagUser', JSON.stringify(userData));
      localStorage.setItem('autenticos_lead_registered', 'true');
      localStorage.setItem('autenticos_user_data', JSON.stringify(userData));
      localStorage.setItem('autenticos_user_email', cleanEmail);
      sessionStorage.removeItem('liderazgo_saved_id');

      navigate('/liderazgo-test');
    } catch (err) {
      console.error('Error registrando datos de liderazgo:', err);
      setFormError('No pudimos guardar tus datos en este momento. Intenta de nuevo.');
    } finally {
      setIsStarting(false);
    }
  };

  const currentStepNum = stage === 'privacidad' ? 1 : 2;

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
                src="/test-liderazgo/Faro blanco.png"
                alt="Test de Liderazgo"
                className="t360-aside-faro lid-aside-faro"
              />
              <div className="t360-brand-lockup">
                <span className="t360-aside-eyebrow">TEST DE</span>
                <h2 className="t360-aside-title lid-aside-title">LIDERAZGO</h2>
                <span className="t360-brand-rule" aria-hidden="true" />
                <p className="t360-aside-subtitle lid-aside-subtitle">
                  5 DIMENSIONES · 55 PREGUNTAS
                </p>
              </div>
              <p className="t360-aside-desc">
                Reconoce cómo estás liderando en el día a día y en qué áreas puedes generar mayor impacto.
              </p>
            </div>

            <div className="t360-aside-pillars">
              <div className="t360-pillar-item">
                <span className="t360-pillar-icon"><Clock size={17} /></span>
                <div className="t360-pillar-copy">
                  <strong>5 a 7 minutos</strong>
                  <span>Tu progreso se guarda automáticamente</span>
                </div>
              </div>
              <div className="t360-pillar-item">
                <span className="t360-pillar-icon"><ShieldCheck size={17} /></span>
                <div className="t360-pillar-copy">
                  <strong>Últimos 90 días</strong>
                  <span>Responde según tu conducta habitual</span>
                </div>
              </div>
              <div className="t360-pillar-item">
                <span className="t360-pillar-icon"><Compass size={17} /></span>
                <div className="t360-pillar-copy">
                  <strong>Reporte + PDF 90 días</strong>
                  <span>Radar, fortalezas y plan de acción</span>
                </div>
              </div>
            </div>
          </aside>

          <div className="t360-split-content">
            {stage === 'privacidad' && (
              <>
                <h1 className="t360-title">
                  Consentimiento y <span className="t360-title-gold">privacidad</span>
                </h1>

                <div className="t360-consent-text">
                  <p>
                    <strong>Auténticos (DO IT COLOMBIA SAS, NIT 901160468-7)</strong> usará tus datos y tus respuestas para calcular tu diagnóstico en cinco dimensiones (personal, estratégico, relacional, multiplicador y trascendente), entregar tu reporte y acompañarte en tu proceso de desarrollo.
                  </p>
                  <p>
                    No compartimos tu información con terceros no autorizados ni usamos estos resultados para decisiones sobre tu empleo. Si ingresas un código de organización, tu reporte se asociará a ese grupo de trabajo.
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
            )}

            {stage === 'datos' && (
              <>
                <h1 className="t360-title">
                  Tus datos para el <span className="t360-title-gold">diagnóstico</span>
                </h1>

                <div className="t360-welcome-copy">
                  <p>
                    Ingresa tus datos para asociar tu puntaje, descargar tu reporte en PDF y revisar tu plan de 90 días cuando lo necesites.
                  </p>
                  <div className="t360-how-to-box">
                    <strong>Cómo responder:</strong> Piensa en tu comportamiento promedio de los <strong>últimos 90 días</strong>, incluso cuando las cosas se complican. Evita responder desde tus intenciones o casos aislados.
                  </div>
                </div>

                {formError && (
                  <div className="t360-alert-error" role="alert">
                    <AlertCircle size={16} />
                    <span>{formError}</span>
                  </div>
                )}

                <form onSubmit={handleStartTest} className="t360-form" noValidate>
                  <div className="t360-form-grid">
                    <div className="t360-float-field">
                      <span className="t360-float-icon"><User size={18} /></span>
                      <input
                        ref={nombreRef}
                        id="lid-nombre"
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
                      <label htmlFor="lid-nombre" className="t360-float-label">Nombre *</label>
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
                        id="lid-apellido"
                        type="text"
                        className="t360-float-input"
                        placeholder=" "
                        autoComplete="family-name"
                        enterKeyHint="next"
                        value={apellido}
                        onChange={(e) => setApellido(e.target.value)}
                        onKeyDown={(e) => handleFieldKeyDown(e, emailRef, nombreRef)}
                      />
                      <label htmlFor="lid-apellido" className="t360-float-label">Apellido</label>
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
                      id="lid-email"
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
                    <label htmlFor="lid-email" className="t360-float-label">Correo electrónico *</label>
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
                      id="lid-phone"
                      type="tel"
                      inputMode="tel"
                      className="t360-float-input"
                      placeholder=" "
                      autoComplete="tel"
                      enterKeyHint="go"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      onKeyDown={(e) => handleFieldKeyDown(e, null, emailRef)}
                      required
                    />
                    <label htmlFor="lid-phone" className="t360-float-label">Celular / WhatsApp *</label>
                  </div>

                  <div className="lid-birth-group">
                    <span className="lid-birth-label">
                      <Calendar size={14} /> Fecha de nacimiento (opcional)
                    </span>
                    <div className="lid-birth-grid">
                      <select
                        className="lid-birth-select"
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
                        className="lid-birth-select"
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
                        className="lid-birth-select"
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

                  <div className="lid-org-box">
                    {currentOrg && !showOrgInput ? (
                      <div className="lid-org-chip">
                        <span className="lid-org-chip-label">
                          <Building2 size={15} />
                          Organización vinculada: <strong>{currentOrg}</strong>
                        </span>
                        <span className="lid-org-chip-actions">
                          <button
                            type="button"
                            className="lid-org-link"
                            onClick={() => {
                              setOrgInput(currentOrg);
                              setOrgError('');
                              setOrgSuccess('');
                              setShowOrgInput(true);
                            }}
                          >
                            Cambiar
                          </button>
                          <button
                            type="button"
                            className="lid-org-link is-remove"
                            onClick={handleRemoveOrg}
                          >
                            Quitar
                          </button>
                        </span>
                      </div>
                    ) : !showOrgInput ? (
                      <button
                        type="button"
                        className="lid-org-toggle"
                        onClick={() => {
                          setOrgError('');
                          setOrgSuccess('');
                          setShowOrgInput(true);
                        }}
                      >
                        <Building2 size={15} /> ¿Tienes un código de organización? (opcional)
                      </button>
                    ) : (
                      <>
                        <div className="lid-org-row">
                          <input
                            type="text"
                            className="lid-org-input"
                            placeholder="Ej. CCC o RESILIENTES"
                            aria-label="Código de organización"
                            value={orgInput}
                            onChange={(e) => {
                              setOrgInput(e.target.value.toUpperCase());
                              if (orgError) setOrgError('');
                              if (orgSuccess) setOrgSuccess('');
                            }}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                handleValidateOrgClick();
                              }
                            }}
                          />
                          <button
                            type="button"
                            className="lid-org-validate-btn"
                            onClick={handleValidateOrgClick}
                          >
                            Validar
                          </button>
                        </div>
                        {orgError && (
                          <span className="lid-org-msg is-error" role="alert">
                            <AlertCircle size={14} /> {orgError}
                          </span>
                        )}
                        {orgSuccess && (
                          <span className="lid-org-msg is-success">
                            <CheckCircle2 size={14} /> {orgSuccess}
                          </span>
                        )}
                        <button
                          type="button"
                          className="lid-org-link"
                          style={{ alignSelf: 'flex-start' }}
                          onClick={() => {
                            setShowOrgInput(false);
                            setOrgInput(currentOrg || '');
                            setOrgError('');
                            setOrgSuccess('');
                          }}
                        >
                          Cancelar
                        </button>
                      </>
                    )}
                  </div>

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
                      disabled={isStarting}
                    >
                      {isStarting ? (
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

export default LiderazgoTestIntro;
