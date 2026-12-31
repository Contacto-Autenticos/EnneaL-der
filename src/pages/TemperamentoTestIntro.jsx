import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  ChevronLeft,
  ShieldCheck,
  Clock,
  Compass,
  User,
  Mail,
  Phone,
  Calendar,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import { supabase } from '../supabaseClient';
import './Test360Espejo.css';
import './TemperamentoTest.css';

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

const TemperamentoTestIntro = () => {
  const navigate = useNavigate();

  // Fases: 'privacidad' (Paso 1) | 'datos' (Paso 2)
  const [stage, setStage] = useState('privacidad');
  const [acceptedPrivacy, setAcceptedPrivacy] = useState(false);

  // Datos de quien realiza el test
  const [nombre, setNombre] = useState('');
  const [apellido, setApellido] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [day, setDay] = useState('');
  const [month, setMonth] = useState('');
  const [year, setYear] = useState('');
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

  // Metadatos SEO y precarga desde URL o localStorage (compatibilidad con Academia)
  useEffect(() => {
    document.title = 'Test de Temperamento | Auténticos';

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

    const prevDescription = document.querySelector('meta[name="description"]')?.getAttribute('content');
    const prevOgTitle = document.querySelector('meta[property="og:title"]')?.getAttribute('content');
    const prevOgDesc = document.querySelector('meta[property="og:description"]')?.getAttribute('content');
    const prevOgImage = document.querySelector('meta[property="og:image"]')?.getAttribute('content');

    const desc = 'Descubre tu temperamento y comprende mejor cómo actúas de manera natural en equipo y bajo presión.';
    updateMeta('description', desc);
    updateMeta('og:title', 'Test de Temperamento | Auténticos');
    updateMeta('og:description', desc);
    updateMeta('og:image', 'https://enesencia.autenticos.co/marca/logo-azul.png');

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

    try {
      const params = new URLSearchParams(window.location.search);
      applyFullName(params.get('name') || params.get('full_name'));
      if (params.get('email')) setEmail((prev) => prev || params.get('email'));
      if (params.get('phone')) setPhone((prev) => prev || params.get('phone'));
      applyBirthDate(params.get('birth_date') || params.get('birthDate'));
    } catch {
      // ignorar errores de URL
    }

    try {
      const savedStr =
        localStorage.getItem('temperamento_user_data') ||
        localStorage.getItem('autenticos_user_data') ||
        localStorage.getItem('liderazgo_user_data') ||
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
      document.title = 'Enesencia | Auténticos';
      if (prevDescription) updateMeta('description', prevDescription);
      if (prevOgTitle) updateMeta('og:title', prevOgTitle);
      if (prevOgDesc) updateMeta('og:description', prevOgDesc);
      if (prevOgImage) updateMeta('og:image', prevOgImage);
    };
  }, []);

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

    const birthDate = day && month && year ? `${year}-${month}-${day}` : null;

    setIsStarting(true);
    try {
      const { error: dbError } = await supabase.from('user_leads').insert([
        {
          full_name: fullName,
          email: cleanEmail,
          phone: cleanPhone,
          birth_date: birthDate,
          source: 'temperamento_registro',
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

      localStorage.setItem('temperamento_lead_registered', 'true');
      localStorage.setItem('temperamento_user_data', JSON.stringify(userData));
      localStorage.setItem('tempAutodiagUser', JSON.stringify(userData));
      localStorage.setItem('autenticos_lead_registered', 'true');
      localStorage.setItem('autenticos_user_data', JSON.stringify(userData));
      localStorage.setItem('autenticos_user_email', cleanEmail);

      navigate('/test-temperamento');
    } catch (err) {
      console.error('Error registrando datos de temperamento:', err);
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
                src="/programas/Programa_genuinos_huella_icono.png"
                alt="Test de Temperamento"
                className="t360-aside-faro"
              />
              <div className="t360-brand-lockup">
                <span className="t360-aside-eyebrow">TEST DE</span>
                <h2 className="t360-aside-title temp-aside-title">
                  TEMPERAMENTO
                </h2>
                <span className="t360-brand-rule" aria-hidden="true" />
                <p className="t360-aside-subtitle temp-aside-subtitle">
                  TENDENCIAS NATURALES DE CONDUCTA
                </p>
              </div>
              <p className="t360-aside-desc">
                Descubre cómo actúas de forma natural en equipo, bajo presión y al tomar decisiones.
              </p>
            </div>

            <div className="t360-aside-pillars">
              <div className="t360-pillar-item">
                <span className="t360-pillar-icon"><Clock size={17} /></span>
                <div className="t360-pillar-copy">
                  <strong>2 a 3 minutos</strong>
                  <span>9 preguntas claras y directas</span>
                </div>
              </div>
              <div className="t360-pillar-item">
                <span className="t360-pillar-icon"><ShieldCheck size={17} /></span>
                <div className="t360-pillar-copy">
                  <strong>Sin etiquetas rígidas</strong>
                  <span>No hay respuestas buenas ni malas</span>
                </div>
              </div>
              <div className="t360-pillar-item">
                <span className="t360-pillar-icon"><Compass size={17} /></span>
                <div className="t360-pillar-copy">
                  <strong>Informe inmediato + PDF</strong>
                  <span>Guía práctica de comunicación y liderazgo</span>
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
                    <strong>Auténticos (DO IT COLOMBIA SAS, NIT 901160468-7)</strong> usará tus datos y tus respuestas para generar tu resultado de temperamento, vincularlo a tu perfil en la plataforma y acompañarte en tu proceso de desarrollo.
                  </p>
                  <p>
                    No compartimos tu información con terceros no autorizados. Este test identifica tendencias naturales de respuesta, no emite juicios ni etiquetas clínicas.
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
                  Tu perfil de <span className="t360-title-gold">temperamento</span>
                </h1>

                <div className="t360-welcome-copy">
                  <p>
                    Ingresa tus datos para asociar tu resultado, descargar tu informe en PDF y consultarlo cuando lo necesites.
                  </p>
                  <div className="t360-how-to-box">
                    <strong>Cómo responder:</strong> Responde basándote en <strong>cómo actúas naturalmente</strong>, sin pensar demasiado. No hay respuestas correctas ni incorrectas.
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
                        id="temp-nombre"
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
                      <label htmlFor="temp-nombre" className="t360-float-label">Nombre *</label>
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
                        id="temp-apellido"
                        type="text"
                        className="t360-float-input"
                        placeholder=" "
                        autoComplete="family-name"
                        enterKeyHint="next"
                        value={apellido}
                        onChange={(e) => setApellido(e.target.value)}
                        onKeyDown={(e) => handleFieldKeyDown(e, emailRef, nombreRef)}
                      />
                      <label htmlFor="temp-apellido" className="t360-float-label">Apellido</label>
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
                      id="temp-email"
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
                    <label htmlFor="temp-email" className="t360-float-label">Correo electrónico *</label>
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
                      id="temp-phone"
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
                    <label htmlFor="temp-phone" className="t360-float-label">Celular / WhatsApp *</label>
                  </div>

                  <div className="temp-birth-group">
                    <span className="temp-birth-label">
                      <Calendar size={14} /> Fecha de nacimiento (opcional)
                    </span>
                    <div className="temp-birth-grid">
                      <select
                        className="temp-birth-select"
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
                        className="temp-birth-select"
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
                        className="temp-birth-select"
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

export default TemperamentoTestIntro;
