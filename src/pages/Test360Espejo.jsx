import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  Loader2,
  AlertCircle,
  Coffee,
  CheckCircle2,
  User,
  Mail,
  Phone,
  FileText,
  Clock,
  Compass,
  Sparkles,
  Star,
} from 'lucide-react';
import { supabase } from '../supabaseClient';
import {
  DEFAULT_PARAMETROS,
  FAMILIAS_T360,
  ESCALA_FRECUENCIA,
  OPCION_NULL,
  T360_STORAGE_KEY,
  parseParametros,
  buildLeaderFlowSteps,
  calculateEspejoReport,
} from '../utils/test360Utils';
import { calculate360Report } from '../utils/test360Engine';
import Test360EspejoReport from '../components/Test360EspejoReport';
import Test360FullReport from '../components/Test360FullReport';
import './Test360Espejo.css';

const CONSENT_VERSION = 'v2.0-borrador';
const CLARITY_LABELS = { 1: 'Nada claras', 2: 'Poco claras', 3: 'Aceptables', 4: 'Claras', 5: 'Muy claras' };

const Test360Espejo = () => {
  const navigate = useNavigate();
  // Catálogos cargados desde Supabase (sin textos ni umbrales quemados)
  const [params, setParams] = useState(DEFAULT_PARAMETROS);
  const [items, setItems] = useState([]);
  const [loadingInit, setLoadingInit] = useState(true);
  const [initError, setInitError] = useState('');

  // Parámetros de entrada desde URL (?origen=libro&organizacion=...)
  const urlContext = useMemo(() => {
    const search = new URLSearchParams(window.location.search);
    return {
      origen: search.get('origen') || 'directo',
      organizacion: search.get('organizacion') || '',
    };
  }, []);

  // Fases de pantalla: 'consentimiento' | 'bienvenida' | 'cuestionario' | 'reporte'
  const [stage, setStage] = useState('consentimiento');

  // Consentimiento (T20: casillero sin marcar por defecto)
  const [acceptedPrivacy, setAcceptedPrivacy] = useState(false);
  const [acceptedOrgShare, setAcceptedOrgShare] = useState(false);

  // Datos del líder
  const [nombre, setNombre] = useState('');
  const [apellido, setApellido] = useState('');
  const [email, setEmail] = useState('');
  const [telefono, setTelefono] = useState('');
  const [formError, setFormError] = useState('');
  const [isStarting, setIsStarting] = useState(false);

  // Sesión activa
  const [token, setToken] = useState('');
  const [liderInfo, setLiderInfo] = useState(null);
  const [respuestas, setRespuestas] = useState({});
  const [abiertas, setAbiertas] = useState({});
  const [stepIndex, setStepIndex] = useState(0);
  const [savingItem, setSavingItem] = useState(false);
  const [saveError, setSaveError] = useState('');

  // Experiencia del piloto (solo cuando PILOTO_ACTIVO = true)
  const [expClaridad, setExpClaridad] = useState(null);
  const [expHover, setExpHover] = useState(0);
  const [expDificil, setExpDificil] = useState('');
  const [isFinishing, setIsFinishing] = useState(false);

  // Reporte final del Espejo y Reporte 360 liberado (si el facilitador ya lo liberó)
  const [reporte, setReporte] = useState(null);
  const [reporte360, setReporte360] = useState(null);

  // Tiempos por bloque (segundos)
  const tiemposRef = useRef({});
  const blockStartRef = useRef({ bloque: null, startedAt: null });

  // Refs de los campos del formulario para saltar con Enter / flecha
  const nombreRef = useRef(null);
  const apellidoRef = useRef(null);
  const emailRef = useRef(null);
  const telefonoRef = useRef(null);

  const flowSteps = useMemo(() => buildLeaderFlowSteps(items, params), [items, params]);
  const currentStep = flowSteps[stepIndex] || null;

  // Atajos de teclado en el cuestionario: 1-5 para responder, 0 para NULL, flechas para navegar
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

  const focusField = (ref) => {
    if (ref?.current) {
      ref.current.focus();
    }
  };

  const handleFieldKeyDown = (e, nextRef, prevRef = null) => {
    if (e.key === 'Enter' && nextRef) {
      e.preventDefault();
      focusField(nextRef);
    } else if (e.key === 'ArrowDown' && nextRef) {
      e.preventDefault();
      focusField(nextRef);
    } else if (e.key === 'ArrowUp' && prevRef) {
      e.preventDefault();
      focusField(prevRef);
    }
  };

  useEffect(() => {
    document.title = 'Test 360 de Competencias de Liderazgo | Auténticos';

    const setMeta = (key, content, isProp = false) => {
      const attr = isProp ? 'property' : 'name';
      let el = document.querySelector(`meta[${attr}="${key}"]`);
      if (!el) {
        el = document.createElement('meta');
        el.setAttribute(attr, key);
        document.head.appendChild(el);
      }
      el.setAttribute('content', content);
    };

    const desc =
      'Descubre cómo se ven tus conductas de liderazgo en el día a día. Espejo inmediato y evaluación 360 confidencial en 20 competencias clave (~12 min).';
    setMeta('description', desc);
    setMeta('og:title', 'Test 360 de Competencias de Liderazgo | Auténticos', true);
    setMeta('og:description', desc, true);
    setMeta('og:image', 'https://enesencia.autenticos.co/test-360/og-test-360.jpg', true);
    setMeta('og:url', 'https://enesencia.autenticos.co/test-360', true);
    setMeta('twitter:title', 'Test 360 de Competencias de Liderazgo | Auténticos');
    setMeta('twitter:description', desc);
    setMeta('twitter:image', 'https://enesencia.autenticos.co/test-360/og-test-360.jpg');

    const bootstrap = async () => {
      try {
        setLoadingInit(true);
        const [paramRes, itemRes] = await Promise.all([
          supabase.from('t360_parametro').select('nombre, valor, tipo'),
          supabase.from('t360_item').select('*').eq('activo', true).order('bloque').order('orden'),
        ]);

        if (paramRes.error) throw paramRes.error;
        if (itemRes.error) throw itemRes.error;

        const loadedParams = parseParametros(paramRes.data || []);
        const loadedItems = itemRes.data || [];
        setParams(loadedParams);
        setItems(loadedItems);

        // Modo vista previa solo en desarrollo local (?demo=espejo | ?demo=360)
        const demoMode = import.meta.env.DEV
          ? new URLSearchParams(window.location.search).get('demo')
          : null;

        if (import.meta.env.DEV && (demoMode === 'espejo' || demoMode === '360')) {
          const patternLeader = [5, 4, 4, 5, 3, 2, 4, 3, 5, 4, 2, 3, 4, 5, 2, 3, 4, 4, 3, 5, 2, 4, 3];
          const demoRespLider = {};
          loadedItems
            .filter((it) => !it.es_abierta)
            .forEach((it, idx) => {
              demoRespLider[it.id] = it.id === 'B4-11' ? 4 : patternLeader[idx % patternLeader.length];
            });
          const demoAbiertasLider = {
            'CB-1': 'En cierres de mes el ritmo operativo sube bastante y a veces cuesta abrir espacios largos de conversación.',
            'CB-2': 'El equipo está creciendo rápido y estamos alineando roles nuevos.',
          };
          const demoLider = { nombre: 'Carlos', apellido: 'Orozco', email: 'demo@autenticos.co', organizacion: null };
          setLiderInfo(demoLider);
          setToken('');

          if (demoMode === 'espejo') {
            const demoEspejo = calculateEspejoReport(loadedItems, demoRespLider, demoAbiertasLider, loadedParams);
            setReporte(demoEspejo);
            setReporte360(null);
            setStage('reporte');
            return;
          }

          const makeThirdResp = (shift, invertIdxs = []) => {
            const r = {};
            loadedItems
              .filter((it) => !it.es_abierta && !it.solo_lider)
              .forEach((it, idx) => {
                const base = patternLeader[idx % patternLeader.length];
                const val = invertIdxs.includes(idx % 6) ? (6 - base) : Math.min(5, Math.max(1, base + shift));
                r[it.id] = val;
              });
            return r;
          };
          const demoSesiones = [
            { grupo: 'L', respuestas: demoRespLider, abiertas: demoAbiertasLider },
            { grupo: 'J', respuestas: makeThirdResp(0, [1]), abiertas: { 'CB-1': 'Alta exigencia comercial en el trimestre.', 'AB-01': 'Escucha con calma antes de decidir.', 'AB-02': 'Delegar más el seguimiento semanal.' } },
            { grupo: 'P', respuestas: makeThirdResp(-1, [2]), abiertas: { 'CB-1': 'Cambios recientes de prioridades.', 'AB-01': 'Mantiene buen clima incluso bajo presión.', 'AB-02': 'Dar retroalimentación más pronto.' } },
            { grupo: 'P', respuestas: makeThirdResp(0, [2]), abiertas: { 'CB-1': 'Agenda muy cargada en reuniones.', 'AB-01': 'Es consistente con lo que promete.', 'AB-02': 'Pedir más opiniones antes de cerrar acuerdos.' } },
            { grupo: 'P', respuestas: makeThirdResp(1, [4]), abiertas: { 'AB-01': 'Comunica con claridad el norte del equipo.', 'AB-02': 'Bajar un poco el ritmo en cierres de proyecto.' } },
            { grupo: 'E', respuestas: makeThirdResp(0, [1, 3]), abiertas: { 'AB-01': 'Acompaña sin microgestionar.', 'AB-02': 'Definir prioridades más cortas cada lunes.' } },
            { grupo: 'E', respuestas: makeThirdResp(-1, [1]), abiertas: {} },
            { grupo: 'E', respuestas: makeThirdResp(1, [4]), abiertas: {} },
            { grupo: 'F', respuestas: makeThirdResp(0, []), abiertas: {} },
            { grupo: 'F', respuestas: makeThirdResp(1, []), abiertas: {} },
            { grupo: 'F', respuestas: makeThirdResp(0, []), abiertas: {} },
          ];
          const demo360 = calculate360Report({ items: loadedItems, sesiones: demoSesiones, params: loadedParams });
          setReporte360(demo360);
          setStage('reporte');
          return;
        }

        // Verificar si existe una sesión previa guardada en localStorage
        const savedToken = localStorage.getItem(T360_STORAGE_KEY);
        if (savedToken) {
          const { data: existing, error: rpcErr } = await supabase.rpc('t360_obtener_espejo', {
            p_token: savedToken,
          });

          if (!rpcErr && existing) {
            setToken(savedToken);
            setLiderInfo(existing.lider);
            setRespuestas(existing.respuestas || {});
            setAbiertas(existing.abiertas || {});
            tiemposRef.current = existing.sesion?.tiempos_bloque || {};

            if (existing.sesion?.estado === 'completado' && existing.reporte) {
              setReporte(existing.reporte);
              // Verificar si el facilitador ya liberó el Reporte Individual 360
              const { data: rep360 } = await supabase.rpc('t360_obtener_reporte_360_lider', {
                p_token: savedToken,
              });
              if (rep360?.disponible && rep360.payload) {
                setReporte360(rep360.payload);
              }
              setStage('reporte');
            } else {
              // Retomar desde el primer ítem sin responder
              const steps = buildLeaderFlowSteps(loadedItems, loadedParams);
              const savedAns = existing.respuestas || {};
              const firstUnanswered = steps.findIndex(
                (s) =>
                  (s.type === 'item' || s.type === 'item_piloto') &&
                  !Object.prototype.hasOwnProperty.call(savedAns, s.item.id)
              );
              setStepIndex(firstUnanswered >= 0 ? firstUnanswered : Math.max(0, steps.length - 1));
              setStage('cuestionario');
            }
          } else {
            localStorage.removeItem(T360_STORAGE_KEY);
          }
        }
      } catch (err) {
        console.error('Error inicializando Test 360:', err);
        setInitError('No pudimos cargar el test en este momento. Por favor recarga la página.');
      } finally {
        setLoadingInit(false);
      }
    };

    bootstrap();
  }, []);

  // Registrar tiempo real por bloque mientras el líder responde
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

  const handleStartEspejo = async (e) => {
    e.preventDefault();
    setFormError('');

    const cleanName = nombre.trim();
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanName) {
      setFormError('Por favor ingresa tu nombre.');
      return;
    }
    if (!cleanEmail || !cleanEmail.includes('@') || !cleanEmail.includes('.')) {
      setFormError('Por favor ingresa un correo electrónico válido.');
      return;
    }

    try {
      setIsStarting(true);
      const { data, error } = await supabase.rpc('t360_iniciar_espejo', {
        p_nombre: cleanName,
        p_apellido: apellido.trim() || null,
        p_email: cleanEmail,
        p_telefono: telefono.trim() || null,
        p_origen: urlContext.origen,
        p_organizacion: urlContext.organizacion || null,
        p_autoriza_reporte_org: Boolean(urlContext.organizacion && acceptedOrgShare),
        p_consentimiento_version: CONSENT_VERSION,
      });

      if (error) throw error;

      localStorage.setItem(T360_STORAGE_KEY, data.token);
      setToken(data.token);
      setLiderInfo({
        nombre: cleanName,
        apellido: apellido.trim() || null,
        email: cleanEmail,
        organizacion: urlContext.organizacion || null,
      });
      setStepIndex(0);
      setStage('cuestionario');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      console.error('Error iniciando espejo:', err);
      setFormError('Hubo un problema al iniciar tu sesión. Intenta de nuevo.');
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
      const { error } = await supabase.rpc('t360_guardar_respuesta_espejo', {
        p_token: token,
        p_item_id: itemId,
        p_valor: val,
        p_tiempos_bloque: tiempos,
      });
      if (error) throw error;

      // Avance ágil tras seleccionar
      setTimeout(() => {
        if (stepIndex < flowSteps.length - 1) {
          setStepIndex((idx) => idx + 1);
          window.scrollTo({ top: 0, behavior: 'instant' });
        } else {
          handleFinalize(updated, abiertas);
        }
        setSavingItem(false);
      }, 240);
    } catch (err) {
      console.error('Error guardando respuesta:', err);
      setSaveError('No se pudo guardar esta respuesta. Verifica tu conexión e intenta de nuevo.');
      setSavingItem(false);
    }
  };

  const handleContinueOpen = async (itemId) => {
    setSaveError('');
    const text = (abiertas[itemId] || '').slice(0, params.ABIERTA_MAX_CAR);
    try {
      setSavingItem(true);
      const { error } = await supabase.rpc('t360_guardar_abierta_espejo', {
        p_token: token,
        p_item_id: itemId,
        p_texto: text,
      });
      if (error) throw error;

      if (stepIndex < flowSteps.length - 1) {
        setStepIndex((idx) => idx + 1);
        window.scrollTo({ top: 0, behavior: 'instant' });
      } else {
        await handleFinalize(respuestas, { ...abiertas, [itemId]: text });
      }
    } catch (err) {
      console.error('Error guardando abierta:', err);
      setSaveError('No se pudo guardar tu comentario. Intenta de nuevo.');
    } finally {
      setSavingItem(false);
    }
  };

  const handleFinalize = async (finalRespuestas = respuestas, finalAbiertas = abiertas) => {
    if (isFinishing) return;
    try {
      setIsFinishing(true);
      setSaveError('');

      const tiempos = flushCurrentBlockTime();
      const calculated = calculateEspejoReport(items, finalRespuestas, finalAbiertas, params);

      const { error } = await supabase.rpc('t360_finalizar_espejo', {
        p_token: token,
        p_tiempos_bloque: tiempos,
        p_experiencia_claridad: expClaridad,
        p_experiencia_dificil: expDificil.trim() || null,
        p_reporte_payload: calculated,
        p_parametros_usados: params,
      });

      if (error) throw error;

      setReporte(calculated);
      setStage('reporte');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      console.error('Error finalizando espejo:', err);
      setSaveError('Hubo un inconveniente al generar tu espejo. Intenta nuevamente.');
    } finally {
      setIsFinishing(false);
    }
  };

  const handleReset = () => {
    localStorage.removeItem(T360_STORAGE_KEY);
    setToken('');
    setLiderInfo(null);
    setRespuestas({});
    setAbiertas({});
    setReporte(null);
    setAcceptedPrivacy(false);
    setAcceptedOrgShare(false);
    setExpClaridad(null);
    setExpHover(0);
    setExpDificil('');
    setStepIndex(0);
    setStage('consentimiento');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Estado de carga inicial
  if (loadingInit) {
    return (
      <div className="t360-shell t360-center">
        <div className="t360-card t360-loading-card">
          <Loader2 size={32} className="t360-spin" />
          <p>Preparando tu Test 360...</p>
        </div>
      </div>
    );
  }

  if (initError) {
    return (
      <div className="t360-shell t360-center">
        <div className="t360-card t360-error-state">
          <AlertCircle size={32} />
          <h2>No pudimos cargar el test</h2>
          <p>{initError}</p>
          <button type="button" className="t360-btn-primary" onClick={() => window.location.reload()}>
            Reintentar
          </button>
        </div>
      </div>
    );
  }

  // Pantalla final: Reporte Individual 360 (si ya fue liberado) o Reporte Espejo Inmediato
  if (stage === 'reporte' && reporte360) {
    return (
      <Test360FullReport
        reporte={reporte360}
        lider={liderInfo}
        token={token}
      />
    );
  }

  if (stage === 'reporte' && reporte) {
    return (
      <Test360EspejoReport
        reporte={reporte}
        lider={liderInfo}
        params={params}
        token={token}
        onReset={handleReset}
      />
    );
  }

  const isOnboarding = stage === 'consentimiento' || stage === 'bienvenida';
  const currentStepNum =
    stage === 'consentimiento' ? 1 : stage === 'bienvenida' ? 2 : stage === 'cuestionario' ? 3 : 4;

  return (
    <div className="t360-shell">
      <div className="t360-topbar">
        <img src="/marca/logo-azul.png" alt="Auténticos" className="t360-topbar-logo" />
        <div className="t360-stepper t360-stepper-top" aria-label="Pasos del diagnóstico">
          {[
            { num: 1, label: 'Privacidad' },
            { num: 2, label: 'Tus datos' },
            { num: 3, label: 'Preguntas' },
            { num: 4, label: 'Tu Espejo' },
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

      {/* ══════════════════════════════════════════════════════════════════
          PANTALLAS 1 Y 2: TARJETA SPLIT EJECUTIVA (Consentimiento + Bienvenida)
         ══════════════════════════════════════════════════════════════════ */}
      {isOnboarding && (
        <main className="t360-main t360-main-wide">
          <div className="t360-split-card">
            {/* Panel izquierdo: Identidad Auténticos (#002d44 + #ddbe3d) */}
            <aside className="t360-split-aside">
              <div className="t360-aside-top">
                <img src="/test-360/isotipo-test-360.webp" alt="Isotipo Test 360" className="t360-aside-faro" />
                <div className="t360-brand-lockup">
                  <h2 className="t360-aside-title">
                    TEST <span>360</span>
                  </h2>
                  <span className="t360-brand-rule" aria-hidden="true" />
                  <p className="t360-aside-subtitle">COMPETENCIAS DE LIDERAZGO</p>
                </div>
                <p className="t360-aside-desc">
                  Descubre cómo se ven tus conductas de liderazgo en el día a día y abre conversaciones reales de crecimiento.
                </p>
              </div>

              <div className="t360-aside-pillars">
                <div className="t360-pillar-item">
                  <span className="t360-pillar-icon"><Clock size={17} /></span>
                  <div className="t360-pillar-copy">
                    <strong>~{params.MINUTOS_ESTIMADOS} minutos</strong>
                    <span>Progreso guardado al instante</span>
                  </div>
                </div>
                <div className="t360-pillar-item">
                  <span className="t360-pillar-icon"><ShieldCheck size={17} /></span>
                  <div className="t360-pillar-copy">
                    <strong>Confidencialidad real</strong>
                    <span>Sin notas ni etiquetas personales</span>
                  </div>
                </div>
                <div className="t360-pillar-item">
                  <span className="t360-pillar-icon"><Compass size={17} /></span>
                  <div className="t360-pillar-copy">
                    <strong>20 competencias · 4 bloques</strong>
                    <span>Espejo inmediato + opción 360</span>
                  </div>
                </div>
              </div>
            </aside>

            {/* Panel derecho: Contenido limpio */}
            <div className="t360-split-content">
              {stage === 'consentimiento' && (
                <>
                  <h1 className="t360-title">
                    Consentimiento y <span className="t360-title-gold">privacidad</span>
                  </h1>

                  <div className="t360-consent-text">
                    <p>
                      <strong>Auténticos (DO IT COLOMBIA SAS, NIT 901160468-7)</strong> usará tus respuestas y los datos de contacto de las personas que invites para armar tu reporte de liderazgo, acompañarte en una conversación de devolución con un facilitador y medir, de forma agregada, los resultados del programa. No usaremos tus datos para decisiones sobre tu empleo.
                    </p>
                    <p>
                      Al invitar a otras personas, nos confirmas que les cuentas que las invitaste. Solo usamos su contacto para enviarles la invitación y los recordatorios.
                    </p>
                    <p>
                      Tienes derecho a conocer, actualizar, rectificar y suprimir tus datos y a revocar esta autorización escribiendo a{' '}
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

                  {urlContext.organizacion && (
                    <label className="t360-checkbox-row t360-checkbox-optional">
                      <input
                        type="checkbox"
                        checked={acceptedOrgShare}
                        onChange={(e) => setAcceptedOrgShare(e.target.checked)}
                      />
                      <span>
                        (Opcional) Autorizo que <strong>{urlContext.organizacion}</strong> reciba mi reporte individual.
                      </span>
                    </label>
                  )}

                  <button
                    type="button"
                    className="t360-btn-primary t360-btn-full"
                    disabled={!acceptedPrivacy}
                    onClick={() => {
                      setStage('bienvenida');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                  >
                    Continuar
                  </button>
                </>
              )}

              {stage === 'bienvenida' && (
                <>
                  <h1 className="t360-title">
                    Tu espejo de <span className="t360-title-gold">liderazgo</span>
                  </h1>

                  <div className="t360-welcome-copy">
                    <p>
                      Este test te muestra cómo se ven, en el día a día, las conductas de liderazgo que trabajamos en <strong>Extraordinarios</strong>. Compara lo que tú ves de ti con lo que ven las personas que te conocen en el trabajo y fuera de él.
                    </p>
                    <div className="t360-how-to-box">
                      <strong>Cómo responder:</strong> Piensa en los <strong>últimos tres meses</strong> y responde por lo que hiciste, no por lo que quisieras hacer. Si una situación no se te presentó, marca <em>«No se me ha presentado»</em>: no es una mala respuesta.
                    </div>
                  </div>

                  {formError && (
                    <div className="t360-alert-error" role="alert">
                      <AlertCircle size={16} />
                      <span>{formError}</span>
                    </div>
                  )}

                  <form onSubmit={handleStartEspejo} className="t360-form" noValidate>
                    <div className="t360-form-grid">
                      <div className="t360-float-field">
                        <span className="t360-float-icon"><User size={18} /></span>
                        <input
                          ref={nombreRef}
                          id="t360-nombre"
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
                        <label htmlFor="t360-nombre" className="t360-float-label">Nombre *</label>
                        <button
                          type="button"
                          className="t360-field-next-btn"
                          onClick={() => focusField(apellidoRef)}
                          title="Siguiente campo"
                          aria-label="Pasar al campo Apellido"
                        >
                          <ArrowRight size={16} />
                        </button>
                      </div>

                      <div className="t360-float-field">
                        <span className="t360-float-icon"><User size={18} /></span>
                        <input
                          ref={apellidoRef}
                          id="t360-apellido"
                          type="text"
                          className="t360-float-input"
                          placeholder=" "
                          autoComplete="family-name"
                          enterKeyHint="next"
                          value={apellido}
                          onChange={(e) => setApellido(e.target.value)}
                          onKeyDown={(e) => handleFieldKeyDown(e, emailRef, nombreRef)}
                        />
                        <label htmlFor="t360-apellido" className="t360-float-label">Apellido</label>
                        <button
                          type="button"
                          className="t360-field-next-btn"
                          onClick={() => focusField(emailRef)}
                          title="Siguiente campo"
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
                        id="t360-email"
                        type="email"
                        inputMode="email"
                        className="t360-float-input"
                        placeholder=" "
                        autoComplete="email"
                        enterKeyHint="next"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        onKeyDown={(e) => handleFieldKeyDown(e, telefonoRef, apellidoRef)}
                        required
                      />
                      <label htmlFor="t360-email" className="t360-float-label">Correo electrónico *</label>
                      <button
                        type="button"
                        className="t360-field-next-btn"
                        onClick={() => focusField(telefonoRef)}
                        title="Siguiente campo"
                        aria-label="Pasar al campo Celular"
                      >
                        <ArrowRight size={16} />
                      </button>
                    </div>

                    <div className="t360-float-field">
                      <span className="t360-float-icon"><Phone size={18} /></span>
                      <input
                        ref={telefonoRef}
                        id="t360-tel"
                        type="tel"
                        inputMode="tel"
                        className="t360-float-input"
                        placeholder=" "
                        autoComplete="tel"
                        enterKeyHint="go"
                        value={telefono}
                        onChange={(e) => setTelefono(e.target.value)}
                        onKeyDown={(e) => handleFieldKeyDown(e, null, emailRef)}
                      />
                      <label htmlFor="t360-tel" className="t360-float-label">Celular / WhatsApp (opcional)</label>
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
                        onClick={() => setStage('consentimiento')}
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
                          'Comenzar espejo'
                        )}
                      </button>
                    </div>
                  </form>
                </>
              )}
            </div>
          </div>

          {stage === 'consentimiento' && (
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
      )}

      {/* ══════════════════════════════════════════════════════════════════
          PANTALLA 3: CUESTIONARIO EN TARJETA SPLIT EJECUTIVA (980px)
         ══════════════════════════════════════════════════════════════════ */}
      {stage === 'cuestionario' && currentStep && (
        <main className="t360-main t360-main-wide">
          <div className="t360-split-card t360-split-quiz">
            {/* Columna izquierda: progreso por bloque y mapa de los 4 bloques */}
            <aside className="t360-split-aside t360-quiz-aside">
              <div>
                <div className="t360-quiz-brand-row">
                  <img src="/test-360/isotipo-test-360.webp" alt="Test 360" className="t360-quiz-iso" />
                  <div>
                    <div className="t360-quiz-brand-title">TEST <span>360</span></div>
                    <div className="t360-quiz-brand-sub">Competencias de liderazgo</div>
                  </div>
                </div>

                <div className="t360-quiz-progress-box" style={{ marginTop: 18 }}>
                  <div className="t360-quiz-progress-top">
                    <span>
                      {currentStep.bloque <= 4
                        ? `Bloque ${currentStep.bloque} de 4`
                        : 'Cierre piloto'}
                    </span>
                    <strong>
                      {currentStep.totalInBlock
                        ? `${currentStep.indexInBlock} / ${currentStep.totalInBlock}`
                        : `${Math.round(((stepIndex + 1) / flowSteps.length) * 100)}%`}
                    </strong>
                  </div>
                  <div className="t360-quiz-bar">
                    <div
                      className="t360-quiz-bar-fill"
                      style={{ width: `${Math.round(((stepIndex + 1) / flowSteps.length) * 100)}%` }}
                    />
                  </div>
                </div>
              </div>

              <div className="t360-blocks-nav" aria-label="Bloques del test">
                {[1, 2, 3, 4].map((b) => {
                  const isActive = currentStep.bloque === b;
                  const isDone = currentStep.bloque > b;
                  return (
                    <div
                      key={b}
                      className={`t360-block-row ${isActive ? 'is-active' : ''} ${isDone ? 'is-done' : ''}`}
                    >
                      <span className="t360-block-dot">
                        {isDone ? <CheckCircle2 size={14} /> : b}
                      </span>
                      <span>{FAMILIAS_T360[b].corto}</span>
                    </div>
                  );
                })}
              </div>

              <div className="t360-quiz-shortcuts">
                <span className="t360-shortcut-pair">
                  <span className="t360-kbd-dark">1–5</span> responder
                </span>
                <span className="t360-shortcut-pair">
                  <span className="t360-kbd-dark">0</span> no aplica
                </span>
                <span className="t360-shortcut-pair">
                  <span className="t360-kbd-dark">←</span> anterior
                </span>
              </div>
            </aside>

            {/* Columna derecha: pregunta y escala 1-5 horizontal */}
            <div className="t360-split-content">
              {saveError && (
                <div className="t360-alert-error" role="alert">
                  <AlertCircle size={16} />
                  <span>{saveError}</span>
                </div>
              )}

              {/* TIPO A: Ítem cerrado (1-5 horizontal en escritorio + NULL separado) */}
              {(currentStep.type === 'item' || currentStep.type === 'item_piloto') && (
                <div className="t360-step-animate" key={currentStep.item.id}>
                  <p className="t360-question-context">En los últimos tres meses...</p>
                  <h2 className="t360-question-text">{currentStep.item.texto_lider}</h2>

                  <div className="t360-options-list t360-scale-grid">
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
                            <small>{opt.ayudaLider}</small>
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Opción NULL separada y con el mismo peso visual (pág. 8) */}
                  <div className="t360-null-divider">
                    <span>O si no aplica en tus últimos 3 meses</span>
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
                      <strong>{OPCION_NULL.etiquetaLider}</strong>
                      <small>{OPCION_NULL.ayudaLider}</small>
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
                        className="t360-btn-secondary t360-btn-next-subtle"
                        disabled={savingItem}
                        onClick={() => {
                          if (stepIndex < flowSteps.length - 1) {
                            setStepIndex((i) => i + 1);
                            window.scrollTo({ top: 0, behavior: 'instant' });
                          } else {
                            handleFinalize();
                          }
                        }}
                      >
                        Siguiente <ChevronRight size={16} />
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* TIPO B: Pregunta abierta de condiciones al final de bloque (CB-1..4) */}
              {currentStep.type === 'abierta_cb' && (
                <div className="t360-step-animate" key={currentStep.item.id}>
                  <div className="t360-card-eyebrow">
                    <FileText size={16} />
                    <span>PREGUNTA OPCIONAL · CONDICIONES DEL ENTORNO</span>
                  </div>
                  <h2 className="t360-question-text">{currentStep.item.texto_lider}</h2>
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
                          <Loader2 size={16} className="t360-spin" /> Guardando...
                        </>
                      ) : stepIndex < flowSteps.length - 1 ? (
                        'Continuar'
                      ) : (
                        <>
                          Ver mi espejo <CheckCircle2 size={16} />
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}

              {/* TIPO C: Pausas (25%, 50%, 75%) */}
              {currentStep.type === 'pausa' && (
                <div className="t360-pause-card t360-step-animate" key={`pausa-${currentStep.bloque}`}>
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

              {/* TIPO D: Preguntas de experiencia del piloto (solo cuando PILOTO_ACTIVO = true) */}
              {currentStep.type === 'experiencia_piloto' && (
                <div className="t360-step-animate" key="exp-piloto">
                  <h2 className="t360-title t360-exp-title">¿Cómo te pareció el test?</h2>
                  <p className="t360-exp-sub">
                    Estas dos preguntas rápidas nos ayudan a mejorar la claridad del test y no aparecen en el reporte.
                  </p>

                  <div className="t360-ctx-group" style={{ marginBottom: 28 }}>
                    <p className="t360-ctx-question">
                      ¿Qué tan claras fueron las preguntas?
                    </p>
                    <div
                      className="t360-star-row"
                      role="radiogroup"
                      aria-label="¿Qué tan claras fueron las preguntas?"
                      onMouseLeave={() => setExpHover(0)}
                    >
                      {[1, 2, 3, 4, 5].map((n) => {
                        const activeVal = expHover || expClaridad || 0;
                        const isFilled = n <= activeVal;
                        const isSelected = expClaridad === n;
                        return (
                          <button
                            key={n}
                            type="button"
                            role="radio"
                            aria-checked={isSelected}
                            aria-label={`${n} de 5: ${CLARITY_LABELS[n]}`}
                            className={`t360-star-btn ${isFilled ? 'is-filled' : ''} ${isSelected ? 'is-selected' : ''}`}
                            onMouseEnter={() => setExpHover(n)}
                            onClick={() => setExpClaridad(n)}
                          >
                            <Star size={26} fill={isFilled ? 'currentColor' : 'none'} strokeWidth={1.9} />
                          </button>
                        );
                      })}
                    </div>
                    <div className="t360-rating-scale-hint">
                      {expHover || expClaridad ? (
                        <span className="t360-star-selected-label">
                          {expHover || expClaridad} / 5 · {CLARITY_LABELS[expHover || expClaridad]}
                        </span>
                      ) : (
                        <>
                          <span>Nada claras</span>
                          <span>Muy claras</span>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="t360-ctx-group">
                    <label htmlFor="t360-exp-dif" className="t360-ctx-question" style={{ display: 'block' }}>
                      ¿Alguna pregunta difícil?
                    </label>
                    <textarea
                      id="t360-exp-dif"
                      className="t360-textarea"
                      rows={2}
                      maxLength={params.ABIERTA_MAX_CAR}
                      placeholder="Opcional"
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
                      onClick={() => handleFinalize()}
                    >
                      {isFinishing ? (
                        <>
                          <Loader2 size={16} className="t360-spin" /> Generando tu espejo...
                        </>
                      ) : (
                        <>
                          Ver mi espejo <CheckCircle2 size={16} />
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </main>
      )}

      <footer className="t360-micro-footer">
        © {new Date().getFullYear()} Auténticos ·{' '}
        <a href="/politica-privacidad" style={{ color: 'inherit', textDecoration: 'underline' }}>Privacidad</a> ·{' '}
        <a href="/terminos-y-condiciones" style={{ color: 'inherit', textDecoration: 'underline' }}>Términos</a>
      </footer>
    </div>
  );
};

export default Test360Espejo;
