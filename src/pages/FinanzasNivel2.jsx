import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronRight, ChevronLeft, ChevronDown, ChevronUp, Send, Plus, Trash2, CheckCircle2, TrendingUp, AlertTriangle, ShieldCheck } from 'lucide-react';
import './FinanzasForms.css';
import { supabase } from '../supabaseClient';

const FinanzasNivel2 = () => {
  const navigate = useNavigate();
  const title = "Nivel 2. Mapa financiero";
  const stepCount = 7;
  const [step, setStep] = useState(0); 
  const [errors, setErrors] = useState([]);

  // Form State
  const [formData, setFormData] = useState({
    nombre: '',
    correo: '',
    celular: '',
    // A. Ingresos
    generadores: [{ id: Date.now(), nombre: '', actividad: '', ingresoAprox: '', tipo: '', promedioVariacion: '', otrasFuentes: '', isExpanded: true }],
    estabilidadIngresos: '',
    cambiosIngresos: '',
    cambiosComentarios: '',

    // B. Gastos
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
      Otros: { valor: '', condicion: '' }
    },
    gastosAnuales: '',
    gastosImprevistos: '',
    gastosReducir: '',

    // C. Flujo mensual
    flujoMensual: {
      ingresosTotales: { valor: '', condicion: '' },
      gastosTotales: { valor: '', condicion: '' },
      pagoDeudas: { valor: '', condicion: '' },
      ahorro: { valor: '', condicion: '' },
      inversiones: { valor: '', condicion: '' },
      sobrante: { valor: '', condicion: '' }
    },
    terminoMes: '',
    faltanteOrigen: '',

    // D. Deudas
    tieneDeudas: '',
    deudas: [{ id: Date.now(), tipo: '', entidad: '', saldo: '', cuota: '', tasa: '', tiempo: '', estado: '', garantia: '', preocupacion: 0, pagaMinimo: '', isExpanded: true }],

    // E. Ahorros y liquidez
    liquidez: { cuentas: '', efectivo: '', cdt: '', fondos: '', otras: '' },
    ahorroMensual: '',
    metodoAhorro: '',

    // F. Fondo de emergencia
    fondoEmergenciaExiste: '',
    fondoEmergenciaValor: '',
    fondoEmergenciaMeses: '',
    fondoEmergenciaCrisis: '',

    // G. Activos principales
    activos: { vivienda: '', inmuebles: '', vehiculos: '', ahorros: '', inversiones: '', negocios: '', participaciones: '', otros: '' },
    activosConDeuda: '',

    // H. Objetivos
    objetivosTres: '',
    objetivosDoceMeses: '',
    proximosGastos: [{ id: Date.now(), que: '', cuando: '', valor: '', isExpanded: true }]
  });

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [step]);

  useEffect(() => {
    const prev = document.title;
    document.title = `${title} | Auténticos`;
    return () => { document.title = prev; };
  }, [title]);

  // --- Handlers ---
  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
  };

  const handleCurrencyChange = (e) => {
    const { name, value } = e.target;
    const rawValue = value.replace(/\D/g, '');
    const formattedValue = rawValue ? new Intl.NumberFormat('es-CO').format(rawValue) : '';
    setFormData(prev => ({ ...prev, [name]: formattedValue }));
  };

  const handleNestedCurrencyChange = (category, field) => (e) => {
    const rawValue = e.target.value.replace(/\D/g, '');
    const formattedValue = rawValue ? new Intl.NumberFormat('es-CO').format(rawValue) : '';
    setFormData(prev => ({
      ...prev,
      [category]: { ...prev[category], [field]: { ...prev[category][field], valor: formattedValue } }
    }));
  };

  const handleNestedConditionChange = (category, field, condicion) => (e) => {
    // If setting to No se / No aplica, clear the value
    setFormData(prev => ({
      ...prev,
      [category]: { 
        ...prev[category], 
        [field]: { 
          valor: condicion ? '' : prev[category][field].valor, 
          condicion 
        } 
      }
    }));
  };

  const handleLiquidezActivosChange = (category, field) => (e) => {
    const rawValue = e.target.value.replace(/\D/g, '');
    const formattedValue = rawValue ? new Intl.NumberFormat('es-CO').format(rawValue) : '';
    setFormData(prev => ({
      ...prev,
      [category]: { ...prev[category], [field]: formattedValue }
    }));
  };

  // Generadores dinámicos
  const handleGeneradorChange = (id, field, value) => {
    setFormData(prev => ({
      ...prev,
      generadores: prev.generadores.map(g => g.id === id ? { ...g, [field]: value } : g)
    }));
  };
  const handleGeneradorCurrencyChange = (id, field, value) => {
    const rawValue = value.replace(/\D/g, '');
    const formattedValue = rawValue ? new Intl.NumberFormat('es-CO').format(rawValue) : '';
    handleGeneradorChange(id, field, formattedValue);
  };
  const toggleGenerador = (id) => {
    setFormData(prev => ({
      ...prev,
      generadores: prev.generadores.map(g => g.id === id ? { ...g, isExpanded: !g.isExpanded } : g)
    }));
  };
  const addGenerador = () => {
    setFormData(prev => ({
      ...prev,
      generadores: [
        ...prev.generadores.map(g => ({ ...g, isExpanded: false })),
        { id: Date.now(), nombre: '', actividad: '', ingresoAprox: '', tipo: '', promedioVariacion: '', otrasFuentes: '', isExpanded: true }
      ]
    }));
  };
  const removeGenerador = (id) => {
    if (formData.generadores.length > 1) {
      setFormData(prev => ({
        ...prev,
        generadores: prev.generadores.filter(g => g.id !== id)
      }));
    }
  };

  // Deudas dinámicas
  const handleDeudaChange = (id, field, value) => {
    setFormData(prev => ({
      ...prev,
      deudas: prev.deudas.map(d => d.id === id ? { ...d, [field]: value } : d)
    }));
  };
  const handleDeudaCurrencyChange = (id, field, value) => {
    const rawValue = value.replace(/\D/g, '');
    const formattedValue = rawValue ? new Intl.NumberFormat('es-CO').format(rawValue) : '';
    handleDeudaChange(id, field, formattedValue);
  };
  const toggleDeuda = (id) => {
    setFormData(prev => ({
      ...prev,
      deudas: prev.deudas.map(d => d.id === id ? { ...d, isExpanded: !d.isExpanded } : d)
    }));
  };
  const addDeuda = () => {
    setFormData(prev => ({
      ...prev,
      deudas: [
        ...prev.deudas.map(d => ({ ...d, isExpanded: false })),
        { id: Date.now(), tipo: '', entidad: '', saldo: '', cuota: '', tasa: '', tiempo: '', estado: '', garantia: '', preocupacion: 0, pagaMinimo: '', isExpanded: true }
      ]
    }));
  };
  const removeDeuda = (id) => {
    if (formData.deudas.length > 1) {
      setFormData(prev => ({
        ...prev,
        deudas: prev.deudas.filter(d => d.id !== id)
      }));
    }
  };

  // Próximos Gastos dinámicos
  const handleProximoGastoChange = (id, field, value) => {
    setFormData(prev => ({
      ...prev,
      proximosGastos: prev.proximosGastos.map(g => g.id === id ? { ...g, [field]: value } : g)
    }));
  };
  const handleProximoGastoCurrencyChange = (id, field, value) => {
    const rawValue = value.replace(/\D/g, '');
    const formattedValue = rawValue ? new Intl.NumberFormat('es-CO').format(rawValue) : '';
    handleProximoGastoChange(id, field, formattedValue);
  };
  const toggleProximoGasto = (id) => {
    setFormData(prev => ({
      ...prev,
      proximosGastos: prev.proximosGastos.map(g => g.id === id ? { ...g, isExpanded: !g.isExpanded } : g)
    }));
  };
  const addProximoGasto = () => {
    setFormData(prev => ({
      ...prev,
      proximosGastos: [
        ...prev.proximosGastos.map(g => ({ ...g, isExpanded: false })),
        { id: Date.now(), que: '', cuando: '', valor: '', isExpanded: true }
      ]
    }));
  };
  const removeProximoGasto = (id) => {
    if (formData.proximosGastos.length > 1) {
      setFormData(prev => ({
        ...prev,
        proximosGastos: prev.proximosGastos.filter(g => g.id !== id)
      }));
    }
  };

  // --- UI Helpers ---
  const renderSelectGroup = (name, options, value, onChange) => (
    <select 
      className={errors.includes(name) ? 'error' : ''} 
      name={name} 
      value={value} 
      onChange={onChange} 
      required
    >
      <option value="" disabled>Selecciona una opción...</option>
      {options.map((opt, idx) => <option key={idx} value={opt}>{opt}</option>)}
    </select>
  );

  const renderRadioGroup = (name, options, currentValue, onChangeFn) => (
    <div className={`radio-group ${errors.includes(name) ? 'error-container' : ''}`}>
      {options.map((opt, idx) => (
        <label key={idx} className="checkbox-item">
          <input type="radio" name={name} value={opt} checked={currentValue === opt} onChange={onChangeFn} />
          <span>{opt}</span>
        </label>
      ))}
    </div>
  );

  const nextStep = () => setStep(s => Math.min(s + 1, stepCount + 1));
  const prevStep = () => setStep(s => Math.max(s - 1, 0));

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    try {
      const answers = [
        { question: "Nombre", answer: formData.nombre },
        { question: "Correo Electrónico", answer: formData.correo },
        { question: "Teléfono", answer: formData.celular },
        { question: "Generadores de Ingreso", answer: formData.generadores.map(g => `${g.nombre || 'N/A'}: $${g.ingresoAprox} (${g.tipo})`).join(' | ') },
        { question: "Estabilidad de Ingresos", answer: formData.estabilidadIngresos },
        { question: "Gastos Mensuales", answer: Object.entries(formData.gastosMensuales).filter(([_, v]) => v.valor).map(([k, v]) => `${k}: $${v.valor}`).join(' | ') },
        { question: "Total Activos", answer: Object.entries(formData.activos).filter(([_, v]) => v).map(([k, v]) => `${k}: $${v}`).join(' | ') },
        { question: "Tiene Deudas", answer: formData.tieneDeudas },
        { question: "Deudas", answer: formData.tieneDeudas === 'Sí' ? formData.deudas.map(d => `${d.entidad}: Saldo $${d.saldo}, Cuota $${d.cuota}`).join(' | ') : 'No' }
      ].filter(ans => ans.answer && ans.answer.trim() !== '');

      const { data, error } = await supabase.functions.invoke('send-level-answers', {
        body: {
          email: formData.correo,
          full_name: formData.nombre,
          level_name: title,
          celular: formData.celular,
          answers
        }
      });

      if (error) console.error("Error enviando email", error);
    } catch (err) {
      console.error("Error al enviar form", err);
    }
    
    setStep(stepCount + 1); // Go to dashboard
  };

  // --- Calculations for Dashboard ---
  const parseCurrency = (str) => parseInt(str.replace(/\D/g, '')) || 0;
  const calculateResult = () => {
    let ingresoTotal = 0;
    formData.generadores.forEach(g => ingresoTotal += parseCurrency(g.ingresoAprox));
    
    let gastoTotal = 0;
    Object.values(formData.gastosMensuales).forEach(g => gastoTotal += parseCurrency(g.valor));
    
    let pagoDeuda = 0;
    if (formData.tieneDeudas === 'Sí') {
      formData.deudas.forEach(d => pagoDeuda += parseCurrency(d.cuota));
    }
    
    let excedente = ingresoTotal - gastoTotal - pagoDeuda;
    
    let totalActivos = 0;
    Object.values(formData.activos).forEach(a => totalActivos += parseCurrency(a));
    
    let totalLiquidez = 0;
    Object.values(formData.liquidez).forEach(l => totalLiquidez += parseCurrency(l));

    let deudaTotal = 0;
    if (formData.tieneDeudas === 'Sí') {
      formData.deudas.forEach(d => deudaTotal += parseCurrency(d.saldo));
    }

    const patrimonioNeto = totalActivos - deudaTotal;
    const ahorroMensual = parseCurrency(formData.ahorroMensual);
    const tasaAhorro = ingresoTotal > 0 ? (ahorroMensual / ingresoTotal) * 100 : 0;
    const cargaDeuda = ingresoTotal > 0 ? (pagoDeuda / ingresoTotal) * 100 : 0;
    const valorFondo = parseCurrency(formData.fondoEmergenciaValor);
    const mesesFondo = gastoTotal > 0 ? valorFondo / gastoTotal : 0;

    return {
      ingresoTotal, gastoTotal, pagoDeuda, excedente, tasaAhorro, cargaDeuda, 
      totalLiquidez, deudaTotal, totalActivos, patrimonioNeto, mesesFondo
    };
  };

  const res = step === stepCount + 1 ? calculateResult() : null;

  // --- RENDER ---
  if (step === 0) {
    return (
      <div className="fn-scope registro-scan-container">
        <div className="registro-scan-card welcome-card" style={{ position: 'relative' }}>
          <button className="top-left-back-btn" onClick={() => navigate('/diagnostico-financiero')}>
            <ChevronLeft size={20} /> Volver al inicio
          </button>
          <div className="welcome-content">
            <img src="/marca/Logo-Blanco.png" alt="Auténticos" className="registro-scan-logo center-logo" />
            <h1>{title}</h1>
            <div className="welcome-text-list">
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
            <button className="submit-btn start-btn" onClick={nextStep}>
              Comenzar Evaluación <ChevronRight size={20} />
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (step === stepCount + 1) {
    return (
      <div className="fn-scope registro-scan-container">
        <div className="registro-scan-card success-card" style={{padding: '3rem', maxWidth: '900px'}}>
          <CheckCircle2 className="success-icon-large" size={60} style={{margin: '0 auto 1rem'}} />
          <h1>Diagnóstico Completado</h1>
          <p style={{marginBottom: '2rem'}}>A continuación se presenta el resumen calculado para el asesor.</p>
          
          <div className="dashboard-grid" style={{display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '1rem', textAlign: 'left'}}>
            
            {/* Tarjeta de Ingresos y Gastos */}
            <div style={{background: 'rgba(255,255,255,0.05)', padding: '1.5rem', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.1)'}}>
              <h3 style={{color: '#ddbe3d', display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem'}}><TrendingUp size={18}/> Flujo Mensual</h3>
              <p><strong>Ingresos:</strong> ${new Intl.NumberFormat('es-CO').format(res.ingresoTotal)}</p>
              <p><strong>Gastos:</strong> ${new Intl.NumberFormat('es-CO').format(res.gastoTotal)}</p>
              <p><strong>Deudas:</strong> ${new Intl.NumberFormat('es-CO').format(res.pagoDeuda)}</p>
              <hr style={{borderColor: 'rgba(255,255,255,0.1)', margin: '0.5rem 0'}}/>
              <p style={{color: res.excedente >= 0 ? '#4ade80' : '#f87171'}}><strong>Excedente:</strong> ${new Intl.NumberFormat('es-CO').format(res.excedente)}</p>
            </div>

            {/* Tarjeta de Ratios */}
            <div style={{background: 'rgba(255,255,255,0.05)', padding: '1.5rem', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.1)'}}>
              <h3 style={{color: '#ddbe3d', display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem'}}><AlertTriangle size={18}/> Ratios Clave</h3>
              <p><strong>Tasa de Ahorro:</strong> {res.tasaAhorro.toFixed(1)}%</p>
              <p><strong>Carga de Deuda:</strong> {res.cargaDeuda.toFixed(1)}%</p>
              <p><strong>Gastos Fijos/Ingresos:</strong> {res.ingresoTotal > 0 ? ((res.gastoTotal/res.ingresoTotal)*100).toFixed(1) : 0}%</p>
              <hr style={{borderColor: 'rgba(255,255,255,0.1)', margin: '0.5rem 0'}}/>
              <p><strong>Dependencia:</strong> {formData.generadores.length === 1 ? 'Alta (1 fuente)' : 'Baja (Múltiples fuentes)'}</p>
            </div>

            {/* Tarjeta de Patrimonio */}
            <div style={{background: 'rgba(255,255,255,0.05)', padding: '1.5rem', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.1)'}}>
              <h3 style={{color: '#ddbe3d', display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem'}}><ShieldCheck size={18}/> Balance General</h3>
              <p><strong>Activos Totales:</strong> ${new Intl.NumberFormat('es-CO').format(res.totalActivos)}</p>
              <p><strong>Deuda Total:</strong> ${new Intl.NumberFormat('es-CO').format(res.deudaTotal)}</p>
              <p><strong>Liquidez Disp.:</strong> ${new Intl.NumberFormat('es-CO').format(res.totalLiquidez)}</p>
              <hr style={{borderColor: 'rgba(255,255,255,0.1)', margin: '0.5rem 0'}}/>
              <p><strong>Patrimonio Neto:</strong> ${new Intl.NumberFormat('es-CO').format(res.patrimonioNeto)}</p>
              <p><strong>Meses de Fondo:</strong> {res.mesesFondo.toFixed(1)} meses</p>
            </div>
            
          </div>

          <div style={{marginTop: '2rem'}}>
            <button className="submit-btn" onClick={() => navigate('/diagnostico-financiero')}>Finalizar</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fn-scope registro-scan-container">
      <div className="registro-scan-card" style={{maxWidth: '800px'}}>
        <header className="registro-scan-header">
          <div className="header-top">
            <img src="/marca/logo-moneda.png" alt="Auténticos" className="registro-scan-logo" />
            <div className="progress-bar-container">
              <div className="progress-bar" style={{ width: `${(step / stepCount) * 100}%` }}></div>
            </div>
            <div className="step-indicator">Paso {step} de {stepCount}</div>
          </div>
        </header>

        <form className="registro-scan-form" onSubmit={handleSubmit}>
          
          {step === 1 && (
            <div className="step-content animate-in">
              <h2>A. Datos Iniciales e Ingresos</h2>
              
              <div className="form-grid full-width" style={{marginBottom: '2rem'}}>
                <div className="form-group">
                  <label>Nombre *</label>
                  <input className={errors.includes('nombre') ? 'error' : ''} name="nombre" value={formData.nombre} onChange={handleChange} required />
                </div>
                <div className="form-group">
                  <label>Correo Electrónico *</label>
                  <input type="email" className={errors.includes('correo') ? 'error' : ''} name="correo" value={formData.correo} onChange={handleChange} required />
                </div>
                <div className="form-group">
                  <label>Teléfono *</label>
                  <input type="tel" className={errors.includes('celular') ? 'error' : ''} name="celular" value={formData.celular} onChange={handleChange} required />
                </div>
              </div>

              <div className="form-group">
                <label style={{borderBottom:'1px solid rgba(255,255,255,0.1)', paddingBottom:'0.5rem'}}>1. ¿Quiénes generan actualmente ingresos en el hogar?</label>
                
                {formData.generadores.map((gen, idx) => (
                  <div key={gen.id} style={{background: 'rgba(255,255,255,0.03)', padding: '1.5rem', borderRadius: '8px', marginBottom: '1rem', position: 'relative', cursor: gen.isExpanded ? 'default' : 'pointer'}} onClick={() => !gen.isExpanded && toggleGenerador(gen.id)}>
                    {!gen.isExpanded ? (
                      <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
                        <span style={{fontWeight: 'bold', color: '#ffffff'}}>{gen.nombre || `Generador de ingreso ${idx + 1}`}</span>
                        <div style={{display: 'flex', gap: '1rem', alignItems: 'center'}}>
                          <button type="button" onClick={(e) => { e.stopPropagation(); toggleGenerador(gen.id); }} style={{background:'none', border:'none', color:'#ddbe3d', cursor:'pointer', display: 'flex', alignItems: 'center', gap: '0.2rem'}}><ChevronDown size={18}/> Ver</button>
                          {formData.generadores.length > 1 && (
                            <button type="button" onClick={(e) => { e.stopPropagation(); removeGenerador(gen.id); }} style={{background: 'none', border: 'none', color: '#f87171', cursor: 'pointer'}}><Trash2 size={18} /></button>
                          )}
                        </div>
                      </div>
                    ) : (
                      <>
                        <div style={{display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom: '1rem'}}>
                          <h4 style={{margin:0, color: 'rgba(255,255,255,0.7)'}}>Generador de Ingreso {idx + 1}</h4>
                          <div style={{display: 'flex', gap: '1rem', alignItems: 'center'}}>
                            <button type="button" onClick={(e) => { e.stopPropagation(); toggleGenerador(gen.id); }} style={{background:'none', border:'none', color:'#ddbe3d', cursor:'pointer', display: 'flex', alignItems: 'center', gap: '0.2rem'}}><ChevronUp size={18}/> Ocultar</button>
                            {formData.generadores.length > 1 && (
                              <button type="button" onClick={(e) => { e.stopPropagation(); removeGenerador(gen.id); }} style={{background: 'none', border: 'none', color: '#f87171', cursor: 'pointer'}}><Trash2 size={18} /></button>
                            )}
                          </div>
                        </div>
                        <div className="form-grid full-width">
                          <div className="form-group"><label>Nombre</label><input type="text" value={gen.nombre} onChange={e => handleGeneradorChange(gen.id, 'nombre', e.target.value)} required /></div>
                          <div className="form-group"><label>Actividad u ocupación</label><input type="text" value={gen.actividad} onChange={e => handleGeneradorChange(gen.id, 'actividad', e.target.value)} required /></div>
                          <div className="form-group"><label>Ingreso mensual aproximado ($)</label><input type="text" value={gen.ingresoAprox} onChange={e => handleGeneradorCurrencyChange(gen.id, 'ingresoAprox', e.target.value)} required /></div>
                          <div className="form-group">
                            <label>¿Es fijo, variable o combinado?</label>
                            {renderSelectGroup(`tipo_${gen.id}`, ['Fijo', 'Variable', 'Combinado'], gen.tipo, e => handleGeneradorChange(gen.id, 'tipo', e.target.value))}
                          </div>
                          {['Variable', 'Combinado'].includes(gen.tipo) && (
                            <div className="form-group animate-in"><label>Si varía: promedio aprox. últimos meses ($)</label><input type="text" value={gen.promedioVariacion} onChange={e => handleGeneradorCurrencyChange(gen.id, 'promedioVariacion', e.target.value)} required /></div>
                          )}
                          <div className="form-group"><label>Otras fuentes de ingreso</label><input type="text" value={gen.otrasFuentes} onChange={e => handleGeneradorChange(gen.id, 'otrasFuentes', e.target.value)} /></div>
                        </div>
                      </>
                    )}
                  </div>
                ))}
                
                <button type="button" onClick={addGenerador} style={{background: 'transparent', border: '1px dashed #ddbe3d', color: '#ddbe3d', width: '100%', padding: '1rem', borderRadius: '8px', cursor: 'pointer', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.5rem'}}>
                  <Plus size={18}/> Agregar otra persona
                </button>
              </div>

              <div className="form-grid full-width" style={{marginTop: '2rem'}}>
                <div className="form-group">
                  <label>2. ¿Qué tan estables consideras actualmente los ingresos del hogar?</label>
                  {renderSelectGroup('estabilidadIngresos', ['Muy estables.', 'Relativamente estables.', 'Variables.', 'Muy variables o inciertos.'], formData.estabilidadIngresos, handleChange)}
                </div>
                <div className="form-group">
                  <label>3. ¿Esperas cambios importantes en los ingresos durante los próximos 12 meses?</label>
                  {renderSelectGroup('cambiosIngresos', ['Sí, probablemente aumentarán.', 'Sí, probablemente disminuirán.', 'Puede desaparecer alguna fuente.', 'Esperamos crear una nueva fuente.', 'No esperamos cambios importantes.', 'No sabemos.'], formData.cambiosIngresos, handleChange)}
                </div>
                <div className="form-group">
                  <label>Comentarios adicionales (Opcional)</label>
                  <textarea name="cambiosComentarios" value={formData.cambiosComentarios} onChange={handleChange}></textarea>
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="step-content animate-in">
              <h2>B. Gastos</h2>
              
              <div className="form-group">
                <label style={{borderBottom:'1px solid rgba(255,255,255,0.1)', paddingBottom:'0.5rem'}}>4. Indica aproximadamente cuánto gastan cada mes en:</label>
                
                <div style={{display: 'grid', gridTemplateColumns: '1fr', gap: '1rem', marginTop: '1rem'}}>
                  {Object.keys(formData.gastosMensuales).map((cat) => (
                    <div key={cat} style={{display: 'flex', alignItems: 'center', gap: '1rem', background: 'rgba(255,255,255,0.03)', padding: '1rem', borderRadius: '8px', flexWrap: 'wrap'}}>
                      <div style={{flex: '1 1 200px', fontWeight: 'bold', color: '#ffffff'}}>{cat}</div>
                      <div style={{flex: '1 1 120px'}}>
                        <input 
                          type="text" 
                          placeholder="$ Valor aproximado" 
                          value={formData.gastosMensuales[cat].valor} 
                          onChange={handleNestedCurrencyChange('gastosMensuales', cat)}
                          disabled={formData.gastosMensuales[cat].condicion !== ''}
                          style={{opacity: formData.gastosMensuales[cat].condicion !== '' ? 0.3 : 1}}
                        />
                      </div>
                      <div style={{display: 'flex', gap: '0.5rem', alignItems: 'center'}}>
                        <label className="checkbox-item" style={{margin: 0, padding: '0.3rem 0.5rem', fontSize: '0.8rem'}}><input type="radio" checked={formData.gastosMensuales[cat].condicion === 'No lo sé'} onChange={handleNestedConditionChange('gastosMensuales', cat, 'No lo sé')} /> <span style={{lineHeight: '1.2', whiteSpace: 'nowrap'}}>No lo sé</span></label>
                        <label className="checkbox-item" style={{margin: 0, padding: '0.3rem 0.5rem', fontSize: '0.8rem'}}><input type="radio" checked={formData.gastosMensuales[cat].condicion === 'No aplica'} onChange={handleNestedConditionChange('gastosMensuales', cat, 'No aplica')} /> <span style={{lineHeight: '1.2', whiteSpace: 'nowrap'}}>No aplica</span></label>
                        {formData.gastosMensuales[cat].condicion !== '' && (
                          <button type="button" onClick={handleNestedConditionChange('gastosMensuales', cat, '')} style={{background: 'none', border: 'none', color: '#ddbe3d', cursor: 'pointer', fontSize: '0.8rem'}}>Deshacer</button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="form-grid full-width" style={{marginTop: '2rem'}}>
                <div className="form-group">
                  <label>5. ¿Qué gastos importantes aparecen durante el año pero no todos los meses? (Valor anual aproximado)</label>
                  <span className="help-text">Ej: Impuestos, Matrículas, Seguros, Viajes, etc.</span>
                  <textarea name="gastosAnuales" value={formData.gastosAnuales} onChange={handleChange} placeholder="Ej: Impuestos de vehículo $1.000.000..."></textarea>
                </div>
                <div className="form-group">
                  <label>6. ¿Qué gastos aparecen frecuentemente sin que los hayan planeado?</label>
                  <textarea name="gastosImprevistos" value={formData.gastosImprevistos} onChange={handleChange}></textarea>
                </div>
                <div className="form-group">
                  <label>7. ¿Hay gastos que actualmente consideres excesivos o que quisieras reducir?</label>
                  <textarea name="gastosReducir" value={formData.gastosReducir} onChange={handleChange}></textarea>
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="step-content animate-in">
              <h2>C. Flujo mensual</h2>
              
              <div className="form-group">
                <label style={{borderBottom:'1px solid rgba(255,255,255,0.1)', paddingBottom:'0.5rem'}}>8. En un mes normal:</label>
                
                <div style={{display: 'grid', gridTemplateColumns: '1fr', gap: '1rem', marginTop: '1rem'}}>
                  {['ingresosTotales', 'gastosTotales', 'pagoDeudas', 'ahorro', 'inversiones', 'sobrante'].map((cat) => (
                    <div key={cat} style={{display: 'flex', alignItems: 'center', gap: '1rem', background: 'rgba(255,255,255,0.03)', padding: '1rem', borderRadius: '8px', flexWrap: 'wrap'}}>
                      <div style={{flex: '1 1 200px', fontWeight: 'bold', color: '#ffffff', textTransform: 'capitalize'}}>{cat.replace(/([A-Z])/g, ' $1').trim()}</div>
                      <div style={{flex: '1 1 120px'}}>
                        <input type="text" placeholder="$ Valor aproximado" value={formData.flujoMensual[cat].valor} onChange={handleNestedCurrencyChange('flujoMensual', cat)} disabled={formData.flujoMensual[cat].condicion !== ''} style={{opacity: formData.flujoMensual[cat].condicion !== '' ? 0.3 : 1}} />
                      </div>
                      <div style={{display: 'flex', gap: '0.5rem', alignItems: 'center'}}>
                        <label className="checkbox-item" style={{margin: 0, padding: '0.3rem 0.5rem', fontSize: '0.8rem'}}><input type="radio" checked={formData.flujoMensual[cat].condicion === 'No lo sé'} onChange={handleNestedConditionChange('flujoMensual', cat, 'No lo sé')} /> <span style={{lineHeight: '1.2', whiteSpace: 'nowrap'}}>No lo sé</span></label>
                        {formData.flujoMensual[cat].condicion !== '' && <button type="button" onClick={handleNestedConditionChange('flujoMensual', cat, '')} style={{background: 'none', border: 'none', color: '#ddbe3d', cursor: 'pointer', fontSize: '0.8rem'}}>Deshacer</button>}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="form-grid full-width" style={{marginTop: '2rem'}}>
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
            <div className="step-content animate-in">
              <h2>D. Deudas</h2>
              
              <div className="form-group" style={{marginBottom: '2rem'}}>
                <label>11. ¿Tienes actualmente deudas?</label>
                {renderSelectGroup('tieneDeudas', ['Sí', 'No'], formData.tieneDeudas, handleChange)}
              </div>

              {formData.tieneDeudas === 'Sí' && (
                <div className="form-group animate-in">
                  <label style={{borderBottom:'1px solid rgba(255,255,255,0.1)', paddingBottom:'0.5rem'}}>Por cada deuda importante:</label>
                  
                  {formData.deudas.map((d, idx) => (
                    <div key={d.id} style={{background: 'rgba(255,255,255,0.03)', padding: '1.5rem', borderRadius: '8px', marginBottom: '1rem', position: 'relative', cursor: d.isExpanded ? 'default' : 'pointer'}} onClick={() => !d.isExpanded && toggleDeuda(d.id)}>
                      {!d.isExpanded ? (
                        <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
                          <span style={{fontWeight: 'bold', color: '#ffffff'}}>{d.entidad || `Deuda ${idx + 1}`}</span>
                          <div style={{display: 'flex', gap: '1rem', alignItems: 'center'}}>
                            <button type="button" onClick={(e) => { e.stopPropagation(); toggleDeuda(d.id); }} style={{background:'none', border:'none', color:'#ddbe3d', cursor:'pointer', display: 'flex', alignItems: 'center', gap: '0.2rem'}}><ChevronDown size={18}/> Ver</button>
                            {formData.deudas.length > 1 && (
                              <button type="button" onClick={(e) => { e.stopPropagation(); removeDeuda(d.id); }} style={{background: 'none', border: 'none', color: '#f87171', cursor: 'pointer'}}><Trash2 size={18} /></button>
                            )}
                          </div>
                        </div>
                      ) : (
                        <>
                          <div style={{display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom: '1rem'}}>
                            <h4 style={{margin:0, color: 'rgba(255,255,255,0.7)'}}>Deuda {idx + 1}</h4>
                            <div style={{display: 'flex', gap: '1rem', alignItems: 'center'}}>
                              <button type="button" onClick={(e) => { e.stopPropagation(); toggleDeuda(d.id); }} style={{background:'none', border:'none', color:'#ddbe3d', cursor:'pointer', display: 'flex', alignItems: 'center', gap: '0.2rem'}}><ChevronUp size={18}/> Ocultar</button>
                              {formData.deudas.length > 1 && (
                                <button type="button" onClick={(e) => { e.stopPropagation(); removeDeuda(d.id); }} style={{background: 'none', border: 'none', color: '#f87171', cursor: 'pointer'}}><Trash2 size={18} /></button>
                              )}
                            </div>
                          </div>
                          
                          <div className="form-grid full-width">
                            <div className="form-group">
                              <label>12. Tipo</label>
                              {renderSelectGroup(`tipo_${d.id}`, ['Vivienda.', 'Vehículo.', 'Tarjeta de crédito.', 'Libre inversión.', 'Consumo.', 'Educación.', 'Empresarial.', 'Familiar.', 'Otra.'], d.tipo, e => handleDeudaChange(d.id, 'tipo', e.target.value))}
                            </div>
                            <div className="form-group"><label>13. Entidad o acreedor</label><input type="text" value={d.entidad} onChange={e => handleDeudaChange(d.id, 'entidad', e.target.value)} /></div>
                            <div className="form-group"><label>14. Saldo aproximado ($)</label><input type="text" value={d.saldo} onChange={e => handleDeudaCurrencyChange(d.id, 'saldo', e.target.value)} /></div>
                            <div className="form-group"><label>15. Cuota mensual ($)</label><input type="text" value={d.cuota} onChange={e => handleDeudaCurrencyChange(d.id, 'cuota', e.target.value)} /></div>
                            <div className="form-group"><label>16. Tasa de interés (%) o "No la conozco"</label><input type="text" value={d.tasa} onChange={e => handleDeudaChange(d.id, 'tasa', e.target.value)} /></div>
                            <div className="form-group"><label>17. Tiempo o cuotas pendientes</label><input type="text" value={d.tiempo} onChange={e => handleDeudaChange(d.id, 'tiempo', e.target.value)} /></div>
                            
                            <div className="form-group">
                              <label>18. Estado</label>
                              {renderSelectGroup(`estado_${d.id}`, ['Al día.', 'Algunos atrasos.', 'En mora.', 'Renegociada.', 'No estoy seguro/a.'], d.estado, e => handleDeudaChange(d.id, 'estado', e.target.value))}
                            </div>
                            
                            <div className="form-group"><label>19. Garantía asociada</label><input type="text" value={d.garantia} onChange={e => handleDeudaChange(d.id, 'garantia', e.target.value)} /></div>
                            <div className="form-group"><label>20. Del 1 al 10, ¿preocupación? (1=Mín, 10=Máx)</label><input type="number" min="1" max="10" value={d.preocupacion} onChange={e => handleDeudaChange(d.id, 'preocupacion', e.target.value)} /></div>
                            
                            <div className="form-group" style={{gridColumn: '1 / -1'}}>
                              <label>21. ¿Pagas únicamente el mínimo de tu {d.tipo ? d.tipo.replace('.', '').toLowerCase() : 'deuda'}?</label>
                              <textarea value={d.pagaMinimo} onChange={e => handleDeudaChange(d.id, 'pagaMinimo', e.target.value)}></textarea>
                            </div>
                          </div>
                        </>
                      )}
                    </div>
                  ))}
                  
                  <button type="button" onClick={addDeuda} style={{background: 'transparent', border: '1px dashed #ddbe3d', color: '#ddbe3d', width: '100%', padding: '1rem', borderRadius: '8px', cursor: 'pointer', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.5rem'}}>
                    <Plus size={18}/> Agregar otra deuda
                  </button>
                </div>
              )}
            </div>
          )}

          {step === 5 && (
            <div className="step-content animate-in">
              <h2>E. Ahorros y liquidez</h2>
              
              <div className="form-grid full-width">
                <div className="form-group" style={{gridColumn: '1 / -1'}}>
                  <label>22. ¿Cuánto dinero tienen aproximadamente disponible actualmente en:</label>
                  <div style={{display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginTop:'0.5rem'}}>
                    {Object.keys(formData.liquidez).map(k => (
                      <div key={k} className="form-group">
                        <label style={{textTransform:'capitalize', fontSize:'0.9rem'}}>{k}</label>
                        <input type="text" placeholder="$" value={formData.liquidez[k]} onChange={handleLiquidezActivosChange('liquidez', k)} />
                      </div>
                    ))}
                  </div>
                </div>

                <div className="form-group"><label>23. ¿Cuánto ahorran aproximadamente al mes? ($)</label><input type="text" name="ahorroMensual" value={formData.ahorroMensual} onChange={handleCurrencyChange} /></div>
                
                <div className="form-group">
                  <label>24. ¿Cómo ahorran?</label>
                  {renderSelectGroup('metodoAhorro', ['Automáticamente al recibir ingresos.', 'Una cantidad establecida.', 'Lo que queda al final del mes.', 'Cuando llega dinero extraordinario.', 'No tenemos un sistema.'], formData.metodoAhorro, handleChange)}
                </div>
              </div>

              <h2 style={{marginTop: '3rem'}}>F. Fondo de emergencia</h2>
              <div className="form-grid full-width">
                <div className="form-group">
                  <label>25. ¿Existe dinero reservado específicamente para emergencias?</label>
                  {renderSelectGroup('fondoEmergenciaExiste', ['Sí.', 'Parcialmente.', 'No.'], formData.fondoEmergenciaExiste, handleChange)}
                </div>
                
                {['Sí.', 'Parcialmente.'].includes(formData.fondoEmergenciaExiste) && (
                  <>
                    <div className="form-group animate-in"><label>26. Valor aproximado ($)</label><input type="text" name="fondoEmergenciaValor" value={formData.fondoEmergenciaValor} onChange={handleCurrencyChange} /></div>
                    <div className="form-group animate-in">
                      <label>27. ¿Cuántos meses de gastos esenciales podría cubrir?</label>
                      {renderSelectGroup('fondoEmergenciaMeses', ['Menos de uno.', '1–2.', '3–5.', '6 o más.', 'No lo sé.'], formData.fondoEmergenciaMeses, handleChange)}
                    </div>
                  </>
                )}
                
                <div className="form-group" style={{gridColumn: '1 / -1'}}>
                  <label>28. Si la principal fuente de ingresos desapareciera mañana, ¿cómo cubrirían los próximos tres meses?</label>
                  <textarea name="fondoEmergenciaCrisis" value={formData.fondoEmergenciaCrisis} onChange={handleChange}></textarea>
                </div>
              </div>
            </div>
          )}

          {step === 6 && (
            <div className="step-content animate-in">
              <h2>G. Activos principales</h2>
              <p style={{color: 'rgba(255,255,255,0.7)', marginBottom: '1.5rem'}}>No necesitamos una valoración exacta.</p>

              <div className="form-grid full-width">
                <div className="form-group" style={{gridColumn: '1 / -1'}}>
                  <label>29. Indica los activos principales que poseen y su valor aproximado:</label>
                  <div style={{display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginTop:'0.5rem'}}>
                    {Object.keys(formData.activos).map(k => (
                      <div key={k} className="form-group">
                        <label style={{textTransform:'capitalize', fontSize:'0.9rem'}}>{k.replace(/([A-Z])/g, ' $1')}</label>
                        <input type="text" placeholder="$" value={formData.activos[k]} onChange={handleLiquidezActivosChange('activos', k)} />
                      </div>
                    ))}
                  </div>
                </div>

                <div className="form-group" style={{gridColumn: '1 / -1', marginTop: '1rem'}}>
                  <label>30. ¿Qué activos tienen deuda asociada?</label>
                  <textarea name="activosConDeuda" value={formData.activosConDeuda} onChange={handleChange}></textarea>
                </div>
              </div>
            </div>
          )}

          {step === 7 && (
            <div className="step-content animate-in">
              <h2>H. Objetivos</h2>
              
              <div className="form-grid full-width">
                <div className="form-group">
                  <label>31. ¿Cuáles son tus tres principales objetivos financieros actualmente?</label>
                  <textarea name="objetivosTres" value={formData.objetivosTres} onChange={handleChange} required></textarea>
                </div>
                <div className="form-group">
                  <label>32. ¿Qué te gustaría conseguir durante los próximos 12 meses?</label>
                  <textarea name="objetivosDoceMeses" value={formData.objetivosDoceMeses} onChange={handleChange} required></textarea>
                </div>
                
                <div className="form-group" style={{gridColumn: '1 / -1'}}>
                  <label style={{borderBottom:'1px solid rgba(255,255,255,0.1)', paddingBottom:'0.5rem', display:'block', marginBottom:'1rem'}}>33. ¿Hay alguna compra, inversión o gasto importante próximo?</label>
                  
                  {formData.proximosGastos.map((gasto, idx) => (
                    <div key={gasto.id} style={{background: 'rgba(255,255,255,0.03)', padding: '1rem', borderRadius: '8px', marginBottom: '1rem', position: 'relative', cursor: gasto.isExpanded ? 'default' : 'pointer'}} onClick={() => !gasto.isExpanded && toggleProximoGasto(gasto.id)}>
                      {!gasto.isExpanded ? (
                        <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
                          <span style={{fontWeight: 'bold', color: '#ffffff'}}>{gasto.que || `Gasto/Inversión ${idx + 1}`}</span>
                          <div style={{display: 'flex', gap: '1rem', alignItems: 'center'}}>
                            <button type="button" onClick={(e) => { e.stopPropagation(); toggleProximoGasto(gasto.id); }} style={{background:'none', border:'none', color:'#ddbe3d', cursor:'pointer', display: 'flex', alignItems: 'center', gap: '0.2rem'}}><ChevronDown size={18}/> Ver</button>
                            {formData.proximosGastos.length > 1 && (
                              <button type="button" onClick={(e) => { e.stopPropagation(); removeProximoGasto(gasto.id); }} style={{background: 'none', border: 'none', color: '#f87171', cursor: 'pointer'}}><Trash2 size={18} /></button>
                            )}
                          </div>
                        </div>
                      ) : (
                        <>
                          <div style={{display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom: '1rem'}}>
                            <h4 style={{margin:0, color: 'rgba(255,255,255,0.7)'}}>Gasto/Inversión {idx + 1}</h4>
                            <div style={{display: 'flex', gap: '1rem', alignItems: 'center'}}>
                              <button type="button" onClick={(e) => { e.stopPropagation(); toggleProximoGasto(gasto.id); }} style={{background:'none', border:'none', color:'#ddbe3d', cursor:'pointer', display: 'flex', alignItems: 'center', gap: '0.2rem'}}><ChevronUp size={18}/> Ocultar</button>
                              {formData.proximosGastos.length > 1 && (
                                <button type="button" onClick={(e) => { e.stopPropagation(); removeProximoGasto(gasto.id); }} style={{background: 'none', border: 'none', color: '#f87171', cursor: 'pointer'}}><Trash2 size={18} /></button>
                              )}
                            </div>
                          </div>
                          <div style={{display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem'}}>
                            <div className="form-group" style={{marginBottom: 0}}><label style={{fontSize:'0.9rem'}}>¿Qué?</label><input type="text" value={gasto.que} onChange={e => handleProximoGastoChange(gasto.id, 'que', e.target.value)} /></div>
                            <div className="form-group" style={{marginBottom: 0}}><label style={{fontSize:'0.9rem'}}>¿Cuándo?</label><input type="text" value={gasto.cuando} onChange={e => handleProximoGastoChange(gasto.id, 'cuando', e.target.value)} /></div>
                            <div className="form-group" style={{marginBottom: 0}}><label style={{fontSize:'0.9rem'}}>Valor aprox ($)</label><input type="text" value={gasto.valor} onChange={e => handleProximoGastoCurrencyChange(gasto.id, 'valor', e.target.value)} /></div>
                          </div>
                        </>
                      )}
                    </div>
                  ))}
                  
                  <button type="button" onClick={addProximoGasto} style={{background: 'transparent', border: '1px dashed #ddbe3d', color: '#ddbe3d', width: '100%', padding: '1rem', borderRadius: '8px', cursor: 'pointer', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.5rem'}}>
                    <Plus size={18}/> Agregar otro gasto o inversión
                  </button>
                </div>
              </div>
            </div>
          )}

          <div className="step-navigation">
            {step > 1 ? (
              <button type="button" className="nav-btn prev" onClick={prevStep}>
                <ChevronLeft size={20} /> Anterior
              </button>
            ) : (
              <button type="button" className="nav-btn prev" onClick={() => navigate('/diagnostico-financiero')}>
                <ChevronLeft size={20} /> Cancelar
              </button>
            )}
            
            <div style={{flex: 1}}></div>
            
            {step < stepCount ? (
              <button key={`next-${step}`} type="button" className="submit-btn" onClick={nextStep}>
                Siguiente <ChevronRight size={20} />
              </button>
            ) : (
              <button key="submit-final" type="submit" className="submit-btn">
                Procesar Resultados <Send size={20} style={{marginLeft: '0.5rem'}}/>
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
};

export default FinanzasNivel2;
