const { missingEnv, send, methodGuard, fetchJson } = require("../_lib/respond");

const SLUG = "vaanafk";
const PROFILE = "https://kick.com/vaanafk";
const CLIPS_PAGE = "https://kick.com/vaanafk/clips";

async function appToken(clientId, clientSecret) {
  const body = new URLSearchParams({
    grant_type: "client_credentials",
    client_id: clientId,
    client_secret: clientSecret,
  });
  const result = await fetchJson("https://id.kick.com/oauth/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });
  if (!result.ok || !result.data || !result.data.access_token) {
    throw new Error("Kick no entregó un token de aplicación.");
  }
  return result.data.access_token;
}

module.exports = async function handler(req, res) {
  if (methodGuard(req, res)) return;

  const missing = missingEnv(["KICK_CLIENT_ID", "KICK_CLIENT_SECRET"]);
  if (missing.length) {
    send(res, 200, {
      ok: false,
      code: "missing_credentials",
      platform: "kick",
      items: [],
      missing,
      profileUrl: CLIPS_PAGE,
      message: "Faltan credenciales de la API oficial de Kick. Esa API tampoco publica un listado de clips.",
    });
    return;
  }

  try {
    const token = await appToken(process.env.KICK_CLIENT_ID, process.env.KICK_CLIENT_SECRET);
    const result = await fetchJson(
      `https://api.kick.com/public/v1/channels?slug=${encodeURIComponent(SLUG)}`,
      { headers: { Authorization: `Bearer ${token}`, Accept: "application/json" } },
    );
    if (!result.ok) {
      throw new Error(`Kick respondió ${result.status}.`);
    }
    const channel = result.data && Array.isArray(result.data.data) ? result.data.data[0] : null;
    send(res, 200, {
      ok: false,
      code: "clips_unavailable",
      platform: "kick",
      items: [],
      missing: [],
      profileUrl: CLIPS_PAGE,
      channel: channel
        ? { slug: channel.slug || SLUG, title: channel.stream_title || null }
        : { slug: SLUG, title: null },
      message: "La API pública de Kick no incluye un listado de clips. Los clips se abren en el canal.",
    });
  } catch (error) {
    send(res, 200, {
      ok: false,
      code: "upstream_error",
      platform: "kick",
      items: [],
      missing: [],
      profileUrl: CLIPS_PAGE,
      message: "No se pudo consultar el canal de Kick en este momento.",
    });
  }
};
