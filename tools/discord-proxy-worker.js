/**
 * Prime Forge — Discord relay (Cloudflare Worker)
 *
 * Why: a webhook URL placed in client-side JS is public. This worker keeps the real
 * webhooks in secrets and exposes only  POST <worker-url>/?c=<channel>.
 *
 * Deploy (Cloudflare dashboard → Workers → Create → paste this file), then add:
 *   Secrets   WEBHOOK_SUPPORT, WEBHOOK_SUBSCRIBE, WEBHOOK_ANNOUNCEMENTS, WEBHOOK_APPLICATIONS
 *             STAFF_KEY            (required for the "announcements" channel; sent as X-Staff-Key)
 *   Variable  ALLOWED_ORIGINS      e.g. "https://nemmartv.github.io"   (comma-separated, no path)
 * Then in js/discord-config.js set  proxyUrl: "https://<name>.<you>.workers.dev"
 * and blank the *Webhook fields. Rotate any webhook that was ever committed publicly.
 *
 * The site sends multipart/form-data (payload_json + files[n]) — this worker forwards it as-is
 * after stripping mentions (except on "announcements", which is staff-key protected).
 */
const CHANNELS = {
  support: "WEBHOOK_SUPPORT",
  subscribe: "WEBHOOK_SUBSCRIBE",
  announcements: "WEBHOOK_ANNOUNCEMENTS",
  applications: "WEBHOOK_APPLICATIONS",
};
const MAX_BYTES = 9 * 1024 * 1024; // Discord's own limit is ~8–10 MB per request

function cors(origin) {
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, X-Staff-Key",
    "Access-Control-Max-Age": "86400",
    Vary: "Origin",
  };
}

function json(status, obj, headers) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { "Content-Type": "application/json", ...(headers || {}) },
  });
}

// constant-time-ish string compare
function same(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

export default {
  async fetch(request, env) {
    const allowed = String(env.ALLOWED_ORIGINS || "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const origin = request.headers.get("Origin") || "";
    const originOk = allowed.includes(origin);
    const h = originOk ? cors(origin) : {};

    if (request.method === "OPTIONS") {
      return new Response(null, { status: originOk ? 204 : 403, headers: h });
    }
    if (request.method !== "POST") return json(405, { error: "method" }, h);
    if (!originOk) return json(403, { error: "origin" }, h);

    const channel = new URL(request.url).searchParams.get("c") || "";
    const secretName = CHANNELS[channel];
    const target = secretName && env[secretName];
    if (!target) return json(404, { error: "channel" }, h);

    if (channel === "announcements" && !same(request.headers.get("X-Staff-Key") || "", env.STAFF_KEY || "")) {
      return json(401, { error: "staff key" }, h);
    }

    const len = Number(request.headers.get("Content-Length") || 0);
    if (!len || len > MAX_BYTES) return json(413, { error: "size" }, h);

    let form;
    try {
      form = await request.formData();
    } catch (e) {
      return json(400, { error: "body" }, h);
    }

    // Strip mentions on public channels so visitor text can never ping anyone.
    if (channel !== "announcements") {
      try {
        const payload = JSON.parse(String(form.get("payload_json") || "{}"));
        payload.allowed_mentions = { parse: [] };
        form.set("payload_json", JSON.stringify(payload));
      } catch (e) {
        return json(400, { error: "payload" }, h);
      }
    }

    const res = await fetch(target + (target.includes("?") ? "&" : "?") + "wait=false", {
      method: "POST",
      body: form,
    });
    return new Response(null, { status: res.ok ? 204 : 502, headers: h });
  },
};
