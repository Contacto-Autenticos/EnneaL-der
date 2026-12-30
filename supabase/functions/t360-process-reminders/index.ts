import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

function escapeHtml(input: string): string {
  return String(input || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatFechaLimite(isoDate: string): string {
  const formatted = new Date(isoDate).toLocaleDateString('es-CO', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'America/Bogota',
  });
  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
}

function buildReminderHtml({
  liderNombre,
  invitadoNombre,
  grupo,
  enlace,
  enlaceBaja,
  fechaLimite,
  minutos,
  esUltimoDia,
}: {
  liderNombre: string;
  invitadoNombre: string;
  grupo: string;
  enlace: string;
  enlaceBaja: string;
  fechaLimite: string;
  minutos: number;
  esUltimoDia: boolean;
}): string {
  const safeLider = escapeHtml(liderNombre);
  const safeInvitado = escapeHtml(invitadoNombre);
  const saludo = safeInvitado ? `Hola ${safeInvitado},` : 'Hola,';
  const esJefe = grupo === 'J';
  const privacidadResumen = esJefe ? 'Serie aparte (jefe)' : 'Respuestas agrupadas';
  const badgeTexto = esUltimoDia ? 'Último día' : 'Recordatorio';
  const ctaTexto = esUltimoDia ? 'Responder antes del cierre' : `Responder el test de ${safeLider}`;
  const preheader = esUltimoDia
    ? `Hoy cierra el Test 360 de ${safeLider}. Toma ${minutos} minutos.`
    : `Sigue abierto hasta el ${fechaLimite}. Toma ${minutos} minutos.`;

  const parrafoPrincipal = esUltimoDia
    ? `Hoy cierra la ventana para responder el Test 360 de <strong style="color:#002d44;">${safeLider}</strong>. Si tienes <strong style="color:#002d44;">${minutos} minutos</strong> antes del cierre, tu mirada todavía alcanza a entrar en su reporte.`
    : `El Test 360 de <strong style="color:#002d44;">${safeLider}</strong> sigue abierto hasta el <strong style="color:#002d44;">${fechaLimite}</strong> y todavía falta tu respuesta. Toma unos <strong style="color:#002d44;">${minutos} minutos</strong> y solo cuentan lo que has visto en los últimos tres meses.`;

  const parrafoPrivacidad = esJefe
    ? `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:0 0 18px;">
         <tr>
           <td style="background:#fffbeb;border-left:4px solid #ddbe3d;border-radius:8px;padding:12px 15px;font-size:14px;line-height:1.55;color:#713f12;">
             <strong style="color:#713f12;">Aviso para jefes:</strong> tus respuestas se muestran en una serie aparte, así que ${safeLider} sabrá que son tuyas.
           </td>
         </tr>
       </table>`
    : `<p style="margin:0 0 20px;">Tus respuestas son confidenciales y se muestran agrupadas con las de otros evaluadores.</p>`;

  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Test 360 de competencias de liderazgo</title>
</head>
<body style="margin:0;padding:0;background-color:#eef3f7;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1e293b;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all;">
    ${preheader}&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;
  </div>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#eef3f7;padding:28px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellspacing="0" cellpadding="0" border="0" style="width:100%;max-width:600px;background-color:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #d9e3ec;">
          <tr>
            <td style="background-color:#061822;background-image:linear-gradient(145deg,#061822 0%,#002d44 100%);padding:24px 28px;border-bottom:3px solid #ddbe3d;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                <tr>
                  <td valign="middle" style="padding-right:12px;">
                    <span style="display:inline-block;background:rgba(221,190,61,0.18);border:1px solid rgba(221,190,61,0.45);color:#f0d86c;font-size:11px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;padding:3px 10px;border-radius:999px;margin-bottom:10px;">${badgeTexto}</span><br/>
                    <table role="presentation" cellspacing="0" cellpadding="0" border="0">
                      <tr>
                        <td valign="middle" style="padding-right:12px;">
                          <img src="https://enesencia.autenticos.co/test-360/isotipo-test-360.png" width="46" height="46" alt="Test 360" style="display:block;border:0;width:46px;height:46px;" />
                        </td>
                        <td valign="middle">
                          <div style="font-size:21px;font-weight:800;letter-spacing:0.05em;line-height:1.1;color:#ffffff;">
                            TEST <span style="color:#ddbe3d;">360</span>
                          </div>
                          <div style="font-size:11px;font-weight:600;letter-spacing:0.09em;text-transform:uppercase;color:#cbd5e1;margin-top:4px;">
                            Competencias de liderazgo
                          </div>
                        </td>
                      </tr>
                    </table>
                  </td>
                  <td align="right" valign="middle" style="width:116px;">
                    <img src="https://enesencia.autenticos.co/marca/Logo-Blanco.png" width="108" alt="Auténticos" style="display:block;border:0;width:108px;height:auto;" />
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <tr>
            <td style="padding:30px 28px 26px;font-size:15px;line-height:1.65;color:#1e293b;">
              <p style="margin:0 0 14px;font-size:16px;font-weight:700;color:#002d44;">${saludo}</p>
              <p style="margin:0 0 14px;">${parrafoPrincipal}</p>
              ${parrafoPrivacidad}

              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;margin:0 0 26px;">
                <tr>
                  <td style="padding:14px 18px;">
                    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                      <tr>
                        <td style="padding:4px 0;font-size:13px;color:#64748b;width:120px;">Duración</td>
                        <td style="padding:4px 0;font-size:13px;font-weight:700;color:#002d44;">Aproximadamente ${minutos} minutos</td>
                      </tr>
                      <tr>
                        <td style="padding:4px 0;font-size:13px;color:#64748b;border-top:1px solid #eef2f7;">Privacidad</td>
                        <td style="padding:4px 0;font-size:13px;font-weight:700;color:#002d44;border-top:1px solid #eef2f7;">${privacidadResumen}</td>
                      </tr>
                      <tr>
                        <td style="padding:4px 0;font-size:13px;color:#64748b;border-top:1px solid #eef2f7;">Fecha límite</td>
                        <td style="padding:4px 0;font-size:13px;font-weight:700;color:#002d44;border-top:1px solid #eef2f7;">${fechaLimite}</td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>

              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                <tr>
                  <td align="center">
                    <a href="${enlace}" style="display:inline-block;background-color:#ddbe3d;background-image:linear-gradient(135deg,#c9a227 0%,#ddbe3d 55%,#f0d86c 100%);color:#002d44;text-decoration:none;font-weight:700;font-size:15px;padding:15px 30px;border-radius:12px;letter-spacing:0.01em;">
                      ${ctaTexto}
                    </a>
                  </td>
                </tr>
                <tr>
                  <td align="center" style="padding-top:10px;font-size:12px;color:#64748b;">
                    Este enlace es personal; por favor no lo reenvíes.
                  </td>
                </tr>
              </table>

              <p style="margin:26px 0 0;font-size:14px;color:#334155;">
                Gracias por tu tiempo y tu franqueza.
              </p>
            </td>
          </tr>

          <tr>
            <td style="background-color:#f8fafc;border-top:1px solid #e2e8f0;padding:18px 28px;font-size:12px;line-height:1.55;color:#64748b;">
              <p style="margin:0 0 12px;">
                Si el botón no abre, copia este enlace en tu navegador:<br/>
                <a href="${enlace}" style="color:#002d44;word-break:break-all;text-decoration:underline;">${enlace}</a>
              </p>
              <div style="border-top:1px solid #e2e8f0;margin:12px 0;"></div>
              <p style="margin:0 0 6px;">
                ${safeLider} nos dio tu nombre y tu correo solo para esta invitación. Responsable del tratamiento: Auténticos (DO IT COLOMBIA SAS, NIT 901160468-7).
              </p>
              <p style="margin:0;">
                Si prefieres no recibir más correos de este proceso:
                <a href="${enlaceBaja}" style="color:#475569;text-decoration:underline;">No quiero recibir más mensajes</a>.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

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
        .select('id, nombre, grupo, contacto, token_hash, recordatorio_1_enviado_at, recordatorio_cierre_enviado_at')
        .eq('proceso_id', proc.id)
        .in('estado', ['invitado', 'abierto'])
        .eq('canal', 'email');

      const fechaLimiteStr = formatFechaLimite(proc.fecha_cierre);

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
          : `Recordatorio: el Test 360 de ${liderNombre} sigue abierto (${minutos} min)`;

        const htmlContent = buildReminderHtml({
          liderNombre,
          invitadoNombre: inv.nombre || '',
          grupo: inv.grupo || 'P',
          enlace,
          enlaceBaja,
          fechaLimite: fechaLimiteStr,
          minutos,
          esUltimoDia: enviarCierre,
        });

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
            htmlContent,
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
