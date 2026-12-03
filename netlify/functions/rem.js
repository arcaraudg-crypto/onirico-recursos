// Limitación defensiva por instancia caliente. Para producción de alto tráfico,
 // complementar con rate limiting persistente en Edge/WAF.
const requestWindow = new Map();
const WINDOW_MS = 10 * 60 * 1000;
const MAX_REQUESTS = 30;

const json = (statusCode, payload) => ({
  statusCode,
  headers: {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff"
  },
  body: JSON.stringify(payload)
});

exports.handler = async (event) => {
  if (event.httpMethod === "OPTIONS") {
    return { statusCode: 204, headers: { "Allow": "POST, OPTIONS" }, body: "" };
  }
  if (event.httpMethod !== "POST") return json(405, { error: "Método no permitido." });

  const origin = event.headers?.origin || event.headers?.Origin;
  const host = event.headers?.host || event.headers?.Host;
  if (origin && host) {
    try { if (new URL(origin).host !== host) return json(403, { error: "Origen no permitido." }); }
    catch { return json(403, { error: "Origen no válido." }); }
  }
  const clientIp = event.headers?.["x-nf-client-connection-ip"] || event.headers?.["client-ip"] || "unknown";
  const now = Date.now();
  const recent = (requestWindow.get(clientIp) || []).filter(time => now - time < WINDOW_MS);
  if (recent.length >= MAX_REQUESTS) return json(429, { error: "Límite temporal alcanzado. Intenta más tarde." });
  recent.push(now);
  requestWindow.set(clientIp, recent);
  if (requestWindow.size > 1000) {
    for (const [ip, times] of requestWindow) if (!times.some(time => now - time < WINDOW_MS)) requestWindow.delete(ip);
  }

  let input;
  try { input = JSON.parse(event.body || "{}"); }
  catch { return json(400, { error: "Solicitud JSON inválida." }); }

  const provider = input.provider === "openrouter" ? "openrouter" : "gemini";
  const userMessage = typeof input.userMessage === "string" ? input.userMessage.trim() : "";
  const systemText = typeof input.systemText === "string" ? input.systemText.slice(0, 6000) : "";
  const history = Array.isArray(input.history) ? input.history.slice(-8) : [];
  if (!userMessage || userMessage.length > 5000) return json(400, { error: "El mensaje está vacío o excede el límite." });
  if (history.some(m => !m || !["user", "assistant"].includes(m.role) || typeof m.text !== "string" || m.text.length > 5000)) {
    return json(400, { error: "Historial inválido." });
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 25000);
  try {
    if (provider === "openrouter") {
      const key = process.env.OPENROUTER_API_KEY;
      if (!key) return json(503, { error: "El servidor no tiene configurada OPENROUTER_API_KEY." });
      const model = typeof input.model === "string" && /^[\w./:-]{1,120}$/.test(input.model) ? input.model : "openrouter/free";
      const messages = [
        { role: "system", content: systemText },
        ...history.map(m => ({ role: m.role, content: m.text })),
        { role: "user", content: userMessage }
      ];
      const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
        method: "POST",
        signal: controller.signal,
        headers: { "Content-Type": "application/json", "Authorization": `Bearer ${key}`, "X-Title": "ONÍRICO · Rem" },
        body: JSON.stringify({ model, messages, temperature: 0.7, max_tokens: 420 })
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) return json(response.status >= 500 ? 502 : response.status, { error: data?.error?.message || `OpenRouter HTTP ${response.status}` });
      const reply = data?.choices?.[0]?.message?.content;
      if (typeof reply !== "string" || !reply.trim()) return json(502, { error: "OpenRouter no devolvió texto." });
      return json(200, { reply: reply.trim(), provider });
    }

    const key = process.env.GEMINI_API_KEY;
    if (!key) return json(503, { error: "El servidor no tiene configurada GEMINI_API_KEY." });
    const contents = [
      ...history.map(m => ({ role: m.role === "assistant" ? "model" : "user", parts: [{ text: m.text }] })),
      { role: "user", parts: [{ text: userMessage }] }
    ];
    const response = await fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent", {
      method: "POST",
      signal: controller.signal,
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemText }] },
        contents,
        generationConfig: { temperature: 0.7, maxOutputTokens: 420 }
      })
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) return json(response.status >= 500 ? 502 : response.status, { error: data?.error?.message || `Gemini HTTP ${response.status}` });
    const reply = data?.candidates?.[0]?.content?.parts?.map(p => p.text || "").join("\n");
    if (!reply || !reply.trim()) return json(502, { error: "Gemini no devolvió texto." });
    return json(200, { reply: reply.trim(), provider });
  } catch (error) {
    const message = error.name === "AbortError" ? "La solicitud excedió el tiempo límite." : "No fue posible conectar con el proveedor de IA.";
    return json(502, { error: message });
  } finally {
    clearTimeout(timeout);
  }
};
