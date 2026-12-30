import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const ALLOWED_ORIGINS = new Set([
  'https://enesencia.autenticos.co',
  'https://academia.autenticos.co',
  'https://www.autenticos.co',
  'http://localhost:5174',
]);

function getCorsHeaders(req: Request) {
  const origin = req.headers.get('origin') || '';
  return {
    'Access-Control-Allow-Origin': ALLOWED_ORIGINS.has(origin)
      ? origin
      : 'https://enesencia.autenticos.co',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Vary': 'Origin',
  };
}

function escapeHtml(input: string): string {
  return String(input || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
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

function buildInvitationHtml({
  liderNombre,
  invitadoNombre,
  grupo,
  enlace,
  enlaceBaja,
  fechaLimite,
  minutos,
  esReenvio = false,
}: {
  liderNombre: string;
  invitadoNombre: string;
  grupo: string;
  enlace: string;
  enlaceBaja: string;
  fechaLimite: string;
  minutos: number;
  esReenvio?: boolean;
}): string {
  const safeLider = escapeHtml(liderNombre);
  const safeInvitado = escapeHtml(invitadoNombre);
  const saludo = safeInvitado ? `Hola ${safeInvitado},` : 'Hola,';
  const esJefe = grupo === 'J';
  const privacidadResumen = esJefe ? 'Serie aparte (jefe)' : 'Respuestas agrupadas';
  const preheader = esJefe
    ? `Toma ${minutos} minutos. Abierto hasta el ${fechaLimite}.`
    : `Confidencial. Toma ${minutos} minutos. Abierto hasta el ${fechaLimite}.`;

  const badgeEstado = esReenvio
    ? `<span style="display:inline-block;background:rgba(221,190,61,0.18);border:1px solid rgba(221,190,61,0.45);color:#f0d86c;font-size:11px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;padding:3px 10px;border-radius:999px;margin-bottom:10px;">Recordatorio</span><br/>`
    : '';

  const parrafoApertura = esReenvio
    ? `<strong style="color:#002d44;">${safeLider}</strong> sigue abierto a recibir tu mirada en el Test 360 de competencias de liderazgo con Auténticos. Te eligió entre las personas que mejor conocen su trabajo para tener una lectura real de lo que hoy hace bien y de lo que todavía puede mejorar.`
    : `<strong style="color:#002d44;">${safeLider}</strong> está haciendo el Test 360 de competencias de liderazgo con Auténticos y te eligió entre las personas que mejor conocen su trabajo. Busca tener una lectura real de lo que hoy hace bien y de lo que todavía puede mejorar.`;

  const parrafoPrivacidad = esJefe
    ? `Toma unos <strong style="color:#002d44;">${minutos} minutos</strong> y te pedimos responder según lo que has visto en los últimos tres meses.`
    : `Tus respuestas son confidenciales y se muestran mezcladas con las del resto de evaluadores. Toma unos <strong style="color:#002d44;">${minutos} minutos</strong> y te pedimos responder según lo que has visto en los últimos tres meses.`;

  const parrafoJefe = esJefe
    ? `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:0 0 18px;">
         <tr>
           <td style="background:#fffbeb;border-left:4px solid #ddbe3d;border-radius:8px;padding:12px 15px;font-size:14px;line-height:1.55;color:#713f12;">
             <strong style="color:#713f12;">Aviso para jefes:</strong> tus respuestas se muestran en una serie aparte, así que ${safeLider} sabrá que son tuyas.
           </td>
         </tr>
       </table>`
    : '';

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
          <!-- Header ejecutivo -->
          <tr>
            <td style="background-color:#061822;background-image:linear-gradient(145deg,#061822 0%,#002d44 100%);padding:24px 28px;border-bottom:3px solid #ddbe3d;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                <tr>
                  <td valign="middle" style="padding-right:12px;">
                    ${badgeEstado}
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

          <!-- Cuerpo -->
          <tr>
            <td style="padding:30px 28px 26px;font-size:15px;line-height:1.65;color:#1e293b;">
              <p style="margin:0 0 14px;font-size:16px;font-weight:700;color:#002d44;">${saludo}</p>

              <p style="margin:0 0 14px;">${parrafoApertura}</p>

              <p style="margin:0 0 20px;">${parrafoPrivacidad}</p>

              ${parrafoJefe}

              <!-- Bloque resumen -->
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

              <!-- CTA principal dorado -->
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                <tr>
                  <td align="center">
                    <a href="${enlace}" style="display:inline-block;background-color:#ddbe3d;background-image:linear-gradient(135deg,#c9a227 0%,#ddbe3d 55%,#f0d86c 100%);color:#002d44;text-decoration:none;font-weight:700;font-size:15px;padding:15px 30px;border-radius:12px;letter-spacing:0.01em;">
                      Responder el test de ${safeLider}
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

          <!-- Pie legal y enlace de respaldo -->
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

async function sendViaBrevo({
  apiKey,
  toEmail,
  toName,
  subject,
  htmlContent,
}: {
  apiKey: string;
  toEmail: string;
  toName: string;
  subject: string;
  htmlContent: string;
}) {
  const res = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      'api-key': apiKey,
    },
    body: JSON.stringify({
      sender: { name: 'Auténticos · Test 360', email: 'contacto@autenticos.co' },
      replyTo: { name: 'Auténticos', email: 'contacto@autenticos.co' },
      to: [{ email: toEmail, name: toName }],
      subject,
      htmlContent,
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    console.error('Brevo error:', res.status, toEmail, errText);
    return { ok: false, error: errText };
  }

  const data = await res.json().catch(() => ({}));
  console.log('Brevo sent:', toEmail, data?.messageId || null);
  return { ok: true, messageId: data?.messageId || null };
}

Deno.serve(async (req: Request) => {
  const corsHeaders = getCorsHeaders(req);
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const body = await req.json();
    const { leader_token, origin_url, invitados, action, resend_email } = body;

    if (!leader_token) {
      return new Response(
        JSON.stringify({ error: 'Sesión de líder no válida.' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const BREVO_API_KEY = Deno.env.get('BREVO_API_KEY')?.trim();

    if (!BREVO_API_KEY) {
      throw new Error('Configuración faltante: BREVO_API_KEY');
    }

    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

    // 1. Validar token del líder
    const leaderHash = await sha256Hex(String(leader_token).trim());
    const { data: proceso, error: procErr } = await supabase
      .from('t360_proceso')
      .select('id, lider_id, tipo, estado, fecha_envio, fecha_cierre')
      .eq('acceso_token_hash', leaderHash)
      .single();

    if (procErr || !proceso) {
      return new Response(
        JSON.stringify({ error: 'Sesión de líder no válida.' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (['cerrado', 'liberado', 'cancelado'].includes(proceso.estado)) {
      return new Response(
        JSON.stringify({ error: 'Este proceso ya está cerrado y no admite nuevos envíos.' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // 2. Cargar parámetros desde BD
    const { data: paramRows } = await supabase
      .from('t360_parametro')
      .select('nombre, valor');
    const paramMap: Record<string, string> = {};
    for (const r of paramRows || []) paramMap[r.nombre] = r.valor;

    const invMin = Number(paramMap.INVITADOS_MIN || 3);
    const invMax = Number(paramMap.INVITADOS_MAX || 10);
    const ventanaDias = Number(paramMap.VENTANA_DIAS || 10);
    const minutos = Number(paramMap.MINUTOS_ESTIMADOS || 12);

    const { data: lider } = await supabase
      .from('t360_lider')
      .select('nombre')
      .eq('id', proceso.lider_id)
      .single();
    const liderNombre = lider?.nombre || 'tu colega';
    const baseUrl = String(origin_url || 'https://enesencia.autenticos.co').replace(/\/+$/, '');

    // ========================================================================
    // MODO REENVIAR INVITACIÓN (anula token anterior y envía uno nuevo — pág. 4)
    // ========================================================================
    if (action === 'resend') {
      const targetEmail = String(resend_email || '').trim().toLowerCase();
      if (!targetEmail || !targetEmail.includes('@')) {
        return new Response(
          JSON.stringify({ error: 'Ingresa un correo electrónico válido para reenviar.' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      const { data: invExistente } = await supabase
        .from('t360_invitacion')
        .select('id, nombre, contacto, grupo, token_hash, estado')
        .eq('proceso_id', proceso.id)
        .ilike('contacto', targetEmail)
        .in('estado', ['invitado', 'abierto'])
        .limit(1)
        .maybeSingle();

      if (!invExistente) {
        return new Response(
          JSON.stringify({
            error: 'No encontramos una invitación pendiente con ese correo (puede que ya haya respondido o no esté en la lista).',
          }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      const newRawToken = generateRandomToken();
      const newHash = await sha256Hex(newRawToken);

      // Mantener borrador si el evaluador ya había empezado
      await supabase
        .from('t360_sesion')
        .update({ borrador_token_hash: newHash })
        .eq('borrador_token_hash', invExistente.token_hash)
        .eq('estado', 'borrador');

      await supabase
        .from('t360_invitacion')
        .update({ token_hash: newHash })
        .eq('id', invExistente.id);

      const fechaLimiteStr = formatFechaLimite(
        proceso.fecha_cierre || new Date(Date.now() + ventanaDias * 86400000).toISOString()
      );
      const enlace = `${baseUrl}/test-360/evaluar/${newRawToken}`;
      const enlaceBaja = `${baseUrl}/test-360/baja/${newRawToken}`;

      const htmlContent = buildInvitationHtml({
        liderNombre,
        invitadoNombre: invExistente.nombre || '',
        grupo: invExistente.grupo,
        enlace,
        enlaceBaja,
        fechaLimite: fechaLimiteStr,
        minutos,
        esReenvio: true,
      });

      const sendRes = await sendViaBrevo({
        apiKey: BREVO_API_KEY,
        toEmail: targetEmail,
        toName: invExistente.nombre || 'Evaluador',
        subject: `Recordatorio: el Test 360 de ${liderNombre} sigue abierto (${minutos} min)`,
        htmlContent,
      });

      if (!sendRes.ok) {
        return new Response(
          JSON.stringify({ error: 'Brevo rechazó el reenvío de este correo. Revisa la dirección e intenta de nuevo.' }),
          { status: 502, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      return new Response(
        JSON.stringify({
          ok: true,
          reenviado: true,
          email: targetEmail,
          messageId: sendRes.messageId,
        }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // ========================================================================
    // MODO INVITAR NUEVOS EVALUADORES (3 a 10 personas)
    // ========================================================================
    if (!Array.isArray(invitados) || invitados.length === 0) {
      return new Response(
        JSON.stringify({ error: 'Agrega al menos un invitado para continuar.' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const { data: existentes } = await supabase
      .from('t360_invitacion')
      .select('id, contacto, estado')
      .eq('proceso_id', proceso.id);

    const activosExistentes = (existentes || []).filter((e) => e.estado !== 'baja');
    const emailsExistentes = new Set(
      activosExistentes.map((e) => (e.contacto || '').trim().toLowerCase())
    );

    const gruposValidos = new Set(['J', 'P', 'E', 'A', 'F']);
    const limpios: Array<{ nombre: string; contacto: string; grupo: string }> = [];
    const duplicados: string[] = [];
    const vistosNuevos = new Set<string>();

    for (const inv of invitados) {
      const email = String(inv.contacto || '').trim().toLowerCase();
      const nombre = String(inv.nombre || '').trim();
      const grupo = String(inv.grupo || '').trim().toUpperCase();

      if (!email || !email.includes('@') || !email.includes('.')) continue;
      if (!gruposValidos.has(grupo)) continue;
      if (emailsExistentes.has(email)) {
        duplicados.push(email);
        continue;
      }
      if (vistosNuevos.has(email)) continue;

      vistosNuevos.add(email);
      limpios.push({ nombre: nombre || 'Evaluador', contacto: email, grupo });
    }

    if (limpios.length === 0) {
      const msg =
        duplicados.length > 0
          ? `El correo ${duplicados.join(', ')} ya fue invitado anteriormente. Usa el botón «Reenviar correo» si no lo recibió.`
          : 'No hay correos válidos o nuevos para invitar.';
      return new Response(
        JSON.stringify({ error: msg }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const totalProyectado = activosExistentes.length + limpios.length;
    if (activosExistentes.length === 0 && totalProyectado < invMin) {
      return new Response(
        JSON.stringify({ error: `Debes invitar al menos ${invMin} personas para iniciar el 360.` }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (totalProyectado > invMax) {
      return new Response(
        JSON.stringify({ error: `El máximo permitido es de ${invMax} evaluadores.` }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const now = new Date();
    const fechaEnvio = proceso.fecha_envio || now.toISOString();
    const fechaCierre =
      proceso.fecha_cierre ||
      new Date(now.getTime() + ventanaDias * 24 * 60 * 60 * 1000).toISOString();

    await supabase
      .from('t360_proceso')
      .update({
        tipo: '360',
        estado: 'abierto',
        fecha_envio: fechaEnvio,
        fecha_cierre: fechaCierre,
        updated_at: now.toISOString(),
      })
      .eq('id', proceso.id);

    const fechaLimiteStr = formatFechaLimite(fechaCierre);
    let enviados = 0;
    const fallidos: string[] = [];

    for (const inv of limpios) {
      const rawToken = generateRandomToken();
      const tokenHash = await sha256Hex(rawToken);

      const { error: insErr } = await supabase.from('t360_invitacion').insert({
        proceso_id: proceso.id,
        grupo: inv.grupo,
        nombre: inv.nombre,
        contacto: inv.contacto,
        canal: 'email',
        token_hash: tokenHash,
        estado: 'invitado',
      });

      if (insErr) {
        console.error('Error insertando invitación:', insErr);
        fallidos.push(inv.contacto);
        continue;
      }

      const enlace = `${baseUrl}/test-360/evaluar/${rawToken}`;
      const enlaceBaja = `${baseUrl}/test-360/baja/${rawToken}`;

      const htmlContent = buildInvitationHtml({
        liderNombre,
        invitadoNombre: inv.nombre,
        grupo: inv.grupo,
        enlace,
        enlaceBaja,
        fechaLimite: fechaLimiteStr,
        minutos,
      });

      const sendRes = await sendViaBrevo({
        apiKey: BREVO_API_KEY,
        toEmail: inv.contacto,
        toName: inv.nombre,
        subject: `${liderNombre} pidió tu mirada en su Test 360 (${minutos} min)`,
        htmlContent,
      });

      if (sendRes.ok) {
        enviados++;
      } else {
        fallidos.push(inv.contacto);
      }
    }

    return new Response(
      JSON.stringify({
        ok: true,
        enviados,
        fallidos,
        duplicados,
        fecha_cierre: fechaCierre,
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (err) {
    console.error('Error en t360-send-invitations:', err);
    return new Response(
      JSON.stringify({ error: (err as Error).message || 'Error interno al enviar invitaciones' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
