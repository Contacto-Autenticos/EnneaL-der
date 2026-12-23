import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useParams } from 'react-router-dom';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  Loader2,
  AlertCircle,
  Coffee,
  CheckCircle2,
  FileText,
  Lock,
} from 'lucide-react';
import { supabase } from '../supabaseClient';
import {
  DEFAULT_PARAMETROS,
  FAMILIAS_T360,
  ESCALA_FRECUENCIA,
  OPCION_NULL,
  CONTEXTO_ANTIGUEDAD,
  CONTEXTO_FRECUENCIA,
  parseParametros,
  buildEvaluatorFlowSteps,
} from '../utils/test360Utils';
import './Test360Espejo.css';

const CONSENT_VERSION = 'v2.0-borrador';

const Test360Evaluador = () => {
  const { token } = useParams();

  const [params, setParams] = useState(DEFAULT_PARAMETROS);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [inviteStatus, setInviteStatus] = useState('cargando'); // activo | completado | baja | cerrado | invalido
  const [inviteInfo, setInviteInfo] = useState(null);

  // Etapas: 'consentimiento' | 'contexto' | 'cuestionario' | 'cierre'
  const [stage, setStage] = useState('consentimiento');

  // Consentimiento (T20)
  const [acceptedPrivacy, setAcceptedPrivacy] = useState(false);
  const [acceptedFollowUp, setAcceptedFollowUp] = useState(false);

  // Datos de contexto obligatorios (pág. 7)
  const [antiguedad, setAntiguedad] = useState('');
  const [frecuencia, setFrecuencia] = useState('');
  const [contextError, setContextError] = useState('');
  const [isStarting, setIsStarting] = useState(false);

  // Respuestas y progreso
  const [respuestas, setRespuestas] = useState({});
  const [abiertas, setAbiertas] = useState({});
  const [stepIndex, setStepIndex] = useState(0);
  const [savingItem, setSavingItem] = useState(false);
  const [saveError, setSaveError] = useState('');

  // Experiencia piloto
  const [expClaridad, setExpClaridad] = useState(null);
  const [expDificil, setExpDificil] = useState('');
  const [isFinishing, setIsFinishing] = useState(false);

  const tiemposRef = useRef({});
  const blockStartRef = useRef({ bloque: null, startedAt: null });

  const flowSteps = useMemo(
    () =>
      buildEvaluatorFlowSteps(items, params, {
        grupo: inviteInfo?.grupo || 'P',
        liderNombre: inviteInfo?.lider_nombre || '',
      }),
    [items, params, inviteInfo]
  );

  const currentStep = flowSteps[stepIndex] || null;

  // Atajos de teclado para evaluadores: 1-5 para responder, 0 para NULL, flechas para navegar
  useEffect(() => {
    if (stage !== 'cuestionario' || !currentStep) return;
    const isItemStep = currentStep.type === 'item' || currentStep.type === 'item_piloto';

    const onKeyDown = (e) => {
      if (e.target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
      if (isItemStep && /^[1-5]$/.test(e.key)) {
        handleSelectValue(currentStep.item.id, Number(e.key));
      } else if (isItemStep && (e.key === '0' || e.key.toLowerCase() === 'n')) {
        handleSelectValue(currentStep.item.id, null);
      } else if (e.key === 'ArrowLeft' && stepIndex > 0 && !savingItem) {
        setStepIndex((i) => Math.max(0, i - 1));
      } else if (e.key === 'ArrowRight' && isItemStep && Object.prototype.hasOwnProperty.call(respuestas, currentStep.item.id) && !savingItem) {
        if (stepIndex < flowSteps.length - 1) setStepIndex((i) => i + 1);
      } else if (currentStep.type === 'pausa' && (e.key === 'Enter' || e.key === 'ArrowRight')) {
        setStepIndex((i) => i + 1);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [stage, currentStep, stepIndex, respuestas, savingItem, flowSteps.length]);

  useEffect(() => {
    document.title = 'Test 360 · Evaluación Confidencial | Auténticos';

    const init = async () => {
      try {
        setLoading(true);
        const [paramRes, itemRes, invRes] = await Promise.all([
          supabase.from('t360_parametro').select('nombre, valor, tipo'),
          supabase.from('t360_item').select('*').eq('activo', true).order('bloque').order('orden'),
          supabase.rpc('t360_obtener_invitacion', { p_token: token || '' }),
        ]);

        if (paramRes.error) throw paramRes.error;
        if (itemRes.error) throw itemRes.error;
        if (invRes.error) throw invRes.error;

        const loadedParams = parseParametros(paramRes.data || []);
        const loadedItems = itemRes.data || [];
        const inv = invRes.data || { status: 'invalido' };

        setParams(loadedParams);
        setItems(loadedItems);
        setInviteStatus(inv.status);

        if (inv.status === 'activo') {
          setInviteInfo(inv);
          setRespuestas(inv.respuestas || {});
          setAbiertas(inv.abiertas || {});
          setAcceptedFollowUp(Boolean(inv.acepta_segundo_contacto));
          tiemposRef.current = inv.tiempos_bloque || {};

          if (inv.tiene_borrador && inv.antiguedad && inv.frecuencia_contacto) {
            setAntiguedad(inv.antiguedad);
            setFrecuencia(inv.frecuencia_contacto);
            const steps = buildEvaluatorFlowSteps(loadedItems, loadedParams, {
              grupo: inv.grupo,
              liderNombre: inv.lider_nombre,
            });
            const savedAns = inv.respuestas || {};
            const firstUnanswered = steps.findIndex(
              (s) =>
                (s.type === 'item' || s.type === 'item_piloto') &&
                !Object.prototype.hasOwnProperty.call(savedAns, s.item.id)
            );
            setStepIndex(firstUnanswered >= 0 ? firstUnanswered : Math.max(0, steps.length - 1));
            setStage('cuestionario');
          }
        }
      } catch (err) {
        console.error('Error cargando invitación:', err);
        setInviteStatus('invalido');
      } finally {
        setLoading(false);
      }
    };

    init();
  }, [token]);

  useEffect(() => {
    if (stage !== 'cuestionario' || !currentStep) return;
    const currentBloque = currentStep.bloque;
    const prev = blockStartRef.current;

    if (prev.bloque !== null && prev.bloque !== currentBloque && prev.startedAt) {
      const elapsedSec = Math.round((Date.now() - prev.startedAt) / 1000);
      const key = `b${prev.bloque}_sec`;
      tiemposRef.current[key] = (tiemposRef.current[key] || 0) + elapsedSec;
    }

    if (prev.bloque !== currentBloque) {
      blockStartRef.current = { bloque: currentBloque, startedAt: Date.now() };
    }
  }, [stage, currentStep]);

  const flushCurrentBlockTime = () => {
    const prev = blockStartRef.current;
    if (prev.bloque !== null && prev.startedAt) {
      const elapsedSec = Math.round((Date.now() - prev.startedAt) / 1000);
      const key = `b${prev.bloque}_sec`;
      tiemposRef.current[key] = (tiemposRef.current[key] || 0) + elapsedSec;
      blockStartRef.current = { bloque: prev.bloque, startedAt: Date.now() };
    }
    return { ...tiemposRef.current };
  };

  const handleStartEvaluator = async (e) => {
    e.preventDefault();
    setContextError('');

    if (!antiguedad || !frecuencia) {
      setContextError('Por favor responde ambas preguntas de contexto para continuar.');
      return;
    }

    try {
      setIsStarting(true);
      const { error } = await supabase.rpc('t360_iniciar_evaluador', {
        p_token: token,
        p_antiguedad: antiguedad,
        p_frecuencia_contacto: frecuencia,
        p_acepta_segundo_contacto: acceptedFollowUp,
        p_consentimiento_version: CONSENT_VERSION,
      });
      if (error) throw error;

      setStepIndex(0);
      setStage('cuestionario');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      console.error('Error iniciando evaluador:', err);
      setContextError('No pudimos iniciar tu sesión. Intenta de nuevo.');
    } finally {
      setIsStarting(false);
    }
  };

  const handleSelectValue = async (itemId, val) => {
    if (savingItem) return;
    setSaveError('');

    const updated = { ...respuestas, [itemId]: val };
    setRespuestas(updated);

    try {
      setSavingItem(true);
      const tiempos = flushCurrentBlockTime();
      const { error } = await supabase.rpc('t360_guardar_respuesta_evaluador', {
        p_token: token,
        p_item_id: itemId,
        p_valor: val,
        p_tiempos_bloque: tiempos,
      });
      if (error) throw error;

      setTimeout(() => {
        if (stepIndex < flowSteps.length - 1) {
          setStepIndex((idx) => idx + 1);
          window.scrollTo({ top: 0, behavior: 'instant' });
        } else {
          handleFinalize();
        }
        setSavingItem(false);
      }, 240);
    } catch (err) {
      console.error('Error guardando respuesta evaluador:', err);
      setSaveError('No se pudo guardar esta respuesta. Verifica tu conexión e intenta de nuevo.');
      setSavingItem(false);
    }
  };

  const handleContinueOpen = async (itemId) => {
    setSaveError('');
    const text = (abiertas[itemId] || '').slice(0, params.ABIERTA_MAX_CAR);
    try {
      setSavingItem(true);
      const { error } = await supabase.rpc('t360_guardar_abierta_evaluador', {
        p_token: token,
        p_item_id: itemId,
        p_texto: text,
      });
      if (error) throw error;

      if (stepIndex < flowSteps.length - 1) {
        setStepIndex((idx) => idx + 1);
        window.scrollTo({ top: 0, behavior: 'instant' });
      } else {
        await handleFinalize();
      }
    } catch (err) {
      console.error('Error guardando abierta evaluador:', err);
      setSaveError('No se pudo guardar tu comentario. Intenta de nuevo.');
    } finally {
      setSavingItem(false);
    }
  };

  const handleFinalize = async () => {
    if (isFinishing) return;
    try {
      setIsFinishing(true);
      setSaveError('');
      const tiempos = flushCurrentBlockTime();
      const { error } = await supabase.rpc('t360_finalizar_evaluador', {
        p_token: token,
        p_tiempos_bloque: tiempos,
        p_experiencia_claridad: expClaridad,
        p_experiencia_dificil: expDificil.trim() || null,
      });
      if (error) throw error;

      setStage('cierre');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      console.error('Error finalizando evaluador:', err);
      setSaveError('No pudimos enviar tus respuestas. Intenta de nuevo.');
    } finally {
      setIsFinishing(false);
    }
  };

  if (loading) {
    return (
      <div className="t360-shell t360-center">
        <div className="t360-card t360-loading-card">
          <Loader2 size={32} className="t360-spin" />
          <p>Verificando tu enlace...</p>
        </div>
      </div>
    );
  }

  // Estados no activos (T18, T21, cerrado, inválido)
  if (inviteStatus !== 'activo') {
    const messages = {
      completado: {
        title: 'Ya respondiste este test',
        body: 'Tus respuestas ya fueron registradas de forma confidencial y no se pueden editar. ¡Gracias por tu tiempo y tu honestidad!',
      },
      baja: {
        title: 'Diste de baja esta invitación',
        body: 'No recibirás más recordatorios de este proceso y tu contacto será eliminado al cierre de la ventana.',
      },
      cerrado: {
        title: 'La ventana de respuesta ya cerró',
        body: 'Este proceso de evaluación ya finalizó su plazo de respuestas. Muchas gracias por tu disposición.',
      },
      invalido: {
        title: 'Enlace no válido',
        body: 'Este enlace no existe o fue reemplazado por uno más reciente. Revisa el último correo que recibiste de Auténticos.',
      },
    };
    const msg = messages[inviteStatus] || messages.invalido;

    return (
      <div className="t360-shell t360-center">
        <div className="t360-card t360-error-state">
          {inviteStatus === 'completado' ? <CheckCircle2 size={36} /> : <Lock size={34} />}
          <h1 className="t360-title" style={{ marginBottom: 6 }}>{msg.title}</h1>
          <p style={{ margin: 0, color: '#475569', lineHeight: 1.5 }}>{msg.body}</p>
        </div>
      </div>
    );
  }

  const nombreLider = inviteInfo?.lider_nombre || 'tu colega';
  const esJefe = inviteInfo?.grupo === 'J';

  return (
    <div className="t360-shell">
      <div className="t360-topbar">
        <img src="/logo-azul.png" alt="Auténticos" className="t360-topbar-logo" />
        <span className="t360-topbar-badge">Test 360 · Confidencial</span>
      </div>

      {/* PANTALLA 1: CONSENTIMIENTO DEL EVALUADOR (pág. 6) */}
      {stage === 'consentimiento' && (
        <main className="t360-main">
          <div className="t360-card">
            <div className="t360-faro-wrap">
              <img src="/isotipo-test-360.webp" alt="Isotipo Test 360" className="t360-faro-img" />
            </div>
            <div className="t360-card-eyebrow">
              <ShieldCheck size={16} />
              <span>ANTES DE EMPEZAR</span>
            </div>
            <h1 className="t360-title">Confidencialidad y <span className="t360-title-gold">consentimiento</span></h1>

            <div className="t360-consent-text">
              <p>
                <strong>{nombreLider}</strong> te invitó y nos dio tu nombre y tu correo solo para enviarte esta invitación.
              </p>
              <p>
                Usaremos tus respuestas para armar el reporte de {nombreLider} y, sin identificarte, para evaluar el programa. Se guardan separadas de tus datos de contacto y {nombreLider} no verá lo que respondió cada persona. Una vez enviadas, tus respuestas no se pueden separar de las demás. Si no quieres enviarlas, puedes salir sin que pase nada.
              </p>

              {esJefe && (
                <div className="t360-privacy-hint">
                  <strong>Aviso para Jefe directo:</strong> Como jefe de {nombreLider}, tus respuestas se muestran como una serie aparte y {nombreLider} sabrá que son tuyas.
                </div>
              )}

              <p>
                Puedes pedir que borremos tu contacto o dejar de recibir mensajes escribiendo a{' '}
                <a href="mailto:contacto@autenticos.co">contacto@autenticos.co</a>.
              </p>
            </div>

            <label className="t360-checkbox-row">
              <input
                type="checkbox"
                checked={acceptedPrivacy}
                onChange={(e) => setAcceptedPrivacy(e.target.checked)}
              />
              <span>Entiendo y autorizo el tratamiento de mis respuestas en estos términos.</span>
            </label>

            <label className="t360-checkbox-row t360-checkbox-optional">
              <input
                type="checkbox"
                checked={acceptedFollowUp}
                onChange={(e) => setAcceptedFollowUp(e.target.checked)}
              />
              <span>
                (Opcional) Acepto que me escriban una vez más, en unos 30 días, para responder tres preguntas sobre {nombreLider}.
              </span>
            </label>

            <button
              type="button"
              className="t360-btn-primary t360-btn-full"
              disabled={!acceptedPrivacy}
              onClick={() => {
                setStage('contexto');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            >
              Continuar
            </button>
          </div>
        </main>
      )}

      {/* PANTALLA 2: BIENVENIDA + CONTEXTO OBLIGATORIO (pág. 7) */}
      {stage === 'contexto' && (
        <main className="t360-main">
          <div className="t360-card">
            <span className="t360-pill-gold">GRACIAS POR ACOMPAÑAR A {nombreLider.toUpperCase()}</span>
            <h1 className="t360-title">Tu sinceridad es lo más útil</h1>

            <div className="t360-welcome-copy">
              <p>
                {nombreLider} te invitó porque comparte tiempo contigo y tu mirada le sirve. Este test busca que vea sus fortalezas y lo que hoy no alcanza a ver de sí mismo.
              </p>
              <div className="t360-how-to-box">
                Responder «Siempre» a todo por cariño o cortesía no le ayuda a crecer. Piensa en los <strong>últimos tres meses</strong> y responde por lo que has visto. Si no lo has visto, marca <em>«No lo he observado»</em>: no es una mala respuesta. Te tomará unos <strong>{params.MINUTOS_ESTIMADOS} minutos</strong>.
              </div>
            </div>

            {contextError && (
              <div className="t360-alert-error" role="alert">
                <AlertCircle size={16} />
                <span>{contextError}</span>
              </div>
            )}

            <form onSubmit={handleStartEvaluator} className="t360-form">
              <div className="t360-field">
                <label>¿Hace cuánto conoces a {nombreLider}? *</label>
                <div className="t360-options-list">
                  {CONTEXTO_ANTIGUEDAD.map((op) => (
                    <button
                      key={op}
                      type="button"
                      className={`t360-option-btn ${antiguedad === op ? 'is-selected' : ''}`}
                      onClick={() => setAntiguedad(op)}
                    >
                      <span className="t360-opt-copy"><strong>{op}</strong></span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="t360-field" style={{ marginTop: 8 }}>
                <label>¿Con qué frecuencia comparten tiempo o trabajo? *</label>
                <div className="t360-options-list">
                  {CONTEXTO_FRECUENCIA.map((op) => (
                    <button
                      key={op}
                      type="button"
                      className={`t360-option-btn ${frecuencia === op ? 'is-selected' : ''}`}
                      onClick={() => setFrecuencia(op)}
                    >
                      <span className="t360-opt-copy"><strong>{op}</strong></span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="t360-form-actions">
                <button
                  type="button"
                  className="t360-btn-secondary"
                  onClick={() => setStage('consentimiento')}
                >
                  <ChevronLeft size={16} /> Volver
                </button>
                <button type="submit" className="t360-btn-primary" disabled={isStarting}>
                  {isStarting ? (
                    <>
                      <Loader2 size={17} className="t360-spin" /> Iniciando...
                    </>
                  ) : (
                    'Comenzar'
                  )}
                </button>
              </div>
            </form>
          </div>
        </main>
      )}

      {/* PANTALLA 3: CUESTIONARIO 1 ÍTEM POR PANTALLA */}
      {stage === 'cuestionario' && currentStep && (
        <main className="t360-main">
          <div className="t360-progress-header">
            <div className="t360-progress-meta">
              <span className="t360-block-label">
                {currentStep.bloque <= 4
                  ? `Bloque ${currentStep.bloque} de 4 · ${FAMILIAS_T360[currentStep.bloque]?.corto}`
                  : 'Preguntas finales'}
              </span>
              {currentStep.totalInBlock && (
                <span className="t360-block-count">
                  {currentStep.indexInBlock} / {currentStep.totalInBlock}
                </span>
              )}
            </div>
            <div className="t360-progress-bar">
              <div
                className="t360-progress-fill"
                style={{ width: `${Math.round(((stepIndex + 1) / flowSteps.length) * 100)}%` }}
              />
            </div>
          </div>

          {saveError && (
            <div className="t360-alert-error" role="alert">
              <AlertCircle size={16} />
              <span>{saveError}</span>
            </div>
          )}

          {(currentStep.type === 'item' || currentStep.type === 'item_piloto') && (
            <div className="t360-card" key={currentStep.item.id}>
              <p className="t360-question-context">Sobre {nombreLider} en los últimos tres meses...</p>
              <h2 className="t360-question-text">{currentStep.item.textoDisplay}</h2>

              <div className="t360-options-list">
                {ESCALA_FRECUENCIA.map((opt) => {
                  const hasAnswer = Object.prototype.hasOwnProperty.call(respuestas, currentStep.item.id);
                  const isSelected = hasAnswer && respuestas[currentStep.item.id] === opt.valor;

                  return (
                    <button
                      key={opt.valor}
                      type="button"
                      className={`t360-option-btn ${isSelected ? 'is-selected' : ''}`}
                      onClick={() => handleSelectValue(currentStep.item.id, opt.valor)}
                      disabled={savingItem}
                    >
                      <span className="t360-opt-num">{opt.valor}</span>
                      <span className="t360-opt-copy">
                        <strong>{opt.etiqueta}</strong>
                        <small>{opt.ayudaEvaluador}</small>
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="t360-null-divider">
                <span>O si no has tenido ocasión de verlo</span>
              </div>

              <button
                type="button"
                className={`t360-option-btn t360-option-null ${
                  Object.prototype.hasOwnProperty.call(respuestas, currentStep.item.id) &&
                  respuestas[currentStep.item.id] === null
                    ? 'is-selected'
                    : ''
                }`}
                onClick={() => handleSelectValue(currentStep.item.id, null)}
                disabled={savingItem}
              >
                <span className="t360-opt-num">—</span>
                <span className="t360-opt-copy">
                  <strong>{OPCION_NULL.etiquetaEvaluador}</strong>
                  <small>{OPCION_NULL.ayudaEvaluador}</small>
                </span>
              </button>

              <div className="t360-nav-row">
                <button
                  type="button"
                  className="t360-btn-secondary"
                  disabled={stepIndex === 0 || savingItem}
                  onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
                >
                  <ChevronLeft size={16} /> Anterior
                </button>
                {Object.prototype.hasOwnProperty.call(respuestas, currentStep.item.id) && (
                  <button
                    type="button"
                    className="t360-btn-primary"
                    disabled={savingItem}
                    onClick={() => {
                      if (stepIndex < flowSteps.length - 1) setStepIndex((i) => i + 1);
                      else handleFinalize();
                    }}
                  >
                    Siguiente
                  </button>
                )}
              </div>
            </div>
          )}

          {(currentStep.type === 'abierta_cb' || currentStep.type === 'abierta_ab') && (
            <div className="t360-card" key={currentStep.item.id}>
              <div className="t360-card-eyebrow">
                <FileText size={16} />
                <span>
                  {currentStep.type === 'abierta_cb'
                    ? 'PREGUNTA OPCIONAL · CONDICIONES DEL ENTORNO'
                    : 'PREGUNTA ABIERTA OPCIONAL'}
                </span>
              </div>
              <h2 className="t360-question-text">{currentStep.item.textoDisplay}</h2>
              <p className="t360-privacy-hint">
                No incluyas nombres ni situaciones que te identifiquen.
              </p>

              <textarea
                className="t360-textarea"
                rows={4}
                maxLength={params.ABIERTA_MAX_CAR}
                placeholder="Opcional: puedes dejarlo en blanco y continuar."
                value={abiertas[currentStep.item.id] || ''}
                onChange={(e) =>
                  setAbiertas((prev) => ({ ...prev, [currentStep.item.id]: e.target.value }))
                }
              />
              <div className="t360-char-count">
                {(abiertas[currentStep.item.id] || '').length} / {params.ABIERTA_MAX_CAR} caracteres
              </div>

              <div className="t360-nav-row">
                <button
                  type="button"
                  className="t360-btn-secondary"
                  disabled={savingItem}
                  onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
                >
                  <ChevronLeft size={16} /> Anterior
                </button>
                <button
                  type="button"
                  className="t360-btn-primary"
                  disabled={savingItem || isFinishing}
                  onClick={() => handleContinueOpen(currentStep.item.id)}
                >
                  {savingItem || isFinishing ? (
                    <>
                      <Loader2 size={16} className="t360-spin" /> Enviando...
                    </>
                  ) : stepIndex < flowSteps.length - 1 ? (
                    'Continuar'
                  ) : (
                    <>
                      Enviar mis respuestas <CheckCircle2 size={16} />
                    </>
                  )}
                </button>
              </div>
            </div>
          )}

          {currentStep.type === 'pausa' && (
            <div className="t360-card t360-pause-card">
              <div className="t360-pause-icon">
                <Coffee size={28} />
              </div>
              <h2 className="t360-title">{currentStep.titulo}</h2>
              <p className="t360-pause-text">{currentStep.texto}</p>

              <button
                type="button"
                className="t360-btn-primary t360-btn-full"
                onClick={() => {
                  setStepIndex((i) => i + 1);
                  window.scrollTo({ top: 0, behavior: 'instant' });
                }}
              >
                Seguir al siguiente bloque
              </button>
            </div>
          )}

          {currentStep.type === 'experiencia_piloto' && (
            <div className="t360-card">
              <span className="t360-pill-gold">ÚLTIMO PASO · CALIBRACIÓN PILOTO</span>
              <h2 className="t360-title">Cuéntanos tu experiencia</h2>
              <p className="t360-pause-text">
                Estas dos preguntas rápidas nos ayudan a mejorar la claridad del test y no aparecen en el reporte.
              </p>

              <div className="t360-field">
                <label>¿Qué tan claras fueron las afirmaciones? (1 = Nada claras, 5 = Muy claras)</label>
                <div className="t360-rating-row">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      className={`t360-rating-btn ${expClaridad === n ? 'is-selected' : ''}`}
                      onClick={() => setExpClaridad(n)}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </div>

              <div className="t360-field">
                <label htmlFor="t360-eval-dif">¿Hubo alguna afirmación difícil de responder? ¿Cuál? (opcional)</label>
                <textarea
                  id="t360-eval-dif"
                  className="t360-textarea"
                  rows={3}
                  maxLength={params.ABIERTA_MAX_CAR}
                  placeholder="Opcional..."
                  value={expDificil}
                  onChange={(e) => setExpDificil(e.target.value)}
                />
              </div>

              <div className="t360-nav-row">
                <button
                  type="button"
                  className="t360-btn-secondary"
                  disabled={isFinishing}
                  onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
                >
                  <ChevronLeft size={16} /> Anterior
                </button>
                <button
                  type="button"
                  className="t360-btn-primary"
                  disabled={isFinishing}
                  onClick={handleFinalize}
                >
                  {isFinishing ? (
                    <>
                      <Loader2 size={16} className="t360-spin" /> Enviando...
                    </>
                  ) : (
                    <>
                      Enviar mis respuestas <CheckCircle2 size={16} />
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </main>
      )}

      {/* PANTALLA 4: CIERRE DEL EVALUADOR (pág. 18) */}
      {stage === 'cierre' && (
        <main className="t360-main">
          <div className="t360-card t360-pause-card">
            <div className="t360-pause-icon" style={{ background: '#ecfdf5', color: '#059669' }}>
              <CheckCircle2 size={32} />
            </div>
            <h1 className="t360-title">¡Listo!</h1>
            <p className="t360-pause-text">
              Tus respuestas quedaron registradas de forma confidencial y se presentarán junto con las de otras personas. Gracias por dedicar estos minutos a acompañar el desarrollo del liderazgo de <strong>{nombreLider}</strong>.
            </p>
          </div>
        </main>
      )}

      <footer className="t360-micro-footer">
        © {new Date().getFullYear()} Auténticos · Todos los derechos reservados
      </footer>
    </div>
  );
};

export default Test360Evaluador;
