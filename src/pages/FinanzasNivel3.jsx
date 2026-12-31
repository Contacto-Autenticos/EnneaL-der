import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ChevronDown,
  ChevronUp,
  Plus,
  Trash2,
  User,
  Mail,
  Phone,
  Clock,
} from 'lucide-react';
import { supabase } from '../supabaseClient';
import FinanzasShell from '../components/FinanzasShell';

const DRAFT_KEY = 'finanzasDraft_n3_v1';

const STEPS = [
  { id: 1, short: 'Patrimonio', title: 'A. Datos iniciales y patrimonio detallado' },
  { id: 2, short: 'Endeudamiento', title: 'B. Endeudamiento profundo' },
  { id: 3, short: 'Gastos', title: 'C. Gastos y eficiencia financiera' },
  { id: 4, short: 'Inversiones', title: 'D. Inversiones' },
  { id: 5, short: 'Protección', title: 'E. Protección financiera' },
  { id: 6, short: 'Jubilación', title: 'F. Jubilación y largo plazo' },
  { id: 7, short: 'Obligaciones', title: 'G. Obligaciones futuras' },
  { id: 8, short: 'Riesgos', title: 'H. Riesgos' },
  { id: 9, short: 'Relación', title: 'I. Relación con el dinero' },
  { id: 10, short: 'Pareja / familia', title: 'J. Dinámica de pareja o familia' },
  { id: 11, short: 'Conocimiento', title: 'K. Conocimiento financiero' },
  { id: 12, short: 'Situaciones', title: 'L. Situaciones especiales' },
  { id: 13, short: 'Cierre', title: 'M. Cierre' },
];

const INITIAL_FORM_DATA = {
  nombre: '',
  correo: '',
  celular: '',
  // A. Patrimonio
  activosList: [{ id: 1, tipo: '', valor: '', generaIngresos: '', cuantoProduce: '', tieneDeuda: '', convertibilidad: '', isExpanded: true }],

  // B. Endeudamiento
  deudasProfundas: [{ id: 1, entidad: '', tasaEfectiva: '', fechaFin: '', costoPrepago: '', renegociacion: '', usoParaOtraDeuda: '', isExpanded: true }],
  deudaPrioritaria: '',
  creditoRiesgoActivo: '',

  // C. Gastos
  gastosEsenciales: '',
  gastosComprometidos: '',
  gastosDiscrecionales: '',
  gastosOcasionales: '',
  gastosReducirInmediato: '',
  gastosDecisionEstructural: '',
  gastosBienestar: '',

  // D. Inversiones
  inversionesList: [{ id: 1, tipo: '', valor: '', objetivo: '', horizonte: '', liquidez: '', riesgo: '', rentabilidad: '', comprension: '', isExpanded: true }],
  porcentajeConcentrado: '',

  // E. Protección
  segurosList: [{ id: 1, tipo: '', cobertura: '', valorAsegurado: '', prima: '', beneficiarios: '', vigencia: '', isExpanded: true }],
  dependientesEconomicos: '',
  impactoFallecimiento: '',

  // F. Jubilación
  edadJubilacion: '',
  fuentesJubilacion: {
    'Pensión obligatoria': false,
    'Pensión voluntaria': false,
    Inversiones: false,
    Inmuebles: false,
    Negocio: false,
    Otros: false,
  },
  necesidadMensualJubilacion: '',
  construyendoRecursos: '',

  // G. Obligaciones
  obligacionesList: [{ id: 1, objetivo: '', fecha: '', valor: '', recursos: '', deficit: '', isExpanded: true }],

  // H. Riesgos
  riesgosAfectan: {
    'Pérdida de empleo': false,
    'Caída del negocio': false,
    'Incapacidad laboral': false,
    Enfermedad: false,
    'Dependencia económica de una sola persona': false,
    'Variabilidad de ingresos': false,
    'Deudas importantes': false,
    'Problemas legales': false,
    'Responsabilidades familiares': false,
    'Concentración de patrimonio': false,
    Otro: false,
  },
  riesgosCubiertos: '',

  // I. Relación
  significadoDinero: '',
  aprendizajeInfancia: '',
  situacionesAnsiedad: '',
  gastoNoPlaneado: '',
  comportamientoCambiar: '',
  decisionEvitando: '',

  // J. Dinámica
  aplicaDineroPareja: 'Sí',
  tomaDecisiones: '',
  cuentasPareja: '',
  diferenciasManejo: '',
  conversacionesDificiles: '',
  desconocimientoGastos: '',

  // K. Conocimiento
  conocimiento: {
    presupuesto: '',
    flujo: '',
    tasas: '',
    endeudamiento: '',
    inversion: '',
    riesgo: '',
    inflacion: '',
    seguros: '',
    jubilacion: '',
    impuestos: '',
  },

  // L. Situaciones
  situacionesEspeciales: {
    'Cambio de empleo': false,
    Desempleo: false,
    Emprendimiento: false,
    'Venta o compra de empresa': false,
    Separación: false,
    Matrimonio: false,
    Nacimiento: false,
    'Compra de vivienda': false,
    'Venta de activos': false,
    Enfermedad: false,
    Jubilación: false,
    Herencia: false,
    'Problema legal': false,
    'Cambio familiar': false,
    Otro: false,
  },
  impactoSituacion: '',

  // M. Cierre
  preocupacionActual: '',
  prioridadNumeroUno: '',
  decisionProximosMeses: '',
  aprenderDinero: '',
  controlFinanzas: '',
};

const loadDraft = () => {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !parsed.formData) return null;
    return {
      formData: {
        ...INITIAL_FORM_DATA,
        ...parsed.formData,
        fuentesJubilacion: { ...INITIAL_FORM_DATA.fuentesJubilacion, ...(parsed.formData.fuentesJubilacion || {}) },
        riesgosAfectan: { ...INITIAL_FORM_DATA.riesgosAfectan, ...(parsed.formData.riesgosAfectan || {}) },
        conocimiento: { ...INITIAL_FORM_DATA.conocimiento, ...(parsed.formData.conocimiento || {}) },
        situacionesEspeciales: { ...INITIAL_FORM_DATA.situacionesEspeciales, ...(parsed.formData.situacionesEspeciales || {}) },
      },
      step: Math.min(Math.max(Number(parsed.step) || 0, 0), STEPS.length),
      maxStepReached: Math.min(Math.max(Number(parsed.maxStepReached) || 1, 1), STEPS.length),
      acceptedPrivacy: Boolean(parsed.acceptedPrivacy),
    };
  } catch {
    return null;
  }
};

const FinanzasNivel3 = () => {
  const navigate = useNavigate();
  const title = 'Nivel 3. Diagnóstico profundo';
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

  // --- Handlers básicos ---
  const handleChange = (e) => {
    const { name, value } = e.target;
    if (errorMsg && ['nombre', 'correo', 'celular'].includes(name)) {
      setErrorMsg('');
    }
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleCurrencyChange = (e) => {
    const { name, value } = e.target;
    const rawValue = value.replace(/\D/g, '');
    const formattedValue = rawValue ? new Intl.NumberFormat('es-CO').format(rawValue) : '';
    setFormData((prev) => ({ ...prev, [name]: formattedValue }));
  };

  const handleCheckboxNested = (category, field) => (e) => {
    const checked = e.target.checked;
    setFormData((prev) => ({
      ...prev,
      [category]: { ...prev[category], [field]: checked },
    }));
  };

  const handleConocimientoChange = (name, value) => {
    setFormData((prev) => ({
      ...prev,
      conocimiento: { ...prev.conocimiento, [name]: value },
    }));
  };

  // --- Handlers dinámicos (acordeón) ---
  const createDynamicHandlers = (listName) => ({
    change: (id, field, value) => {
      setFormData((prev) => ({
        ...prev,
        [listName]: prev[listName].map((item) => (item.id === id ? { ...item, [field]: value } : item)),
      }));
    },
    currencyChange: (id, field, value) => {
      const rawValue = value.replace(/\D/g, '');
      const formattedValue = rawValue ? new Intl.NumberFormat('es-CO').format(rawValue) : '';
      setFormData((prev) => ({
        ...prev,
        [listName]: prev[listName].map((item) => (item.id === id ? { ...item, [field]: formattedValue } : item)),
      }));
    },
    toggle: (id) => {
      setFormData((prev) => ({
        ...prev,
        [listName]: prev[listName].map((item) => (item.id === id ? { ...item, isExpanded: !item.isExpanded } : item)),
      }));
    },
    add: (emptyObj) => {
      setFormData((prev) => ({
        ...prev,
        [listName]: [
          ...prev[listName].map((item) => ({ ...item, isExpanded: false })),
          { id: Date.now(), ...emptyObj, isExpanded: true },
        ],
      }));
    },
    remove: (id) => {
      setFormData((prev) => {
        if (prev[listName].length <= 1) return prev;
        return {
          ...prev,
          [listName]: prev[listName].filter((item) => item.id !== id),
        };
      });
    },
  });

  const activosHandlers = createDynamicHandlers('activosList');
  const deudasHandlers = createDynamicHandlers('deudasProfundas');
  const inversionesHandlers = createDynamicHandlers('inversionesList');
  const segurosHandlers = createDynamicHandlers('segurosList');
  const obligacionesHandlers = createDynamicHandlers('obligacionesList');

  // --- UI Helpers ---
  const renderSelectGroup = (name, options, value, onChange) => (
    <select name={name} value={value} onChange={onChange}>
      <option value="">Selecciona una opción...</option>
      {options.map((opt) => (
        <option key={opt} value={opt}>{opt}</option>
      ))}
    </select>
  );

  const renderScale = (name, value, onChange) => (
    <div className="rating-wrapper">
      <div className="rating-segments fn-scale-5">
        {[1, 2, 3, 4, 5].map((num) => (
          <button
            key={num}
            type="button"
            className={`rating-segment ${value === num ? 'active' : ''}`}
            onClick={() => onChange(name, num)}
          >
            <span className="segment-number">{num}</span>
          </button>
        ))}
      </div>
      <div className="slider-labels">
        <span>1 = No lo conozco</span>
        <span>5 = Lo comprendo y puedo utilizarlo</span>
      </div>
    </div>
  );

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
    if (step === 1) {
      if (!formData.nombre.trim() || !formData.correo.trim() || !formData.celular.trim()) {
        setErrorMsg('Por favor completa tu nombre, correo electrónico y teléfono para continuar.');
        return;
      }
    }
    setErrorMsg('');
    const next = Math.min(step + 1, stepCount);
    setStep(next);
    setMaxStepReached((prev) => Math.max(prev, next));
  };

  const prevStep = () => {
    setErrorMsg('');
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
    setErrorMsg('');
    setHasDraftNotice(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading) return;
    setLoading(true);
    setErrorMsg('');

    try {
      const answers = [
        { question: 'Nombre', answer: formData.nombre },
        { question: 'Correo Electrónico', answer: formData.correo },
        { question: 'Teléfono', answer: formData.celular },
        { question: 'Activos', answer: formData.activosList.map((a) => `${a.tipo}: $${a.valor}`).join(' | ') },
        { question: 'Deudas', answer: formData.deudasProfundas.map((d) => `${d.entidad}: Tasa ${d.tasaEfectiva}`).join(' | ') },
        { question: 'Gastos Esenciales', answer: formData.gastosEsenciales },
        { question: 'Gastos Bienestar', answer: formData.gastosBienestar },
        { question: 'Inversiones', answer: formData.inversionesList.map((i) => `${i.tipo}: $${i.valor}`).join(' | ') },
        { question: 'Seguros', answer: formData.segurosList.map((s) => `${s.tipo}: $${s.valorAsegurado}`).join(' | ') },
        { question: 'Edad de Jubilación', answer: formData.edadJubilacion },
        { question: 'Preocupación Actual', answer: formData.preocupacionActual },
        { question: 'Prioridad #1', answer: formData.prioridadNumeroUno },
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

      if (error) console.error('Error enviando email', error);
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

  const renderRepeaterCard = ({ item, idx, listLength, collapsedLabel, expandedTitle, handlers, children }) => (
    <div
      key={item.id}
      className={`fn-repeater-card ${item.isExpanded ? '' : 'is-collapsed'}`}
      onClick={() => !item.isExpanded && handlers.toggle(item.id)}
    >
      {!item.isExpanded ? (
        <div className="fn-repeater-head">
          <span className="fn-repeater-title">{collapsedLabel}</span>
          <div className="fn-repeater-actions">
            <button
              type="button"
              className="fn-repeater-toggle"
              onClick={(e) => { e.stopPropagation(); handlers.toggle(item.id); }}
            >
              <ChevronDown size={15} /> Ver
            </button>
            {listLength > 1 && (
              <button
                type="button"
                className="fn-repeater-del"
                onClick={(e) => { e.stopPropagation(); handlers.remove(item.id); }}
                aria-label="Eliminar"
              >
                <Trash2 size={15} />
              </button>
            )}
          </div>
        </div>
      ) : (
        <>
          <div className="fn-repeater-head is-expanded">
            <h4 className="fn-repeater-title">{expandedTitle} #{idx + 1}</h4>
            <div className="fn-repeater-actions">
              <button
                type="button"
                className="fn-repeater-toggle"
                onClick={(e) => { e.stopPropagation(); handlers.toggle(item.id); }}
              >
                <ChevronUp size={15} /> Ocultar
              </button>
              {listLength > 1 && (
                <button
                  type="button"
                  className="fn-repeater-del"
                  onClick={(e) => { e.stopPropagation(); handlers.remove(item.id); }}
                  aria-label="Eliminar"
                >
                  <Trash2 size={15} />
                </button>
              )}
            </div>
          </div>
          {children}
        </>
      )}
    </div>
  );

  return (
    <FinanzasShell
      levelTag="NIVEL 3"
      title={title}
      steps={STEPS}
      step={step}
      maxStepReached={maxStepReached}
      onSelectStep={(target) => {
        setErrorMsg('');
        setStep(target);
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
      submitLabel="Finalizar diagnóstico"
      compactNav={true}
      welcomeContent={
        <>
          <span className="fn-welcome-pill">
            <Clock size={14} /> 13 bloques · Diagnóstico integral profundo
          </span>
          <div className="fn-welcome-list">
            <p>Este nivel nos permite profundizar en los detalles y motivaciones detrás de tu estructura financiera.</p>
            <p>Vamos a explorar temas de patrimonio, protección, relaciones y conocimiento financiero, para construir una base sólida para tus futuras decisiones.</p>
          </div>
        </>
      }
      successContent={
        <>
          <h1>¡Diagnóstico completado!</h1>
          <p>Gracias por compartir tu información para {title}.</p>
          <p>Hemos enviado una copia de tus respuestas a tu correo y nuestro equipo revisará tu diagnóstico integrado.</p>
          <div className="bs-success-actions">
            <button
              type="button"
              className="t360-btn-primary"
              onClick={() => navigate('/diagnostico-financiero', { state: { skipConsent: true } })}
            >
              Volver al inicio
            </button>
          </div>
        </>
      }
    >
      {step === 1 && (
        <div className="animate-in">
          <div className="fn-contact-grid">
            <div className="t360-float-field fn-contact-span">
              <span className="t360-float-icon"><User size={18} /></span>
              <input id="fn3-nombre" className="t360-float-input" name="nombre" placeholder=" " value={formData.nombre} onChange={handleChange} required />
              <label htmlFor="fn3-nombre" className="t360-float-label">Nombre *</label>
            </div>
            <div className="t360-float-field">
              <span className="t360-float-icon"><Mail size={18} /></span>
              <input id="fn3-correo" type="email" inputMode="email" className="t360-float-input" name="correo" placeholder=" " value={formData.correo} onChange={handleChange} required />
              <label htmlFor="fn3-correo" className="t360-float-label">Correo electrónico *</label>
            </div>
            <div className="t360-float-field">
              <span className="t360-float-icon"><Phone size={18} /></span>
              <input id="fn3-celular" type="tel" inputMode="tel" className="t360-float-input" name="celular" placeholder=" " value={formData.celular} onChange={handleChange} required />
              <label htmlFor="fn3-celular" className="t360-float-label">Teléfono *</label>
            </div>
          </div>

          <div className="form-group">
            <span className="fn-section-label">Por cada activo (Vivienda, Inmuebles, Vehículos, Empresas, Inversiones, etc):</span>

            {formData.activosList.map((item, idx) =>
              renderRepeaterCard({
                item,
                idx,
                listLength: formData.activosList.length,
                collapsedLabel: item.tipo || `Activo ${idx + 1}`,
                expandedTitle: 'Activo',
                handlers: activosHandlers,
                children: (
                  <div className="form-grid full-width">
                    <div className="form-group">
                      <label>1. Tipo de activo</label>
                      <input type="text" value={item.tipo} onChange={(e) => activosHandlers.change(item.id, 'tipo', e.target.value)} />
                    </div>
                    <div className="form-group">
                      <label>2. Valor aproximado actual ($)</label>
                      <input type="text" inputMode="numeric" value={item.valor} onChange={(e) => activosHandlers.currencyChange(item.id, 'valor', e.target.value)} />
                    </div>
                    <div className="form-group">
                      <label>3. ¿Genera ingresos?</label>
                      {renderSelectGroup(`generaIngresos_${item.id}`, ['Sí', 'No'], item.generaIngresos, (e) => activosHandlers.change(item.id, 'generaIngresos', e.target.value))}
                    </div>
                    {item.generaIngresos === 'Sí' && (
                      <div className="form-group animate-in">
                        <label>4. ¿Cuánto produce aprox.? ($)</label>
                        <input type="text" inputMode="numeric" value={item.cuantoProduce} onChange={(e) => activosHandlers.currencyChange(item.id, 'cuantoProduce', e.target.value)} />
                      </div>
                    )}
                    <div className="form-group">
                      <label>5. ¿Tiene deuda asociada?</label>
                      {renderSelectGroup(`tieneDeuda_${item.id}`, ['Sí', 'No'], item.tieneDeuda, (e) => activosHandlers.change(item.id, 'tieneDeuda', e.target.value))}
                    </div>
                    <div className="form-group">
                      <label>6. ¿Podría convertirse fácilmente en dinero si fuera necesario?</label>
                      {renderSelectGroup(`convertibilidad_${item.id}`, ['Sí.', 'Con cierta dificultad.', 'No.'], item.convertibilidad, (e) => activosHandlers.change(item.id, 'convertibilidad', e.target.value))}
                    </div>
                  </div>
                ),
              })
            )}

            <button
              type="button"
              className="fn-add-btn"
              onClick={() => activosHandlers.add({ tipo: '', valor: '', generaIngresos: '', cuantoProduce: '', tieneDeuda: '', convertibilidad: '' })}
            >
              <Plus size={17} /> Agregar otro activo
            </button>
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="animate-in">
          <p className="fn-sub-desc">Además de la información del Nivel 2, cuéntanos sobre cada deuda importante:</p>

          <div className="form-group" style={{ marginBottom: 20 }}>
            {formData.deudasProfundas.map((item, idx) =>
              renderRepeaterCard({
                item,
                idx,
                listLength: formData.deudasProfundas.length,
                collapsedLabel: item.entidad || `Deuda ${idx + 1}`,
                expandedTitle: 'Deuda',
                handlers: deudasHandlers,
                children: (
                  <div className="form-grid full-width">
                    <div className="form-group">
                      <label>Entidad / Descripción</label>
                      <input type="text" value={item.entidad} onChange={(e) => deudasHandlers.change(item.id, 'entidad', e.target.value)} />
                    </div>
                    <div className="form-group">
                      <label>7. Tasa efectiva del crédito, si se conoce</label>
                      <input type="text" value={item.tasaEfectiva} onChange={(e) => deudasHandlers.change(item.id, 'tasaEfectiva', e.target.value)} />
                    </div>
                    <div className="form-group">
                      <label>8. Fecha aprox. de finalización</label>
                      <input type="text" value={item.fechaFin} onChange={(e) => deudasHandlers.change(item.id, 'fechaFin', e.target.value)} />
                    </div>
                    <div className="form-group">
                      <label>9. Costo de prepago o condiciones especiales</label>
                      <input type="text" value={item.costoPrepago} onChange={(e) => deudasHandlers.change(item.id, 'costoPrepago', e.target.value)} />
                    </div>
                    <div className="form-group">
                      <label>10. ¿Posibilidad de renegociación?</label>
                      {renderSelectGroup(`renegociacion_${item.id}`, ['Sí', 'No', 'No lo sé'], item.renegociacion, (e) => deudasHandlers.change(item.id, 'renegociacion', e.target.value))}
                    </div>
                    <div className="form-group">
                      <label>11. ¿Se utilizó para pagar otra deuda?</label>
                      {renderSelectGroup(`usoParaOtraDeuda_${item.id}`, ['Sí', 'No'], item.usoParaOtraDeuda, (e) => deudasHandlers.change(item.id, 'usoParaOtraDeuda', e.target.value))}
                    </div>
                  </div>
                ),
              })
            )}

            <button
              type="button"
              className="fn-add-btn"
              onClick={() => deudasHandlers.add({ entidad: '', tasaEfectiva: '', fechaFin: '', costoPrepago: '', renegociacion: '', usoParaOtraDeuda: '' })}
            >
              <Plus size={17} /> Agregar otra deuda
            </button>
          </div>

          <div className="form-grid full-width">
            <div className="form-group">
              <label>12. ¿Qué deuda consideras prioritaria y por qué?</label>
              <textarea name="deudaPrioritaria" value={formData.deudaPrioritaria} onChange={handleChange} />
            </div>
            <div className="form-group">
              <label>13. ¿Existe algún crédito que pueda poner en riesgo un activo importante?</label>
              <textarea name="creditoRiesgoActivo" value={formData.creditoRiesgoActivo} onChange={handleChange} />
            </div>
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="animate-in">
          <span className="fn-section-label">14. Clasificar gastos (Valores aprox. mensuales)</span>
          <div className="form-grid" style={{ marginBottom: 20 }}>
            <div className="form-group">
              <label>Esenciales (Vivienda, alimentación, etc) ($)</label>
              <input type="text" inputMode="numeric" name="gastosEsenciales" value={formData.gastosEsenciales} onChange={handleCurrencyChange} />
            </div>
            <div className="form-group">
              <label>Comprometidos (Deudas, seguros) ($)</label>
              <input type="text" inputMode="numeric" name="gastosComprometidos" value={formData.gastosComprometidos} onChange={handleCurrencyChange} />
            </div>
            <div className="form-group">
              <label>Discrecionales (Entretenimiento, estilo de vida) ($)</label>
              <input type="text" inputMode="numeric" name="gastosDiscrecionales" value={formData.gastosDiscrecionales} onChange={handleCurrencyChange} />
            </div>
            <div className="form-group">
              <label>Ocasionales (Viajes, mantenimiento) ($)</label>
              <input type="text" inputMode="numeric" name="gastosOcasionales" value={formData.gastosOcasionales} onChange={handleCurrencyChange} />
            </div>
          </div>

          <div className="form-grid full-width">
            <div className="form-group">
              <label>15. ¿Cuáles podrían reducirse inmediatamente?</label>
              <textarea name="gastosReducirInmediato" value={formData.gastosReducirInmediato} onChange={handleChange} />
            </div>
            <div className="form-group">
              <label>16. ¿Cuáles requieren una decisión estructural? (Ej: vivienda muy costosa, colegio, vehículos)</label>
              <textarea name="gastosDecisionEstructural" value={formData.gastosDecisionEstructural} onChange={handleChange} />
            </div>
            <div className="form-group">
              <label>17. ¿Qué gastos aportan realmente bienestar o valor y cuáles sienten que no?</label>
              <textarea name="gastosBienestar" value={formData.gastosBienestar} onChange={handleChange} />
            </div>
          </div>
        </div>
      )}

      {step === 4 && (
        <div className="animate-in">
          <div className="form-group" style={{ marginBottom: 20 }}>
            <span className="fn-section-label">Por cada inversión:</span>

            {formData.inversionesList.map((item, idx) =>
              renderRepeaterCard({
                item,
                idx,
                listLength: formData.inversionesList.length,
                collapsedLabel: item.tipo || `Inversión ${idx + 1}`,
                expandedTitle: 'Inversión',
                handlers: inversionesHandlers,
                children: (
                  <div className="form-grid full-width">
                    <div className="form-group">
                      <label>18. Tipo</label>
                      <input type="text" value={item.tipo} onChange={(e) => inversionesHandlers.change(item.id, 'tipo', e.target.value)} />
                    </div>
                    <div className="form-group">
                      <label>19. Valor actual ($)</label>
                      <input type="text" inputMode="numeric" value={item.valor} onChange={(e) => inversionesHandlers.currencyChange(item.id, 'valor', e.target.value)} />
                    </div>
                    <div className="form-group">
                      <label>20. Objetivo</label>
                      <input type="text" value={item.objetivo} onChange={(e) => inversionesHandlers.change(item.id, 'objetivo', e.target.value)} />
                    </div>
                    <div className="form-group">
                      <label>21. Horizonte</label>
                      {renderSelectGroup(`horizonte_${item.id}`, ['Menos de un año.', '1–3 años.', '3–5 años.', 'Más de 5 años.'], item.horizonte, (e) => inversionesHandlers.change(item.id, 'horizonte', e.target.value))}
                    </div>
                    <div className="form-group">
                      <label>22. Liquidez</label>
                      <input type="text" value={item.liquidez} onChange={(e) => inversionesHandlers.change(item.id, 'liquidez', e.target.value)} />
                    </div>
                    <div className="form-group">
                      <label>23. Riesgo percibido</label>
                      <input type="text" value={item.riesgo} onChange={(e) => inversionesHandlers.change(item.id, 'riesgo', e.target.value)} />
                    </div>
                    <div className="form-group">
                      <label>24. Rentabilidad esperada/conocida</label>
                      <input type="text" value={item.rentabilidad} onChange={(e) => inversionesHandlers.change(item.id, 'rentabilidad', e.target.value)} />
                    </div>
                    <div className="form-group">
                      <label>25. ¿Comprendes claramente cómo funciona?</label>
                      {renderSelectGroup(`comprension_${item.id}`, ['Sí.', 'Parcialmente.', 'No.'], item.comprension, (e) => inversionesHandlers.change(item.id, 'comprension', e.target.value))}
                    </div>
                  </div>
                ),
              })
            )}

            <button
              type="button"
              className="fn-add-btn"
              onClick={() => inversionesHandlers.add({ tipo: '', valor: '', objetivo: '', horizonte: '', liquidez: '', riesgo: '', rentabilidad: '', comprension: '' })}
            >
              <Plus size={17} /> Agregar otra inversión
            </button>
          </div>

          <div className="form-group">
            <label>26. ¿Qué porcentaje aproximado del patrimonio está concentrado en una sola inversión o activo? (%)</label>
            <input type="text" name="porcentajeConcentrado" value={formData.porcentajeConcentrado} onChange={handleChange} />
          </div>
        </div>
      )}

      {step === 5 && (
        <div className="animate-in">
          <div className="form-group" style={{ marginBottom: 20 }}>
            <span className="fn-section-label">27. Seguros o coberturas actuales (Salud, Vida, Incapacidad, Hogar, Vehículo, Empresa...):</span>

            {formData.segurosList.map((item, idx) =>
              renderRepeaterCard({
                item,
                idx,
                listLength: formData.segurosList.length,
                collapsedLabel: item.tipo || `Seguro ${idx + 1}`,
                expandedTitle: 'Seguro',
                handlers: segurosHandlers,
                children: (
                  <div className="form-grid full-width">
                    <div className="form-group">
                      <label>Tipo de seguro</label>
                      {renderSelectGroup(`tipoSeguro_${item.id}`, ['Salud', 'Vida', 'Incapacidad', 'Hogar', 'Vehículo', 'Empresa', 'Otros'], item.tipo, (e) => segurosHandlers.change(item.id, 'tipo', e.target.value))}
                    </div>
                    <div className="form-group">
                      <label>Cobertura principal</label>
                      <input type="text" value={item.cobertura} onChange={(e) => segurosHandlers.change(item.id, 'cobertura', e.target.value)} />
                    </div>
                    <div className="form-group">
                      <label>Valor asegurado aprox. ($)</label>
                      <input type="text" inputMode="numeric" value={item.valorAsegurado} onChange={(e) => segurosHandlers.currencyChange(item.id, 'valorAsegurado', e.target.value)} />
                    </div>
                    <div className="form-group">
                      <label>Prima mensual o anual ($)</label>
                      <input type="text" inputMode="numeric" value={item.prima} onChange={(e) => segurosHandlers.currencyChange(item.id, 'prima', e.target.value)} />
                    </div>
                    <div className="form-group">
                      <label>Beneficiarios</label>
                      <input type="text" value={item.beneficiarios} onChange={(e) => segurosHandlers.change(item.id, 'beneficiarios', e.target.value)} />
                    </div>
                    <div className="form-group">
                      <label>Vigencia / Renovación</label>
                      <input type="text" value={item.vigencia} onChange={(e) => segurosHandlers.change(item.id, 'vigencia', e.target.value)} />
                    </div>
                  </div>
                ),
              })
            )}

            <button
              type="button"
              className="fn-add-btn"
              onClick={() => segurosHandlers.add({ tipo: '', cobertura: '', valorAsegurado: '', prima: '', beneficiarios: '', vigencia: '' })}
            >
              <Plus size={17} /> Agregar otro seguro
            </button>
          </div>

          <div className="form-grid full-width">
            <div className="form-group">
              <label>28. ¿Quién depende económicamente de los ingresos del hogar?</label>
              <textarea name="dependientesEconomicos" value={formData.dependientesEconomicos} onChange={handleChange} />
            </div>
            <div className="form-group">
              <label>29. Si falleciera o quedara incapacitada la persona que genera el mayor ingreso, ¿qué ocurriría financieramente?</label>
              <textarea name="impactoFallecimiento" value={formData.impactoFallecimiento} onChange={handleChange} />
            </div>
          </div>
        </div>
      )}

      {step === 6 && (
        <div className="animate-in">
          <div className="form-grid full-width">
            <div className="form-group">
              <label>30. ¿A qué edad aprox. quisieras dejar de depender de tu trabajo para vivir?</label>
              <input type="text" name="edadJubilacion" value={formData.edadJubilacion} onChange={handleChange} />
            </div>

            <div className="form-group">
              <label>31. ¿Qué fuentes de ingreso esperas tener en esa etapa?</label>
              <div className="fn-check-grid" style={{ marginTop: 4 }}>
                {Object.keys(formData.fuentesJubilacion).map((k) => (
                  <label key={k} className="checkbox-item">
                    <input
                      type="checkbox"
                      checked={formData.fuentesJubilacion[k]}
                      onChange={handleCheckboxNested('fuentesJubilacion', k)}
                    />
                    <span>{k}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="form-group">
              <label>32. ¿Sabes aproximadamente cuánto necesitarías mensualmente? ($)</label>
              <input type="text" inputMode="numeric" name="necesidadMensualJubilacion" value={formData.necesidadMensualJubilacion} onChange={handleCurrencyChange} />
            </div>
            <div className="form-group">
              <label>33. ¿Estás construyendo actualmente recursos para ese objetivo?</label>
              <textarea name="construyendoRecursos" value={formData.construyendoRecursos} onChange={handleChange} />
            </div>
          </div>
        </div>
      )}

      {step === 7 && (
        <div className="animate-in">
          <div className="form-group">
            <span className="fn-section-label">Por cada obligación significativa (Educación, Vivienda, Viajes, etc):</span>

            {formData.obligacionesList.map((item, idx) =>
              renderRepeaterCard({
                item,
                idx,
                listLength: formData.obligacionesList.length,
                collapsedLabel: item.objetivo || `Obligación ${idx + 1}`,
                expandedTitle: 'Obligación',
                handlers: obligacionesHandlers,
                children: (
                  <div className="form-grid full-width">
                    <div className="form-group">
                      <label>34. Objetivo o compromiso</label>
                      <input type="text" value={item.objetivo} onChange={(e) => obligacionesHandlers.change(item.id, 'objetivo', e.target.value)} />
                    </div>
                    <div className="form-group">
                      <label>35. Fecha esperada</label>
                      <input type="text" value={item.fecha} onChange={(e) => obligacionesHandlers.change(item.id, 'fecha', e.target.value)} />
                    </div>
                    <div className="form-group">
                      <label>36. Valor estimado ($)</label>
                      <input type="text" inputMode="numeric" value={item.valor} onChange={(e) => obligacionesHandlers.currencyChange(item.id, 'valor', e.target.value)} />
                    </div>
                    <div className="form-group">
                      <label>37. Recursos acumulados ($)</label>
                      <input type="text" inputMode="numeric" value={item.recursos} onChange={(e) => obligacionesHandlers.currencyChange(item.id, 'recursos', e.target.value)} />
                    </div>
                    <div className="form-group">
                      <label>38. Déficit pendiente ($)</label>
                      <input type="text" inputMode="numeric" value={item.deficit} onChange={(e) => obligacionesHandlers.currencyChange(item.id, 'deficit', e.target.value)} />
                    </div>
                  </div>
                ),
              })
            )}

            <button
              type="button"
              className="fn-add-btn"
              onClick={() => obligacionesHandlers.add({ objetivo: '', fecha: '', valor: '', recursos: '', deficit: '' })}
            >
              <Plus size={17} /> Agregar otra obligación
            </button>
          </div>
        </div>
      )}

      {step === 8 && (
        <div className="animate-in">
          <div className="form-grid full-width">
            <div className="form-group">
              <label>39. ¿Cuál de estas situaciones podría afectar seriamente tus finanzas?</label>
              <div className="fn-check-grid" style={{ marginTop: 4 }}>
                {Object.keys(formData.riesgosAfectan).map((k) => (
                  <label key={k} className="checkbox-item">
                    <input
                      type="checkbox"
                      checked={formData.riesgosAfectan[k]}
                      onChange={handleCheckboxNested('riesgosAfectan', k)}
                    />
                    <span>{k}</span>
                  </label>
                ))}
              </div>
            </div>
            <div className="form-group">
              <label>40. ¿Qué riesgos están actualmente cubiertos y cuáles no?</label>
              <textarea name="riesgosCubiertos" value={formData.riesgosCubiertos} onChange={handleChange} />
            </div>
          </div>
        </div>
      )}

      {step === 9 && (
        <div className="animate-in">
          <div className="form-grid full-width">
            <div className="form-group">
              <label>41. ¿Qué significa para ti tener suficiente dinero?</label>
              <textarea name="significadoDinero" value={formData.significadoDinero} onChange={handleChange} />
            </div>
            <div className="form-group">
              <label>42. ¿Qué aprendiste sobre dinero durante tu infancia?</label>
              <textarea name="aprendizajeInfancia" value={formData.aprendizajeInfancia} onChange={handleChange} />
            </div>
            <div className="form-group">
              <label>43. ¿Qué situaciones económicas te producen más ansiedad?</label>
              <textarea name="situacionesAnsiedad" value={formData.situacionesAnsiedad} onChange={handleChange} />
            </div>
            <div className="form-group">
              <label>44. ¿En qué situaciones tiendes a gastar más de lo planeado?</label>
              <textarea name="gastoNoPlaneado" value={formData.gastoNoPlaneado} onChange={handleChange} />
            </div>
            <div className="form-group">
              <label>45. ¿Qué comportamiento financiero quisieras cambiar?</label>
              <textarea name="comportamientoCambiar" value={formData.comportamientoCambiar} onChange={handleChange} />
            </div>
            <div className="form-group">
              <label>46. ¿Qué decisión importante estás evitando?</label>
              <textarea name="decisionEvitando" value={formData.decisionEvitando} onChange={handleChange} />
            </div>
          </div>
        </div>
      )}

      {step === 10 && (
        <div className="animate-in">
          <div className="form-grid full-width">
            <div className="form-group">
              <label>¿Aplica dinámica de pareja o familia para estas finanzas?</label>
              {renderSelectGroup('aplicaDineroPareja', ['Sí', 'No', 'Prefiero conversarlo personalmente.'], formData.aplicaDineroPareja, handleChange)}
            </div>

            {formData.aplicaDineroPareja === 'Sí' && (
              <>
                <div className="form-group animate-in">
                  <label>47. ¿Cómo toman las decisiones financieras importantes?</label>
                  {renderSelectGroup('tomaDecisiones', ['Una persona decide.', 'Cada uno decide sobre sus cosas.', 'Conversamos las decisiones importantes.', 'No tenemos un sistema claro.'], formData.tomaDecisiones, handleChange)}
                </div>
                <div className="form-group animate-in">
                  <label>48. ¿Tienen cuentas conjuntas, separadas o una combinación?</label>
                  {renderSelectGroup('cuentasPareja', ['Conjuntas', 'Separadas', 'Combinación'], formData.cuentasPareja, handleChange)}
                </div>
                <div className="form-group animate-in">
                  <label>49. ¿Existen diferencias importantes en la forma de manejar el dinero?</label>
                  <textarea name="diferenciasManejo" value={formData.diferenciasManejo} onChange={handleChange} />
                </div>
                <div className="form-group animate-in">
                  <label>50. ¿Qué conversaciones relacionadas con dinero suelen ser difíciles?</label>
                  <textarea name="conversacionesDificiles" value={formData.conversacionesDificiles} onChange={handleChange} />
                </div>
                <div className="form-group animate-in">
                  <label>51. ¿Hay compromisos, deudas o gastos que uno de los integrantes desconozca?</label>
                  <textarea name="desconocimientoGastos" value={formData.desconocimientoGastos} onChange={handleChange} />
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {step === 11 && (
        <div className="animate-in">
          <p className="fn-sub-desc">Califica del 1 al 5 (1 = No lo conozco, 5 = Lo comprendo y puedo utilizarlo):</p>
          <div className="fn-know-box">
            {[
              { k: 'presupuesto', label: '52. Presupuesto' },
              { k: 'flujo', label: '53. Flujo de caja' },
              { k: 'tasas', label: '54. Tasas de interés' },
              { k: 'endeudamiento', label: '55. Endeudamiento' },
              { k: 'inversion', label: '56. Inversión' },
              { k: 'riesgo', label: '57. Riesgo y rentabilidad' },
              { k: 'inflacion', label: '58. Inflación' },
              { k: 'seguros', label: '59. Seguros' },
              { k: 'jubilacion', label: '60. Planeación de jubilación' },
              { k: 'impuestos', label: '61. Impuestos básicos (relacionados con decisiones)' },
            ].map(({ k, label }) => (
              <div key={k} className="fn-know-row form-group">
                <label>{label}</label>
                {renderScale(k, formData.conocimiento[k], handleConocimientoChange)}
              </div>
            ))}
          </div>
        </div>
      )}

      {step === 12 && (
        <div className="animate-in">
          <div className="form-grid full-width">
            <div className="form-group">
              <label>62. ¿Existe actualmente alguna de estas situaciones?</label>
              <div className="fn-check-grid" style={{ marginTop: 4 }}>
                {Object.keys(formData.situacionesEspeciales).map((k) => (
                  <label key={k} className="checkbox-item">
                    <input
                      type="checkbox"
                      checked={formData.situacionesEspeciales[k]}
                      onChange={handleCheckboxNested('situacionesEspeciales', k)}
                    />
                    <span>{k}</span>
                  </label>
                ))}
              </div>
            </div>
            <div className="form-group">
              <label>63. ¿Cómo puede afectar esta situación tus finanzas?</label>
              <textarea name="impactoSituacion" value={formData.impactoSituacion} onChange={handleChange} />
            </div>
          </div>
        </div>
      )}

      {step === 13 && (
        <div className="animate-in">
          <div className="form-grid full-width">
            <div className="form-group">
              <label>64. ¿Qué es lo que más te preocupa actualmente?</label>
              <textarea name="preocupacionActual" value={formData.preocupacionActual} onChange={handleChange} />
            </div>
            <div className="form-group">
              <label>65. ¿Cuál sería tu prioridad financiera número uno?</label>
              <textarea name="prioridadNumeroUno" value={formData.prioridadNumeroUno} onChange={handleChange} />
            </div>
            <div className="form-group">
              <label>66. ¿Qué decisión importante necesitas tomar durante los próximos meses?</label>
              <textarea name="decisionProximosMeses" value={formData.decisionProximosMeses} onChange={handleChange} />
            </div>
            <div className="form-group">
              <label>67. ¿Qué te gustaría aprender o comprender mejor sobre dinero?</label>
              <textarea name="aprenderDinero" value={formData.aprenderDinero} onChange={handleChange} />
            </div>
            <div className="form-group">
              <label>68. ¿Qué tendría que ocurrir para sentir que tus finanzas están realmente bajo control?</label>
              <textarea name="controlFinanzas" value={formData.controlFinanzas} onChange={handleChange} />
            </div>
          </div>
        </div>
      )}
    </FinanzasShell>
  );
};

export default FinanzasNivel3;
