const { missingEnv, send, methodGuard, fetchJson } = require("../_lib/respond");

const LOGIN = "vaanafk";
const PROFILE = "https://www.twitch.tv/vaanafk";
const CLIPS_PAGE = "https://www.twitch.tv/vaanafk/clips?range=all";
const LIMIT = 6;

async function appToken(clientId, clientSecret) {
  const body = new URLSearchParams({
    client_id: clientId,
    client_secret: clientSecret,
    grant_type: "client_credentials",
  });
  const result = await fetchJson("https://id.twitch.tv/oauth2/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });
  if (!result.ok || !result.data || !result.data.access_token) {
    throw new Error("Twitch no entregó un token de aplicación.");
  }
  return result.data.access_token;
}

async function helix(path, token, clientId) {
  const result = await fetchJson(`https://api.twitch.tv/helix/${path}`, {
    headers: {
      Authorization: `Bearer ${token}`,
      "Client-Id": clientId,
    },
  });
  if (!result.ok) {
    throw new Error(`Twitch Helix respondió ${result.status}.`);
  }
  return result.data;
}

function mapClip(clip) {
  return {
    id: clip.id,
    title: clip.title || "Clip de Twitch",
    url: clip.url,
    thumbnail: clip.thumbnail_url,
    createdAt: clip.created_at,
    views: clip.view_count,
    durationSeconds: clip.duration,
    platform: "twitch",
  };
}

module.exports = async function handler(req, res) {
  if (methodGuard(req, res)) return;

  const missing = missingEnv(["TWITCH_CLIENT_ID", "TWITCH_CLIENT_SECRET"]);
  if (missing.length) {
    send(res, 200, {
      ok: false,
      code: "missing_credentials",
      platform: "twitch",
      items: [],
      missing,
      profileUrl: CLIPS_PAGE,
      message: "Faltan credenciales de la API oficial de Twitch para cargar los clips.",
    });
    return;
  }

  try {
    const clientId = process.env.TWITCH_CLIENT_ID;
    const token = await appToken(clientId, process.env.TWITCH_CLIENT_SECRET);
    const users = await helix(`users?login=${encodeURIComponent(LOGIN)}`, token, clientId);
    const user = users && Array.isArray(users.data) ? users.data[0] : null;
    if (!user || !user.id) {
      send(res, 200, {
        ok: false,
        code: "channel_not_found",
        platform: "twitch",
        items: [],
        missing: [],
        profileUrl: PROFILE,
        message: "No se encontró el canal de Twitch vaanafk.",
      });
      return;
    }

    const windows = [30, 120, 365];
    let clips = [];
    for (const days of windows) {
      const started = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
      const ended = new Date().toISOString();
      const payload = await helix(
        `clips?broadcaster_id=${encodeURIComponent(user.id)}&first=20&started_at=${encodeURIComponent(started)}&ended_at=${encodeURIComponent(ended)}`,
        token,
        clientId,
      );
      clips = Array.isArray(payload && payload.data) ? payload.data : [];
      if (clips.length) break;
    }

    const items = clips
      .filter((clip) => clip && clip.id && clip.url)
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
      .slice(0, LIMIT)
      .map(mapClip);

    send(res, 200, {
      ok: true,
      code: items.length ? "ok" : "empty",
      platform: "twitch",
      items,
      missing: [],
      profileUrl: CLIPS_PAGE,
      message: items.length
        ? `Últimos clips de ${LOGIN} en Twitch.`
        : "Twitch no devolvió clips recientes para este canal.",
    });
  } catch (error) {
    send(res, 200, {
      ok: false,
      code: "upstream_error",
      platform: "twitch",
      items: [],
      missing: [],
      profileUrl: CLIPS_PAGE,
      message: "No se pudieron cargar los clips de Twitch en este momento.",
    });
  }
};
