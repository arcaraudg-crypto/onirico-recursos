// ONÍRICO · Proxy seguro de generación de imágenes.
// Configura OPENAI_API_KEY en las variables de entorno de Netlify.
const requestWindow = new Map();
const WINDOW_MS = 10 * 60 * 1000;
const MAX_REQUESTS = 8;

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
  if (event.httpMethod === "OPTIONS") return { statusCode: 204, headers: { "Allow": "POST, OPTIONS" }, body: "" };
  if (event.httpMethod !== "POST") return json(405, { error: "Método no permitido." });

  const origin = event.headers?.origin || event.headers?.Origin;
  const host = event.headers?.host || event.headers?.Host;
  if (origin && host) {
    try { if (new URL(origin).host !== host) return json(403, { error: "Origen no permitido." }); }
    catch { return json(403, { error: "Origen no válido." }); }
  }

  const ip = event.headers?.["x-nf-client-connection-ip"] || event.headers?.["client-ip"] || "unknown";
  const now = Date.now();
  const recent = (requestWindow.get(ip) || []).filter(t => now - t < WINDOW_MS);
  if (recent.length >= MAX_REQUESTS) return json(429, { error: "Límite temporal de generación alcanzado. Intenta más tarde." });
  recent.push(now);
  requestWindow.set(ip, recent);
  if (requestWindow.size > 1000) for (const [key, times] of requestWindow) if (!times.some(t => now - t < WINDOW_MS)) requestWindow.delete(key);

  let input;
  try { input = JSON.parse(event.body || "{}"); } catch { return json(400, { error: "Solicitud JSON inválida." }); }
  const prompt = typeof input.prompt === "string" ? input.prompt.trim() : "";
  if (!prompt || prompt.length > 3000) return json(400, { error: "El prompt está vacío o excede 3000 caracteres." });

  const key = process.env.OPENAI_API_KEY;
  if (!key) return json(503, { error: "El servidor no tiene configurada OPENAI_API_KEY." });

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 90000);
  try {
    const response = await fetch("https://api.openai.com/v1/images/generations", {
      method: "POST",
      signal: controller.signal,
      headers: { "Content-Type": "application/json", "Authorization": `Bearer ${key}` },
      body: JSON.stringify({ model: "gpt-image-1", prompt, size: "1024x1024", n: 1 })
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) return json(response.status >= 500 ? 502 : response.status, { error: payload?.error?.message || `OpenAI HTTP ${response.status}` });
    const image = payload?.data?.[0]?.b64_json;
    if (!image) return json(502, { error: "El proveedor no devolvió una imagen codificada." });
    return json(200, { image: `data:image/png;base64,${image}`, provider: "openai" });
  } catch (error) {
    return json(502, { error: error.name === "AbortError" ? "La generación excedió el tiempo límite." : "No fue posible conectar con el proveedor de imágenes." });
  } finally {
    clearTimeout(timeout);
  }
};
