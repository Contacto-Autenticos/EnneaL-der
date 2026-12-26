import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const ALLOWED_ORIGINS = new Set([
  "https://enesencia.autenticos.co",
  "https://academia.autenticos.co",
  "https://www.autenticos.co",
  "http://localhost:5174",
]);

function getCorsHeaders(req: Request) {
  const origin = req.headers.get("origin") || "";
  return {
    "Access-Control-Allow-Origin": ALLOWED_ORIGINS.has(origin)
      ? origin
      : "https://enesencia.autenticos.co",
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Vary": "Origin",
  };
}

serve(async (req) => {
  const corsHeaders = getCorsHeaders(req);
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    // 1. Verificar sesión autenticada y autorización de facilitador/admin
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: "Autenticación requerida." }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 401 }
      );
    }

    const supabaseUser = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_ANON_KEY") ?? "",
      { global: { headers: { Authorization: authHeader } } }
    );

    const { data: isAuthorized, error: authErr } = await supabaseUser.rpc("t360_es_facilitador");
    if (authErr || isAuthorized !== true) {
      return new Response(
        JSON.stringify({ error: "Acceso restringido a facilitadores y administradores autorizados." }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 403 }
      );
    }

    const { topic, pptxText } = await req.json();
    const cleanTopic = String(topic || "").trim().slice(0, 300);
    const cleanPptx = pptxText ? String(pptxText).trim().slice(0, 12000) : "";

    if (!cleanTopic) {
      throw new Error("El tema (topic) es requerido");
    }

    const openAiKey = Deno.env.get("OPENAI_API_KEY");
    if (!openAiKey) {
      throw new Error("Configuración faltante en servidor");
    }

    const systemPrompt = `Eres un experto creador de presentaciones de alto impacto para la marca Auténticos.
    Tu objetivo es estructurar una presentación en base al tema dado.
    Debes responder ÚNICAMENTE con un objeto JSON válido con la siguiente estructura:
    {
      "slides": [
        {
          "id": "uuid-v4-generado",
          "type": "cover" | "split_image" | "timeline" | "icon_grid",
          "content": {
            // para 'cover': title, subtitle
            // para 'split_image': title, text
            // para 'timeline': title, steps (array de objetos con 'label' y 'description')
            // para 'icon_grid': title, items (array de objetos con 'title' y 'text')
          }
        }
      ]
    }
    
    Reglas:
    1. La primera slide SIEMPRE debe ser tipo 'cover'.
    2. Crea entre 5 y 8 diapositivas en total.
    3. Los textos deben ser concisos, inspiradores y profesionales.
    4. NO incluyas markdown (como \`\`\`json), solo el JSON crudo.
    `;

    let userPrompt = `Crea una presentación sobre: ${cleanTopic}`;
    if (cleanPptx) {
      userPrompt = `Aquí tienes el texto crudo de una presentación antigua (sobre ${cleanTopic}):\n\n${cleanPptx}\n\nPor favor, extrae las ideas más valiosas, resúmelas si es necesario, y reestructúralas estrictamente usando el formato JSON requerido. No pierdas la esencia del mensaje original.`;
    }

    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${openAiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
        temperature: 0.7,
        max_tokens: 2200,
        response_format: { type: "json_object" },
      }),
    });

    const data = await response.json();
    if (data.error) {
      console.error("OpenAI API error:", data.error);
      throw new Error("No fue posible generar la presentación en este momento.");
    }

    const presentationJson = JSON.parse(data.choices[0].message.content);

    return new Response(
      JSON.stringify({ success: true, presentation: presentationJson }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Error en generate-presentation:", error);
    return new Response(
      JSON.stringify({ error: (error as Error).message || "Error interno" }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 400 }
    );
  }
});
