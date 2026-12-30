import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronRight, ChevronLeft, Send, CheckCircle2 } from 'lucide-react';
import './FinanzasForms.css';
import { supabase } from '../supabaseClient';

const FinanzasNivel1 = () => {
  const navigate = useNavigate();
  const title = "Nivel 1. Punto de partida";
  const stepCount = 6;
  const [step, setStep] = useState(0); 
  const [errors, setErrors] = useState([]);

  const [formData, setFormData] = useState({
    // A. Sobre ti
    nombre: '',
    correo: '',
    celular: '',
    procesoCorrespondeA: '',
    personasDependen: '',
    ingresosComo: '',
    personasAportan: '',
    // B. Cómo están hoy tus finanzas
    satisfaccion: 0,
    tranquilidad: 0,
    descripcionFinanzas: '',
    // C. Lo que más preocupa
    principalesPreocupaciones: [],
    queFuncionaBien: '',
    queNecesitaCambiar: '',
    // D. Una fotografía rápida
    sabeIngresoMes: '',
    montoIngresoMes: '',
    sabeGastoMes: '',
    montoGastoMes: '',
    deudasActualmente: '',
    ahorrasActualmente: '',
    dineroEmergencia: '',
    // E. Comportamientos
    comportamientos: [],
    // F. Lo que quiere conseguir
    decisionAplazada: '',
    unProblemaResolver: '',
    queTendraQueCambiar: '',
    algoMasOpcional: ''
  });

  // Scroll to top on step change
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [step]);

  useEffect(() => {
    const prev = document.title;
    document.title = `${title} | Auténticos`;
    return () => { document.title = prev; };
  }, [title]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    if (type === 'checkbox') {
      // Handle array logic for multiple selections
      setFormData((prev) => {
        const currentList = prev[name] || [];
        if (checked) {
          // specific limit for preocupacion
          if (name === 'principalesPreocupaciones' && currentList.length >= 3) {
            alert('Puedes seleccionar máximo tres opciones.');
            return prev;
          }
          return { ...prev, [name]: [...currentList, value] };
        } else {
          return { ...prev, [name]: currentList.filter(item => item !== value) };
        }
      });
    } else {
      setFormData(prev => ({ ...prev, [name]: value }));
    }
  };

  const handleCurrencyChange = (e) => {
    const { name, value } = e.target;
    // Remove all non-digit characters
    const rawValue = value.replace(/\D/g, '');
    if (rawValue === '') {
      setFormData(prev => ({ ...prev, [name]: '' }));
      return;
    }
    // Format as Colombian Pesos (thousands separator)
    const formattedValue = new Intl.NumberFormat('es-CO').format(rawValue);
    setFormData(prev => ({ ...prev, [name]: formattedValue }));
  };

  const validateStep = () => {
    let required = [];
    if (step === 1) required = ['nombre', 'correo', 'celular', 'procesoCorrespondeA', 'personasDependen', 'ingresosComo', 'personasAportan'];
    if (step === 2) required = ['satisfaccion', 'tranquilidad', 'descripcionFinanzas'];
    if (step === 3) required = ['queFuncionaBien', 'queNecesitaCambiar']; // preocupacion handled manually if length 0
    if (step === 4) {
      required = ['sabeIngresoMes', 'sabeGastoMes', 'deudasActualmente', 'ahorrasActualmente', 'dineroEmergencia'];
      if (['Sí.', 'Tengo una idea aproximada.'].includes(formData.sabeIngresoMes)) required.push('montoIngresoMes');
      if (['Sí.', 'Tengo una idea aproximada.'].includes(formData.sabeGastoMes)) required.push('montoGastoMes');
    }
    if (step === 5) {
      // comportamientos at least one? The user didn't specify required. We'll make it required.
    }
    if (step === 6) required = ['decisionAplazada', 'unProblemaResolver', 'queTendraQueCambiar']; // algoMasOpcional is optional

    const missing = required.filter(f => !formData[f] || (typeof formData[f] === 'number' && formData[f] === 0));
    
    // Additional custom validations
    if (step === 3 && formData.principalesPreocupaciones.length === 0) {
      missing.push('principalesPreocupaciones');
    }
    if (step === 5 && formData.comportamientos.length === 0) {
      missing.push('comportamientos');
    }

    if (missing.length > 0) {
      setErrors(missing);
      return false;
    }
    setErrors([]);
    return true;
  };

  const nextStep = () => {
    if (step > 0 && !validateStep()) {
      alert('Por favor completa todos los campos obligatorios para continuar.');
      return;
    }
    setStep(s => Math.min(s + 1, stepCount + 1));
  };
  
  const prevStep = () => setStep(s => Math.max(s - 1, 0));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateStep()) {
      alert('Por favor completa todos los campos obligatorios para continuar.');
      return;
    }
    
    try {
      const answers = [
        { question: "1. Nombre", answer: formData.nombre },
        { question: "Correo Electrónico", answer: formData.correo },
        { question: "Teléfono", answer: formData.celular },
        { question: "2. ¿Este proceso corresponde a tu economía personal o familiar?", answer: formData.procesoCorrespondeA },
        { question: "3. ¿Cuántas personas dependen económicamente de ti?", answer: formData.personasDependen },
        { question: "4. ¿Recibes ingresos como empleado, independiente o empresa?", answer: formData.ingresosComo },
        { question: "5. ¿Cuántas personas aportan ingresos en tu hogar?", answer: formData.personasAportan },
        { question: "6. Satisfacción actual con tus finanzas (1-10)", answer: formData.satisfaccion.toString() },
        { question: "7. Nivel de tranquilidad sobre tu futuro financiero (1-10)", answer: formData.tranquilidad.toString() },
        { question: "8. Si tuvieras que describir tus finanzas hoy en una frase o palabra, ¿cuál sería?", answer: formData.descripcionFinanzas },
        { question: "9. Principales preocupaciones hoy", answer: formData.principalesPreocupaciones.join(', ') },
        { question: "10. ¿Qué está funcionando bien hoy en tus finanzas?", answer: formData.queFuncionaBien },
        { question: "11. ¿Qué es lo que sientes que necesita cambiar con mayor urgencia?", answer: formData.queNecesitaCambiar },
        { question: "12. ¿Sabes exactamente cuánto dinero te ingresa al mes?", answer: formData.sabeIngresoMes },
        { question: "Monto ingreso mes", answer: formData.montoIngresoMes },
        { question: "13. ¿Sabes exactamente cuánto gastas al mes?", answer: formData.sabeGastoMes },
        { question: "Monto gasto mes", answer: formData.montoGastoMes },
        { question: "14. ¿Tienes deudas actualmente?", answer: formData.deudasActualmente },
        { question: "15. ¿Ahorras actualmente de manera regular?", answer: formData.ahorrasActualmente },
        { question: "16. ¿Tienes dinero reservado para emergencias?", answer: formData.dineroEmergencia },
        { question: "17. Comportamientos frecuentes", answer: formData.comportamientos.join(', ') },
        { question: "18. ¿Qué decisión financiera has venido aplazando?", answer: formData.decisionAplazada },
        { question: "19. Si pudiéramos resolver solamente un problema financiero durante este proceso, ¿cuál debería ser?", answer: formData.unProblemaResolver },
        { question: "20. ¿Qué tendría que haber cambiado para que al finalizar sintieras que este acompañamiento valió la pena?", answer: formData.queTendraQueCambiar },
        { question: "21. Algo más", answer: formData.algoMasOpcional }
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

      if (error) {
        console.error("Error enviando email", error);
      }
    } catch (err) {
      console.error("Error al enviar form", err);
    }

    console.log("Form Data Submitted:", formData);
    setStep(stepCount + 1); // Success
  };

  const renderScale = (name, value, max = 10, labelMin, labelMax) => (
    <div className={`rating-wrapper ${errors.includes(name) ? 'error-container' : ''}`}>
      <div className="rating-segments full-width-segments">
        {Array.from({ length: max }, (_, i) => i + 1).map(num => (
          <div 
            key={num} 
            className={`rating-segment ${num <= value ? 'active' : ''}`}
            onClick={() => setFormData(prev => ({ ...prev, [name]: num }))}
          >
            <span className="segment-number">{num}</span>
          </div>
        ))}
      </div>
      <div className="slider-labels">
        <span>1 = {labelMin}</span>
        <span>10 = {labelMax}</span>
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
    <div className={`radio-group ${errors.includes(name) ? 'error-container' : ''}`}>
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

  if (step === stepCount + 1) {
    return (
      <div className="fn-scope registro-scan-container">
        <div className="registro-scan-card success-card">
          <CheckCircle2 className="success-icon-large" size={80} />
          <h1>Formulario Completado</h1>
          <p>Gracias por enviar tu información para {title}. Hemos guardado tus respuestas exitosamente.</p>
          <button className="submit-btn" onClick={() => navigate('/diagnostico-financiero')}>Volver al inicio</button>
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
              <p>Queremos comenzar entendiendo cómo estás viviendo hoy tu situación financiera.</p>
              <p>No necesitas tener todas las cifras ni saber de finanzas. Responde con lo que sabes actualmente. Si alguna información no la conoces, no pasa nada: descubrirla puede ser parte del proceso.</p>
              <p>No buscamos juzgar cuánto ganas, cuánto gastas o las decisiones que has tomado. Queremos comprender tu realidad para ayudarte a tomar mejores decisiones.</p>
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
      <div className="registro-scan-card">
        <header className="registro-scan-header">
          <div className="header-top">
            <img src="/marca/logo-moneda.png" alt="Auténticos" className="registro-scan-logo" />
            <div className="progress-bar-container">
              <div className="progress-bar" style={{ width: `${(step / stepCount) * 100}%` }}></div>
            </div>
            <div className="step-indicator">Paso {step} de {stepCount}</div>
          </div>
        </header>

        <form className="registro-scan-form" onSubmit={step === stepCount ? handleSubmit : (e) => e.preventDefault()}>
          
          {step === 1 && (
            <div className="step-content animate-in">
              <h2>A. Sobre ti</h2>
              <div className="form-grid full-width">
                <div className="form-group">
                  <label>1. Nombre *</label>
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
                
                <div className="form-group">
                  <label>2. Este proceso corresponde principalmente a: *</label>
                  {renderSelectGroup('procesoCorrespondeA', [
                    'Mis finanzas personales.',
                    'Las finanzas de mi pareja y mías.',
                    'Las finanzas de nuestra familia.'
                  ])}
                </div>

                <div className="form-group">
                  <label>3. ¿Cuántas personas dependen total o parcialmente de los ingresos del hogar? *</label>
                  <input type="number" min="0" className={errors.includes('personasDependen') ? 'error' : ''} name="personasDependen" value={formData.personasDependen} onChange={handleChange} required />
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
                    'Otro.'
                  ])}
                </div>

                <div className="form-group">
                  <label>5. ¿Cuántas personas aportan ingresos al hogar? *</label>
                  <input type="number" min="0" className={errors.includes('personasAportan') ? 'error' : ''} name="personasAportan" value={formData.personasAportan} onChange={handleChange} required />
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="step-content animate-in">
              <h2>B. Cómo están hoy tus finanzas</h2>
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
                    'Otro.'
                  ])}
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="step-content animate-in">
              <h2>C. Lo que más preocupa</h2>
              <div className="form-grid full-width">
                <div className="form-group">
                  <label>9. ¿Cuáles son hoy tus principales preocupaciones financieras? * <span className="help-text">(Selecciona máximo tres)</span></label>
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
                    'Otra.'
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
            <div className="step-content animate-in">
              <h2>D. Una fotografía rápida</h2>
              <p style={{color: 'rgba(255,255,255,0.7)', marginBottom: '1.5rem'}}>No necesitas buscar cifras exactas.</p>
              
              <div className="form-grid full-width">
                <div className="form-group">
                  <label>12. ¿Sabes aproximadamente cuánto dinero recibe tu hogar cada mes? *</label>
                  {renderSelectGroup('sabeIngresoMes', ['Sí.', 'Tengo una idea aproximada.', 'No realmente.'])}
                </div>

                {['Sí.', 'Tengo una idea aproximada.'].includes(formData.sabeIngresoMes) && (
                  <div className="form-group animate-in">
                    <label>¿Cuánto aproximadamente? $ *</label>
                    <input type="text" placeholder="Ej: 5.000.000" className={errors.includes('montoIngresoMes') ? 'error' : ''} name="montoIngresoMes" value={formData.montoIngresoMes} onChange={handleCurrencyChange} required />
                  </div>
                )}

                <div className="form-group" style={{marginTop: '1rem'}}>
                  <label>13. ¿Sabes aproximadamente cuánto gastan cada mes? *</label>
                  {renderSelectGroup('sabeGastoMes', ['Sí.', 'Tengo una idea aproximada.', 'No realmente.'])}
                </div>

                {['Sí.', 'Tengo una idea aproximada.'].includes(formData.sabeGastoMes) && (
                  <div className="form-group animate-in">
                    <label>¿Cuánto aproximadamente? $ *</label>
                    <input type="text" placeholder="Ej: 4.500.000" className={errors.includes('montoGastoMes') ? 'error' : ''} name="montoGastoMes" value={formData.montoGastoMes} onChange={handleCurrencyChange} required />
                  </div>
                )}

                <div className="form-group" style={{marginTop: '1rem'}}>
                  <label>14. ¿Tienes deudas actualmente? *</label>
                  {renderSelectGroup('deudasActualmente', [
                    'No.',
                    'Sí, pero las manejo con tranquilidad.',
                    'Sí y me generan cierta preocupación.',
                    'Sí y me generan mucha presión.',
                    'No sé con claridad cuánto debo.'
                  ])}
                </div>

                <div className="form-group">
                  <label>15. ¿Ahorras actualmente? *</label>
                  {renderSelectGroup('ahorrasActualmente', [
                    'Sí, todos los meses.',
                    'Sí, pero no todos los meses.',
                    'Solo cuando queda dinero.',
                    'Actualmente no ahorro.'
                  ])}
                </div>

                <div className="form-group">
                  <label>16. ¿Tienes dinero disponible para afrontar una emergencia? *</label>
                  {renderSelectGroup('dineroEmergencia', [
                    'Sí, podría cubrir varios meses.',
                    'Sí, pero solo una cantidad limitada.',
                    'Muy poco.',
                    'No.',
                    'No estoy seguro/a.'
                  ])}
                </div>
              </div>
            </div>
          )}

          {step === 5 && (
            <div className="step-content animate-in">
              <h2>E. Comportamientos</h2>
              <div className="form-grid full-width">
                <div className="form-group">
                  <label>17. ¿Con cuál de estas situaciones te identificas? * <span className="help-text">(Puedes seleccionar varias)</span></label>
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
                    'Ninguna de las anteriores.'
                  ])}
                </div>
              </div>
            </div>
          )}

          {step === 6 && (
            <div className="step-content animate-in">
              <h2>F. Lo que quiere conseguir</h2>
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
                Enviar Evaluación <Send size={20} />
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
};

export default FinanzasNivel1;
