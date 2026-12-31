import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ChevronDown,
  ChevronUp,
  Plus,
  Trash2,
  TrendingUp,
  AlertTriangle,
  ShieldCheck,
  User,
  Mail,
  Phone,
  Clock,
} from 'lucide-react';
import { supabase } from '../supabaseClient';
import FinanzasShell from '../components/FinanzasShell';

const DRAFT_KEY = 'finanzasDraft_n2_v1';

const STEPS = [
  { id: 1, short: 'Ingresos', title: 'A. Datos iniciales e ingresos' },
  { id: 2, short: 'Gastos', title: 'B. Gastos' },
  { id: 3, short: 'Flujo mensual', title: 'C. Flujo mensual' },
  { id: 4, short: 'Deudas', title: 'D. Deudas' },
  { id: 5, short: 'Ahorros y fondo', title: 'E. Ahorros, liquidez y fondo de emergencia' },
  { id: 6, short: 'Activos', title: 'G. Activos principales' },
  { id: 7, short: 'Objetivos', title: 'H. Objetivos' },
];

const INITIAL_FORM_DATA = {
  nombre: '',
  correo: '',
  celular: '',
  generadores: [{ id: 1, nombre: '', actividad: '', ingresoAprox: '', tipo: '', promedioVariacion: '', otrasFuentes: '', isExpanded: true }],
  estabilidadIngresos: '',
  cambiosIngresos: '',
  cambiosComentarios: '',
  gastosMensuales: {
    Vivienda: { valor: '', condicion: '' },
    'Servicios públicos y adm.': { valor: '', condicion: '' },
    Alimentación: { valor: '', condicion: '' },
    Transporte: { valor: '', condicion: '' },
    Educación: { valor: '', condicion: '' },
    Salud: { valor: '', condicion: '' },
    Seguros: { valor: '', condicion: '' },
    'Hijos y dependientes': { valor: '', condicion: '' },
    'Ayudas familiares': { valor: '', condicion: '' },
    'Empleados del hogar': { valor: '', condicion: '' },
    Mascotas: { valor: '', condicion: '' },
    'Internet y telefonía': { valor: '', condicion: '' },
    'Restaurantes y domicilios': { valor: '', condicion: '' },
    Entretenimiento: { valor: '', condicion: '' },
    'Ropa y compras': { valor: '', condicion: '' },
    Suscripciones: { valor: '', condicion: '' },
    Otros: { valor: '', condicion: '' },
  },
  gastosAnuales: '',
  gastosImprevistos: '',
  gastosReducir: '',
  flujoMensual: {
    ingresosTotales: { valor: '', condicion: '' },
    gastosTotales: { valor: '', condicion: '' },
    pagoDeudas: { valor: '', condicion: '' },
    ahorro: { valor: '', condicion: '' },
    inversiones: { valor: '', condicion: '' },
    sobrante: { valor: '', condicion: '' },
  },
  terminoMes: '',
  faltanteOrigen: '',
  tieneDeudas: '',
  deudas: [{ id: 1, tipo: '', entidad: '', saldo: '', cuota: '', tasa: '', tiempo: '', estado: '', garantia: '', preocupacion: 0, pagaMinimo: '', isExpanded: true }],
  liquidez: { cuentas: '', efectivo: '', cdt: '', fondos: '', otras: '' },
  ahorroMensual: '',
  metodoAhorro: '',
  fondoEmergenciaExiste: '',
  fondoEmergenciaValor: '',
  fondoEmergenciaMeses: '',
  fondoEmergenciaCrisis: '',
  activos: { vivienda: '', inmuebles: '', vehiculos: '', ahorros: '', inversiones: '', negocios: '', participaciones: '', otros: '' },
  activosConDeuda: '',
  objetivosTres: '',
  objetivosDoceMeses: '',
  proximosGastos: [{ id: 1, que: '', cuando: '', valor: '', isExpanded: true }],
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
        gastosMensuales: { ...INITIAL_FORM_DATA.gastosMensuales, ...(parsed.formData.gastosMensuales || {}) },
        flujoMensual: { ...INITIAL_FORM_DATA.flujoMensual, ...(parsed.formData.flujoMensual || {}) },
        liquidez: { ...INITIAL_FORM_DATA.liquidez, ...(parsed.formData.liquidez || {}) },
        activos: { ...INITIAL_FORM_DATA.activos, ...(parsed.formData.activos || {}) },
      },
      step: Math.min(Math.max(Number(parsed.step) || 0, 0), STEPS.length),
      maxStepReached: Math.min(Math.max(Number(parsed.maxStepReached) || 1, 1), STEPS.length),
      acceptedPrivacy: Boolean(parsed.acceptedPrivacy),
    };
  } catch {
    return null;
  }
};

const FinanzasNivel2 = () => {
  const navigate = useNavigate();
  const title = 'Nivel 2. Mapa financiero';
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

  // --- Handlers ---
  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
  };

  const handleCurrencyChange = (e) => {
    const { name, value } = e.target;
    const rawValue = value.replace(/\D/g, '');
    const formattedValue = rawValue ? new Intl.NumberFormat('es-CO').format(rawValue) : '';
    setFormData((prev) => ({ ...prev, [name]: formattedValue }));
  };

  const handleNestedCurrencyChange = (category, field) => (e) => {
    const rawValue = e.target.value.replace(/\D/g, '');
    const formattedValue = rawValue ? new Intl.NumberFormat('es-CO').format(rawValue) : '';
    setFormData((prev) => ({
      ...prev,
      [category]: { ...prev[category], [field]: { ...prev[category][field], valor: formattedValue } },
    }));
  };

  const handleNestedConditionChange = (category, field, condicion) => () => {
    setFormData((prev) => ({
      ...prev,
      [category]: {
        ...prev[category],
        [field]: {
          valor: condicion ? '' : prev[category][field].valor,
          condicion,
        },
      },
    }));
  };

  const handleLiquidezActivosChange = (category, field) => (e) => {
    const rawValue = e.target.value.replace(/\D/g, '');
    const formattedValue = rawValue ? new Intl.NumberFormat('es-CO').format(rawValue) : '';
    setFormData((prev) => ({
      ...prev,
      [category]: { ...prev[category], [field]: formattedValue },
    }));
  };

  // Generadores dinámicos
  const handleGeneradorChange = (id, field, value) => {
    setFormData((prev) => ({
      ...prev,
      generadores: prev.generadores.map((g) => (g.id === id ? { ...g, [field]: value } : g)),
    }));
  };
  const handleGeneradorCurrencyChange = (id, field, value) => {
    const rawValue = value.replace(/\D/g, '');
    const formattedValue = rawValue ? new Intl.NumberFormat('es-CO').format(rawValue) : '';
    handleGeneradorChange(id, field, formattedValue);
  };
  const toggleGenerador = (id) => {
    setFormData((prev) => ({
      ...prev,
      generadores: prev.generadores.map((g) => (g.id === id ? { ...g, isExpanded: !g.isExpanded } : g)),
    }));
  };
  const addGenerador = () => {
    setFormData((prev) => ({
      ...prev,
      generadores: [
        ...prev.generadores.map((g) => ({ ...g, isExpanded: false })),
        { id: Date.now(), nombre: '', actividad: '', ingresoAprox: '', tipo: '', promedioVariacion: '', otrasFuentes: '', isExpanded: true },
      ],
    }));
  };
  const removeGenerador = (id) => {
    if (formData.generadores.length > 1) {
      setFormData((prev) => ({
        ...prev,
        generadores: prev.generadores.filter((g) => g.id !== id),
      }));
    }
  };

  // Deudas dinámicas
  const handleDeudaChange = (id, field, value) => {
    setFormData((prev) => ({
      ...prev,
      deudas: prev.deudas.map((d) => (d.id === id ? { ...d, [field]: value } : d)),
    }));
  };
  const handleDeudaCurrencyChange = (id, field, value) => {
    const rawValue = value.replace(/\D/g, '');
    const formattedValue = rawValue ? new Intl.NumberFormat('es-CO').format(rawValue) : '';
    handleDeudaChange(id, field, formattedValue);
  };
  const toggleDeuda = (id) => {
    setFormData((prev) => ({
      ...prev,
      deudas: prev.deudas.map((d) => (d.id === id ? { ...d, isExpanded: !d.isExpanded } : d)),
    }));
  };
  const addDeuda = () => {
    setFormData((prev) => ({
      ...prev,
      deudas: [
        ...prev.deudas.map((d) => ({ ...d, isExpanded: false })),
        { id: Date.now(), tipo: '', entidad: '', saldo: '', cuota: '', tasa: '', tiempo: '', estado: '', garantia: '', preocupacion: 0, pagaMinimo: '', isExpanded: true },
      ],
    }));
  };
  const removeDeuda = (id) => {
    if (formData.deudas.length > 1) {
      setFormData((prev) => ({
        ...prev,
        deudas: prev.deudas.filter((d) => d.id !== id),
      }));
    }
  };

  // Próximos Gastos dinámicos
  const handleProximoGastoChange = (id, field, value) => {
    setFormData((prev) => ({
      ...prev,
      proximosGastos: prev.proximosGastos.map((g) => (g.id === id ? { ...g, [field]: value } : g)),
    }));
  };
  const handleProximoGastoCurrencyChange = (id, field, value) => {
    const rawValue = value.replace(/\D/g, '');
    const formattedValue = rawValue ? new Intl.NumberFormat('es-CO').format(rawValue) : '';
    handleProximoGastoChange(id, field, formattedValue);
  };
  const toggleProximoGasto = (id) => {
    setFormData((prev) => ({
      ...prev,
      proximosGastos: prev.proximosGastos.map((g) => (g.id === id ? { ...g, isExpanded: !g.isExpanded } : g)),
    }));
  };
  const addProximoGasto = () => {
    setFormData((prev) => ({
      ...prev,
      proximosGastos: [
        ...prev.proximosGastos.map((g) => ({ ...g, isExpanded: false })),
        { id: Date.now(), que: '', cuando: '', valor: '', isExpanded: true },
      ],
    }));
  };
  const removeProximoGasto = (id) => {
    if (formData.proximosGastos.length > 1) {
      setFormData((prev) => ({
        ...prev,
        proximosGastos: prev.proximosGastos.filter((g) => g.id !== id),
      }));
    }
  };

  const renderSelectGroup = (name, options, value, onChange) => (
    <select name={name} value={value} onChange={onChange} required>
      <option value="" disabled>Selecciona una opción...</option>
      {options.map((opt, idx) => (
        <option key={idx} value={opt}>{opt}</option>
      ))}
    </select>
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
        { question: 'Generadores de Ingreso', answer: formData.generadores.map((g) => `${g.nombre || 'N/A'}: $${g.ingresoAprox} (${g.tipo})`).join(' | ') },
        { question: 'Estabilidad de Ingresos', answer: formData.estabilidadIngresos },
        { question: 'Gastos Mensuales', answer: Object.entries(formData.gastosMensuales).filter(([, v]) => v.valor).map(([k, v]) => `${k}: $${v.valor}`).join(' | ') },
        { question: 'Total Activos', answer: Object.entries(formData.activos).filter(([, v]) => v).map(([k, v]) => `${k}: $${v}`).join(' | ') },
        { question: 'Tiene Deudas', answer: formData.tieneDeudas },
        { question: 'Deudas', answer: formData.tieneDeudas === 'Sí' ? formData.deudas.map((d) => `${d.entidad}: Saldo $${d.saldo}, Cuota $${d.cuota}`).join(' | ') : 'No' },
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
      setErrorMsg('No se pudo procesar tu evaluación. Revisa tu conexión e intenta de nuevo.');
    } finally {
      setLoading(false);
    }
  };

  // --- Calculations for Dashboard ---
  const parseCurrency = (str) => parseInt(String(str || '').replace(/\D/g, ''), 10) || 0;
  const calculateResult = () => {
    let ingresoTotal = 0;
    formData.generadores.forEach((g) => { ingresoTotal += parseCurrency(g.ingresoAprox); });

    let gastoTotal = 0;
    Object.values(formData.gastosMensuales).forEach((g) => { gastoTotal += parseCurrency(g.valor); });

    let pagoDeuda = 0;
    if (formData.tieneDeudas === 'Sí') {
      formData.deudas.forEach((d) => { pagoDeuda += parseCurrency(d.cuota); });
    }

    const excedente = ingresoTotal - gastoTotal - pagoDeuda;

    let totalActivos = 0;
    Object.values(formData.activos).forEach((a) => { totalActivos += parseCurrency(a); });

    let totalLiquidez = 0;
    Object.values(formData.liquidez).forEach((l) => { totalLiquidez += parseCurrency(l); });

    let deudaTotal = 0;
    if (formData.tieneDeudas === 'Sí') {
      formData.deudas.forEach((d) => { deudaTotal += parseCurrency(d.saldo); });
    }

    const patrimonioNeto = totalActivos - deudaTotal;
    const ahorroMensual = parseCurrency(formData.ahorroMensual);
    const tasaAhorro = ingresoTotal > 0 ? (ahorroMensual / ingresoTotal) * 100 : 0;
    const cargaDeuda = ingresoTotal > 0 ? (pagoDeuda / ingresoTotal) * 100 : 0;
    const valorFondo = parseCurrency(formData.fondoEmergenciaValor);
    const mesesFondo = gastoTotal > 0 ? valorFondo / gastoTotal : 0;

    return {
      ingresoTotal,
      gastoTotal,
      pagoDeuda,
      excedente,
      tasaAhorro,
      cargaDeuda,
      totalLiquidez,
      deudaTotal,
      totalActivos,
      patrimonioNeto,
      mesesFondo,
    };
  };

  const res = step === stepCount + 1 ? calculateResult() : null;

  return (
    <FinanzasShell
      levelTag="NIVEL 2"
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
      submitLabel="Procesar resultados"
      welcomeContent={
        <>
          <span className="fn-welcome-pill">
            <Clock size={14} /> 7 bloques · Duración aproximada: 10 minutos
          </span>
          <div className="fn-welcome-list">
            <p>Ahora queremos ponerle algunos números a lo que conversamos.</p>
            <p>No necesitas tener cifras perfectas. Los valores aproximados son suficientes para empezar.</p>
            <p>Si desconoces algún dato, puedes responder:</p>
            <ul>
              <li>No lo sé.</li>
              <li>No estoy seguro/a.</li>
              <li>Necesito revisarlo.</li>
              <li>No aplica.</li>
            </ul>
            <p>Esa información pendiente también hará parte de nuestro trabajo.</p>
          </div>
        </>
      }
      successContent={
        res && (
          <>
            <h1>Diagnóstico completado</h1>
            <p>A continuación tienes el resumen calculado con tus cifras actuales.</p>

            <div className="fn-kpi-grid">
              <div className="fn-kpi-card">
                <h3><TrendingUp size={17} /> Flujo mensual</h3>
                <p><strong>Ingresos:</strong> ${new Intl.NumberFormat('es-CO').format(res.ingresoTotal)}</p>
                <p><strong>Gastos:</strong> ${new Intl.NumberFormat('es-CO').format(res.gastoTotal)}</p>
                <p><strong>Deudas:</strong> ${new Intl.NumberFormat('es-CO').format(res.pagoDeuda)}</p>
                <hr />
                <p className={res.excedente >= 0 ? 'fn-kpi-positive' : 'fn-kpi-negative'}>
                  <strong>Excedente:</strong> ${new Intl.NumberFormat('es-CO').format(res.excedente)}
                </p>
              </div>

              <div className="fn-kpi-card">
                <h3><AlertTriangle size={17} /> Ratios clave</h3>
                <p><strong>Tasa de ahorro:</strong> {res.tasaAhorro.toFixed(1)}%</p>
                <p><strong>Carga de deuda:</strong> {res.cargaDeuda.toFixed(1)}%</p>
                <p><strong>Gastos fijos/Ingresos:</strong> {res.ingresoTotal > 0 ? ((res.gastoTotal / res.ingresoTotal) * 100).toFixed(1) : 0}%</p>
                <hr />
                <p><strong>Dependencia:</strong> {formData.generadores.length === 1 ? 'Alta (1 fuente)' : 'Baja (múltiples)'}</p>
              </div>

              <div className="fn-kpi-card">
                <h3><ShieldCheck size={17} /> Balance general</h3>
                <p><strong>Activos totales:</strong> ${new Intl.NumberFormat('es-CO').format(res.totalActivos)}</p>
                <p><strong>Deuda total:</strong> ${new Intl.NumberFormat('es-CO').format(res.deudaTotal)}</p>
                <p><strong>Liquidez disp.:</strong> ${new Intl.NumberFormat('es-CO').format(res.totalLiquidez)}</p>
                <hr />
                <p><strong>Patrimonio neto:</strong> ${new Intl.NumberFormat('es-CO').format(res.patrimonioNeto)}</p>
                <p><strong>Meses de fondo:</strong> {res.mesesFondo.toFixed(1)} meses</p>
              </div>
            </div>

            <div className="bs-success-actions">
              <button
                type="button"
                className="t360-btn-primary"
                onClick={() => navigate('/diagnostico-financiero', { state: { skipConsent: true } })}
              >
                Finalizar y volver a niveles
              </button>
            </div>
          </>
        )
      }
    >
      {step === 1 && (
        <div className="animate-in">
          <div className="fn-contact-grid">
            <div className="t360-float-field fn-contact-span">
              <span className="t360-float-icon"><User size={18} /></span>
              <input id="fn2-nombre" className="t360-float-input" name="nombre" placeholder=" " value={formData.nombre} onChange={handleChange} required />
              <label htmlFor="fn2-nombre" className="t360-float-label">Nombre completo *</label>
            </div>
            <div className="t360-float-field">
              <span className="t360-float-icon"><Mail size={18} /></span>
              <input id="fn2-correo" type="email" inputMode="email" className="t360-float-input" name="correo" placeholder=" " value={formData.correo} onChange={handleChange} required />
              <label htmlFor="fn2-correo" className="t360-float-label">Correo electrónico *</label>
            </div>
            <div className="t360-float-field">
              <span className="t360-float-icon"><Phone size={18} /></span>
              <input id="fn2-celular" type="tel" inputMode="tel" className="t360-float-input" name="celular" placeholder=" " value={formData.celular} onChange={handleChange} required />
              <label htmlFor="fn2-celular" className="t360-float-label">Teléfono / WhatsApp *</label>
            </div>
          </div>

          <div className="form-group">
            <span className="fn-section-label">1. ¿Quiénes generan actualmente ingresos en el hogar?</span>

            {formData.generadores.map((gen, idx) => (
              <div
                key={gen.id}
                className={`fn-repeater-card ${gen.isExpanded ? '' : 'is-collapsed'}`}
                onClick={() => !gen.isExpanded && toggleGenerador(gen.id)}
              >
                {!gen.isExpanded ? (
                  <div className="fn-repeater-head">
                    <span className="fn-repeater-title">{gen.nombre || `Generador de ingreso ${idx + 1}`}</span>
                    <div className="fn-repeater-actions">
                      <button type="button" className="fn-repeater-toggle" onClick={(e) => { e.stopPropagation(); toggleGenerador(gen.id); }}>
                        <ChevronDown size={15} /> Ver
                      </button>
                      {formData.generadores.length > 1 && (
                        <button type="button" className="fn-repeater-del" onClick={(e) => { e.stopPropagation(); removeGenerador(gen.id); }} aria-label="Eliminar">
                          <Trash2 size={15} />
                        </button>
                      )}
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="fn-repeater-head is-expanded">
                      <h4 className="fn-repeater-title">Generador de ingreso {idx + 1}</h4>
                      <div className="fn-repeater-actions">
                        <button type="button" className="fn-repeater-toggle" onClick={(e) => { e.stopPropagation(); toggleGenerador(gen.id); }}>
                          <ChevronUp size={15} /> Ocultar
                        </button>
                        {formData.generadores.length > 1 && (
                          <button type="button" className="fn-repeater-del" onClick={(e) => { e.stopPropagation(); removeGenerador(gen.id); }} aria-label="Eliminar">
                            <Trash2 size={15} />
                          </button>
                        )}
                      </div>
                    </div>
                    <div className="form-grid">
                      <div className="form-group"><label>Nombre</label><input type="text" value={gen.nombre} onChange={(e) => handleGeneradorChange(gen.id, 'nombre', e.target.value)} required /></div>
                      <div className="form-group"><label>Actividad u ocupación</label><input type="text" value={gen.actividad} onChange={(e) => handleGeneradorChange(gen.id, 'actividad', e.target.value)} required /></div>
                      <div className="form-group"><label>Ingreso mensual aproximado ($)</label><input type="text" inputMode="numeric" value={gen.ingresoAprox} onChange={(e) => handleGeneradorCurrencyChange(gen.id, 'ingresoAprox', e.target.value)} required /></div>
                      <div className="form-group">
                        <label>¿Es fijo, variable o combinado?</label>
                        {renderSelectGroup(`tipo_${gen.id}`, ['Fijo', 'Variable', 'Combinado'], gen.tipo, (e) => handleGeneradorChange(gen.id, 'tipo', e.target.value))}
                      </div>
                      {['Variable', 'Combinado'].includes(gen.tipo) && (
                        <div className="form-group animate-in"><label>Si varía: promedio aprox. últimos meses ($)</label><input type="text" inputMode="numeric" value={gen.promedioVariacion} onChange={(e) => handleGeneradorCurrencyChange(gen.id, 'promedioVariacion', e.target.value)} required /></div>
                      )}
                      <div className="form-group"><label>Otras fuentes de ingreso</label><input type="text" value={gen.otrasFuentes} onChange={(e) => handleGeneradorChange(gen.id, 'otrasFuentes', e.target.value)} /></div>
                    </div>
                  </>
                )}
              </div>
            ))}

            <button type="button" className="fn-add-btn" onClick={addGenerador}>
              <Plus size={17} /> Agregar otra persona
            </button>
          </div>

          <div className="form-grid full-width" style={{ marginTop: 22 }}>
            <div className="form-group">
              <label>2. ¿Qué tan estables consideras actualmente los ingresos del hogar?</label>
              {renderSelectGroup('estabilidadIngresos', ['Muy estables.', 'Relativamente estables.', 'Variables.', 'Muy variables o inciertos.'], formData.estabilidadIngresos, handleChange)}
            </div>
            <div className="form-group">
              <label>3. ¿Esperas cambios importantes en los ingresos durante los próximos 12 meses?</label>
              {renderSelectGroup('cambiosIngresos', ['Sí, probablemente aumentarán.', 'Sí, probablemente disminuirán.', 'Puede desaparecer alguna fuente.', 'Esperamos crear una nueva fuente.', 'No esperamos cambios importantes.', 'No sabemos.'], formData.cambiosIngresos, handleChange)}
            </div>
            <div className="form-group">
              <label>Comentarios adicionales (opcional)</label>
              <textarea name="cambiosComentarios" value={formData.cambiosComentarios} onChange={handleChange} />
            </div>
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="animate-in">
          <div className="form-group">
            <span className="fn-section-label">4. Indica aproximadamente cuánto gastan cada mes en:</span>

            {Object.keys(formData.gastosMensuales).map((cat) => (
              <div key={cat} className="fn-row-box">
                <div className="fn-row-flex">
                  <div className="fn-row-name">{cat}</div>
                  <div style={{ flex: '1 1 140px' }}>
                    <input
                      type="text"
                      inputMode="numeric"
                      placeholder="$ Valor aproximado"
                      value={formData.gastosMensuales[cat].valor}
                      onChange={handleNestedCurrencyChange('gastosMensuales', cat)}
                      disabled={formData.gastosMensuales[cat].condicion !== ''}
                      style={{ opacity: formData.gastosMensuales[cat].condicion !== '' ? 0.45 : 1 }}
                    />
                  </div>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
                    <label className="checkbox-item" style={{ padding: '7px 10px', fontSize: '0.78rem' }}>
                      <input type="radio" checked={formData.gastosMensuales[cat].condicion === 'No lo sé'} onChange={handleNestedConditionChange('gastosMensuales', cat, 'No lo sé')} />
                      <span>No lo sé</span>
                    </label>
                    <label className="checkbox-item" style={{ padding: '7px 10px', fontSize: '0.78rem' }}>
                      <input type="radio" checked={formData.gastosMensuales[cat].condicion === 'No aplica'} onChange={handleNestedConditionChange('gastosMensuales', cat, 'No aplica')} />
                      <span>No aplica</span>
                    </label>
                    {formData.gastosMensuales[cat].condicion !== '' && (
                      <button type="button" className="fn-row-clear-btn" onClick={handleNestedConditionChange('gastosMensuales', cat, '')}>
                        Deshacer
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="form-grid full-width" style={{ marginTop: 18 }}>
            <div className="form-group">
              <label>
                5. ¿Qué gastos importantes aparecen durante el año pero no todos los meses? (Valor anual aproximado)
                <span className="help-text">Ej: Impuestos, matrículas, seguros, viajes, etc.</span>
              </label>
              <textarea name="gastosAnuales" value={formData.gastosAnuales} onChange={handleChange} placeholder="Ej: Impuestos de vehículo $1.000.000..." />
            </div>
            <div className="form-group">
              <label>6. ¿Qué gastos aparecen frecuentemente sin que los hayan planeado?</label>
              <textarea name="gastosImprevistos" value={formData.gastosImprevistos} onChange={handleChange} />
            </div>
            <div className="form-group">
              <label>7. ¿Hay gastos que actualmente consideres excesivos o que quisieras reducir?</label>
              <textarea name="gastosReducir" value={formData.gastosReducir} onChange={handleChange} />
            </div>
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="animate-in">
          <div className="form-group">
            <span className="fn-section-label">8. En un mes normal:</span>

            {['ingresosTotales', 'gastosTotales', 'pagoDeudas', 'ahorro', 'inversiones', 'sobrante'].map((cat) => (
              <div key={cat} className="fn-row-box">
                <div className="fn-row-flex">
                  <div className="fn-row-name">{cat.replace(/([A-Z])/g, ' $1').trim()}</div>
                  <div style={{ flex: '1 1 140px' }}>
                    <input
                      type="text"
                      inputMode="numeric"
                      placeholder="$ Valor aproximado"
                      value={formData.flujoMensual[cat].valor}
                      onChange={handleNestedCurrencyChange('flujoMensual', cat)}
                      disabled={formData.flujoMensual[cat].condicion !== ''}
                      style={{ opacity: formData.flujoMensual[cat].condicion !== '' ? 0.45 : 1 }}
                    />
                  </div>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
                    <label className="checkbox-item" style={{ padding: '7px 10px', fontSize: '0.78rem' }}>
                      <input type="radio" checked={formData.flujoMensual[cat].condicion === 'No lo sé'} onChange={handleNestedConditionChange('flujoMensual', cat, 'No lo sé')} />
                      <span>No lo sé</span>
                    </label>
                    {formData.flujoMensual[cat].condicion !== '' && (
                      <button type="button" className="fn-row-clear-btn" onClick={handleNestedConditionChange('flujoMensual', cat, '')}>
                        Deshacer
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="form-grid full-width" style={{ marginTop: 18 }}>
            <div className="form-group">
              <label>9. Normalmente el mes termina:</label>
              {renderSelectGroup('terminoMes', ['Con excedente.', 'Casi exactamente equilibrado.', 'Con un pequeño faltante.', 'Con un faltante importante.', 'Depende del mes.', 'No lo sabemos.'], formData.terminoMes, handleChange)}
            </div>
            <div className="form-group">
              <label>10. Si falta dinero, normalmente ¿de dónde sale?</label>
              {renderSelectGroup('faltanteOrigen', ['Tarjeta de crédito.', 'Otros créditos.', 'Ahorros.', 'Ayuda de familiares.', 'Ingresos adicionales.', 'Dejamos pagos pendientes.', 'Otra alternativa.', 'No aplica (no suele faltar)'], formData.faltanteOrigen, handleChange)}
            </div>
          </div>
        </div>
      )}

      {step === 4 && (
        <div className="animate-in">
          <div className="form-group" style={{ marginBottom: 18 }}>
            <label>11. ¿Tienes actualmente deudas?</label>
            {renderSelectGroup('tieneDeudas', ['Sí', 'No'], formData.tieneDeudas, handleChange)}
          </div>

          {formData.tieneDeudas === 'Sí' && (
            <div className="form-group animate-in">
              <span className="fn-section-label">Por cada deuda importante:</span>

              {formData.deudas.map((d, idx) => (
                <div
                  key={d.id}
                  className={`fn-repeater-card ${d.isExpanded ? '' : 'is-collapsed'}`}
                  onClick={() => !d.isExpanded && toggleDeuda(d.id)}
                >
                  {!d.isExpanded ? (
                    <div className="fn-repeater-head">
                      <span className="fn-repeater-title">{d.entidad || `Deuda ${idx + 1}`}</span>
                      <div className="fn-repeater-actions">
                        <button type="button" className="fn-repeater-toggle" onClick={(e) => { e.stopPropagation(); toggleDeuda(d.id); }}>
                          <ChevronDown size={15} /> Ver
                        </button>
                        {formData.deudas.length > 1 && (
                          <button type="button" className="fn-repeater-del" onClick={(e) => { e.stopPropagation(); removeDeuda(d.id); }} aria-label="Eliminar">
                            <Trash2 size={15} />
                          </button>
                        )}
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="fn-repeater-head is-expanded">
                        <h4 className="fn-repeater-title">Deuda {idx + 1}</h4>
                        <div className="fn-repeater-actions">
                          <button type="button" className="fn-repeater-toggle" onClick={(e) => { e.stopPropagation(); toggleDeuda(d.id); }}>
                            <ChevronUp size={15} /> Ocultar
                          </button>
                          {formData.deudas.length > 1 && (
                            <button type="button" className="fn-repeater-del" onClick={(e) => { e.stopPropagation(); removeDeuda(d.id); }} aria-label="Eliminar">
                              <Trash2 size={15} />
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="form-grid">
                        <div className="form-group">
                          <label>12. Tipo</label>
                          {renderSelectGroup(`tipo_${d.id}`, ['Vivienda.', 'Vehículo.', 'Tarjeta de crédito.', 'Libre inversión.', 'Consumo.', 'Educación.', 'Empresarial.', 'Familiar.', 'Otra.'], d.tipo, (e) => handleDeudaChange(d.id, 'tipo', e.target.value))}
                        </div>
                        <div className="form-group"><label>13. Entidad o acreedor</label><input type="text" value={d.entidad} onChange={(e) => handleDeudaChange(d.id, 'entidad', e.target.value)} /></div>
                        <div className="form-group"><label>14. Saldo aproximado ($)</label><input type="text" inputMode="numeric" value={d.saldo} onChange={(e) => handleDeudaCurrencyChange(d.id, 'saldo', e.target.value)} /></div>
                        <div className="form-group"><label>15. Cuota mensual ($)</label><input type="text" inputMode="numeric" value={d.cuota} onChange={(e) => handleDeudaCurrencyChange(d.id, 'cuota', e.target.value)} /></div>
                        <div className="form-group"><label>16. Tasa de interés (%) o &quot;No la conozco&quot;</label><input type="text" value={d.tasa} onChange={(e) => handleDeudaChange(d.id, 'tasa', e.target.value)} /></div>
                        <div className="form-group"><label>17. Tiempo o cuotas pendientes</label><input type="text" value={d.tiempo} onChange={(e) => handleDeudaChange(d.id, 'tiempo', e.target.value)} /></div>
                        <div className="form-group">
                          <label>18. Estado</label>
                          {renderSelectGroup(`estado_${d.id}`, ['Al día.', 'Algunos atrasos.', 'En mora.', 'Renegociada.', 'No estoy seguro/a.'], d.estado, (e) => handleDeudaChange(d.id, 'estado', e.target.value))}
                        </div>
                        <div className="form-group"><label>19. Garantía asociada</label><input type="text" value={d.garantia} onChange={(e) => handleDeudaChange(d.id, 'garantia', e.target.value)} /></div>
                        <div className="form-group"><label>20. Preocupación (1=Mín, 10=Máx)</label><input type="number" min="1" max="10" value={d.preocupacion} onChange={(e) => handleDeudaChange(d.id, 'preocupacion', e.target.value)} /></div>
                        <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                          <label>21. ¿Pagas únicamente el mínimo de tu {d.tipo ? d.tipo.replace('.', '').toLowerCase() : 'deuda'}?</label>
                          <textarea value={d.pagaMinimo} onChange={(e) => handleDeudaChange(d.id, 'pagaMinimo', e.target.value)} />
                        </div>
                      </div>
                    </>
                  )}
                </div>
              ))}

              <button type="button" className="fn-add-btn" onClick={addDeuda}>
                <Plus size={17} /> Agregar otra deuda
              </button>
            </div>
          )}
        </div>
      )}

      {step === 5 && (
        <div className="animate-in">
          <div className="form-grid full-width">
            <div className="form-group">
              <label>22. ¿Cuánto dinero tienen aproximadamente disponible actualmente en:</label>
              <div className="form-grid" style={{ marginTop: 6 }}>
                {Object.keys(formData.liquidez).map((k) => (
                  <div key={k} className="form-group">
                    <label style={{ textTransform: 'capitalize', fontSize: '0.84rem' }}>{k}</label>
                    <input type="text" inputMode="numeric" placeholder="$" value={formData.liquidez[k]} onChange={handleLiquidezActivosChange('liquidez', k)} />
                  </div>
                ))}
              </div>
            </div>

            <div className="form-group"><label>23. ¿Cuánto ahorran aproximadamente al mes? ($)</label><input type="text" inputMode="numeric" name="ahorroMensual" value={formData.ahorroMensual} onChange={handleCurrencyChange} /></div>

            <div className="form-group">
              <label>24. ¿Cómo ahorran?</label>
              {renderSelectGroup('metodoAhorro', ['Automáticamente al recibir ingresos.', 'Una cantidad establecida.', 'Lo que queda al final del mes.', 'Cuando llega dinero extraordinario.', 'No tenemos un sistema.'], formData.metodoAhorro, handleChange)}
            </div>
          </div>

          <span className="fn-section-label" style={{ marginTop: 26 }}>F. Fondo de emergencia</span>
          <div className="form-grid full-width">
            <div className="form-group">
              <label>25. ¿Existe dinero reservado específicamente para emergencias?</label>
              {renderSelectGroup('fondoEmergenciaExiste', ['Sí.', 'Parcialmente.', 'No.'], formData.fondoEmergenciaExiste, handleChange)}
            </div>

            {['Sí.', 'Parcialmente.'].includes(formData.fondoEmergenciaExiste) && (
              <div className="form-grid animate-in">
                <div className="form-group"><label>26. Valor aproximado ($)</label><input type="text" inputMode="numeric" name="fondoEmergenciaValor" value={formData.fondoEmergenciaValor} onChange={handleCurrencyChange} /></div>
                <div className="form-group">
                  <label>27. ¿Cuántos meses de gastos esenciales podría cubrir?</label>
                  {renderSelectGroup('fondoEmergenciaMeses', ['Menos de uno.', '1–2.', '3–5.', '6 o más.', 'No lo sé.'], formData.fondoEmergenciaMeses, handleChange)}
                </div>
              </div>
            )}

            <div className="form-group">
              <label>28. Si la principal fuente de ingresos desapareciera mañana, ¿cómo cubrirían los próximos tres meses?</label>
              <textarea name="fondoEmergenciaCrisis" value={formData.fondoEmergenciaCrisis} onChange={handleChange} />
            </div>
          </div>
        </div>
      )}

      {step === 6 && (
        <div className="animate-in">
          <p className="fn-sub-desc">No necesitamos una valoración exacta.</p>

          <div className="form-grid full-width">
            <div className="form-group">
              <label>29. Indica los activos principales que poseen y su valor aproximado:</label>
              <div className="form-grid" style={{ marginTop: 6 }}>
                {Object.keys(formData.activos).map((k) => (
                  <div key={k} className="form-group">
                    <label style={{ textTransform: 'capitalize', fontSize: '0.84rem' }}>{k.replace(/([A-Z])/g, ' $1')}</label>
                    <input type="text" inputMode="numeric" placeholder="$" value={formData.activos[k]} onChange={handleLiquidezActivosChange('activos', k)} />
                  </div>
                ))}
              </div>
            </div>

            <div className="form-group">
              <label>30. ¿Qué activos tienen deuda asociada?</label>
              <textarea name="activosConDeuda" value={formData.activosConDeuda} onChange={handleChange} />
            </div>
          </div>
        </div>
      )}

      {step === 7 && (
        <div className="animate-in">
          <div className="form-grid full-width">
            <div className="form-group">
              <label>31. ¿Cuáles son tus tres principales objetivos financieros actualmente?</label>
              <textarea name="objetivosTres" value={formData.objetivosTres} onChange={handleChange} required />
            </div>
            <div className="form-group">
              <label>32. ¿Qué te gustaría conseguir durante los próximos 12 meses?</label>
              <textarea name="objetivosDoceMeses" value={formData.objetivosDoceMeses} onChange={handleChange} required />
            </div>

            <div className="form-group">
              <span className="fn-section-label">33. ¿Hay alguna compra, inversión o gasto importante próximo?</span>

              {formData.proximosGastos.map((gasto, idx) => (
                <div
                  key={gasto.id}
                  className={`fn-repeater-card ${gasto.isExpanded ? '' : 'is-collapsed'}`}
                  onClick={() => !gasto.isExpanded && toggleProximoGasto(gasto.id)}
                >
                  {!gasto.isExpanded ? (
                    <div className="fn-repeater-head">
                      <span className="fn-repeater-title">{gasto.que || `Gasto/Inversión ${idx + 1}`}</span>
                      <div className="fn-repeater-actions">
                        <button type="button" className="fn-repeater-toggle" onClick={(e) => { e.stopPropagation(); toggleProximoGasto(gasto.id); }}>
                          <ChevronDown size={15} /> Ver
                        </button>
                        {formData.proximosGastos.length > 1 && (
                          <button type="button" className="fn-repeater-del" onClick={(e) => { e.stopPropagation(); removeProximoGasto(gasto.id); }} aria-label="Eliminar">
                            <Trash2 size={15} />
                          </button>
                        )}
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="fn-repeater-head is-expanded">
                        <h4 className="fn-repeater-title">Gasto/Inversión {idx + 1}</h4>
                        <div className="fn-repeater-actions">
                          <button type="button" className="fn-repeater-toggle" onClick={(e) => { e.stopPropagation(); toggleProximoGasto(gasto.id); }}>
                            <ChevronUp size={15} /> Ocultar
                          </button>
                          {formData.proximosGastos.length > 1 && (
                            <button type="button" className="fn-repeater-del" onClick={(e) => { e.stopPropagation(); removeProximoGasto(gasto.id); }} aria-label="Eliminar">
                              <Trash2 size={15} />
                            </button>
                          )}
                        </div>
                      </div>
                      <div className="form-grid">
                        <div className="form-group"><label>¿Qué?</label><input type="text" value={gasto.que} onChange={(e) => handleProximoGastoChange(gasto.id, 'que', e.target.value)} /></div>
                        <div className="form-group"><label>¿Cuándo?</label><input type="text" value={gasto.cuando} onChange={(e) => handleProximoGastoChange(gasto.id, 'cuando', e.target.value)} /></div>
                        <div className="form-group"><label>Valor aprox ($)</label><input type="text" inputMode="numeric" value={gasto.valor} onChange={(e) => handleProximoGastoCurrencyChange(gasto.id, 'valor', e.target.value)} /></div>
                      </div>
                    </>
                  )}
                </div>
              ))}

              <button type="button" className="fn-add-btn" onClick={addProximoGasto}>
                <Plus size={17} /> Agregar otro gasto o inversión
              </button>
            </div>
          </div>
        </div>
      )}
    </FinanzasShell>
  );
};

export default FinanzasNivel2;
