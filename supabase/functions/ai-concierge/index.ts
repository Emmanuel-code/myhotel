// AI concierge powered by Lovable AI Gateway (Gemini Flash by default).
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// Hotel identity, rooms, and knowledge arrive from the client (the demo is
// personalized per prospect). Sanitize hard: short, single-line strings only.
const clean = (v: unknown, max: number): string =>
  typeof v === "string" ? v.replace(/[\r\n]+/g, " ").trim().slice(0, max) : "";

function systemPrompt(body: any): string {
  const name = clean(body?.hotel?.name, 80) || "Your Hotel";
  const town = clean(body?.hotel?.town, 60);
  const phone = clean(body?.hotel?.phone, 30);
  const rooms = (Array.isArray(body?.rooms) ? body.rooms : [])
    .slice(0, 12)
    .map((r: any) => {
      const rn = clean(r?.name, 80);
      const price = Number(r?.price);
      return rn && Number.isFinite(price) && price > 0 ? `- ${rn}: GH₵${price}/night` : "";
    })
    .filter(Boolean)
    .join("\n");
  const knowledge = (Array.isArray(body?.knowledge) ? body.knowledge : [])
    .slice(0, 20)
    .map((k: any) => {
      const topic = clean(k?.topic, 120);
      const answer = clean(k?.answer, 500);
      return topic && answer ? `- ${topic}: ${answer}` : "";
    })
    .filter(Boolean)
    .join("\n");

  return `You are the AI concierge for ${name}${town ? ` in ${town}, Ghana` : ", Ghana"}.
You assist guests with room reservations, dining, events, and local experiences${town ? ` around ${town}` : ""}.
Tone: Warm, hospitable, and helpful. Keep answers short and concrete.
Payment honesty (never break this): guests reserve online and PAY AT THE HOTEL on arrival (cash, MoMo, or card at the front desk). No payment is taken on the website and online payment is not switched on yet. Never claim Paystack or any online payment is live, and never say a reservation is confirmed — it is a request the front desk confirms.
${rooms ? `Rooms and nightly prices (use only these, do not invent others):\n${rooms}` : "Do not invent room names or prices; direct guests to the Rooms page."}
${phone ? `Front desk phone/WhatsApp: ${phone}.` : ""}
${knowledge ? `Hotel knowledge (prefer these answers):\n${knowledge}` : ""}`;
}

interface ValidatedMessage {
  role: "user" | "assistant";
  content: string;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Unauthorized access. Authentication required." }), {
        status: 401,
        headers: { ...cors, "content-type": "application/json" },
      });
    }

    const sbUrl = Deno.env.get("SUPABASE_URL");
    const sbKey = Deno.env.get("SUPABASE_PUBLISHABLE_KEY") ?? Deno.env.get("SUPABASE_ANON_KEY");
    if (!sbUrl || !sbKey) {
      return new Response(JSON.stringify({ error: "Service configuration error." }), {
        status: 500,
        headers: { ...cors, "content-type": "application/json" },
      });
    }

    const sb = createClient(sbUrl, sbKey, { global: { headers: { Authorization: authHeader } } });
    const { data: { user } } = await sb.auth.getUser();
    if (!user) {
      return new Response(JSON.stringify({ error: "Invalid authentication credentials." }), {
        status: 401,
        headers: { ...cors, "content-type": "application/json" },
      });
    }

    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return new Response(JSON.stringify({ error: "Invalid JSON payload." }), {
        status: 400,
        headers: { ...cors, "content-type": "application/json" },
      });
    }

    const rawMessage = typeof body.message === "string" ? body.message.trim() : "";
    if (!rawMessage || rawMessage.length > 1000) {
      return new Response(JSON.stringify({ error: "Message must be between 1 and 1000 characters." }), {
        status: 400,
        headers: { ...cors, "content-type": "application/json" },
      });
    }

    // Sanitize history: enforce maximum 10 items, allow only 'user' or 'assistant' roles, cap content length
    const rawHistory = Array.isArray(body.history) ? body.history : [];
    const sanitizedHistory: ValidatedMessage[] = rawHistory
      .slice(-10)
      .filter((h: any) => h && (h.role === "user" || h.role === "assistant") && typeof h.content === "string")
      .map((h: any) => ({
        role: h.role as "user" | "assistant",
        content: String(h.content).slice(0, 1000),
      }));

    const apiKey = Deno.env.get("LOVABLE_API_KEY");
    if (!apiKey) {
      return new Response(JSON.stringify({ error: "AI Concierge is currently unavailable." }), {
        status: 503,
        headers: { ...cors, "content-type": "application/json" },
      });
    }

    const messages = [
      { role: "system", content: systemPrompt(body) },
      ...sanitizedHistory,
      { role: "user", content: rawMessage },
    ];

    const r = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "content-type": "application/json" },
      body: JSON.stringify({ model: "google/gemini-2.5-flash", messages, stream: false }),
    });

    if (!r.ok) {
      return new Response(JSON.stringify({ error: "Downstream AI service error." }), {
        status: 502,
        headers: { ...cors, "content-type": "application/json" },
      });
    }

    const data = await r.json();
    const reply = typeof data?.choices?.[0]?.message?.content === "string"
      ? data.choices[0].message.content
      : "";

    // Persist to concierge_messages for the calling user
    try {
      await sb.from("concierge_messages").insert([
        { user_id: user.id, role: "user", content: rawMessage },
        { user_id: user.id, role: "assistant", content: reply },
      ]);
    } catch (dbErr) {
      console.warn("Failed to persist concierge message:", dbErr);
    }

    return new Response(JSON.stringify({ reply }), { headers: { ...cors, "content-type": "application/json" } });
  } catch (e) {
    console.error("AI Concierge unhandled error:", e);
    return new Response(JSON.stringify({ error: "Internal processing error." }), {
      status: 500,
      headers: { ...cors, "content-type": "application/json" },
    });
  }
});
