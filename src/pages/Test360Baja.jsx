import React, { useState, useEffect } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { CheckCircle2, Loader2, ShieldOff } from 'lucide-react';
import { supabase } from '../supabaseClient';
import './Test360Espejo.css';

/**
 * Pantalla de baja inmediata ("No quiero recibir más mensajes" — Prueba T21).
 */
const Test360Baja = () => {
  const { token } = useParams();
  const [searchParams] = useSearchParams();
  const tipo = searchParams.get('tipo') || 'evaluador';

  const [status, setStatus] = useState('procesando'); // procesando | ok | error

  useEffect(() => {
    document.title = 'Baja de mensajes | Auténticos Test 360';

    const run = async () => {
      try {
        const { data, error } = await supabase.rpc('t360_registrar_baja', {
          p_token: token || '',
          p_tipo: tipo,
        });
        if (error) throw error;
        setStatus(data?.ok ? 'ok' : 'error');
      } catch (err) {
        console.error('Error registrando baja:', err);
        setStatus('error');
      }
    };

    run();
  }, [token, tipo]);

  return (
    <div className="t360-shell t360-center">
      <div className="t360-card t360-error-state">
        {status === 'procesando' && (
          <>
            <Loader2 size={32} className="t360-spin" />
            <p>Procesando tu solicitud...</p>
          </>
        )}

        {status === 'ok' && (
          <>
            <CheckCircle2 size={38} style={{ color: '#059669' }} />
            <h1 className="t360-title" style={{ marginBottom: 6 }}>Listo, no recibirás más mensajes</h1>
            <p style={{ margin: 0, color: '#475569', lineHeight: 1.55 }}>
              Hemos detenido todos los recordatorios asociados a este proceso y tu contacto será eliminado automáticamente al cierre de la ventana.
            </p>
          </>
        )}

        {status === 'error' && (
          <>
            <ShieldOff size={36} />
            <h1 className="t360-title" style={{ marginBottom: 6 }}>No pudimos encontrar esta invitación</h1>
            <p style={{ margin: 0, color: '#475569', lineHeight: 1.55 }}>
              Es posible que ya hayas completado el test o que el enlace haya expirado. Si necesitas ayuda, escríbenos a{' '}
              <a href="mailto:contacto@autenticos.co">contacto@autenticos.co</a>.
            </p>
          </>
        )}
      </div>
    </div>
  );
};

export default Test360Baja;
