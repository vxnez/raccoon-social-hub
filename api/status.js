const { missingEnv, send, methodGuard, fetchJson } = require("./_lib/respond");

const TWITCH_LOGIN = "vaanafk";
const KICK_SLUG = "vaanafk";
const DISCORD_INVITE = "sa5GYwuwv6";

async function twitchToken() {
  const body = new URLSearchParams({
    client_id: process.env.TWITCH_CLIENT_ID,
    client_secret: process.env.TWITCH_CLIENT_SECRET,
    grant_type: "client_credentials",
  });
  const result = await fetchJson("https://id.twitch.tv/oauth2/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });
  if (!result.ok || !result.data || !result.data.access_token) {
    throw new Error("Twitch token");
  }
  return result.data.access_token;
}

async function kickToken() {
  const body = new URLSearchParams({
    grant_type: "client_credentials",
    client_id: process.env.KICK_CLIENT_ID,
    client_secret: process.env.KICK_CLIENT_SECRET,
  });
  const result = await fetchJson("https://id.kick.com/oauth/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });
  if (!result.ok || !result.data || !result.data.access_token) {
    throw new Error("Kick token");
  }
  return result.data.access_token;
}

async function tiktokToken() {
  if (process.env.TIKTOK_ACCESS_TOKEN) return process.env.TIKTOK_ACCESS_TOKEN;
  if (process.env.TIKTOK_REFRESH_TOKEN && process.env.TIKTOK_CLIENT_KEY && process.env.TIKTOK_CLIENT_SECRET) {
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
    if (result.ok && result.data && result.data.access_token) return result.data.access_token;
  }
  return null;
}

function unknown(platform, watchUrl, missing, message) {
  return {
    platform,
    state: "unknown",
    live: false,
    watchUrl,
    title: null,
    viewers: null,
    followers: null,
    followersSource: null,
    missing,
    message,
  };
}

async function readTwitch() {
  const missing = missingEnv(["TWITCH_CLIENT_ID", "TWITCH_CLIENT_SECRET"]);
  const watchUrl = "https://www.twitch.tv/vaanafk";
  if (missing.length) {
    return unknown("twitch", watchUrl, missing, "No se puede leer el directo de Twitch sin las credenciales oficiales.");
  }
  try {
    const token = await twitchToken();
    const headers = {
      Authorization: `Bearer ${token}`,
      "Client-Id": process.env.TWITCH_CLIENT_ID,
    };
    const users = await fetchJson(`https://api.twitch.tv/helix/users?login=${TWITCH_LOGIN}`, { headers });
    const user = users.data && users.data.data && users.data.data[0];
    if (!user) throw new Error("user");
    const streams = await fetchJson(`https://api.twitch.tv/helix/streams?user_id=${encodeURIComponent(user.id)}`, { headers });
    const stream = streams.data && Array.isArray(streams.data.data) ? streams.data.data[0] : null;
    let followers = null;
    const follows = await fetchJson(
      `https://api.twitch.tv/helix/channels/followers?broadcaster_id=${encodeURIComponent(user.id)}&first=1`,
      { headers },
    );
    if (follows.ok && follows.data && typeof follows.data.total === "number") {
      followers = follows.data.total;
    }
    return {
      platform: "twitch",
      state: stream ? "live" : "offline",
      live: Boolean(stream),
      watchUrl,
      title: stream ? stream.title : null,
      viewers: stream ? stream.viewer_count : null,
      followers,
      followersSource: followers === null ? null : "twitch-helix",
      missing: [],
      message: stream ? "Twitch está en directo." : "Twitch está fuera de directo.",
    };
  } catch (error) {
    return unknown("twitch", watchUrl, [], "Twitch no respondió al consultar el directo.");
  }
}

async function readKick() {
  const missing = missingEnv(["KICK_CLIENT_ID", "KICK_CLIENT_SECRET"]);
  const watchUrl = "https://kick.com/vaanafk";
  if (missing.length) {
    return unknown("kick", watchUrl, missing, "No se puede leer el directo de Kick sin las credenciales oficiales.");
  }
  try {
    const token = await kickToken();
    const result = await fetchJson(
      `https://api.kick.com/public/v1/channels?slug=${encodeURIComponent(KICK_SLUG)}`,
      { headers: { Authorization: `Bearer ${token}`, Accept: "application/json" } },
    );
    if (!result.ok) throw new Error("kick");
    const channel = result.data && Array.isArray(result.data.data) ? result.data.data[0] : null;
    const stream = channel && channel.stream ? channel.stream : null;
    const live = Boolean(stream && stream.is_live);
    return {
      platform: "kick",
      state: live ? "live" : "offline",
      live,
      watchUrl,
      title: channel ? channel.stream_title || null : null,
      viewers: live && stream && typeof stream.viewer_count === "number" ? stream.viewer_count : null,
      followers: null,
      followersSource: null,
      missing: [],
      message: live
        ? "Kick está en directo."
        : "Kick está fuera de directo. La API oficial no publica el número de seguidores.",
    };
  } catch (error) {
    return unknown("kick", watchUrl, [], "Kick no respondió al consultar el directo.");
  }
}

async function readTikTok() {
  const watchUrl = "https://www.tiktok.com/@vaan.afk";
  const token = await tiktokToken();
  const missing = [];
  if (!token) {
    missing.push("TIKTOK_ACCESS_TOKEN");
    missing.push(...missingEnv(["TIKTOK_CLIENT_KEY", "TIKTOK_CLIENT_SECRET", "TIKTOK_REFRESH_TOKEN"]));
  }
  let followers = null;
  if (token) {
    const info = await fetchJson(
      "https://open.tiktokapis.com/v2/user/info/?fields=follower_count",
      { headers: { Authorization: `Bearer ${token}` } },
    );
    const count = info.data && info.data.data && info.data.data.user && info.data.data.user.follower_count;
    if (typeof count === "number") followers = count;
  }
  return {
    platform: "tiktok",
    state: "unknown",
    live: false,
    watchUrl,
    title: null,
    viewers: null,
    followers,
    followersSource: followers === null ? null : "tiktok-display",
    missing: [...new Set(missing)],
    message: followers === null
      ? "TikTok no expone el directo en la API oficial de Display. Los seguidores requieren un token con user.info.stats."
      : "Seguidores leídos con la API oficial de TikTok. El directo no está disponible en esa API.",
  };
}

async function readInstagram() {
  const watchUrl = "https://www.instagram.com/vaan.afk/";
  const missing = missingEnv(["INSTAGRAM_ACCESS_TOKEN", "INSTAGRAM_USER_ID"]);
  if (missing.length) {
    return unknown(
      "instagram",
      watchUrl,
      missing,
      "Instagram no publica seguidores ni directo sin la API de Meta.",
    );
  }
  try {
    const result = await fetchJson(
      `https://graph.facebook.com/v21.0/${encodeURIComponent(process.env.INSTAGRAM_USER_ID)}?fields=followers_count,username&access_token=${encodeURIComponent(process.env.INSTAGRAM_ACCESS_TOKEN)}`,
    );
    const followers = result.ok && result.data && typeof result.data.followers_count === "number"
      ? result.data.followers_count
      : null;
    return {
      platform: "instagram",
      state: "unknown",
      live: false,
      watchUrl,
      title: null,
      viewers: null,
      followers,
      followersSource: followers === null ? null : "instagram-graph",
      missing: [],
      message: followers === null
        ? "Meta no devolvió el número de seguidores de Instagram."
        : "Seguidores leídos con la API de Instagram. El directo no se consulta aquí.",
    };
  } catch (error) {
    return unknown("instagram", watchUrl, [], "Instagram no respondió al consultar seguidores.");
  }
}

async function readDiscord() {
  const watchUrl = "https://discord.gg/sa5GYwuwv6";
  try {
    const result = await fetchJson(`https://discord.com/api/v10/invites/${DISCORD_INVITE}?with_counts=true`);
    if (!result.ok || !result.data) throw new Error("discord");
    const members = typeof result.data.approximate_member_count === "number" ? result.data.approximate_member_count : null;
    const online = typeof result.data.approximate_presence_count === "number" ? result.data.approximate_presence_count : null;
    return {
      platform: "discord",
      state: online && online > 0 ? "active" : "offline",
      live: false,
      watchUrl,
      title: result.data.guild && result.data.guild.name ? result.data.guild.name : null,
      viewers: online,
      followers: members,
      followersSource: members === null ? null : "discord-invite",
      missing: [],
      message: members === null
        ? "Discord no devolvió el conteo del servidor."
        : "Conteo aproximado del servidor leído con la API pública de invitaciones de Discord.",
    };
  } catch (error) {
    return unknown("discord", watchUrl, [], "No se pudo leer el servidor de Discord.");
  }
}

module.exports = async function handler(req, res) {
  if (methodGuard(req, res)) return;
  const [twitch, kick, tiktok, instagram, discord] = await Promise.all([
    readTwitch(),
    readKick(),
    readTikTok(),
    readInstagram(),
    readDiscord(),
  ]);
  const networks = { twitch, kick, tiktok, instagram, discord };
  const liveNow = Object.values(networks).filter((item) => item.live);
  send(res, 200, {
    ok: true,
    liveNow: liveNow.map((item) => item.platform),
    networks,
  });
};
