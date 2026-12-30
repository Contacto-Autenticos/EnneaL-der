import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { CheckCircle2, Loader2, Lock, Send } from 'lucide-react';
import { supabase } from '../supabaseClient';
import { ESCALA_FRECUENCIA, OPCION_NULL } from '../utils/test360Utils';
import './Test360Espejo.css';

/**
 * Mini-encuesta de seguimiento a 30 días (pág. 26).
 * - Muestra solo las 2 conductas elegidas en el Plan de práctica + 2 preguntas abiertas para evaluadores.
 */
const Test360Seguimiento = () => {
  const { token } = useParams();
  const [loading, setLoading] = useState(true);
  const [info, setInfo] = useState(null);
  const [val1, setVal1] = useState(undefined);
  const [val2, setVal2] = useState(undefined);
  const [notoCambio, setNotoCambio] = useState('');
  const [ejemploCambio, setEjemploCambio] = useState('');
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    document.title = 'Seguimiento a 30 días · Test 360 | Auténticos';
    const load = async () => {
      try {
        const { data, error } = await supabase.rpc('t360_obtener_seguimiento', {
          p_token: token || '',
        });
        if (error) throw error;
        setInfo(data || { status: 'invalido' });
      } catch (err) {
        console.error('Error cargando seguimiento:', err);
        setInfo({ status: 'invalido' });
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [token]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (val1 === undefined) {
      setErrorMsg('Por favor responde la primera conducta.');
      return;
    }
    if (info?.item_2 && val2 === undefined) {
      setErrorMsg('Por favor responde la segunda conducta.');
      return;
    }

    try {
      setSaving(true);
      const { error } = await supabase.rpc('t360_guardar_seguimiento', {
        p_token: token,
        p_item_1_valor: val1,
        p_item_2_valor: info?.item_2 ? val2 : null,
        p_noto_cambio: info?.grupo !== 'L' ? notoCambio : null,
        p_ejemplo_cambio: info?.grupo !== 'L' ? ejemploCambio : null,
      });
      if (error) throw error;
      setDone(true);
    } catch (err) {
      console.error('Error enviando seguimiento:', err);
      setErrorMsg('No se pudo guardar tu respuesta. Intenta nuevamente.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="t360-shell t360-center">
        <div className="t360-card t360-loading-card">
          <Loader2 size={30} className="t360-spin" />
          <p>Cargando seguimiento a 30 días...</p>
        </div>
      </div>
    );
  }

  if (!info || info.status !== 'activo') {
    return (
      <div className="t360-shell t360-center">
        <div className="t360-card t360-error-state">
          <Lock size={32} />
          <h1 className="t360-title">Seguimiento no disponible</h1>
          <p style={{ margin: 0, color: '#475569' }}>
            Este enlace no está activo o el líder aún no ha registrado su plan de práctica de 30 días.
          </p>
        </div>
      </div>
    );
  }

  if (done) {
    return (
      <div className="t360-shell t360-center">
        <div className="t360-card t360-pause-card">
          <div className="t360-pause-icon" style={{ background: '#ecfdf5', color: '#059669' }}>
            <CheckCircle2 size={32} />
          </div>
          <h1 className="t360-title">¡Gracias por tu seguimiento!</h1>
          <p className="t360-pause-text">
            Tus respuestas quedaron registradas de forma confidencial para acompañar el proceso de práctica de{' '}
            <strong>{info.lider_nombre}</strong>.
          </p>
        </div>
      </div>
    );
  }

  const esLider = info.grupo === 'L';

  const renderScale = (selected, onSelect) => (
    <div className="t360-options-list" style={{ marginTop: 10 }}>
      {ESCALA_FRECUENCIA.map((opt) => (
        <button
          key={opt.valor}
          type="button"
          className={`t360-option-btn ${selected === opt.valor ? 'is-selected' : ''}`}
          onClick={() => onSelect(opt.valor)}
        >
          <span className="t360-opt-num">{opt.valor}</span>
          <span className="t360-opt-copy">
            <strong>{opt.etiqueta}</strong>
            <small>{esLider ? opt.ayudaLider : opt.ayudaEvaluador}</small>
          </span>
        </button>
      ))}
      <button
        type="button"
        className={`t360-option-btn t360-option-null ${selected === null ? 'is-selected' : ''}`}
        onClick={() => onSelect(null)}
      >
        <span className="t360-opt-num">—</span>
        <span className="t360-opt-copy">
          <strong>{esLider ? OPCION_NULL.etiquetaLider : OPCION_NULL.etiquetaEvaluador}</strong>
        </span>
      </button>
    </div>
  );

  return (
    <div className="t360-shell">
      <div className="t360-topbar">
        <img src="/marca/logo-azul.png" alt="Auténticos" className="t360-topbar-logo" />
        <span className="t360-topbar-badge">Seguimiento · 30 días</span>
      </div>

      <main className="t360-main">
        <div className="t360-card">
          <span className="t360-pill-gold">SEGUIMIENTO A 30 DÍAS · 2 MINUTOS</span>
          <h1 className="t360-title">
            {esLider
              ? 'Revisión de tus conductas en práctica'
              : `Seguimiento sobre ${info.lider_nombre}`}
          </h1>
          <p className="t360-pause-text" style={{ textAlign: 'left', marginBottom: 18 }}>
            Piensa en el <strong>último mes</strong> y responde según lo que has visto o practicado en estas conductas concretas.
          </p>

          {errorMsg && <div className="t360-alert-error">{errorMsg}</div>}

          <form onSubmit={handleSubmit} className="t360-form">
            <div className="t360-field">
              <label><strong>1. {info.item_1.texto}</strong></label>
              {renderScale(val1, setVal1)}
            </div>

            {info.item_2 && (
              <div className="t360-field" style={{ marginTop: 14 }}>
                <label><strong>2. {info.item_2.texto}</strong></label>
                {renderScale(val2, setVal2)}
              </div>
            )}

            {!esLider && (
              <>
                <div className="t360-field" style={{ marginTop: 14 }}>
                  <label>¿Notaste algún cambio en estas conductas durante el último mes? (opcional)</label>
                  <textarea
                    className="t360-textarea"
                    rows={3}
                    maxLength={300}
                    value={notoCambio}
                    onChange={(e) => setNotoCambio(e.target.value)}
                  />
                </div>
                <div className="t360-field">
                  <label>¿Qué ejemplo recuerdas? (opcional)</label>
                  <textarea
                    className="t360-textarea"
                    rows={3}
                    maxLength={300}
                    value={ejemploCambio}
                    onChange={(e) => setEjemploCambio(e.target.value)}
                  />
                </div>
              </>
            )}

            <button type="submit" className="t360-btn-primary t360-btn-full" disabled={saving}>
              {saving ? (
                <>
                  <Loader2 size={17} className="t360-spin" /> Enviando...
                </>
              ) : (
                <>
                  <Send size={17} /> Enviar seguimiento
                </>
              )}
            </button>
          </form>
        </div>
      </main>
    </div>
  );
};

export default Test360Seguimiento;
