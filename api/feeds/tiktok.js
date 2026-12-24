const { missingEnv, send, methodGuard, fetchJson } = require("../_lib/respond");

const PROFILE = "https://www.tiktok.com/@vaan.afk";
const LIMIT = 6;
const FIELDS = "id,title,video_description,duration,cover_image_url,embed_link,share_url,create_time,view_count";

function requiredMissing() {
  const missing = [];
  const hasAccess = Boolean(process.env.TIKTOK_ACCESS_TOKEN && process.env.TIKTOK_ACCESS_TOKEN.trim());
  const canRefresh = Boolean(
    process.env.TIKTOK_REFRESH_TOKEN
    && process.env.TIKTOK_CLIENT_KEY
    && process.env.TIKTOK_CLIENT_SECRET,
  );
  if (!hasAccess && !canRefresh) {
    if (!hasAccess) missing.push("TIKTOK_ACCESS_TOKEN");
    missing.push(...missingEnv(["TIKTOK_CLIENT_KEY", "TIKTOK_CLIENT_SECRET", "TIKTOK_REFRESH_TOKEN"]));
  }
  return [...new Set(missing)];
}

async function refreshAccessToken() {
  const body = new URLSearchParams({
    client_key: process.env.TIKTOK_CLIENT_KEY,
    client_secret: process.env.TIKTOK_CLIENT_SECRET,
    grant_type: "refresh_token",
    refresh_token: process.env.TIKTOK_REFRESH_TOKEN,
  });
  const result = await fetchJson("https://open.tiktokapis.com/v2/oauth/token/", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });
  if (!result.ok || !result.data || !result.data.access_token) {
    throw new Error("TikTok no renovó el token de acceso.");
  }
  return result.data.access_token;
}

async function listVideos(accessToken) {
  return fetchJson(`https://open.tiktokapis.com/v2/video/list/?fields=${encodeURIComponent(FIELDS)}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ max_count: 20 }),
  });
}

function mapVideo(video) {
  const createdAt = video.create_time
    ? new Date(Number(video.create_time) * 1000).toISOString()
    : null;
  return {
    id: String(video.id),
    title: video.title || video.video_description || "TikTok de vaan.afk",
    url: video.share_url || video.embed_link || PROFILE,
    thumbnail: video.cover_image_url || "",
    createdAt,
    views: video.view_count,
    durationSeconds: video.duration,
    platform: "tiktok",
  };
}

module.exports = async function handler(req, res) {
  if (methodGuard(req, res)) return;

  const missing = requiredMissing();
  if (missing.length) {
    send(res, 200, {
      ok: false,
      code: "missing_credentials",
      platform: "tiktok",
      items: [],
      missing,
      profileUrl: PROFILE,
      message: "Faltan credenciales de la API oficial de TikTok para listar los videos de la cuenta.",
    });
    return;
  }

  try {
    let token = process.env.TIKTOK_ACCESS_TOKEN;
    if (!token && process.env.TIKTOK_REFRESH_TOKEN) {
      token = await refreshAccessToken();
    }

    let result = await listVideos(token);
    const unauthorized = result.status === 401 || (result.data && result.data.error && result.data.error.code === "access_token_invalid");
    if (unauthorized && process.env.TIKTOK_REFRESH_TOKEN && process.env.TIKTOK_CLIENT_KEY && process.env.TIKTOK_CLIENT_SECRET) {
      token = await refreshAccessToken();
      result = await listVideos(token);
    }

    if (!result.ok) {
      throw new Error(`TikTok respondió ${result.status}.`);
    }

    const videos = result.data && result.data.data && Array.isArray(result.data.data.videos)
      ? result.data.data.videos
      : [];
    const items = videos.filter((video) => video && video.id).slice(0, LIMIT).map(mapVideo);

    send(res, 200, {
      ok: true,
      code: items.length ? "ok" : "empty",
      platform: "tiktok",
      items,
      missing: [],
      profileUrl: PROFILE,
      message: items.length
        ? "Últimos TikToks de @vaan.afk."
        : "TikTok no devolvió videos recientes de esta cuenta.",
    });
  } catch (error) {
    send(res, 200, {
      ok: false,
      code: "upstream_error",
      platform: "tiktok",
      items: [],
      missing: [],
      profileUrl: PROFILE,
      message: "No se pudieron cargar los TikToks en este momento.",
    });
  }
};
