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
} from 'lucide-react';
import { supabase } from '../supabaseClient';
import { GRUPOS_EVALUADOR } from '../utils/test360Utils';

const MENSAJE_SUGERIDO =
  'Hola, te va a llegar una invitación de Auténticos a un test de liderazgo mío. Me sirve mucho tu mirada. Son unos minutos y lo más útil es que respondas con total sinceridad. Gracias.';

/**
 * Panel de carga de invitados del líder (6 a 15 personas) y vista de progreso durante ventana abierta.
 * - Regla T19: durante ventana abierta muestra SOLO conteos por grupo ("3 de 5 respondieron"),
 *   nunca quién falta ni resultados parciales.
 * - Envía correos reales vía Edge Function t360-send-invitations (Brevo).
 */
const Test360InvitePanel = ({ token, params }) => {
  const minInv = params?.INVITADOS_MIN ?? 6;
  const maxInv = params?.INVITADOS_MAX ?? 15;
  const minGrupo = params?.MIN_GRUPO ?? 3;

  const [progreso, setProgreso] = useState(null);
  const [loadingProg, setLoadingProg] = useState(true);

  const [filas, setFilas] = useState([
    { nombre: '', contacto: '', grupo: 'J' },
    { nombre: '', contacto: '', grupo: 'P' },
    { nombre: '', contacto: '', grupo: 'P' },
    { nombre: '', contacto: '', grupo: 'P' },
    { nombre: '', contacto: '', grupo: 'E' },
    { nombre: '', contacto: '', grupo: 'F' },
  ]);

  const [copiedMsg, setCopiedMsg] = useState(false);
  const [sending, setSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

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

  // Calcular avisos no bloqueantes de grupos < MIN_GRUPO (excepto Jefe J)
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
      setErrorMsg(`Para iniciar el 360 necesitas invitar al menos ${minInv} personas.`);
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

      if (error) throw error;
      if (data?.error) throw new Error(data.error);

      setSuccessMsg(
        `¡Listo! Se enviaron ${data.enviados} invitaciones por correo.${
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
              <span className="t360-pill-gold">VENTANA 360 {progreso.estado?.toUpperCase()}</span>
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
        </section>
      )}

      {/* Formulario de carga de invitados */}
      {cupoRestante > 0 && progreso?.estado !== 'cerrado' && progreso?.estado !== 'liberado' && (
        <section className="t360-section-card">
          <div className="t360-section-head">
            <h2>
              <Users size={20} style={{ verticalAlign: 'middle', marginRight: 8 }} />
              {yaTieneInvitados ? 'Agregar más evaluadores' : 'Invita a quienes te conocen'}
            </h2>
            <p>
              {yaTieneInvitados
                ? `Puedes invitar hasta ${cupoRestante} personas más (máximo ${maxInv} en total).`
                : `Agrega entre ${minInv} y ${maxInv} personas de distintos contextos. Cada una recibirá un correo con su enlace personal y confidencial.`}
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
                  <div className="t360-float-field">
                    <input
                      id={`inv-nombre-${idx}`}
                      type="text"
                      className="t360-float-input"
                      style={{ paddingLeft: 16, paddingRight: 16 }}
                      placeholder=" "
                      enterKeyHint="next"
                      value={fila.nombre}
                      onChange={(e) => handleUpdateFila(idx, 'nombre', e.target.value)}
                    />
                    <label htmlFor={`inv-nombre-${idx}`} className="t360-float-label" style={{ left: 16 }}>
                      Nombre
                    </label>
                  </div>
                  <div className="t360-float-field">
                    <input
                      id={`inv-correo-${idx}`}
                      type="email"
                      inputMode="email"
                      className="t360-float-input"
                      style={{ paddingLeft: 16, paddingRight: 16 }}
                      placeholder=" "
                      enterKeyHint="next"
                      value={fila.contacto}
                      onChange={(e) => handleUpdateFila(idx, 'contacto', e.target.value)}
                    />
                    <label htmlFor={`inv-correo-${idx}`} className="t360-float-label" style={{ left: 16 }}>
                      Correo electrónico
                    </label>
                  </div>
                  <select
                    value={fila.grupo}
                    onChange={(e) => handleUpdateFila(idx, 'grupo', e.target.value)}
                    aria-label="Grupo del evaluador"
                    style={{ height: 56, borderRadius: 16 }}
                  >
                    {GRUPOS_EVALUADOR.map((g) => (
                      <option key={g.codigo} value={g.codigo}>
                        {g.nombre}
                      </option>
                    ))}
                  </select>
                  {filas.length > 1 && (
                    <button
                      type="button"
                      className="t360-row-del-btn"
                      onClick={() => handleRemoveFila(idx)}
                      title="Quitar"
                      style={{ height: 56, width: 46, borderRadius: 14 }}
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

            {/* Aviso no bloqueante de grupos con menos de MIN_GRUPO (pág. 4) */}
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
                  <Send size={17} /> Enviar {validRows.length > 0 ? `${validRows.length} ` : ''}invitaciones por correo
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
