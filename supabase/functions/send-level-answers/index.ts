import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.33.1';
import OpenAI from 'https://esm.sh/openai@4.14.0';
import { marked } from 'https://esm.sh/marked@11.1.0'; // Para convertir markdown a HTML en el correo del asesor

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const escapeHtml = (unsafe: string) => {
  if (typeof unsafe !== 'string') return '';
  return unsafe
       .replace(/&/g, "&amp;")
       .replace(/</g, "&lt;")
       .replace(/>/g, "&gt;")
       .replace(/"/g, "&quot;")
       .replace(/'/g, "&#039;")
       .replace(/\n/g, "<br/>");
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const { email, full_name, level_name, answers, celular } = await req.json();
    
    if (answers && Array.isArray(answers)) {
      answers.push({ question: '_timestamp', answer: new Date().toISOString() });
    }

    const BREVO_API_KEY = Deno.env.get('BREVO_API_KEY');
    if (!BREVO_API_KEY) throw new Error('BREVO_API_KEY no está configurada');

    // Inicializar Supabase Client
    const supabaseUrl = Deno.env.get('SUPABASE_URL') || '';
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
    const supabase = createClient(supabaseUrl, supabaseKey);

    // 1. Guardar o actualizar la información del nivel en la BD
    let updateData: any = { nombre: full_name };
    if (celular) updateData.celular = celular;
    if (level_name.includes("Nivel 1")) updateData.nivel1 = answers;
    if (level_name.includes("Nivel 2")) updateData.nivel2 = answers;
    if (level_name.includes("Nivel 3")) updateData.nivel3 = answers;

    const { data: userData, error: dbError } = await supabase
      .from('evaluaciones_finanzas')
      .upsert({ email, ...updateData }, { onConflict: 'email' })
      .select()
      .single();

    if (dbError) throw new Error("Error en BD: " + dbError.message);

    // 2. Enviar el correo al usuario (igual que antes)
    const senderEmail = 'hola@autenticos.co'; 
    const senderName = 'Auténticos';
    const teamEmails = [
      { email: 'felipebeltranh@gmail.com', name: 'Felipe Beltrán' },
      { email: 'contacto@autenticos.co', name: 'Contacto Auténticos' }
    ];

    let questionsHtml = '';
    if (answers && Array.isArray(answers)) {
      const displayAnswers = answers.filter(item => item.question !== '_timestamp');
      displayAnswers.forEach((item) => {
        let answerText = item.answer;
        if (Array.isArray(answerText)) answerText = answerText.join(', ');
        questionsHtml += `
          <h3 style="color: #002d44; margin-top: 25px;">${escapeHtml(item.question)}</h3>
          <p style="background-color: #f8f9fa; padding: 15px; border-left: 4px solid #ddbe3d; margin-top: 5px;">
            ${escapeHtml(String(answerText))}
          </p>
        `;
      });
    }

    const emailHtml = `
      <div style="font-family: Arial, sans-serif; color: #333; line-height: 1.6; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #002d44; border-bottom: 2px solid #ddbe3d; padding-bottom: 10px;">Respuestas ${escapeHtml(level_name)}: ${escapeHtml(full_name)}</h2>
        <p>¡Hola! Aquí tienes una copia de las respuestas que enviaste como parte del <strong>${escapeHtml(level_name)}</strong>.</p>
        ${questionsHtml}
        <p style="margin-top: 30px;">Nos vemos pronto.</p>
        <br/>
        <p>Un abrazo,<br/><strong>El equipo de Auténticos</strong></p>
      </div>
    `;

      const shortLevelName = level_name.split('.')[0];

      await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: { 'accept': 'application/json', 'api-key': BREVO_API_KEY, 'content-type': 'application/json' },
        body: JSON.stringify({
          sender: { name: senderName, email: senderEmail },
          to: [{ email: email, name: full_name || 'Participante' }],
          bcc: teamEmails,
          subject: `Respuestas diagnostico financiero - ${shortLevelName}.`,
          htmlContent: emailHtml,
        }),
      });

    // 3. Generar el Informe de IA si se completó el Nivel 3 y tenemos datos de Nivel 1 y 2
    let aiReportGenerated = false;
    
    if (level_name.includes("Nivel 3") && userData.nivel1 && userData.nivel2) {
      const OPENAI_API_KEY = Deno.env.get('OPENAI_API_KEY');
      if (OPENAI_API_KEY) {
        const openai = new OpenAI({ apiKey: OPENAI_API_KEY });
        
        const prompt = `
Eres un consultor financiero experto de "Auténticos". Analiza la siguiente información de un cliente extraída de 3 niveles de evaluación y genera una LECTURA INTEGRADA PARA EL ASESOR.

Estructura obligatoria del informe (usa Markdown):
# Lectura Integrada para el Asesor: ${full_name}

## 1. Situación
(Resume: Ingreso total, Gastos, Deudas, Ahorro, Excedente o déficit, Activos, Patrimonio, Liquidez)

## 2. Estabilidad
(Resume: Estabilidad de ingresos, Diversificación, Dependencia de una sola fuente, Gastos fijos, Compromisos contractuales)

## 3. Solvencia
(Resume: Deuda total, Carga mensual, Mora, Costos financieros, Garantías comprometidas)

## 4. Resiliencia
(Resume: Fondo de emergencia, Liquidez, Seguros, Capacidad de reducir gastos, Fuentes alternativas de ingresos)

## 5. Construcción de patrimonio
(Resume: Tasa de ahorro, Inversión, Calidad de activos, Rentabilidad, Diversificación, Preparación para largo plazo)

## 6. Comportamiento
(Analiza: Organización, Impulsividad, Evitación, Uso de deuda, Consistencia del ahorro, Decisiones aplazadas)

## 7. Dinámica familiar
(Analiza: Acuerdos, Transparencia, Roles, Conflictos, Objetivos compartidos)

## 8. Visibilidad financiera
Clasificar en una sola de las siguientes: ALTA, MEDIA o BAJA. Justifica brevemente.

## CLASIFICACIÓN FINAL DE HALLAZGOS
Lista viñetas claras para cada categoría.
- **URGENTE** (¿Qué necesitamos detener o resolver primero? Ej. Déficit recurrente, Mora)
- **IMPORTANTE** (¿Qué necesitamos organizar? Ej. Fondo de emergencia, Control de gastos)
- **OPORTUNIDAD** (¿Qué podríamos utilizar mejor? Ej. Excedentes, Activos improductivos)
- **FORTALEZA** (¿Qué debemos conservar? Ej. Ahorro sistemático, Buena comunicación)

Datos del cliente:
NIVEL 1 (Punto de partida):
${JSON.stringify(userData.nivel1)}

NIVEL 2 (Mapa financiero):
${JSON.stringify(userData.nivel2)}

NIVEL 3 (Diagnóstico profundo):
${JSON.stringify(userData.nivel3)}
`;

        const completion = await openai.chat.completions.create({
          model: "gpt-4o",
          messages: [{ role: "user", content: prompt }],
        });

        const aiReport = completion.choices[0].message.content || "";

        // Guardar informe en la base de datos
        await supabase
          .from('evaluaciones_finanzas')
          .update({ informe_asesor: aiReport })
          .eq('email', email);
          
        aiReportGenerated = true;

        // Convertir Markdown a HTML
        const reportHtml = marked.parse(aiReport);

        const advisorEmailHtml = `
          <div style="font-family: Arial, sans-serif; color: #333; line-height: 1.6; max-width: 800px; margin: 0 auto; padding: 20px;">
            <h2 style="color: #002d44; border-bottom: 2px solid #ddbe3d; padding-bottom: 10px;">Nuevo Informe de Inteligencia Artificial</h2>
            <p>Se ha completado la evaluación de <strong>${full_name}</strong> (${email}). A continuación, el análisis estructurado generado por IA:</p>
            <div style="background-color: #f8f9fa; padding: 25px; border-left: 4px solid #002d44; margin-top: 20px; border-radius: 4px;">
              ${reportHtml}
            </div>
            <p style="margin-top: 30px; font-size: 12px; color: #666;">Este informe fue generado automáticamente combinando las respuestas de los 3 niveles del formulario.</p>
          </div>
        `;

        // Enviar informe al asesor
        await fetch('https://api.brevo.com/v3/smtp/email', {
          method: 'POST',
          headers: { 'accept': 'application/json', 'api-key': BREVO_API_KEY, 'content-type': 'application/json' },
          body: JSON.stringify({
            sender: { name: senderName, email: senderEmail },
            to: teamEmails, // Enviar solo al equipo asesor
            subject: `🚨 INFORME ASESOR - LECTURA INTEGRADA: ${full_name}`,
            htmlContent: advisorEmailHtml,
          }),
        });
      } else {
        console.warn("OPENAI_API_KEY no configurada. No se pudo generar el informe.");
      }
    }

    return new Response(JSON.stringify({ success: true, aiReportGenerated }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    });
  } catch (error: any) {
    console.error("Error en send-level-answers:", error);
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 400,
    });
  }
});
