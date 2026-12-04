export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api/chat" && request.method === "POST") {
      try {
        if (!env.AI_API_KEY) {
          return Response.json({ error: "API key belum dipasang di Cloudflare Worker Secret." }, { status: 503 });
        }

        const body = await request.json();
        const messages = Array.isArray(body.messages) ? body.messages : [];
        if (!messages.length) {
          return Response.json({ error: "Pesan belum tersedia." }, { status: 400 });
        }

        // Provider endpoint is configured by the site owner, not supplied by visitors.
        const baseUrl = (env.AI_BASE_URL || "https://api.openai.com/v1").replace(/\/+$/, "");
        const model = env.AI_MODEL || "gpt-4o-mini";

        const upstream = await fetch(baseUrl + "/chat/completions", {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${env.AI_API_KEY}`,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({ model, messages, temperature: 0.7 })
        });

        const result = await upstream.json().catch(() => ({}));
        if (!upstream.ok) {
          return Response.json(
            { error: result.error?.message || `Provider mengembalikan HTTP ${upstream.status}` },
            { status: upstream.status }
          );
        }

        return Response.json({
          reply: result.choices?.[0]?.message?.content ?? "AI tidak mengirimkan jawaban.",
          usage: result.usage || null
        });
      } catch (error) {
        return Response.json({ error: error.message || "Terjadi kesalahan." }, { status: 500 });
      }
    }

    return env.ASSETS.fetch(request);
  }
};
