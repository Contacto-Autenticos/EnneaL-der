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
  return new Date(isoDate).toLocaleDateString('es-CO', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'America/Bogota',
  });
}

function buildInvitationHtml({
  liderNombre,
  invitadoNombre,
  grupo,
  enlace,
  enlaceBaja,
  fechaLimite,
  minutos,
}: {
  liderNombre: string;
  invitadoNombre: string;
  grupo: string;
  enlace: string;
  enlaceBaja: string;
  fechaLimite: string;
  minutos: number;
}): string {
  const safeLider = escapeHtml(liderNombre);
  const safeInvitado = escapeHtml(invitadoNombre);
  const saludo = safeInvitado ? `Hola ${safeInvitado},` : 'Hola,';
  const parrafoJefe =
    grupo === 'J'
      ? `<p style="background:#fefce8;border-left:4px solid #ddbe3d;padding:12px 14px;border-radius:6px;color:#713f12;">
           <strong>Nota importante:</strong> Como jefe de ${safeLider}, tus respuestas se mostrarán como una serie aparte y ${safeLider} sabrá que son tuyas.
         </p>`
      : '';

  return `
    <div style="font-family: 'Inter', Arial, sans-serif; color: #1e293b; line-height: 1.6; max-width: 600px; margin: 0 auto; padding: 24px; background: #ffffff;">
      <div style="border-bottom: 3px solid #ddbe3d; padding-bottom: 14px; margin-bottom: 20px;">
        <h2 style="color: #002d44; margin: 0; font-size: 20px;">Test 360 de Competencias de Liderazgo</h2>
        <p style="color: #64748b; margin: 4px 0 0; font-size: 13px;">Auténticos · Desarrollo de Liderazgo</p>
      </div>

      <p>${saludo}</p>

      <p>
        <strong>${safeLider}</strong> participa en el Test 360 de competencias de liderazgo de Auténticos y te invitó porque valora tu criterio.
        El propósito es formativo: ayudarle a ver sus fortalezas y sus oportunidades.
        ${safeLider} nos compartió tu nombre y tu correo solo para esta invitación.
      </p>

      <p>
        Tus respuestas son <strong>confidenciales</strong> y se presentan junto con las de otras personas.
        Te tomará unos <strong>${minutos} minutos</strong>. Responde por lo que has visto en los últimos tres meses.
      </p>

      ${parrafoJefe}

      <div style="text-align: center; margin: 28px 0;">
        <a href="${enlace}" style="display: inline-block; background: #002d44; color: #ffffff; text-decoration: none; font-weight: 700; padding: 14px 26px; border-radius: 10px; font-size: 15px;">
          Responder Test 360 de ${safeLider}
        </a>
      </div>

      <p style="font-size: 13px; color: #475569;">
        <strong>Enlace personal (no lo reenvíes):</strong><br/>
        <a href="${enlace}" style="color: #002d44; word-break: break-all;">${enlace}</a><br/><br/>
        <strong>Fecha límite:</strong> ${fechaLimite}
      </p>

      <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 24px 0;" />

      <p style="font-size: 12px; color: #64748b;">
        Auténticos (DO IT COLOMBIA SAS, NIT 901160468-7).<br/>
        Para no recibir más mensajes: <a href="${enlaceBaja}" style="color: #475569;">No quiero recibir más mensajes</a>.
      </p>
      <p style="font-size: 13px; color: #334155;">Gracias por tu tiempo y tu honestidad.</p>
    </div>
  `;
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
        invitadoNombre: invExistente.nombre || 'Evaluador',
        grupo: invExistente.grupo,
        enlace,
        enlaceBaja,
        fechaLimite: fechaLimiteStr,
        minutos,
      });

      const sendRes = await sendViaBrevo({
        apiKey: BREVO_API_KEY,
        toEmail: targetEmail,
        toName: invExistente.nombre || 'Evaluador',
        subject: `Recordatorio · Tu mirada para el liderazgo de ${liderNombre} (${minutos} min)`,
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
        subject: `Tu mirada para el desarrollo de liderazgo de ${liderNombre} (${minutos} min)`,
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
