import React, { useState, useEffect, useCallback } from 'react';
import {
  Users,
  Plus,
  Trash2,
  Send,
  Copy,
  Check,
  AlertTriangle,
  Loader2,
  CheckCircle2,
  Clock,
  RefreshCw,
  Mail,
  ChevronDown,
} from 'lucide-react';
import { supabase } from '../supabaseClient';
import { GRUPOS_EVALUADOR } from '../utils/test360Utils';

const MENSAJE_SUGERIDO =
  'Hola, te va a llegar una invitación de Auténticos a un test de liderazgo mío. Me sirve mucho tu mirada. Son unos minutos y lo más útil es que respondas con total sinceridad. Gracias.';

async function extractFunctionError(error, data, fallback) {
  if (data?.error) return data.error;
  try {
    if (error?.context && typeof error.context.json === 'function') {
      const parsed = await error.context.json();
      if (parsed?.error) return parsed.error;
    }
  } catch {
    // ignore parse error
  }
  return error?.message || fallback;
}

/**
 * Panel de carga de invitados del líder (3 a 10 personas adicionales), reenvío y progreso.
 * - Regla T19: durante ventana abierta muestra SOLO conteos por grupo ("3 de 5 respondieron"),
 *   nunca quién falta ni resultados parciales.
 * - Envía y reenvía correos reales vía Edge Function t360-send-invitations (Brevo).
 */
const Test360InvitePanel = ({ token, params }) => {
  const minInv = params?.INVITADOS_MIN ?? 3;
  const maxInv = params?.INVITADOS_MAX ?? 10;
  const minGrupo = params?.MIN_GRUPO ?? 3;

  const [progreso, setProgreso] = useState(null);
  const [loadingProg, setLoadingProg] = useState(true);

  const [filas, setFilas] = useState([
    { nombre: '', contacto: '', grupo: 'J' },
    { nombre: '', contacto: '', grupo: 'P' },
    { nombre: '', contacto: '', grupo: 'E' },
  ]);

  const [copiedMsg, setCopiedMsg] = useState(false);
  const [sending, setSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Reenvío de invitación pendiente
  const [resendEmail, setResendEmail] = useState('');
  const [resending, setResending] = useState(false);
  const [resendMsg, setResendMsg] = useState('');
  const [resendError, setResendError] = useState('');

  const cargarProgreso = useCallback(async () => {
    if (!token) return;
    try {
      setLoadingProg(true);
      const { data, error } = await supabase.rpc('t360_obtener_progreso_lider', {
        p_token: token,
      });
      if (!error && data) {
        setProgreso(data);
      }
    } catch (err) {
      console.error('Error cargando progreso 360:', err);
    } finally {
      setLoadingProg(false);
    }
  }, [token]);

  useEffect(() => {
    cargarProgreso();
  }, [cargarProgreso]);

  const yaTieneInvitados = (progreso?.total_invitados || 0) > 0;
  const cupoRestante = Math.max(0, maxInv - (progreso?.total_invitados || 0));

  const handleUpdateFila = (idx, field, val) => {
    setFilas((prev) => prev.map((f, i) => (i === idx ? { ...f, [field]: val } : f)));
  };

  const handleAddFila = () => {
    if (filas.length >= cupoRestante) return;
    setFilas((prev) => [...prev, { nombre: '', contacto: '', grupo: 'P' }]);
  };

  const handleRemoveFila = (idx) => {
    setFilas((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleCopySuggested = async () => {
    try {
      await navigator.clipboard.writeText(MENSAJE_SUGERIDO);
      setCopiedMsg(true);
      setTimeout(() => setCopiedMsg(false), 2200);
    } catch {
      // ignore
    }
  };

  const validRows = filas.filter(
    (f) => f.contacto.trim().includes('@') && f.contacto.trim().includes('.')
  );
  const groupCounts = validRows.reduce((acc, f) => {
    acc[f.grupo] = (acc[f.grupo] || 0) + 1;
    return acc;
  }, {});
  const gruposPequenos = Object.entries(groupCounts)
    .filter(([g, cnt]) => g !== 'J' && cnt > 0 && cnt < minGrupo)
    .map(([g, cnt]) => {
      const label = GRUPOS_EVALUADOR.find((x) => x.codigo === g)?.nombre || g;
      return `${label} (${cnt})`;
    });

  const handleEnviar = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (validRows.length === 0) {
      setErrorMsg('Ingresa al menos un correo electrónico válido.');
      return;
    }

    if (!yaTieneInvitados && validRows.length < minInv) {
      setErrorMsg(`Para iniciar el 360 necesitas invitar al menos ${minInv} personas adicionales.`);
      return;
    }

    if (validRows.length > cupoRestante) {
      setErrorMsg(`Solo puedes agregar hasta ${cupoRestante} personas más (máximo ${maxInv}).`);
      return;
    }

    try {
      setSending(true);
      const { data, error } = await supabase.functions.invoke('t360-send-invitations', {
        body: {
          leader_token: token,
          origin_url: window.location.origin,
          invitados: validRows.map((f) => ({
            nombre: f.nombre.trim() || 'Evaluador',
            contacto: f.contacto.trim().toLowerCase(),
            grupo: f.grupo,
            canal: 'email',
          })),
        },
      });

      if (error || data?.error) {
        const cleanMsg = await extractFunctionError(
          error,
          data,
          'No se pudieron enviar las invitaciones. Intenta de nuevo.'
        );
        throw new Error(cleanMsg);
      }

      setSuccessMsg(
        `¡Listo! Se enviaron ${data.enviados} invitaciones por correo.${
          data.duplicados?.length
            ? ` Ya estaban invitados: ${data.duplicados.join(', ')}.`
            : ''
        }${
          data.fallidos?.length ? ` No se pudo enviar a: ${data.fallidos.join(', ')}.` : ''
        }`
      );
      setFilas([{ nombre: '', contacto: '', grupo: 'P' }]);
      await cargarProgreso();
    } catch (err) {
      console.error('Error enviando invitaciones:', err);
      setErrorMsg(err.message || 'No se pudieron enviar las invitaciones. Intenta de nuevo.');
    } finally {
      setSending(false);
    }
  };

  const handleReenviar = async (e) => {
    e.preventDefault();
    setResendError('');
    setResendMsg('');

    const cleanEmail = resendEmail.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setResendError('Escribe el correo del invitado al que quieres reenviarle el enlace.');
      return;
    }

    try {
      setResending(true);
      const { data, error } = await supabase.functions.invoke('t360-send-invitations', {
        body: {
          leader_token: token,
          origin_url: window.location.origin,
          action: 'resend',
          resend_email: cleanEmail,
        },
      });

      if (error || data?.error) {
        const cleanMsg = await extractFunctionError(
          error,
          data,
          'No se pudo reenviar el correo.'
        );
        throw new Error(cleanMsg);
      }

      setResendMsg(
        `¡Correo reenviado a ${cleanEmail}! Se generó un enlace nuevo (el anterior quedó anulado). Pídele revisar también Spam o Promociones.`
      );
      setResendEmail('');
    } catch (err) {
      setResendError(err.message || 'No se pudo reenviar el correo.');
    } finally {
      setResending(false);
    }
  };

  const getGrupoNombre = (codigo) =>
    GRUPOS_EVALUADOR.find((g) => g.codigo === codigo)?.nombre || codigo;

  if (loadingProg) {
    return (
      <div className="t360-section-card" style={{ textAlign: 'center' }}>
        <Loader2 size={24} className="t360-spin" />
      </div>
    );
  }

  return (
    <div className="t360-invite-container">
      {/* Vista de progreso durante ventana abierta (T19: SOLO conteos por grupo) */}
      {yaTieneInvitados && (
        <section className="t360-section-card t360-progress-360-card">
          <div className="t360-progress-360-head">
            <div>
              <span className="t360-pill-gold">
                VENTANA 360{' '}
                {progreso.estado === 'abierto'
                  ? 'ABIERTA'
                  : progreso.estado === 'cerrado'
                  ? 'CERRADA'
                  : progreso.estado?.toUpperCase()}
              </span>
              <h2>Avance de tus evaluadores</h2>
              {progreso.fecha_cierre && (
                <p className="t360-cierre-note">
                  <Clock size={14} /> Fecha límite:{' '}
                  <strong>
                    {new Date(progreso.fecha_cierre).toLocaleDateString('es-CO', {
                      weekday: 'long',
                      day: 'numeric',
                      month: 'long',
                    })}
                  </strong>
                </p>
              )}
            </div>
            <button type="button" className="t360-btn-ghost" onClick={cargarProgreso}>
              <RefreshCw size={14} /> Actualizar
            </button>
          </div>

          <div className="t360-group-counts-grid">
            {(progreso.grupos || []).map((g) => (
              <div key={g.grupo} className="t360-group-count-box">
                <span className="t360-gc-label">{getGrupoNombre(g.grupo)}</span>
                <strong className="t360-gc-nums">
                  {g.completados} de {g.invitados} respondieron
                </strong>
              </div>
            ))}
          </div>

          <p className="t360-privacy-foot">
            Por confidencialidad, mientras la ventana está abierta solo ves conteos por grupo — nunca quién falta ni puntajes parciales.
          </p>

          {/* Módulo de Reenvío de correo sin revelar estados individuales */}
          {progreso?.estado === 'abierto' && (
            <div className="t360-resend-box">
              <div className="t360-resend-head">
                <Mail size={16} color="#c9a227" />
                <strong>¿Alguien no recibió su correo o perdió el enlace?</strong>
              </div>
              <p className="t360-resend-sub">
                Ingresa su correo para reenviarle una nueva invitación (anula el enlace anterior).
              </p>

              {resendError && (
                <div className="t360-alert-error" role="alert">
                  <AlertTriangle size={15} />
                  <span>{resendError}</span>
                </div>
              )}

              {resendMsg && (
                <div className="t360-alert-success" role="status">
                  <CheckCircle2 size={15} />
                  <span>{resendMsg}</span>
                </div>
              )}

              <form onSubmit={handleReenviar} className="t360-resend-form">
                <div className="t360-float-field t360-invite-float">
                  <input
                    id="t360-resend-email"
                    type="email"
                    inputMode="email"
                    className="t360-float-input"
                    placeholder=" "
                    value={resendEmail}
                    onChange={(e) => setResendEmail(e.target.value)}
                  />
                  <label htmlFor="t360-resend-email" className="t360-float-label">
                    Correo del invitado
                  </label>
                </div>
                <button type="submit" className="t360-resend-btn" disabled={resending}>
                  {resending ? (
                    <>
                      <Loader2 size={15} className="t360-spin" /> Reenviando...
                    </>
                  ) : (
                    <>
                      <Send size={15} /> Reenviar correo
                    </>
                  )}
                </button>
              </form>
            </div>
          )}
        </section>
      )}

      {/* Formulario de carga de invitados (3 a 10 personas adicionales) */}
      {cupoRestante > 0 && progreso?.estado !== 'cerrado' && progreso?.estado !== 'liberado' && (
        <section className="t360-section-card">
          <div className="t360-section-head">
            <h2>
              <Users size={20} style={{ verticalAlign: 'middle', marginRight: 8, color: '#c9a227' }} />
              {yaTieneInvitados ? 'Agregar más evaluadores' : 'Invita a quienes te conocen'}
            </h2>
            <p>
              {yaTieneInvitados
                ? `Puedes invitar hasta ${cupoRestante} personas más (máximo ${maxInv} evaluadores en total).`
                : `Agrega entre ${minInv} y ${maxInv} personas adicionales de distintos contextos (contigo serían al menos ${minInv + 1} personas). Cada una recibirá un correo con su enlace personal y confidencial.`}
            </p>
          </div>

          {/* Mensaje sugerido para avisar antes (pág. 28) */}
          <div className="t360-suggested-msg-box">
            <div className="t360-suggested-head">
              <strong>Mensaje sugerido para avisarles antes (mejora la respuesta):</strong>
              <button type="button" className="t360-copy-btn" onClick={handleCopySuggested}>
                {copiedMsg ? <Check size={14} /> : <Copy size={14} />}
                {copiedMsg ? 'Copiado' : 'Copiar'}
              </button>
            </div>
            <p>«{MENSAJE_SUGERIDO}»</p>
          </div>

          {errorMsg && (
            <div className="t360-alert-error" role="alert">
              <AlertTriangle size={16} />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div className="t360-alert-success" role="status">
              <CheckCircle2 size={16} />
              <span>{successMsg}</span>
            </div>
          )}

          <form onSubmit={handleEnviar} className="t360-invite-form">
            <div className="t360-invite-rows">
              {filas.map((fila, idx) => (
                <div key={idx} className="t360-invite-row">
                  <div className="t360-float-field t360-invite-float">
                    <input
                      id={`inv-nombre-${idx}`}
                      type="text"
                      className="t360-float-input"
                      placeholder=" "
                      enterKeyHint="next"
                      value={fila.nombre}
                      onChange={(e) => handleUpdateFila(idx, 'nombre', e.target.value)}
                    />
                    <label htmlFor={`inv-nombre-${idx}`} className="t360-float-label">
                      Nombre
                    </label>
                  </div>
                  <div className="t360-float-field t360-invite-float">
                    <input
                      id={`inv-correo-${idx}`}
                      type="email"
                      inputMode="email"
                      className="t360-float-input"
                      placeholder=" "
                      enterKeyHint="next"
                      value={fila.contacto}
                      onChange={(e) => handleUpdateFila(idx, 'contacto', e.target.value)}
                    />
                    <label htmlFor={`inv-correo-${idx}`} className="t360-float-label">
                      Correo electrónico
                    </label>
                  </div>
                  <div className="t360-invite-select-wrap">
                    <label htmlFor={`inv-grupo-${idx}`} className="t360-select-label">
                      Relación
                    </label>
                    <select
                      id={`inv-grupo-${idx}`}
                      className="t360-invite-select"
                      value={fila.grupo}
                      onChange={(e) => handleUpdateFila(idx, 'grupo', e.target.value)}
                      aria-label="Relación del evaluador"
                    >
                      {GRUPOS_EVALUADOR.map((g) => (
                        <option key={g.codigo} value={g.codigo}>
                          {g.nombre}
                        </option>
                      ))}
                    </select>
                    <ChevronDown size={16} className="t360-select-chevron" aria-hidden="true" />
                  </div>
                  {filas.length > 1 && (
                    <button
                      type="button"
                      className="t360-row-del-btn"
                      onClick={() => handleRemoveFila(idx)}
                      title="Quitar fila"
                      aria-label="Quitar fila"
                    >
                      <Trash2 size={16} />
                    </button>
                  )}
                </div>
              ))}
            </div>

            {filas.length < cupoRestante && (
              <button type="button" className="t360-btn-ghost" onClick={handleAddFila}>
                <Plus size={15} /> Agregar otra persona
              </button>
            )}

            {gruposPequenos.length > 0 && (
              <div className="t360-detail-note">
                <AlertTriangle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
                <span>
                  Estos grupos tienen menos de {minGrupo} personas: <strong>{gruposPequenos.join(', ')}</strong>. Puedes enviarlos así, pero si responden menos de {minGrupo} en un grupo, no se mostrará por separado (sus respuestas igual contarán en el promedio general).
                </span>
              </div>
            )}

            <button
              type="submit"
              className="t360-btn-primary t360-btn-full"
              disabled={sending}
            >
              {sending ? (
                <>
                  <Loader2 size={17} className="t360-spin" /> Enviando invitaciones...
                </>
              ) : (
                <>
                  <Send size={17} /> Enviar{' '}
                  {validRows.length === 1
                    ? '1 invitación'
                    : validRows.length > 1
                    ? `${validRows.length} invitaciones`
                    : 'invitaciones'}{' '}
                  por correo
                </>
              )}
            </button>
          </form>
        </section>
      )}
    </div>
  );
};

export default Test360InvitePanel;
