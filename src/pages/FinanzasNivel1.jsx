import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { User, Mail, Phone, Clock } from 'lucide-react';
import { supabase } from '../supabaseClient';
import FinanzasShell from '../components/FinanzasShell';

const DRAFT_KEY = 'finanzasDraft_n1_v1';

const STEPS = [
  { id: 1, short: 'Sobre ti', title: 'A. Sobre ti' },
  { id: 2, short: 'Estado actual', title: 'B. Cómo están hoy tus finanzas' },
  { id: 3, short: 'Preocupaciones', title: 'C. Lo que más preocupa' },
  { id: 4, short: 'Fotografía rápida', title: 'D. Una fotografía rápida' },
  { id: 5, short: 'Comportamientos', title: 'E. Comportamientos' },
  { id: 6, short: 'Metas', title: 'F. Lo que quiere conseguir' },
];

const INITIAL_FORM_DATA = {
  nombre: '',
  correo: '',
  celular: '',
  procesoCorrespondeA: '',
  personasDependen: '',
  ingresosComo: '',
  personasAportan: '',
  satisfaccion: 0,
  tranquilidad: 0,
  descripcionFinanzas: '',
  principalesPreocupaciones: [],
  queFuncionaBien: '',
  queNecesitaCambiar: '',
  sabeIngresoMes: '',
  montoIngresoMes: '',
  sabeGastoMes: '',
  montoGastoMes: '',
  deudasActualmente: '',
  ahorrasActualmente: '',
  dineroEmergencia: '',
  comportamientos: [],
  decisionAplazada: '',
  unProblemaResolver: '',
  queTendraQueCambiar: '',
  algoMasOpcional: '',
};

const loadDraft = () => {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !parsed.formData) return null;
    return {
      formData: { ...INITIAL_FORM_DATA, ...parsed.formData },
      step: Math.min(Math.max(Number(parsed.step) || 0, 0), STEPS.length),
      maxStepReached: Math.min(Math.max(Number(parsed.maxStepReached) || 1, 1), STEPS.length),
      acceptedPrivacy: Boolean(parsed.acceptedPrivacy),
    };
  } catch {
    return null;
  }
};

const FinanzasNivel1 = () => {
  const navigate = useNavigate();
  const title = 'Nivel 1. Punto de partida';
  const stepCount = STEPS.length;

  const [initialDraft] = useState(() => loadDraft());
  const [step, setStep] = useState(initialDraft?.step || 0);
  const [maxStepReached, setMaxStepReached] = useState(initialDraft?.maxStepReached || 1);
  const [acceptedPrivacy, setAcceptedPrivacy] = useState(() => {
    if (initialDraft?.acceptedPrivacy) return true;
    try {
      return sessionStorage.getItem('finanzas_privacy_ok') === 'true';
    } catch {
      return false;
    }
  });
  const [formData, setFormData] = useState(initialDraft?.formData || INITIAL_FORM_DATA);
  const [hasDraftNotice, setHasDraftNotice] = useState(Boolean(initialDraft && initialDraft.step > 0));
  const [errors, setErrors] = useState([]);
  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [step]);

  useEffect(() => {
    const prev = document.title;
    document.title = `${title} | Auténticos`;
    return () => {
      document.title = prev;
    };
  }, [title]);

  useEffect(() => {
    if (step === stepCount + 1) return;
    if (step === 0 && !acceptedPrivacy && !formData.nombre && !formData.correo) return;
    try {
      localStorage.setItem(
        DRAFT_KEY,
        JSON.stringify({ formData, step, maxStepReached, acceptedPrivacy })
      );
    } catch {
      // ignorar
    }
  }, [formData, step, maxStepReached, acceptedPrivacy, stepCount]);

  const clearError = (name) => {
    setErrors((prev) => (prev.includes(name) ? prev.filter((f) => f !== name) : prev));
    if (errorMsg) setErrorMsg('');
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    if (type === 'checkbox') {
      clearError(name);
      setFormData((prev) => {
        const currentList = prev[name] || [];
        if (checked) {
          if (name === 'principalesPreocupaciones' && currentList.length >= 3) {
            setErrorMsg('Puedes seleccionar máximo tres opciones.');
            return prev;
          }
          return { ...prev, [name]: [...currentList, value] };
        }
        return { ...prev, [name]: currentList.filter((item) => item !== value) };
      });
    } else {
      clearError(name);
      setFormData((prev) => ({ ...prev, [name]: value }));
    }
  };

  const handleCurrencyChange = (e) => {
    const { name, value } = e.target;
    clearError(name);
    const rawValue = value.replace(/\D/g, '');
    if (rawValue === '') {
      setFormData((prev) => ({ ...prev, [name]: '' }));
      return;
    }
    const formattedValue = new Intl.NumberFormat('es-CO').format(rawValue);
    setFormData((prev) => ({ ...prev, [name]: formattedValue }));
  };

  const validateStep = () => {
    let required = [];
    if (step === 1) {
      required = ['nombre', 'correo', 'celular', 'procesoCorrespondeA', 'personasDependen', 'ingresosComo', 'personasAportan'];
    }
    if (step === 2) required = ['satisfaccion', 'tranquilidad', 'descripcionFinanzas'];
    if (step === 3) required = ['queFuncionaBien', 'queNecesitaCambiar'];
    if (step === 4) {
      required = ['sabeIngresoMes', 'sabeGastoMes', 'deudasActualmente', 'ahorrasActualmente', 'dineroEmergencia'];
      if (['Sí.', 'Tengo una idea aproximada.'].includes(formData.sabeIngresoMes)) required.push('montoIngresoMes');
      if (['Sí.', 'Tengo una idea aproximada.'].includes(formData.sabeGastoMes)) required.push('montoGastoMes');
    }
    if (step === 6) required = ['decisionAplazada', 'unProblemaResolver', 'queTendraQueCambiar'];

    const missing = required.filter(
      (f) => !formData[f] || (typeof formData[f] === 'number' && formData[f] === 0)
    );

    if (step === 3 && formData.principalesPreocupaciones.length === 0) {
      missing.push('principalesPreocupaciones');
    }
    if (step === 5 && formData.comportamientos.length === 0) {
      missing.push('comportamientos');
    }

    if (missing.length > 0) {
      setErrors(missing);
      setErrorMsg('Por favor completa todos los campos obligatorios para continuar.');
      return false;
    }
    setErrors([]);
    setErrorMsg('');
    return true;
  };

  const handleStart = () => {
    if (!acceptedPrivacy) {
      setErrorMsg('Autoriza el tratamiento de datos según la Ley 1581 para continuar.');
      return;
    }
    setErrorMsg('');
    setStep(1);
    setMaxStepReached((prev) => Math.max(prev, 1));
  };

  const nextStep = () => {
    if (step > 0 && !validateStep()) return;
    const next = Math.min(step + 1, stepCount);
    setStep(next);
    setMaxStepReached((prev) => Math.max(prev, next));
  };

  const prevStep = () => {
    setErrorMsg('');
    setErrors([]);
    setStep((s) => Math.max(s - 1, 0));
  };

  const handleResetDraft = () => {
    try {
      localStorage.removeItem(DRAFT_KEY);
    } catch {
      // ignorar
    }
    setFormData(INITIAL_FORM_DATA);
    setAcceptedPrivacy(false);
    setStep(0);
    setMaxStepReached(1);
    setErrors([]);
    setErrorMsg('');
    setHasDraftNotice(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading) return;
    if (!validateStep()) return;

    setLoading(true);
    try {
      const answers = [
        { question: '1. Nombre', answer: formData.nombre },
        { question: 'Correo Electrónico', answer: formData.correo },
        { question: 'Teléfono', answer: formData.celular },
        { question: '2. ¿Este proceso corresponde a tu economía personal o familiar?', answer: formData.procesoCorrespondeA },
        { question: '3. ¿Cuántas personas dependen económicamente de ti?', answer: formData.personasDependen },
        { question: '4. ¿Recibes ingresos como empleado, independiente o empresa?', answer: formData.ingresosComo },
        { question: '5. ¿Cuántas personas aportan ingresos en tu hogar?', answer: formData.personasAportan },
        { question: '6. Satisfacción actual con tus finanzas (1-10)', answer: formData.satisfaccion.toString() },
        { question: '7. Nivel de tranquilidad sobre tu futuro financiero (1-10)', answer: formData.tranquilidad.toString() },
        { question: '8. Si tuvieras que describir tus finanzas hoy en una frase o palabra, ¿cuál sería?', answer: formData.descripcionFinanzas },
        { question: '9. Principales preocupaciones hoy', answer: formData.principalesPreocupaciones.join(', ') },
        { question: '10. ¿Qué está funcionando bien hoy en tus finanzas?', answer: formData.queFuncionaBien },
        { question: '11. ¿Qué es lo que sientes que necesita cambiar con mayor urgencia?', answer: formData.queNecesitaCambiar },
        { question: '12. ¿Sabes exactamente cuánto dinero te ingresa al mes?', answer: formData.sabeIngresoMes },
        { question: 'Monto ingreso mes', answer: formData.montoIngresoMes },
        { question: '13. ¿Sabes exactamente cuánto gastas al mes?', answer: formData.sabeGastoMes },
        { question: 'Monto gasto mes', answer: formData.montoGastoMes },
        { question: '14. ¿Tienes deudas actualmente?', answer: formData.deudasActualmente },
        { question: '15. ¿Ahorras actualmente de manera regular?', answer: formData.ahorrasActualmente },
        { question: '16. ¿Tienes dinero reservado para emergencias?', answer: formData.dineroEmergencia },
        { question: '17. Comportamientos frecuentes', answer: formData.comportamientos.join(', ') },
        { question: '18. ¿Qué decisión financiera has venido aplazando?', answer: formData.decisionAplazada },
        { question: '19. Si pudiéramos resolver solamente un problema financiero durante este proceso, ¿cuál debería ser?', answer: formData.unProblemaResolver },
        { question: '20. ¿Qué tendría que haber cambiado para que al finalizar sintieras que este acompañamiento valió la pena?', answer: formData.queTendraQueCambiar },
        { question: '21. Algo más', answer: formData.algoMasOpcional },
      ].filter((ans) => ans.answer && ans.answer.trim() !== '');

      const { error } = await supabase.functions.invoke('send-level-answers', {
        body: {
          email: formData.correo,
          full_name: formData.nombre,
          level_name: title,
          celular: formData.celular,
          answers,
        },
      });

      if (error) {
        console.error('Error enviando email', error);
      }
      try {
        localStorage.removeItem(DRAFT_KEY);
      } catch {
        // ignorar
      }
      setStep(stepCount + 1);
    } catch (err) {
      console.error('Error al enviar form', err);
      setErrorMsg('No se pudo enviar tu evaluación. Revisa tu conexión e intenta de nuevo.');
    } finally {
      setLoading(false);
    }
  };

  const renderScale = (name, value, max = 10, labelMin, labelMax) => (
    <div className={`rating-wrapper ${errors.includes(name) ? 'error-container' : ''}`}>
      <div className={`rating-segments ${max === 5 ? 'fn-scale-5' : 'fn-scale-10'}`}>
        {Array.from({ length: max }, (_, i) => i + 1).map((num) => (
          <button
            key={num}
            type="button"
            className={`rating-segment ${num <= value ? 'active' : ''}`}
            aria-pressed={value === num}
            onClick={() => {
              clearError(name);
              setFormData((prev) => ({ ...prev, [name]: num }));
            }}
          >
            <span className="segment-number">{num}</span>
          </button>
        ))}
      </div>
      <div className="slider-labels">
        <span>1 = {labelMin}</span>
        <span>{max} = {labelMax}</span>
      </div>
    </div>
  );

  const renderSelectGroup = (name, options) => (
    <select
      className={errors.includes(name) ? 'error' : ''}
      name={name}
      value={formData[name]}
      onChange={handleChange}
      required
    >
      <option value="" disabled>Selecciona una opción...</option>
      {options.map((opt, idx) => (
        <option key={idx} value={opt}>{opt}</option>
      ))}
    </select>
  );

  const renderCheckboxGroup = (name, options) => (
    <div className={`fn-check-grid ${errors.includes(name) ? 'error-container' : ''}`}>
      {options.map((opt, idx) => (
        <label key={idx} className="checkbox-item">
          <input
            type="checkbox"
            name={name}
            value={opt}
            checked={formData[name].includes(opt)}
            onChange={handleChange}
          />
          <span>{opt}</span>
        </label>
      ))}
    </div>
  );

  return (
    <FinanzasShell
      levelTag="NIVEL 1"
      title={title}
      steps={STEPS}
      step={step}
      maxStepReached={maxStepReached}
      onSelectStep={(target) => {
        if (target < step || validateStep()) {
          setErrorMsg('');
          setStep(target);
        }
      }}
      hasDraft={hasDraftNotice}
      onResetDraft={handleResetDraft}
      errorMsg={errorMsg}
      loading={loading}
      isWelcome={step === 0}
      isSuccess={step === stepCount + 1}
      acceptedPrivacy={acceptedPrivacy}
      onTogglePrivacy={(val) => {
        setAcceptedPrivacy(val);
        if (val && errorMsg) setErrorMsg('');
      }}
      onStart={handleStart}
      onBackToLevels={() => navigate('/diagnostico-financiero', { state: { skipConsent: true } })}
      onPrev={prevStep}
      onNext={nextStep}
      onSubmit={handleSubmit}
      submitLabel="Enviar evaluación"
      welcomeContent={
        <>
          <span className="fn-welcome-pill">
            <Clock size={14} /> 6 bloques · Duración aproximada: 6 minutos
          </span>
          <div className="fn-welcome-list">
            <p>Queremos comenzar entendiendo cómo estás viviendo hoy tu situación financiera.</p>
            <p>No necesitas tener todas las cifras ni saber de finanzas. Responde con lo que sabes actualmente. Si alguna información no la conoces, no pasa nada: descubrirla puede ser parte del proceso.</p>
            <p>No buscamos juzgar cuánto ganas, cuánto gastas o las decisiones que has tomado. Queremos comprender tu realidad para ayudarte a tomar mejores decisiones.</p>
          </div>
        </>
      }
      successContent={
        <>
          <h1>Formulario completado</h1>
          <p>
            Gracias por enviar tu información para <strong>{title}</strong>. Hemos guardado tus respuestas exitosamente y enviamos una copia a tu correo.
          </p>
          <div className="bs-success-actions">
            <button
              type="button"
              className="t360-btn-primary"
              onClick={() => navigate('/diagnostico-financiero', { state: { skipConsent: true } })}
            >
              Volver a niveles
            </button>
          </div>
        </>
      }
    >
      {step === 1 && (
        <div className="animate-in">
          <div className="fn-contact-grid">
            <div className={`t360-float-field fn-contact-span ${errors.includes('nombre') ? 'is-error' : ''}`}>
              <span className="t360-float-icon"><User size={18} /></span>
              <input
                id="fn1-nombre"
                className="t360-float-input"
                name="nombre"
                placeholder=" "
                value={formData.nombre}
                onChange={handleChange}
                required
              />
              <label htmlFor="fn1-nombre" className="t360-float-label">1. Nombre completo *</label>
            </div>
            <div className={`t360-float-field ${errors.includes('correo') ? 'is-error' : ''}`}>
              <span className="t360-float-icon"><Mail size={18} /></span>
              <input
                id="fn1-correo"
                type="email"
                inputMode="email"
                className="t360-float-input"
                name="correo"
                placeholder=" "
                value={formData.correo}
                onChange={handleChange}
                required
              />
              <label htmlFor="fn1-correo" className="t360-float-label">Correo electrónico *</label>
            </div>
            <div className={`t360-float-field ${errors.includes('celular') ? 'is-error' : ''}`}>
              <span className="t360-float-icon"><Phone size={18} /></span>
              <input
                id="fn1-celular"
                type="tel"
                inputMode="tel"
                className="t360-float-input"
                name="celular"
                placeholder=" "
                value={formData.celular}
                onChange={handleChange}
                required
              />
              <label htmlFor="fn1-celular" className="t360-float-label">Teléfono / WhatsApp *</label>
            </div>
          </div>

          <div className="form-grid full-width">
            <div className="form-group">
              <label>2. Este proceso corresponde principalmente a: *</label>
              {renderSelectGroup('procesoCorrespondeA', [
                'Mis finanzas personales.',
                'Las finanzas de mi pareja y mías.',
                'Las finanzas de nuestra familia.',
              ])}
            </div>

            <div className="form-group">
              <label>3. ¿Cuántas personas dependen total o parcialmente de los ingresos del hogar? *</label>
              <input
                type="number"
                min="0"
                className={errors.includes('personasDependen') ? 'error' : ''}
                name="personasDependen"
                value={formData.personasDependen}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-group">
              <label>4. Actualmente generas tus ingresos principalmente como: *</label>
              {renderSelectGroup('ingresosComo', [
                'Empleado/a.',
                'Independiente.',
                'Empresario/a.',
                'Pensionado/a.',
                'Varias de las anteriores.',
                'Actualmente no genero ingresos.',
                'Otro.',
              ])}
            </div>

            <div className="form-group">
              <label>5. ¿Cuántas personas aportan ingresos al hogar? *</label>
              <input
                type="number"
                min="0"
                className={errors.includes('personasAportan') ? 'error' : ''}
                name="personasAportan"
                value={formData.personasAportan}
                onChange={handleChange}
                required
              />
            </div>
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="animate-in">
          <div className="form-grid full-width">
            <div className="form-group">
              <label>6. Del 1 al 10, ¿qué tan satisfecho/a estás hoy con tu situación financiera? *</label>
              {renderScale('satisfaccion', formData.satisfaccion, 10, 'Nada satisfecho', 'Muy satisfecho')}
            </div>

            <div className="form-group">
              <label>7. Del 1 al 10, ¿qué tanta tranquilidad sientes actualmente frente al dinero? *</label>
              {renderScale('tranquilidad', formData.tranquilidad, 10, 'Me genera mucha preocupación', 'Me siento muy tranquilo/a')}
            </div>

            <div className="form-group">
              <label>8. ¿Cómo describirías hoy tus finanzas? *</label>
              {renderSelectGroup('descripcionFinanzas', [
                'Tengo control y generalmente me queda dinero.',
                'Tengo control, pero el dinero está bastante ajustado.',
                'Normalmente logro cubrir mis gastos, pero casi no queda dinero.',
                'Algunos meses no me alcanza.',
                'Frecuentemente tengo que recurrir a crédito o ahorros para completar el mes.',
                'Siento que mis finanzas están desordenadas.',
                'No tengo realmente claro cómo están.',
                'Otro.',
              ])}
            </div>
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="animate-in">
          <div className="form-grid full-width">
            <div className="form-group">
              <div className="bs-label-row">
                <label className="bs-label">9. ¿Cuáles son hoy tus principales preocupaciones financieras? *</label>
                <span className={`bs-counter-pill ${formData.principalesPreocupaciones.length >= 3 ? 'is-full' : ''}`}>
                  {formData.principalesPreocupaciones.length} / 3 seleccionadas
                </span>
              </div>
              {renderCheckboxGroup('principalesPreocupaciones', [
                'Mis ingresos son insuficientes.',
                'Mis ingresos son inestables.',
                'No sé realmente cuánto gasto.',
                'Gasto más de lo que quisiera.',
                'Tengo demasiadas deudas.',
                'Las cuotas de mis deudas son muy altas.',
                'No logro ahorrar.',
                'No tengo dinero para emergencias.',
                'Estoy utilizando crédito para cubrir gastos cotidianos.',
                'No sé cómo invertir el dinero que tengo.',
                'Me preocupa mi futuro financiero.',
                'Me preocupa la jubilación.',
                'Tengo una compra o inversión importante por hacer.',
                'Mi negocio está afectando mis finanzas personales.',
                'Existen desacuerdos económicos en mi pareja o familia.',
                'Hay una decisión financiera importante que no sé cómo tomar.',
                'Otra.',
              ])}
            </div>

            <div className="form-group">
              <label>10. ¿Qué consideras que sí está funcionando bien actualmente con tu dinero? *</label>
              <textarea className={errors.includes('queFuncionaBien') ? 'error' : ''} name="queFuncionaBien" value={formData.queFuncionaBien} onChange={handleChange} required />
            </div>

            <div className="form-group">
              <label>11. ¿Qué sientes que necesita cambiar? *</label>
              <textarea className={errors.includes('queNecesitaCambiar') ? 'error' : ''} name="queNecesitaCambiar" value={formData.queNecesitaCambiar} onChange={handleChange} required />
            </div>
          </div>
        </div>
      )}

      {step === 4 && (
        <div className="animate-in">
          <p className="fn-sub-desc">No necesitas buscar cifras exactas.</p>

          <div className="form-grid full-width">
            <div className="form-group">
              <label>12. ¿Sabes aproximadamente cuánto dinero recibe tu hogar cada mes? *</label>
              {renderSelectGroup('sabeIngresoMes', ['Sí.', 'Tengo una idea aproximada.', 'No realmente.'])}
            </div>

            {['Sí.', 'Tengo una idea aproximada.'].includes(formData.sabeIngresoMes) && (
              <div className="form-group animate-in">
                <label>¿Cuánto aproximadamente? $ *</label>
                <input type="text" inputMode="numeric" placeholder="Ej: 5.000.000" className={errors.includes('montoIngresoMes') ? 'error' : ''} name="montoIngresoMes" value={formData.montoIngresoMes} onChange={handleCurrencyChange} required />
              </div>
            )}

            <div className="form-group">
              <label>13. ¿Sabes aproximadamente cuánto gastan cada mes? *</label>
              {renderSelectGroup('sabeGastoMes', ['Sí.', 'Tengo una idea aproximada.', 'No realmente.'])}
            </div>

            {['Sí.', 'Tengo una idea aproximada.'].includes(formData.sabeGastoMes) && (
              <div className="form-group animate-in">
                <label>¿Cuánto aproximadamente? $ *</label>
                <input type="text" inputMode="numeric" placeholder="Ej: 4.500.000" className={errors.includes('montoGastoMes') ? 'error' : ''} name="montoGastoMes" value={formData.montoGastoMes} onChange={handleCurrencyChange} required />
              </div>
            )}

            <div className="form-group">
              <label>14. ¿Tienes deudas actualmente? *</label>
              {renderSelectGroup('deudasActualmente', [
                'No.',
                'Sí, pero las manejo con tranquilidad.',
                'Sí y me generan cierta preocupación.',
                'Sí y me generan mucha presión.',
                'No sé con claridad cuánto debo.',
              ])}
            </div>

            <div className="form-group">
              <label>15. ¿Ahorras actualmente? *</label>
              {renderSelectGroup('ahorrasActualmente', [
                'Sí, todos los meses.',
                'Sí, pero no todos los meses.',
                'Solo cuando queda dinero.',
                'Actualmente no ahorro.',
              ])}
            </div>

            <div className="form-group">
              <label>16. ¿Tienes dinero disponible para afrontar una emergencia? *</label>
              {renderSelectGroup('dineroEmergencia', [
                'Sí, podría cubrir varios meses.',
                'Sí, pero solo una cantidad limitada.',
                'Muy poco.',
                'No.',
                'No estoy seguro/a.',
              ])}
            </div>
          </div>
        </div>
      )}

      {step === 5 && (
        <div className="animate-in">
          <div className="form-grid full-width">
            <div className="form-group">
              <label>
                17. ¿Con cuál de estas situaciones te identificas? *
                <span className="help-text">Puedes seleccionar varias.</span>
              </label>
              {renderCheckboxGroup('comportamientos', [
                'Llevo algún registro o presupuesto.',
                'Sé aproximadamente en qué gasto mi dinero.',
                'Reviso regularmente mis cuentas y deudas.',
                'Ahorro antes de gastar.',
                'Ahorro solamente cuando sobra dinero.',
                'A veces compro impulsivamente.',
                'Utilizo crédito para cubrir algunos gastos cotidianos.',
                'Suelo aplazar decisiones financieras.',
                'Evito revisar mis finanzas porque me genera incomodidad.',
                'Conversamos abiertamente sobre dinero en casa.',
                'Tenemos desacuerdos frecuentes relacionados con el dinero.',
                'Ninguna de las anteriores.',
              ])}
            </div>
          </div>
        </div>
      )}

      {step === 6 && (
        <div className="animate-in">
          <div className="form-grid full-width">
            <div className="form-group">
              <label>18. ¿Qué decisión financiera has venido aplazando? *</label>
              <textarea className={errors.includes('decisionAplazada') ? 'error' : ''} name="decisionAplazada" value={formData.decisionAplazada} onChange={handleChange} required />
            </div>

            <div className="form-group">
              <label>19. Si pudiéramos resolver solamente un problema financiero durante este proceso, ¿cuál debería ser? *</label>
              <textarea className={errors.includes('unProblemaResolver') ? 'error' : ''} name="unProblemaResolver" value={formData.unProblemaResolver} onChange={handleChange} required />
            </div>

            <div className="form-group">
              <label>20. ¿Qué tendría que haber cambiado para que al finalizar sintieras que este acompañamiento valió la pena? *</label>
              <textarea className={errors.includes('queTendraQueCambiar') ? 'error' : ''} name="queTendraQueCambiar" value={formData.queTendraQueCambiar} onChange={handleChange} required />
            </div>

            <div className="form-group">
              <label>21. ¿Hay algo relacionado con tus finanzas que te genere preocupación o incomodidad y prefieras conversar directamente durante la sesión? (Opcional)</label>
              <textarea name="algoMasOpcional" value={formData.algoMasOpcional} onChange={handleChange} />
            </div>
          </div>
        </div>
      )}
    </FinanzasShell>
  );
};

export default FinanzasNivel1;
