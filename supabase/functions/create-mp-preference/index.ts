import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const MP_ACCESS_TOKEN = Deno.env.get("MP_ACCESS_TOKEN");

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

function resolveSafeBackUrl(rawBackUrl: unknown, fallback: string): string {
  if (typeof rawBackUrl !== "string" || !rawBackUrl.trim()) return fallback;
  try {
    const parsed = new URL(rawBackUrl.trim());
    if (ALLOWED_ORIGINS.has(parsed.origin)) {
      return `${parsed.origin}${parsed.pathname}`;
    }
  } catch {
    // ignore invalid URL
  }
  return fallback;
}

serve(async (req) => {
  const corsHeaders = getCorsHeaders(req);
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const { title, unit_price, user_email, reference, back_url_custom } = await req.json();

    const parsedPrice = Math.round(Number(unit_price));
    if (!Number.isFinite(parsedPrice) || parsedPrice < 15000 || parsedPrice > 50000000) {
      return new Response(
        JSON.stringify({ error: "Monto de pago fuera del rango permitido." }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 400 }
      );
    }

    const cleanTitle = String(title || "Producto Auténticos").trim().slice(0, 120);
    const cleanRef = String(reference || `ref-${Date.now()}`).trim().slice(0, 120);
    const cleanEmail = String(user_email || "").trim().toLowerCase();
    if (!cleanEmail.includes("@")) {
      return new Response(
        JSON.stringify({ error: "Correo electrónico inválido." }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 400 }
      );
    }

    const reqOrigin = req.headers.get("origin") || "";
    const safeOrigin = ALLOWED_ORIGINS.has(reqOrigin)
      ? reqOrigin
      : "https://enesencia.autenticos.co";
    const defaultBackUrl = `${safeOrigin}/dominios-payment-status`;
    const finalBackUrl = resolveSafeBackUrl(back_url_custom, defaultBackUrl);

    const response = await fetch("https://api.mercadopago.com/checkout/preferences", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${MP_ACCESS_TOKEN}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        items: [
          {
            id: cleanRef,
            title: cleanTitle,
            unit_price: parsedPrice,
            quantity: 1,
            currency_id: "COP",
          },
        ],
        external_reference: cleanRef,
        notification_url: "https://hwrlijzctnzbrkmurvjf.supabase.co/functions/v1/mercadopago-webhook",
        back_urls: {
          success: `${finalBackUrl}?status=approved`,
          failure: `${finalBackUrl}?status=failure`,
          pending: `${finalBackUrl}?status=pending`,
        },
        auto_return: "approved",
        payer: {
          email: cleanEmail,
        },
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      console.error("Error de Mercado Pago:", data);
      return new Response(
        JSON.stringify({ error: "No fue posible crear la preferencia de pago." }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 502 }
      );
    }

    return new Response(
      JSON.stringify({ id: data.id, init_point: data.init_point }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 200 }
    );
  } catch (error) {
    console.error("Error en create-mp-preference:", error);
    return new Response(
      JSON.stringify({ error: "Error procesando la solicitud de pago." }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 400 }
    );
  }
});
