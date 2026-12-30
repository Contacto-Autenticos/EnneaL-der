import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronRight, ChevronLeft, ChevronDown, ChevronUp, Send, Plus, Trash2, CheckCircle2 } from 'lucide-react';
import './FinanzasForms.css';
import { supabase } from '../supabaseClient';

const FinanzasNivel3 = () => {
  const navigate = useNavigate();
  const title = "Nivel 3. Diagnóstico profundo";
  const stepCount = 13;
  const [step, setStep] = useState(0); 
  const [errors, setErrors] = useState([]);

  // Form State
  const [formData, setFormData] = useState({
    nombre: '',
    correo: '',
    celular: '',
    // A. Patrimonio
    activosList: [{ id: Date.now(), tipo: '', valor: '', generaIngresos: '', cuantoProduce: '', tieneDeuda: '', convertibilidad: '', isExpanded: true }],
    
    // B. Endeudamiento
    deudasProfundas: [{ id: Date.now(), entidad: '', tasaEfectiva: '', fechaFin: '', costoPrepago: '', renegociacion: '', usoParaOtraDeuda: '', isExpanded: true }],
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
    inversionesList: [{ id: Date.now(), tipo: '', valor: '', objetivo: '', horizonte: '', liquidez: '', riesgo: '', rentabilidad: '', comprension: '', isExpanded: true }],
    porcentajeConcentrado: '',
    
    // E. Protección
    segurosList: [{ id: Date.now(), tipo: '', cobertura: '', valorAsegurado: '', prima: '', beneficiarios: '', vigencia: '', isExpanded: true }],
    dependientesEconomicos: '',
    impactoFallecimiento: '',
    
    // F. Jubilación
    edadJubilacion: '',
    fuentesJubilacion: { 'Pensión obligatoria': false, 'Pensión voluntaria': false, 'Inversiones': false, 'Inmuebles': false, 'Negocio': false, 'Otros': false },
    necesidadMensualJubilacion: '',
    construyendoRecursos: '',
    
    // G. Obligaciones
    obligacionesList: [{ id: Date.now(), objetivo: '', fecha: '', valor: '', recursos: '', deficit: '', isExpanded: true }],
    
    // H. Riesgos
    riesgosAfectan: { 'Pérdida de empleo': false, 'Caída del negocio': false, 'Incapacidad laboral': false, 'Enfermedad': false, 'Dependencia económica de una sola persona': false, 'Variabilidad de ingresos': false, 'Deudas importantes': false, 'Problemas legales': false, 'Responsabilidades familiares': false, 'Concentración de patrimonio': false, 'Otro': false },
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
    conocimiento: { presupuesto: '', flujo: '', tasas: '', endeudamiento: '', inversion: '', riesgo: '', inflacion: '', seguros: '', jubilacion: '', impuestos: '' },
    
    // L. Situaciones
    situacionesEspeciales: { 'Cambio de empleo': false, 'Desempleo': false, 'Emprendimiento': false, 'Venta o compra de empresa': false, 'Separación': false, 'Matrimonio': false, 'Nacimiento': false, 'Compra de vivienda': false, 'Venta de activos': false, 'Enfermedad': false, 'Jubilación': false, 'Herencia': false, 'Problema legal': false, 'Cambio familiar': false, 'Otro': false },
    impactoSituacion: '',
    
    // M. Cierre
    preocupacionActual: '',
    prioridadNumeroUno: '',
    decisionProximosMeses: '',
    aprenderDinero: '',
    controlFinanzas: ''
  });

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [step]);

  useEffect(() => {
    const prev = document.title;
    document.title = `${title} | Auténticos`;
    return () => { document.title = prev; };
  }, [title]);

  // --- Handlers Básicos ---
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleCurrencyChange = (e) => {
    const { name, value } = e.target;
    const rawValue = value.replace(/\D/g, '');
    const formattedValue = rawValue ? new Intl.NumberFormat('es-CO').format(rawValue) : '';
    setFormData(prev => ({ ...prev, [name]: formattedValue }));
  };

  const handleCheckboxNested = (category, field) => (e) => {
    const checked = e.target.checked;
    setFormData(prev => ({
      ...prev,
      [category]: { ...prev[category], [field]: checked }
    }));
  };

  const handleConocimientoChange = (name, value) => {
    setFormData(prev => ({
      ...prev,
      conocimiento: { ...prev.conocimiento, [name]: value }
    }));
  };

  // --- Handlers Dinámicos (Acordeón) ---
  const createDynamicHandlers = (listName) => ({
    change: (id, field, value) => {
      setFormData(prev => ({
        ...prev,
        [listName]: prev[listName].map(item => item.id === id ? { ...item, [field]: value } : item)
      }));
    },
    currencyChange: (id, field, value) => {
      const rawValue = value.replace(/\D/g, '');
      const formattedValue = rawValue ? new Intl.NumberFormat('es-CO').format(rawValue) : '';
      setFormData(prev => ({
        ...prev,
        [listName]: prev[listName].map(item => item.id === id ? { ...item, [field]: formattedValue } : item)
      }));
    },
    toggle: (id) => {
      setFormData(prev => ({
        ...prev,
        [listName]: prev[listName].map(item => item.id === id ? { ...item, isExpanded: !item.isExpanded } : item)
      }));
    },
    add: (emptyObj) => {
      setFormData(prev => ({
        ...prev,
        [listName]: [
          ...prev[listName].map(item => ({ ...item, isExpanded: false })),
          { id: Date.now(), ...emptyObj, isExpanded: true }
        ]
      }));
    },
    remove: (id) => {
      if (formData[listName].length > 1) {
        setFormData(prev => ({
          ...prev,
          [listName]: prev[listName].filter(item => item.id !== id)
        }));
      }
    }
  });

  const activosHandlers = createDynamicHandlers('activosList');
  const deudasHandlers = createDynamicHandlers('deudasProfundas');
  const inversionesHandlers = createDynamicHandlers('inversionesList');
  const segurosHandlers = createDynamicHandlers('segurosList');
  const obligacionesHandlers = createDynamicHandlers('obligacionesList');

  // --- UI Helpers ---
  const renderSelectGroup = (name, options, value, onChange) => (
    <select className={errors.includes(name) ? 'error' : ''} name={name} value={value} onChange={onChange}>
      <option value="">Selecciona una opción...</option>
      {options.map(opt => <option key={opt} value={opt}>{opt}</option>)}
    </select>
  );

  const renderScale = (name, value, onChange) => (
    <div style={{display: 'flex', gap: '0.5rem', marginTop: '0.5rem'}}>
      {[1, 2, 3, 4, 5].map(num => (
        <button 
          key={num} type="button" onClick={() => onChange(name, num)}
          style={{
            flex: 1, padding: '0.8rem', borderRadius: '4px', 
            background: value === num ? '#ddbe3d' : 'rgba(255,255,255,0.05)', 
            color: value === num ? '#000' : '#fff',
            border: 'none', cursor: 'pointer', fontWeight: 'bold', transition: 'all 0.2s'
          }}
        >
          {num}
        </button>
      ))}
    </div>
  );

  const nextStep = () => { setErrors([]); setStep(prev => prev + 1); };
  const prevStep = () => setStep(prev => prev - 1);
  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const answers = [
        { question: "Nombre", answer: formData.nombre },
        { question: "Correo Electrónico", answer: formData.correo },
        { question: "Teléfono", answer: formData.celular },
        { question: "Activos", answer: formData.activosList.map(a => `${a.tipo}: $${a.valor}`).join(' | ') },
        { question: "Deudas", answer: formData.deudasProfundas.map(d => `${d.entidad}: Tasa ${d.tasaEfectiva}`).join(' | ') },
        { question: "Gastos Esenciales", answer: formData.gastosEsenciales },
        { question: "Gastos Bienestar", answer: formData.gastosBienestar },
        { question: "Inversiones", answer: formData.inversionesList.map(i => `${i.tipo}: $${i.valor}`).join(' | ') },
        { question: "Seguros", answer: formData.segurosList.map(s => `${s.tipo}: $${s.valorAsegurado}`).join(' | ') },
        { question: "Edad de Jubilación", answer: formData.edadJubilacion },
        { question: "Preocupación Actual", answer: formData.preocupacionActual },
        { question: "Prioridad #1", answer: formData.prioridadNumeroUno }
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
    setStep(stepCount + 1);
  };

  if (step === stepCount + 1) {
    return (
      <div className="fn-scope registro-scan-container">
        <div className="registro-scan-card success-card">
          <CheckCircle2 className="success-icon-large" size={80} />
          <h1>¡Diagnóstico Completado!</h1>
          <p>Gracias por compartir tu información para {title}.</p>
          <p>Hemos enviado una copia de tus respuestas a tu correo y nuestro equipo revisará tu diagnóstico integrado.</p>
          <button type="button" className="submit-btn" onClick={() => navigate('/diagnostico-financiero')}>
            Volver al inicio
          </button>
        </div>
      </div>
    );
  }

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
              <p>Este nivel nos permite profundizar en los detalles y motivaciones detrás de tu estructura financiera.</p>
              <p>Vamos a explorar temas de patrimonio, protección, relaciones y conocimiento financiero, para construir una base sólida para tus futuras decisiones.</p>
            </div>
            <button className="submit-btn start-btn" onClick={nextStep}>
              Comenzar Evaluación <ChevronRight size={20} />
            </button>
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
              <h2>A. Datos Iniciales y Patrimonio detallado</h2>
              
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

              <div className="form-group" style={{gridColumn: '1 / -1'}}>
                <label style={{borderBottom:'1px solid rgba(255,255,255,0.1)', paddingBottom:'0.5rem', display:'block', marginBottom:'1rem'}}>Por cada activo (Vivienda, Inmuebles, Vehículos, Empresas, Inversiones, etc):</label>
                
                {formData.activosList.map((item, idx) => (
                  <div key={item.id} style={{background: 'rgba(255,255,255,0.03)', padding: '1rem', borderRadius: '8px', marginBottom: '1rem', cursor: item.isExpanded ? 'default' : 'pointer'}} onClick={() => !item.isExpanded && activosHandlers.toggle(item.id)}>
                    {!item.isExpanded ? (
                      <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
                        <span style={{fontWeight: 'bold', color: '#ffffff'}}>{item.tipo || `Activo ${idx + 1}`}</span>
                        <div style={{display: 'flex', gap: '1rem', alignItems: 'center'}}>
                          <button type="button" onClick={(e) => { e.stopPropagation(); activosHandlers.toggle(item.id); }} style={{background:'none', border:'none', color:'#ddbe3d', cursor:'pointer', display:'flex', alignItems:'center', gap:'0.2rem'}}><ChevronDown size={18}/> Ver</button>
                          {formData.activosList.length > 1 && <button type="button" onClick={(e) => { e.stopPropagation(); activosHandlers.remove(item.id); }} style={{background: 'none', border: 'none', color: '#f87171', cursor: 'pointer'}}><Trash2 size={18} /></button>}
                        </div>
                      </div>
                    ) : (
                      <>
                        <div style={{display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom: '1rem'}}>
                          <h4 style={{margin:0, color: 'rgba(255,255,255,0.7)'}}>Activo {idx + 1}</h4>
                          <div style={{display: 'flex', gap: '1rem', alignItems: 'center'}}>
                            <button type="button" onClick={(e) => { e.stopPropagation(); activosHandlers.toggle(item.id); }} style={{background:'none', border:'none', color:'#ddbe3d', cursor:'pointer', display:'flex', alignItems:'center', gap:'0.2rem'}}><ChevronUp size={18}/> Ocultar</button>
                            {formData.activosList.length > 1 && <button type="button" onClick={(e) => { e.stopPropagation(); activosHandlers.remove(item.id); }} style={{background: 'none', border: 'none', color: '#f87171', cursor: 'pointer'}}><Trash2 size={18} /></button>}
                          </div>
                        </div>
                        <div className="form-grid full-width">
                          <div className="form-group"><label>1. Tipo de activo</label><input type="text" value={item.tipo} onChange={e => activosHandlers.change(item.id, 'tipo', e.target.value)} /></div>
                          <div className="form-group"><label>2. Valor aproximado actual ($)</label><input type="text" value={item.valor} onChange={e => activosHandlers.currencyChange(item.id, 'valor', e.target.value)} /></div>
                          <div className="form-group"><label>3. ¿Genera ingresos?</label>{renderSelectGroup(`generaIngresos_${item.id}`, ['Sí', 'No'], item.generaIngresos, e => activosHandlers.change(item.id, 'generaIngresos', e.target.value))}</div>
                          {item.generaIngresos === 'Sí' && <div className="form-group animate-in"><label>4. ¿Cuánto produce aprox.? ($)</label><input type="text" value={item.cuantoProduce} onChange={e => activosHandlers.currencyChange(item.id, 'cuantoProduce', e.target.value)} /></div>}
                          <div className="form-group"><label>5. ¿Tiene deuda asociada?</label>{renderSelectGroup(`tieneDeuda_${item.id}`, ['Sí', 'No'], item.tieneDeuda, e => activosHandlers.change(item.id, 'tieneDeuda', e.target.value))}</div>
                          <div className="form-group"><label>6. ¿Podría convertirse fácilmente en dinero si fuera necesario?</label>{renderSelectGroup(`convertibilidad_${item.id}`, ['Sí.', 'Con cierta dificultad.', 'No.'], item.convertibilidad, e => activosHandlers.change(item.id, 'convertibilidad', e.target.value))}</div>
                        </div>
                      </>
                    )}
                  </div>
                ))}
                
                <button type="button" onClick={() => activosHandlers.add({ tipo: '', valor: '', generaIngresos: '', cuantoProduce: '', tieneDeuda: '', convertibilidad: '' })} style={{background: 'transparent', border: '1px dashed #ddbe3d', color: '#ddbe3d', width: '100%', padding: '1rem', borderRadius: '8px', cursor: 'pointer', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.5rem'}}><Plus size={18}/> Agregar otro activo</button>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="step-content animate-in">
              <h2>B. Endeudamiento profundo</h2>
              <p style={{color: 'rgba(255,255,255,0.7)', marginBottom: '1.5rem'}}>Además de la información del Nivel 2, cuéntanos sobre cada deuda importante:</p>
              
              <div className="form-group" style={{gridColumn: '1 / -1'}}>
                {formData.deudasProfundas.map((item, idx) => (
                  <div key={item.id} style={{background: 'rgba(255,255,255,0.03)', padding: '1rem', borderRadius: '8px', marginBottom: '1rem', cursor: item.isExpanded ? 'default' : 'pointer'}} onClick={() => !item.isExpanded && deudasHandlers.toggle(item.id)}>
                    {!item.isExpanded ? (
                      <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
                        <span style={{fontWeight: 'bold', color: '#ffffff'}}>{item.entidad || `Deuda ${idx + 1}`}</span>
                        <div style={{display: 'flex', gap: '1rem', alignItems: 'center'}}>
                          <button type="button" onClick={(e) => { e.stopPropagation(); deudasHandlers.toggle(item.id); }} style={{background:'none', border:'none', color:'#ddbe3d', cursor:'pointer', display:'flex', alignItems:'center', gap:'0.2rem'}}><ChevronDown size={18}/> Ver</button>
                          {formData.deudasProfundas.length > 1 && <button type="button" onClick={(e) => { e.stopPropagation(); deudasHandlers.remove(item.id); }} style={{background: 'none', border: 'none', color: '#f87171', cursor: 'pointer'}}><Trash2 size={18} /></button>}
                        </div>
                      </div>
                    ) : (
                      <>
                        <div style={{display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom: '1rem'}}>
                          <h4 style={{margin:0, color: 'rgba(255,255,255,0.7)'}}>Deuda {idx + 1}</h4>
                          <div style={{display: 'flex', gap: '1rem', alignItems: 'center'}}>
                            <button type="button" onClick={(e) => { e.stopPropagation(); deudasHandlers.toggle(item.id); }} style={{background:'none', border:'none', color:'#ddbe3d', cursor:'pointer', display:'flex', alignItems:'center', gap:'0.2rem'}}><ChevronUp size={18}/> Ocultar</button>
                            {formData.deudasProfundas.length > 1 && <button type="button" onClick={(e) => { e.stopPropagation(); deudasHandlers.remove(item.id); }} style={{background: 'none', border: 'none', color: '#f87171', cursor: 'pointer'}}><Trash2 size={18} /></button>}
                          </div>
                        </div>
                        <div className="form-grid full-width">
                          <div className="form-group"><label>Entidad / Descripción</label><input type="text" value={item.entidad} onChange={e => deudasHandlers.change(item.id, 'entidad', e.target.value)} /></div>
                          <div className="form-group"><label>7. Tasa efectiva del crédito, si se conoce</label><input type="text" value={item.tasaEfectiva} onChange={e => deudasHandlers.change(item.id, 'tasaEfectiva', e.target.value)} /></div>
                          <div className="form-group"><label>8. Fecha aprox. de finalización</label><input type="text" value={item.fechaFin} onChange={e => deudasHandlers.change(item.id, 'fechaFin', e.target.value)} /></div>
                          <div className="form-group"><label>9. Costo de prepago o condiciones especiales</label><input type="text" value={item.costoPrepago} onChange={e => deudasHandlers.change(item.id, 'costoPrepago', e.target.value)} /></div>
                          <div className="form-group"><label>10. ¿Posibilidad de renegociación?</label>{renderSelectGroup(`renegociacion_${item.id}`, ['Sí', 'No', 'No lo sé'], item.renegociacion, e => deudasHandlers.change(item.id, 'renegociacion', e.target.value))}</div>
                          <div className="form-group"><label>11. ¿Se utilizó para pagar otra deuda?</label>{renderSelectGroup(`usoParaOtraDeuda_${item.id}`, ['Sí', 'No'], item.usoParaOtraDeuda, e => deudasHandlers.change(item.id, 'usoParaOtraDeuda', e.target.value))}</div>
                        </div>
                      </>
                    )}
                  </div>
                ))}
                
                <button type="button" onClick={() => deudasHandlers.add({ entidad: '', tasaEfectiva: '', fechaFin: '', costoPrepago: '', renegociacion: '', usoParaOtraDeuda: '' })} style={{background: 'transparent', border: '1px dashed #ddbe3d', color: '#ddbe3d', width: '100%', padding: '1rem', borderRadius: '8px', cursor: 'pointer', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.5rem', marginBottom: '2rem'}}><Plus size={18}/> Agregar otra deuda</button>
              </div>

              <div className="form-grid full-width">
                <div className="form-group"><label>12. ¿Qué deuda consideras prioritaria y por qué?</label><textarea name="deudaPrioritaria" value={formData.deudaPrioritaria} onChange={handleChange}></textarea></div>
                <div className="form-group"><label>13. ¿Existe algún crédito que pueda poner en riesgo un activo importante?</label><textarea name="creditoRiesgoActivo" value={formData.creditoRiesgoActivo} onChange={handleChange}></textarea></div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="step-content animate-in">
              <h2>C. Gastos y eficiencia financiera</h2>
              
              <div className="form-group"><label style={{borderBottom:'1px solid rgba(255,255,255,0.1)', paddingBottom:'0.5rem', display:'block', marginBottom:'1rem'}}>14. Clasificar gastos (Valores aprox. mensuales)</label></div>
              <div className="form-grid full-width">
                <div className="form-group"><label>Esenciales (Vivienda, alimentación, etc) ($)</label><input type="text" name="gastosEsenciales" value={formData.gastosEsenciales} onChange={handleCurrencyChange} /></div>
                <div className="form-group"><label>Comprometidos (Deudas, seguros) ($)</label><input type="text" name="gastosComprometidos" value={formData.gastosComprometidos} onChange={handleCurrencyChange} /></div>
                <div className="form-group"><label>Discrecionales (Entretenimiento, estilo de vida) ($)</label><input type="text" name="gastosDiscrecionales" value={formData.gastosDiscrecionales} onChange={handleCurrencyChange} /></div>
                <div className="form-group"><label>Ocasionales (Viajes, mantenimiento) ($)</label><input type="text" name="gastosOcasionales" value={formData.gastosOcasionales} onChange={handleCurrencyChange} /></div>
              </div>

              <div className="form-grid full-width" style={{marginTop: '2rem'}}>
                <div className="form-group"><label>15. ¿Cuáles podrían reducirse inmediatamente?</label><textarea name="gastosReducirInmediato" value={formData.gastosReducirInmediato} onChange={handleChange}></textarea></div>
                <div className="form-group"><label>16. ¿Cuáles requieren una decisión estructural? (Ej: vivienda muy costosa, colegio, vehículos)</label><textarea name="gastosDecisionEstructural" value={formData.gastosDecisionEstructural} onChange={handleChange}></textarea></div>
                <div className="form-group" style={{gridColumn: '1 / -1'}}><label>17. ¿Qué gastos aportan realmente bienestar o valor y cuáles sienten que no?</label><textarea name="gastosBienestar" value={formData.gastosBienestar} onChange={handleChange}></textarea></div>
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="step-content animate-in">
              <h2>D. Inversiones</h2>
              <div className="form-group" style={{gridColumn: '1 / -1'}}>
                <label style={{borderBottom:'1px solid rgba(255,255,255,0.1)', paddingBottom:'0.5rem', display:'block', marginBottom:'1rem'}}>Por cada inversión:</label>
                
                {formData.inversionesList.map((item, idx) => (
                  <div key={item.id} style={{background: 'rgba(255,255,255,0.03)', padding: '1rem', borderRadius: '8px', marginBottom: '1rem', cursor: item.isExpanded ? 'default' : 'pointer'}} onClick={() => !item.isExpanded && inversionesHandlers.toggle(item.id)}>
                    {!item.isExpanded ? (
                      <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
                        <span style={{fontWeight: 'bold', color: '#ffffff'}}>{item.tipo || `Inversión ${idx + 1}`}</span>
                        <div style={{display: 'flex', gap: '1rem', alignItems: 'center'}}>
                          <button type="button" onClick={(e) => { e.stopPropagation(); inversionesHandlers.toggle(item.id); }} style={{background:'none', border:'none', color:'#ddbe3d', cursor:'pointer', display:'flex', alignItems:'center', gap:'0.2rem'}}><ChevronDown size={18}/> Ver</button>
                          {formData.inversionesList.length > 1 && <button type="button" onClick={(e) => { e.stopPropagation(); inversionesHandlers.remove(item.id); }} style={{background: 'none', border: 'none', color: '#f87171', cursor: 'pointer'}}><Trash2 size={18} /></button>}
                        </div>
                      </div>
                    ) : (
                      <>
                        <div style={{display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom: '1rem'}}>
                          <h4 style={{margin:0, color: 'rgba(255,255,255,0.7)'}}>Inversión {idx + 1}</h4>
                          <div style={{display: 'flex', gap: '1rem', alignItems: 'center'}}>
                            <button type="button" onClick={(e) => { e.stopPropagation(); inversionesHandlers.toggle(item.id); }} style={{background:'none', border:'none', color:'#ddbe3d', cursor:'pointer', display:'flex', alignItems:'center', gap:'0.2rem'}}><ChevronUp size={18}/> Ocultar</button>
                            {formData.inversionesList.length > 1 && <button type="button" onClick={(e) => { e.stopPropagation(); inversionesHandlers.remove(item.id); }} style={{background: 'none', border: 'none', color: '#f87171', cursor: 'pointer'}}><Trash2 size={18} /></button>}
                          </div>
                        </div>
                        <div className="form-grid full-width">
                          <div className="form-group"><label>18. Tipo</label><input type="text" value={item.tipo} onChange={e => inversionesHandlers.change(item.id, 'tipo', e.target.value)} /></div>
                          <div className="form-group"><label>19. Valor actual ($)</label><input type="text" value={item.valor} onChange={e => inversionesHandlers.currencyChange(item.id, 'valor', e.target.value)} /></div>
                          <div className="form-group"><label>20. Objetivo</label><input type="text" value={item.objetivo} onChange={e => inversionesHandlers.change(item.id, 'objetivo', e.target.value)} /></div>
                          <div className="form-group"><label>21. Horizonte</label>{renderSelectGroup(`horizonte_${item.id}`, ['Menos de un año.', '1–3 años.', '3–5 años.', 'Más de 5 años.'], item.horizonte, e => inversionesHandlers.change(item.id, 'horizonte', e.target.value))}</div>
                          <div className="form-group"><label>22. Liquidez</label><input type="text" value={item.liquidez} onChange={e => inversionesHandlers.change(item.id, 'liquidez', e.target.value)} /></div>
                          <div className="form-group"><label>23. Riesgo percibido</label><input type="text" value={item.riesgo} onChange={e => inversionesHandlers.change(item.id, 'riesgo', e.target.value)} /></div>
                          <div className="form-group"><label>24. Rentabilidad esperada/conocida</label><input type="text" value={item.rentabilidad} onChange={e => inversionesHandlers.change(item.id, 'rentabilidad', e.target.value)} /></div>
                          <div className="form-group"><label>25. ¿Comprendes claramente cómo funciona?</label>{renderSelectGroup(`comprension_${item.id}`, ['Sí.', 'Parcialmente.', 'No.'], item.comprension, e => inversionesHandlers.change(item.id, 'comprension', e.target.value))}</div>
                        </div>
                      </>
                    )}
                  </div>
                ))}
                
                <button type="button" onClick={() => inversionesHandlers.add({ tipo: '', valor: '', objetivo: '', horizonte: '', liquidez: '', riesgo: '', rentabilidad: '', comprension: '' })} style={{background: 'transparent', border: '1px dashed #ddbe3d', color: '#ddbe3d', width: '100%', padding: '1rem', borderRadius: '8px', cursor: 'pointer', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.5rem', marginBottom: '2rem'}}><Plus size={18}/> Agregar otra inversión</button>
              </div>

              <div className="form-group">
                <label>26. ¿Qué porcentaje aproximado del patrimonio está concentrado en una sola inversión o activo? (%)</label>
                <input type="text" name="porcentajeConcentrado" value={formData.porcentajeConcentrado} onChange={handleChange} />
              </div>
            </div>
          )}

          {step === 5 && (
            <div className="step-content animate-in">
              <h2>E. Protección financiera</h2>
              <div className="form-group" style={{gridColumn: '1 / -1'}}>
                <label style={{borderBottom:'1px solid rgba(255,255,255,0.1)', paddingBottom:'0.5rem', display:'block', marginBottom:'1rem'}}>27. Seguros o coberturas actuales (Salud, Vida, Incapacidad, Hogar, Vehículo, Empresa...):</label>
                
                {formData.segurosList.map((item, idx) => (
                  <div key={item.id} style={{background: 'rgba(255,255,255,0.03)', padding: '1rem', borderRadius: '8px', marginBottom: '1rem', cursor: item.isExpanded ? 'default' : 'pointer'}} onClick={() => !item.isExpanded && segurosHandlers.toggle(item.id)}>
                    {!item.isExpanded ? (
                      <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
                        <span style={{fontWeight: 'bold', color: '#ffffff'}}>{item.tipo || `Seguro ${idx + 1}`}</span>
                        <div style={{display: 'flex', gap: '1rem', alignItems: 'center'}}>
                          <button type="button" onClick={(e) => { e.stopPropagation(); segurosHandlers.toggle(item.id); }} style={{background:'none', border:'none', color:'#ddbe3d', cursor:'pointer', display:'flex', alignItems:'center', gap:'0.2rem'}}><ChevronDown size={18}/> Ver</button>
                          {formData.segurosList.length > 1 && <button type="button" onClick={(e) => { e.stopPropagation(); segurosHandlers.remove(item.id); }} style={{background: 'none', border: 'none', color: '#f87171', cursor: 'pointer'}}><Trash2 size={18} /></button>}
                        </div>
                      </div>
                    ) : (
                      <>
                        <div style={{display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom: '1rem'}}>
                          <h4 style={{margin:0, color: 'rgba(255,255,255,0.7)'}}>Seguro {idx + 1}</h4>
                          <div style={{display: 'flex', gap: '1rem', alignItems: 'center'}}>
                            <button type="button" onClick={(e) => { e.stopPropagation(); segurosHandlers.toggle(item.id); }} style={{background:'none', border:'none', color:'#ddbe3d', cursor:'pointer', display:'flex', alignItems:'center', gap:'0.2rem'}}><ChevronUp size={18}/> Ocultar</button>
                            {formData.segurosList.length > 1 && <button type="button" onClick={(e) => { e.stopPropagation(); segurosHandlers.remove(item.id); }} style={{background: 'none', border: 'none', color: '#f87171', cursor: 'pointer'}}><Trash2 size={18} /></button>}
                          </div>
                        </div>
                        <div className="form-grid full-width">
                          <div className="form-group"><label>Tipo de seguro</label>{renderSelectGroup(`tipoSeguro_${item.id}`, ['Salud', 'Vida', 'Incapacidad', 'Hogar', 'Vehículo', 'Empresa', 'Otros'], item.tipo, e => segurosHandlers.change(item.id, 'tipo', e.target.value))}</div>
                          <div className="form-group"><label>Cobertura principal</label><input type="text" value={item.cobertura} onChange={e => segurosHandlers.change(item.id, 'cobertura', e.target.value)} /></div>
                          <div className="form-group"><label>Valor asegurado aprox. ($)</label><input type="text" value={item.valorAsegurado} onChange={e => segurosHandlers.currencyChange(item.id, 'valorAsegurado', e.target.value)} /></div>
                          <div className="form-group"><label>Prima mensual o anual ($)</label><input type="text" value={item.prima} onChange={e => segurosHandlers.currencyChange(item.id, 'prima', e.target.value)} /></div>
                          <div className="form-group"><label>Beneficiarios</label><input type="text" value={item.beneficiarios} onChange={e => segurosHandlers.change(item.id, 'beneficiarios', e.target.value)} /></div>
                          <div className="form-group"><label>Vigencia / Renovación</label><input type="text" value={item.vigencia} onChange={e => segurosHandlers.change(item.id, 'vigencia', e.target.value)} /></div>
                        </div>
                      </>
                    )}
                  </div>
                ))}
                
                <button type="button" onClick={() => segurosHandlers.add({ tipo: '', cobertura: '', valorAsegurado: '', prima: '', beneficiarios: '', vigencia: '' })} style={{background: 'transparent', border: '1px dashed #ddbe3d', color: '#ddbe3d', width: '100%', padding: '1rem', borderRadius: '8px', cursor: 'pointer', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.5rem', marginBottom: '2rem'}}><Plus size={18}/> Agregar otro seguro</button>
              </div>

              <div className="form-grid full-width">
                <div className="form-group"><label>28. ¿Quién depende económicamente de los ingresos del hogar?</label><textarea name="dependientesEconomicos" value={formData.dependientesEconomicos} onChange={handleChange}></textarea></div>
                <div className="form-group"><label>29. Si falleciera o quedara incapacitada la persona que genera el mayor ingreso, ¿qué ocurriría financieramente?</label><textarea name="impactoFallecimiento" value={formData.impactoFallecimiento} onChange={handleChange}></textarea></div>
              </div>
            </div>
          )}

          {step === 6 && (
            <div className="step-content animate-in">
              <h2>F. Jubilación y largo plazo</h2>
              <div className="form-grid full-width">
                <div className="form-group"><label>30. ¿A qué edad aprox. quisieras dejar de depender de tu trabajo para vivir?</label><input type="text" name="edadJubilacion" value={formData.edadJubilacion} onChange={handleChange} /></div>
                
                <div className="form-group">
                  <label>31. ¿Qué fuentes de ingreso esperas tener en esa etapa?</label>
                  <div style={{display: 'flex', flexDirection: 'column', gap: '0.5rem', marginTop: '0.5rem', background: 'rgba(255,255,255,0.03)', padding: '1rem', borderRadius: '8px'}}>
                    {Object.keys(formData.fuentesJubilacion).map(k => (
                      <label key={k} className="checkbox-item" style={{margin: 0}}>
                        <input type="checkbox" checked={formData.fuentesJubilacion[k]} onChange={handleCheckboxNested('fuentesJubilacion', k)} /> {k}
                      </label>
                    ))}
                  </div>
                </div>

                <div className="form-group"><label>32. ¿Sabes aproximadamente cuánto necesitarías mensualmente? ($)</label><input type="text" name="necesidadMensualJubilacion" value={formData.necesidadMensualJubilacion} onChange={handleCurrencyChange} /></div>
                <div className="form-group"><label>33. ¿Estás construyendo actualmente recursos para ese objetivo?</label><textarea name="construyendoRecursos" value={formData.construyendoRecursos} onChange={handleChange}></textarea></div>
              </div>
            </div>
          )}

          {step === 7 && (
            <div className="step-content animate-in">
              <h2>G. Obligaciones futuras</h2>
              <div className="form-group" style={{gridColumn: '1 / -1'}}>
                <label style={{borderBottom:'1px solid rgba(255,255,255,0.1)', paddingBottom:'0.5rem', display:'block', marginBottom:'1rem'}}>Por cada obligación significativa (Educación, Vivienda, Viajes, etc):</label>
                
                {formData.obligacionesList.map((item, idx) => (
                  <div key={item.id} style={{background: 'rgba(255,255,255,0.03)', padding: '1rem', borderRadius: '8px', marginBottom: '1rem', cursor: item.isExpanded ? 'default' : 'pointer'}} onClick={() => !item.isExpanded && obligacionesHandlers.toggle(item.id)}>
                    {!item.isExpanded ? (
                      <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
                        <span style={{fontWeight: 'bold', color: '#ffffff'}}>{item.objetivo || `Obligación ${idx + 1}`}</span>
                        <div style={{display: 'flex', gap: '1rem', alignItems: 'center'}}>
                          <button type="button" onClick={(e) => { e.stopPropagation(); obligacionesHandlers.toggle(item.id); }} style={{background:'none', border:'none', color:'#ddbe3d', cursor:'pointer', display:'flex', alignItems:'center', gap:'0.2rem'}}><ChevronDown size={18}/> Ver</button>
                          {formData.obligacionesList.length > 1 && <button type="button" onClick={(e) => { e.stopPropagation(); obligacionesHandlers.remove(item.id); }} style={{background: 'none', border: 'none', color: '#f87171', cursor: 'pointer'}}><Trash2 size={18} /></button>}
                        </div>
                      </div>
                    ) : (
                      <>
                        <div style={{display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom: '1rem'}}>
                          <h4 style={{margin:0, color: 'rgba(255,255,255,0.7)'}}>Obligación {idx + 1}</h4>
                          <div style={{display: 'flex', gap: '1rem', alignItems: 'center'}}>
                            <button type="button" onClick={(e) => { e.stopPropagation(); obligacionesHandlers.toggle(item.id); }} style={{background:'none', border:'none', color:'#ddbe3d', cursor:'pointer', display:'flex', alignItems:'center', gap:'0.2rem'}}><ChevronUp size={18}/> Ocultar</button>
                            {formData.obligacionesList.length > 1 && <button type="button" onClick={(e) => { e.stopPropagation(); obligacionesHandlers.remove(item.id); }} style={{background: 'none', border: 'none', color: '#f87171', cursor: 'pointer'}}><Trash2 size={18} /></button>}
                          </div>
                        </div>
                        <div className="form-grid full-width">
                          <div className="form-group"><label>34. Objetivo o compromiso</label><input type="text" value={item.objetivo} onChange={e => obligacionesHandlers.change(item.id, 'objetivo', e.target.value)} /></div>
                          <div className="form-group"><label>35. Fecha esperada</label><input type="text" value={item.fecha} onChange={e => obligacionesHandlers.change(item.id, 'fecha', e.target.value)} /></div>
                          <div className="form-group"><label>36. Valor estimado ($)</label><input type="text" value={item.valor} onChange={e => obligacionesHandlers.currencyChange(item.id, 'valor', e.target.value)} /></div>
                          <div className="form-group"><label>37. Recursos acumulados ($)</label><input type="text" value={item.recursos} onChange={e => obligacionesHandlers.currencyChange(item.id, 'recursos', e.target.value)} /></div>
                          <div className="form-group"><label>38. Déficit pendiente ($)</label><input type="text" value={item.deficit} onChange={e => obligacionesHandlers.currencyChange(item.id, 'deficit', e.target.value)} /></div>
                        </div>
                      </>
                    )}
                  </div>
                ))}
                
                <button type="button" onClick={() => obligacionesHandlers.add({ objetivo: '', fecha: '', valor: '', recursos: '', deficit: '' })} style={{background: 'transparent', border: '1px dashed #ddbe3d', color: '#ddbe3d', width: '100%', padding: '1rem', borderRadius: '8px', cursor: 'pointer', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.5rem'}}><Plus size={18}/> Agregar otra obligación</button>
              </div>
            </div>
          )}

          {step === 8 && (
            <div className="step-content animate-in">
              <h2>H. Riesgos</h2>
              <div className="form-group">
                <label>39. ¿Cuál de estas situaciones podría afectar seriamente tus finanzas?</label>
                <div style={{display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '0.5rem', marginTop: '1rem', background: 'rgba(255,255,255,0.03)', padding: '1.5rem', borderRadius: '8px'}}>
                  {Object.keys(formData.riesgosAfectan).map(k => (
                    <label key={k} className="checkbox-item" style={{margin: 0}}>
                      <input type="checkbox" checked={formData.riesgosAfectan[k]} onChange={handleCheckboxNested('riesgosAfectan', k)} /> {k}
                    </label>
                  ))}
                </div>
              </div>
              <div className="form-group" style={{marginTop: '2rem'}}><label>40. ¿Qué riesgos están actualmente cubiertos y cuáles no?</label><textarea name="riesgosCubiertos" value={formData.riesgosCubiertos} onChange={handleChange}></textarea></div>
            </div>
          )}

          {step === 9 && (
            <div className="step-content animate-in">
              <h2>I. Relación con el dinero</h2>
              <div className="form-grid full-width">
                <div className="form-group"><label>41. ¿Qué significa para ti tener suficiente dinero?</label><textarea name="significadoDinero" value={formData.significadoDinero} onChange={handleChange}></textarea></div>
                <div className="form-group"><label>42. ¿Qué aprendiste sobre dinero durante tu infancia?</label><textarea name="aprendizajeInfancia" value={formData.aprendizajeInfancia} onChange={handleChange}></textarea></div>
                <div className="form-group"><label>43. ¿Qué situaciones económicas te producen más ansiedad?</label><textarea name="situacionesAnsiedad" value={formData.situacionesAnsiedad} onChange={handleChange}></textarea></div>
                <div className="form-group"><label>44. ¿En qué situaciones tiendes a gastar más de lo planeado?</label><textarea name="gastoNoPlaneado" value={formData.gastoNoPlaneado} onChange={handleChange}></textarea></div>
                <div className="form-group"><label>45. ¿Qué comportamiento financiero quisieras cambiar?</label><textarea name="comportamientoCambiar" value={formData.comportamientoCambiar} onChange={handleChange}></textarea></div>
                <div className="form-group"><label>46. ¿Qué decisión importante estás evitando?</label><textarea name="decisionEvitando" value={formData.decisionEvitando} onChange={handleChange}></textarea></div>
              </div>
            </div>
          )}

          {step === 10 && (
            <div className="step-content animate-in">
              <h2>J. Dinámica de pareja o familia</h2>
              <div className="form-group" style={{marginBottom: '2rem'}}>
                <label>¿Aplica dinámica de pareja o familia para estas finanzas?</label>
                {renderSelectGroup('aplicaDineroPareja', ['Sí', 'No', 'Prefiero conversarlo personalmente.'], formData.aplicaDineroPareja, handleChange)}
              </div>

              {formData.aplicaDineroPareja === 'Sí' && (
                <div className="form-grid full-width animate-in">
                  <div className="form-group"><label>47. ¿Cómo toman las decisiones financieras importantes?</label>{renderSelectGroup('tomaDecisiones', ['Una persona decide.', 'Cada uno decide sobre sus cosas.', 'Conversamos las decisiones importantes.', 'No tenemos un sistema claro.'], formData.tomaDecisiones, handleChange)}</div>
                  <div className="form-group"><label>48. ¿Tienen cuentas conjuntas, separadas o una combinación?</label>{renderSelectGroup('cuentasPareja', ['Conjuntas', 'Separadas', 'Combinación'], formData.cuentasPareja, handleChange)}</div>
                  <div className="form-group"><label>49. ¿Existen diferencias importantes en la forma de manejar el dinero?</label><textarea name="diferenciasManejo" value={formData.diferenciasManejo} onChange={handleChange}></textarea></div>
                  <div className="form-group"><label>50. ¿Qué conversaciones relacionadas con dinero suelen ser difíciles?</label><textarea name="conversacionesDificiles" value={formData.conversacionesDificiles} onChange={handleChange}></textarea></div>
                  <div className="form-group" style={{gridColumn: '1 / -1'}}><label>51. ¿Hay compromisos, deudas o gastos que uno de los integrantes desconozca?</label><textarea name="desconocimientoGastos" value={formData.desconocimientoGastos} onChange={handleChange}></textarea></div>
                </div>
              )}
            </div>
          )}

          {step === 11 && (
            <div className="step-content animate-in">
              <h2>K. Conocimiento financiero</h2>
              <p style={{color: 'rgba(255,255,255,0.7)', marginBottom: '1.5rem'}}>Califica del 1 al 5 (1 = No lo conozco, 5 = Lo comprendo y puedo utilizarlo):</p>
              <div className="form-grid full-width" style={{background: 'rgba(255,255,255,0.03)', padding: '1.5rem', borderRadius: '8px'}}>
                {[
                  {k: 'presupuesto', label: '52. Presupuesto'},
                  {k: 'flujo', label: '53. Flujo de caja'},
                  {k: 'tasas', label: '54. Tasas de interés'},
                  {k: 'endeudamiento', label: '55. Endeudamiento'},
                  {k: 'inversion', label: '56. Inversión'},
                  {k: 'riesgo', label: '57. Riesgo y rentabilidad'},
                  {k: 'inflacion', label: '58. Inflación'},
                  {k: 'seguros', label: '59. Seguros'},
                  {k: 'jubilacion', label: '60. Planeación de jubilación'},
                  {k: 'impuestos', label: '61. Impuestos básicos (relacionados con decisiones)'}
                ].map(({k, label}) => (
                  <div key={k} className="form-group">
                    <label>{label}</label>
                    {renderScale(k, formData.conocimiento[k], handleConocimientoChange)}
                  </div>
                ))}
              </div>
            </div>
          )}

          {step === 12 && (
            <div className="step-content animate-in">
              <h2>L. Situaciones especiales</h2>
              <div className="form-group">
                <label>62. ¿Existe actualmente alguna de estas situaciones?</label>
                <div style={{display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '0.5rem', marginTop: '1rem', background: 'rgba(255,255,255,0.03)', padding: '1.5rem', borderRadius: '8px'}}>
                  {Object.keys(formData.situacionesEspeciales).map(k => (
                    <label key={k} className="checkbox-item" style={{margin: 0}}>
                      <input type="checkbox" checked={formData.situacionesEspeciales[k]} onChange={handleCheckboxNested('situacionesEspeciales', k)} /> {k}
                    </label>
                  ))}
                </div>
              </div>
              <div className="form-group" style={{marginTop: '2rem'}}><label>63. ¿Cómo puede afectar esta situación tus finanzas?</label><textarea name="impactoSituacion" value={formData.impactoSituacion} onChange={handleChange}></textarea></div>
            </div>
          )}

          {step === 13 && (
            <div className="step-content animate-in">
              <h2>M. Cierre</h2>
              <div className="form-grid full-width">
                <div className="form-group"><label>64. ¿Qué es lo que más te preocupa actualmente?</label><textarea name="preocupacionActual" value={formData.preocupacionActual} onChange={handleChange}></textarea></div>
                <div className="form-group"><label>65. ¿Cuál sería tu prioridad financiera número uno?</label><textarea name="prioridadNumeroUno" value={formData.prioridadNumeroUno} onChange={handleChange}></textarea></div>
                <div className="form-group"><label>66. ¿Qué decisión importante necesitas tomar durante los próximos meses?</label><textarea name="decisionProximosMeses" value={formData.decisionProximosMeses} onChange={handleChange}></textarea></div>
                <div className="form-group"><label>67. ¿Qué te gustaría aprender o comprender mejor sobre dinero?</label><textarea name="aprenderDinero" value={formData.aprenderDinero} onChange={handleChange}></textarea></div>
                <div className="form-group"><label>68. ¿Qué tendría que ocurrir para sentir que tus finanzas están realmente bajo control?</label><textarea name="controlFinanzas" value={formData.controlFinanzas} onChange={handleChange}></textarea></div>
              </div>

              <div style={{marginTop: '3rem', textAlign: 'center'}}>
                <button key="submit-final" type="submit" className="submit-btn" style={{padding: '1.2rem 3rem', fontSize: '1.1rem', display: 'inline-flex', alignItems: 'center', gap: '0.5rem'}}>
                  <CheckCircle2 /> Finalizar Diagnóstico
                </button>
              </div>
            </div>
          )}

          <div className="step-navigation">
            {step > 1 ? (
              <button type="button" className="nav-btn prev" onClick={prevStep}>
                <ChevronLeft size={20} /> Anterior
              </button>
            ) : (
              <button type="button" className="nav-btn prev" onClick={() => setStep(0)}>
                <ChevronLeft size={20} /> Cancelar
              </button>
            )}
            
            {step < stepCount && (
              <button type="button" className="nav-btn next" onClick={nextStep}>
                Siguiente <ChevronRight size={20} />
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
};

export default FinanzasNivel3;
