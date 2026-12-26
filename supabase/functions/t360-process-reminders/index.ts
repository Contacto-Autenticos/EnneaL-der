import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

async function sha256Hex(input: string): Promise<string> {
  const data = new TextEncoder().encode(input);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function generateRandomToken(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const BREVO_API_KEY = Deno.env.get('BREVO_API_KEY')?.trim();
    const CRON_SECRET = Deno.env.get('T360_CRON_SECRET')?.trim();

    // Exigir autenticación de cron/servidor (Bearer service_role o header x-cron-secret)
    const authHeader = req.headers.get('Authorization') || '';
    const cronHeader = req.headers.get('x-cron-secret') || '';
    const isServiceRole = authHeader === `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`;
    const isValidCron = Boolean(CRON_SECRET && cronHeader === CRON_SECRET);

    if (!isServiceRole && !isValidCron) {
      return new Response(
        JSON.stringify({ error: 'Acceso no autorizado.' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (!BREVO_API_KEY) {
      throw new Error('Missing BREVO_API_KEY');
    }

    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
    const baseUrl = 'https://enesencia.autenticos.co';

    const { data: paramRows } = await supabase.from('t360_parametro').select('nombre, valor');
    const paramMap: Record<string, string> = {};
    for (const r of paramRows || []) paramMap[r.nombre] = r.valor;

    const recordatorioDia = Number(paramMap.RECORDATORIO_DIA || 3);
    const minutos = Number(paramMap.MINUTOS_ESTIMADOS || 12);

    const now = new Date();
    let cerrados = 0;
    let recordatoriosEnviados = 0;

    // 1. Cerrar procesos vencidos y borrar contactos que no aceptaron segundo contacto o dieron baja
    const { data: vencidos } = await supabase
      .from('t360_proceso')
      .select('id')
      .eq('estado', 'abierto')
      .lte('fecha_cierre', now.toISOString());

    for (const proc of vencidos || []) {
      await supabase
        .from('t360_proceso')
        .update({ estado: 'cerrado', updated_at: now.toISOString() })
        .eq('id', proc.id);

      // Purgar contacto de evaluadores con baja o que no aceptaron segundo contacto (Ley 1581 pág. 5-6)
      await supabase
        .from('t360_invitacion')
        .update({ contacto: null, contacto_borrado_at: now.toISOString() })
        .eq('proceso_id', proc.id)
        .or('estado.eq.baja,acepta_segundo_contacto.eq.false');

      cerrados++;
    }

    // 2. Enviar recordatorios de día RECORDATORIO_DIA y día de cierre a pendientes
    const { data: abiertos } = await supabase
      .from('t360_proceso')
      .select('id, lider_id, fecha_envio, fecha_cierre')
      .eq('estado', 'abierto')
      .gt('fecha_cierre', now.toISOString());

    for (const proc of abiertos || []) {
      if (!proc.fecha_envio || !proc.fecha_cierre) continue;

      const msDesdeEnvio = now.getTime() - new Date(proc.fecha_envio).getTime();
      const diasDesdeEnvio = msDesdeEnvio / (1000 * 60 * 60 * 24);
      const horasParaCierre = (new Date(proc.fecha_cierre).getTime() - now.getTime()) / (1000 * 60 * 60);

      const esDiaRecordatorio1 = diasDesdeEnvio >= recordatorioDia;
      const esDiaCierre = horasParaCierre <= 24 && horasParaCierre > 0;

      if (!esDiaRecordatorio1 && !esDiaCierre) continue;

      const { data: lider } = await supabase
        .from('t360_lider')
        .select('nombre')
        .eq('id', proc.lider_id)
        .single();
      const liderNombre = lider?.nombre || 'tu colega';

      const { data: pendientes } = await supabase
        .from('t360_invitacion')
        .select('id, nombre, contacto, token_hash, recordatorio_1_enviado_at, recordatorio_cierre_enviado_at')
        .eq('proceso_id', proc.id)
        .in('estado', ['invitado', 'abierto'])
        .eq('canal', 'email');

      for (const inv of pendientes || []) {
        if (!inv.contacto) continue;

        const enviarCierre = esDiaCierre && !inv.recordatorio_cierre_enviado_at;
        const enviarRec1 = !enviarCierre && esDiaRecordatorio1 && !inv.recordatorio_1_enviado_at;

        if (!enviarCierre && !enviarRec1) continue;

        // Rotar token de forma atómica en invitacion y borrador (si existe) para enviar enlace válido sin guardar texto plano
        const newRawToken = generateRandomToken();
        const newHash = await sha256Hex(newRawToken);

        await supabase
          .from('t360_sesion')
          .update({ borrador_token_hash: newHash })
          .eq('borrador_token_hash', inv.token_hash)
          .eq('estado', 'borrador');

        await supabase
          .from('t360_invitacion')
          .update({
            token_hash: newHash,
            ...(enviarCierre
              ? { recordatorio_cierre_enviado_at: now.toISOString() }
              : { recordatorio_1_enviado_at: now.toISOString() }),
          })
          .eq('id', inv.id);

        const enlace = `${baseUrl}/test-360/evaluar/${newRawToken}`;
        const enlaceBaja = `${baseUrl}/test-360/baja/${newRawToken}`;

        const subject = enviarCierre
          ? `Hoy cierra el Test 360 de ${liderNombre}`
          : `Recordatorio breve: tu mirada sobre el liderazgo de ${liderNombre}`;

        const cuerpo = enviarCierre
          ? `Hola${inv.nombre ? ` ${inv.nombre}` : ''}, hoy cerramos el test de <strong>${liderNombre}</strong>. Si tienes unos minutos para compartir tu mirada antes del cierre, será muy útil.`
          : `Hola${inv.nombre ? ` ${inv.nombre}` : ''}, te dejo un recordatorio breve sobre el test de <strong>${liderNombre}</strong>. Toma unos ${minutos} minutos, es confidencial y tu mirada suma mucho.`;

        const res = await fetch('https://api.brevo.com/v3/smtp/email', {
          method: 'POST',
          headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
            'api-key': BREVO_API_KEY,
          },
          body: JSON.stringify({
            sender: { name: 'Auténticos · Test 360', email: 'contacto@autenticos.co' },
            replyTo: { name: 'Auténticos', email: 'contacto@autenticos.co' },
            to: [{ email: inv.contacto, name: inv.nombre || 'Evaluador' }],
            subject,
            htmlContent: `
              <div style="font-family: Arial, sans-serif; color: #1e293b; max-width: 580px; margin: 0 auto; padding: 20px; line-height: 1.6;">
                <p>${cuerpo}</p>
                <div style="text-align:center; margin: 24px 0;">
                  <a href="${enlace}" style="background:#002d44;color:#fff;padding:13px 22px;border-radius:10px;text-decoration:none;font-weight:700;">
                    Responder Test 360
                  </a>
                </div>
                <p style="font-size:12px;color:#64748b;">
                  Para no recibir más mensajes: <a href="${enlaceBaja}">No quiero recibir más mensajes</a>. ¡Mil gracias!
                </p>
              </div>
            `,
          }),
        });

        if (res.ok) recordatoriosEnviados++;
      }
    }

    return new Response(
      JSON.stringify({ ok: true, cerrados, recordatoriosEnviados }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (err) {
    console.error('Error en t360-process-reminders:', err);
    return new Response(
      JSON.stringify({ error: (err as Error).message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
