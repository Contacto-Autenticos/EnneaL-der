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
  const saludo = invitadoNombre ? `Hola ${invitadoNombre},` : 'Hola,';
  const parrafoJefe =
    grupo === 'J'
      ? `<p style="background:#fefce8;border-left:4px solid #ddbe3d;padding:12px 14px;border-radius:6px;color:#713f12;">
           <strong>Nota importante:</strong> Como jefe de ${liderNombre}, tus respuestas se mostrarán como una serie aparte y ${liderNombre} sabrá que son tuyas.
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
        <strong>${liderNombre}</strong> participa en el Test 360 de competencias de liderazgo de Auténticos y te invitó porque valora tu criterio.
        El propósito es formativo: ayudarle a ver sus fortalezas y sus oportunidades.
        ${liderNombre} nos compartió tu nombre y tu correo solo para esta invitación.
      </p>

      <p>
        Tus respuestas son <strong>confidenciales</strong> y se presentan junto con las de otras personas.
        Te tomará unos <strong>${minutos} minutos</strong>. Responde por lo que has visto en los últimos tres meses.
      </p>

      ${parrafoJefe}

      <div style="text-align: center; margin: 28px 0;">
        <a href="${enlace}" style="display: inline-block; background: #002d44; color: #ffffff; text-decoration: none; font-weight: 700; padding: 14px 26px; border-radius: 10px; font-size: 15px;">
          Responder Test 360 de ${liderNombre}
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

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const { leader_token, origin_url, invitados } = await req.json();

    if (!leader_token || !Array.isArray(invitados) || invitados.length === 0) {
      return new Response(
        JSON.stringify({ error: 'Faltan datos requeridos (leader_token e invitados).' }),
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
        JSON.stringify({ error: 'Este proceso ya está cerrado y no admite nuevos invitados.' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // 2. Cargar parámetros desde BD
    const { data: paramRows } = await supabase
      .from('t360_parametro')
      .select('nombre, valor');
    const paramMap: Record<string, string> = {};
    for (const r of paramRows || []) paramMap[r.nombre] = r.valor;

    const invMin = Number(paramMap.INVITADOS_MIN || 6);
    const invMax = Number(paramMap.INVITADOS_MAX || 15);
    const ventanaDias = Number(paramMap.VENTANA_DIAS || 10);
    const minutos = Number(paramMap.MINUTOS_ESTIMADOS || 12);

    // 3. Validar conteo total y duplicados existentes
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
    const vistosNuevos = new Set<string>();

    for (const inv of invitados) {
      const email = String(inv.contacto || '').trim().toLowerCase();
      const nombre = String(inv.nombre || '').trim();
      const grupo = String(inv.grupo || '').trim().toUpperCase();

      if (!email || !email.includes('@') || !email.includes('.')) continue;
      if (!gruposValidos.has(grupo)) continue;
      if (emailsExistentes.has(email) || vistosNuevos.has(email)) continue;

      vistosNuevos.add(email);
      limpios.push({ nombre: nombre || 'Evaluador', contacto: email, grupo });
    }

    if (limpios.length === 0) {
      return new Response(
        JSON.stringify({ error: 'No hay correos válidos o nuevos para invitar.' }),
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

    // 4. Obtener nombre del líder
    const { data: lider } = await supabase
      .from('t360_lider')
      .select('nombre')
      .eq('id', proceso.lider_id)
      .single();
    const liderNombre = lider?.nombre || 'tu colega';

    // 5. Abrir ventana de 10 días si aún no estaba abierta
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

    const baseUrl = String(origin_url || 'https://enesencia.autenticos.co').replace(/\/+$/, '');
    const fechaLimiteStr = formatFechaLimite(fechaCierre);

    let enviados = 0;
    const fallidos: string[] = [];

    // 6. Crear invitaciones con token hasheado y enviar por Brevo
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

      const brevoRes = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
          'api-key': BREVO_API_KEY,
        },
        body: JSON.stringify({
          sender: { name: 'Auténticos · Test 360', email: 'hola@autenticos.co' },
          to: [{ email: inv.contacto, name: inv.nombre }],
          subject: `Tu mirada para el desarrollo de liderazgo de ${liderNombre} (${minutos} min)`,
          htmlContent,
        }),
      });

      if (brevoRes.ok) {
        enviados++;
      } else {
        const errBody = await brevoRes.text();
        console.error('Brevo error:', brevoRes.status, errBody);
        fallidos.push(inv.contacto);
      }
    }

    return new Response(
      JSON.stringify({
        ok: true,
        enviados,
        fallidos,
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
