/* ==========================================================================
   raccoon-social-hub — app.js
   Lógica de UI, PWA, localStorage, clips de Twitch y fondo animado
   ========================================================================== */

const LINKS = Object.freeze({
  tiktok: "https://www.tiktok.com/@vaan.afk",
  twitch: "https://www.twitch.tv/vaanafk",
  instagram: "https://www.instagram.com/vaan.afk/",
  discord: "https://discord.gg/sa5GYwuwv6",
});

const TIME_ZONE = "America/Mexico_City";
const STORAGE_THEME = "vaan.theme";
const STORAGE_REMINDER = "vaan.streamReminder";
const STORAGE_FAVORITES = "vaan.favorites";
const STORAGE_CLIPS_SEEN = "vaan.clipsSeen";
const STORAGE_CLIPS_CACHE = "vaan.clips.cache";
const STORAGE_VISIT_COUNT = "vaan.visitCount";
const CLIPS_CACHE_TTL = 30 * 60 * 1000;
const RING_CIRCUMFERENCE = 2 * Math.PI * 70;

// Temas disponibles con sus metadatos para el selector
const THEMES = Object.freeze({
  gravel: { name: "Gravel", hint: "Oscuro base", bg: "#4A4048", accent: "#E9E6EA" },
  mercury: { name: "Mercury", hint: "Claro base", bg: "#E9E6EA", accent: "#4A4048" },
  "midnight-moss": { name: "Midnight Moss", hint: "Verde profundo", bg: "#04130E", accent: "#7E5941" },
  rangitoto: { name: "Rangitoto", hint: "Oliva orgánico", bg: "#353926", accent: "#8FC142" },
  "athens-gray": { name: "Athens Gray", hint: "Neutro claro", bg: "#E8EBED", accent: "#5A5D60" },
  toledo: { name: "Toledo", hint: "Borgoña", bg: "#460A28", accent: "#C83E52" },
  jagger: { name: "Jagger", hint: "Índigo", bg: "#3A1861", accent: "#7A35C7" },
  "bonjour-toledo": { name: "Bon Jour", hint: "Editorial contraste", bg: "#E5E3E8", accent: "#450D2D" }
});

const toast = document.getElementById("toast");
let toastTimer;
let reminderTimer;

let favorites = new Set();
let clipsSeen = new Set();
let visitCount = 0;

/* ---------- Utilidades ---------- */

function showToast(message) {
  if (!toast) return;
  toast.textContent = message;
  toast.hidden = false;
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toast.hidden = true; }, 2600);
}

function readPreference(key) {
  try { return localStorage.getItem(key); } catch (e) {
    console.error(`No se pudo leer "${key}".`, e); return null;
  }
}

function writePreference(key, value) {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch (e) {
    console.error(`No se pudo guardar "${key}".`, e);
    showToast("No se pudo guardar esta preferencia en el dispositivo.");
    return false;
  }
}

/* ---------- Favoritos ---------- */

function loadFavorites() {
  try {
    const raw = localStorage.getItem(STORAGE_FAVORITES);
    if (raw) {
      const arr = JSON.parse(raw);
      if (Array.isArray(arr)) favorites = new Set(arr);
    }
  } catch (e) { console.error("No se pudieron cargar los favoritos.", e); }
}

function saveFavorites() {
  try { writePreference(STORAGE_FAVORITES, JSON.stringify([...favorites])); }
  catch (e) { console.error("No se pudieron guardar los favoritos.", e); }
}

function loadClipsSeen() {
  try {
    const raw = localStorage.getItem(STORAGE_CLIPS_SEEN);
    if (raw) {
      const arr = JSON.parse(raw);
      if (Array.isArray(arr)) clipsSeen = new Set(arr);
    }
  } catch (e) { console.error("No se pudo cargar el historial de clips.", e); }
}

function saveClipsSeen() {
  try { writePreference(STORAGE_CLIPS_SEEN, JSON.stringify([...clipsSeen])); }
  catch (e) { console.error("No se pudo guardar el historial de clips.", e); }
}

function loadVisitCount() {
  try {
    const raw = localStorage.getItem(STORAGE_VISIT_COUNT);
    visitCount = raw ? parseInt(raw, 10) || 0 : 0;
    visitCount += 1;
    writePreference(STORAGE_VISIT_COUNT, String(visitCount));
  } catch (e) {
    console.error("No se pudo cargar el contador de visitas.", e);
    visitCount = 1;
  }
}

function renderVisitCount() {
  const el = document.getElementById("visitCountNumber");
  const container = document.getElementById("visitCount");
  if (el) el.textContent = String(visitCount);
  if (container) container.hidden = false;
}

function updateConnectionStatus() {
  const badge = document.getElementById("connectionBadge");
  const badgeText = document.getElementById("connectionBadgeText");
  if (!badge || !badgeText) return;
  const online = navigator.onLine;
  badge.classList.toggle("is-offline", !online);
  badgeText.textContent = online ? "En línea" : "Sin conexión";
  badge.setAttribute("aria-label", online ? "Conexión: en línea" : "Conexión: sin conexión");
}

function toggleFavorite(platform) {
  if (favorites.has(platform)) {
    favorites.delete(platform);
    saveFavorites();
    updateFavoriteButton(platform, false);
    showToast(`${platform} eliminado de favoritos.`);
  } else {
    favorites.add(platform);
    saveFavorites();
    updateFavoriteButton(platform, true);
    showToast(`${platform} añadido a favoritos.`);
  }
}

function updateFavoriteButton(platform, pressed) {
  const btn = document.getElementById(`fav-${platform}`);
  if (btn) btn.setAttribute("aria-pressed", String(pressed));
}

function isClipSeen(clipId) { return clipsSeen.has(clipId); }

function markClipSeen(clipId) {
  clipsSeen.add(clipId);
  saveClipsSeen();
}

function resetAllPreferences() {
  try {
    localStorage.removeItem(STORAGE_THEME);
    localStorage.removeItem(STORAGE_REMINDER);
    localStorage.removeItem(STORAGE_FAVORITES);
    localStorage.removeItem(STORAGE_CLIPS_SEEN);
    localStorage.removeItem(STORAGE_VISIT_COUNT);
    favorites = new Set();
    clipsSeen = new Set();
    visitCount = 0;
    document.querySelectorAll(".favorite-button").forEach((btn) => btn.setAttribute("aria-pressed", "false"));
    applyTheme("gravel", true);
    renderVisitCount();
    showToast("Preferencias restablecidas.");
  } catch (e) {
    console.error("No se pudieron restablecer las preferencias.", e);
    showToast("No se pudieron restablecer las preferencias.");
  }
}

/* ---------- Tema (8 temas) ---------- */

const THEME_ICON_SVG = `<svg class="lucide-anim" width="20" height="20" viewBox="0 0 24 24" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" fill="none" stroke="currentColor" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/></svg>`;

function applyTheme(theme, persist) {
  const selected = THEMES[theme] ? theme : "gravel";
  document.documentElement.dataset.theme = selected;

  const trigger = document.getElementById("themeTrigger");
  if (trigger) {
    // Update theme label text without replacing entire innerHTML
    const label = trigger.querySelector(".theme-label");
    if (label) label.textContent = THEMES[selected].name;
  }

  const themeColor = document.querySelector('meta[name="theme-color"]');
  if (themeColor) themeColor.content = THEMES[selected].bg;

  // Actualizar aria-selected en las opciones del popover
  document.querySelectorAll(".theme-option").forEach(opt => {
    const isSel = opt.dataset.theme === selected;
    opt.setAttribute("aria-selected", String(isSel));
  });

  if (persist) writePreference(STORAGE_THEME, selected);
}

function initializeTheme() {
  const preference = readPreference(STORAGE_THEME);
  const systemPrefersLight = window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches;
  const initial = preference || (systemPrefersLight ? "mercury" : "gravel");
  applyTheme(initial, false);
}

/* ---------- Portapapeles ---------- */

async function copyText(text) {
  if (navigator.clipboard && window.isSecureContext) {
    try { await navigator.clipboard.writeText(text); return true; }
    catch (e) { console.warn("Portapapeles rechazó la copia; método alternativo.", e); }
  }
  const field = document.createElement("textarea");
  field.value = text;
  field.setAttribute("readonly", "");
  field.style.position = "fixed";
  field.style.opacity = "0";
  document.body.appendChild(field);
  field.select();
  let copied = false;
  try { copied = document.execCommand("copy"); }
  catch (e) { console.error("No se pudo copiar al portapapeles.", e); }
  finally { field.remove(); }
  return copied;
}

/* ---------- Zona horaria y cuenta regresiva ---------- */

function getZonedParts(date, timeZone) {
  const values = new Intl.DateTimeFormat("en-US", {
    timeZone, year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23",
  }).formatToParts(date);
  return Object.fromEntries(values.filter((p) => p.type !== "literal").map((p) => [p.type, Number(p.value)]));
}

function zonedDateTimeToUtc(year, month, day, hour, minute, second, timeZone) {
  const desiredUtc = Date.UTC(year, month - 1, day, hour, minute, second);
  let timestamp = desiredUtc;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const zoned = getZonedParts(new Date(timestamp), timeZone);
    const representedUtc = Date.UTC(zoned.year, zoned.month - 1, zoned.day, zoned.hour, zoned.minute, zoned.second);
    const correction = desiredUtc - representedUtc;
    timestamp += correction;
    if (correction === 0) break;
  }
  return new Date(timestamp);
}

function nextStreamAt(now) {
  const current = getZonedParts(now || new Date(), TIME_ZONE);
  const dayOffset = current.hour >= 21 ? 1 : 0;
  const nextDay = new Date(Date.UTC(current.year, current.month - 1, current.day + dayOffset));
  return zonedDateTimeToUtc(nextDay.getUTCFullYear(), nextDay.getUTCMonth() + 1, nextDay.getUTCDate(), 21, 0, 0, TIME_ZONE);
}

function updateCountdown() {
  const panel = document.querySelector(".countdown-card");
  if (!panel) return;
  const now = new Date();
  const current = getZonedParts(now, TIME_ZONE);
  const isLive = current.hour >= 21;
  panel.classList.toggle("is-live", isLive);

  const badge = document.getElementById("liveBadge");
  const badgeText = document.getElementById("liveBadgeText");
  const liveMessage = document.getElementById("countdownLive");
  const time = document.getElementById("countdownTime");
  if (badge) badge.classList.toggle("is-live", isLive);
  if (badgeText) badgeText.textContent = isLive ? "En directo" : "Fuera de directo";
  if (liveMessage) liveMessage.hidden = !isLive;
  if (time) time.hidden = isLive;

  const target = nextStreamAt(now);
  const remaining = Math.max(0, Math.floor((target.getTime() - now.getTime()) / 1000));
  const hours = Math.floor(remaining / 3600);
  const minutes = Math.floor((remaining % 3600) / 60);
  const seconds = remaining % 60;
  const hNode = document.getElementById("cdHours");
  const mNode = document.getElementById("cdMinutes");
  const sNode = document.getElementById("cdSeconds");
  if (hNode) hNode.textContent = String(hours).padStart(2, "0");
  if (mNode) mNode.textContent = String(minutes).padStart(2, "0");
  if (sNode) sNode.textContent = String(seconds).padStart(2, "0");

  const elapsed = Math.max(0, 86400 - remaining);
  const progress = Math.min(1, elapsed / 86400);
  const ring = document.getElementById("ringProgress");
  if (ring) ring.style.strokeDashoffset = String(RING_CIRCUMFERENCE * (1 - progress));
}

/* ---------- Calendario ---------- */

function icsLocalDate(date) {
  const parts = getZonedParts(date, TIME_ZONE);
  const pad = (v) => String(v).padStart(2, "0");
  return `${parts.year}${pad(parts.month)}${pad(parts.day)}T${pad(parts.hour)}${pad(parts.minute)}${pad(parts.second)}`;
}
function icsUtcDate(date) {
  return date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

function downloadCalendarEvent() {
  const start = nextStreamAt();
  const contents = [
    "BEGIN:VCALENDAR", "VERSION:2.0",
    "PRODID:-//vaan.afk//Recordatorio de directo//ES", "CALSCALE:GREGORIAN", "METHOD:PUBLISH",
    "BEGIN:VTIMEZONE", "TZID:America/Mexico_City", "X-LIC-LOCATION:America/Mexico_City",
    "BEGIN:STANDARD", "TZOFFSETFROM:-0600", "TZOFFSETTO:-0600", "TZNAME:CST",
    "DTSTART:19700101T000000", "END:STANDARD", "END:VTIMEZONE",
    "BEGIN:VEVENT", "UID:vaan-afk-daily-stream@vaan.afk",
    `DTSTAMP:${icsUtcDate(new Date())}`,
    `DTSTART;TZID=America/Mexico_City:${icsLocalDate(start)}`,
    "DURATION:PT2H", "RRULE:FREQ=DAILY",
    "SUMMARY:Directo diario de vaan.afk",
    "DESCRIPTION:Comienza en TikTok y Twitch a las 21:00, hora de México.",
    `URL:${LINKS.twitch}`,
    "BEGIN:VALARM", "TRIGGER:-PT10M", "ACTION:DISPLAY",
    "DESCRIPTION:El directo de vaan.afk comienza en 10 minutos.", "END:VALARM",
    "END:VEVENT", "END:VCALENDAR", "",
  ].join("\r\n");
  const file = new Blob([contents], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(file);
  const download = document.createElement("a");
  download.href = url;
  download.download = "vaan-afk-directo-diario.ics";
  document.body.appendChild(download);
  download.click();
  download.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  showToast("Recordatorio diario descargado.");
}

/* ---------- Compartir ---------- */

async function shareProfile() {
  const shareData = { title: "vaan.afk", text: "Directos, redes y comunidad Vanchos", url: window.location.href };
  if (navigator.share && (!navigator.canShare || navigator.canShare(shareData))) {
    try { await navigator.share(shareData); return; }
    catch (e) {
      if (e.name === "AbortError") return;
      console.warn("No se pudo abrir el menú para compartir.", e);
    }
  }
  const copied = await copyText(window.location.href);
  showToast(copied ? "Enlace del perfil copiado." : "No se pudo compartir ni copiar el enlace.");
}

/* ---------- Notificaciones / Recordatorio ---------- */

function setReminderButton(enabled) {
  const button = document.getElementById("reminderButton");
  const label = document.getElementById("reminderButtonText");
  if (button) button.setAttribute("aria-pressed", String(enabled));
  if (label) label.textContent = enabled ? "Desactivar aviso" : "Avisarme aquí";
}

async function showStreamNotification() {
  try {
    const registration = await navigator.serviceWorker.ready;
    await registration.showNotification("El directo de vaan.afk empieza ahora", {
      body: "Ya estamos en TikTok y Twitch. ¡Te esperamos!",
      icon: new URL("assets/icon.svg", document.baseURI).href,
      badge: new URL("assets/icon.svg", document.baseURI).href,
      tag: "vaan-afk-daily-stream",
      data: { url: LINKS.twitch },
    });
  } catch (e) {
    console.error("No se pudo mostrar el recordatorio.", e);
    showToast("No se pudo mostrar la notificación. Revisa los permisos del navegador.");
  }
}

function scheduleReminder() {
  if (reminderTimer) clearTimeout(reminderTimer);
  if (readPreference(STORAGE_REMINDER) !== "on" || !("Notification" in window) || Notification.permission !== "granted") return;
  const wait = Math.max(0, nextStreamAt().getTime() - Date.now());
  reminderTimer = setTimeout(async () => {
    await showStreamNotification();
    scheduleReminder();
  }, Math.min(wait, 2147480000));
}

async function toggleReminder() {
  if (!("Notification" in window)) {
    showToast("Este navegador no admite notificaciones web.");
    return;
  }
  if (readPreference(STORAGE_REMINDER) === "on") {
    if (!writePreference(STORAGE_REMINDER, "off")) return;
    if (reminderTimer) clearTimeout(reminderTimer);
    setReminderButton(false);
    showToast("Recordatorio desactivado.");
    return;
  }
  if (!("serviceWorker" in navigator) || !window.isSecureContext) {
    showToast("Las notificaciones requieren HTTPS o una dirección local segura.");
    return;
  }
  let permission = Notification.permission;
  if (permission === "default") {
    try { permission = await Notification.requestPermission(); }
    catch (e) {
      console.error("No se pudo solicitar permiso.", e);
      showToast("No se pudo solicitar permiso para las notificaciones.");
      return;
    }
  }
  if (permission !== "granted") {
    showToast(permission === "denied" ? "Permite las notificaciones en la configuración del navegador." : "No se activó el recordatorio.");
    return;
  }
  if (!writePreference(STORAGE_REMINDER, "on")) return;
  setReminderButton(true);
  scheduleReminder();
  showToast("Aviso diario activado para las 21:00 MX.");
}

/* ---------- Clips de Twitch ---------- */

async function loadTwitchClips() {
  const grid = document.getElementById("clipsGrid");
  const note = document.getElementById("clipsNote");
  if (!grid || !note) return;

  const CLIP_LIMIT = 5;
  const TWITCH_LOGIN = "vaanafk";
  const TWITCH_CLIPS_URL = `https://www.twitch.tv/${TWITCH_LOGIN}/clips?range=all`;
  const TWITCH_CLIENT_ID = "kimne78kx3ncx6brgo4mv6wki5h1ko";
  const CLIPS_QUERY = `query {
    user(login: "${TWITCH_LOGIN}") {
      id
      clips(first: ${CLIP_LIMIT}) {
        edges {
          node {
            id
            slug
            title
            thumbnailURL(width: 640, height: 360)
            durationSeconds
            viewCount
            createdAt
          }
        }
      }
    }
  }`;

  function escapeHtml(text) {
    const div = document.createElement("div");
    div.textContent = text ?? "";
    return div.innerHTML;
  }

  function isValidClip(clip) {
    return Boolean(
      clip
      && typeof clip.id === "string" && clip.id
      && typeof clip.slug === "string" && clip.slug
      && typeof clip.title === "string",
    );
  }

  function readClipsCache() {
    try {
      const raw = localStorage.getItem(STORAGE_CLIPS_CACHE);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.clips) || typeof parsed.savedAt !== "number") return null;
      if (Date.now() - parsed.savedAt > CLIPS_CACHE_TTL) return null;
      const clips = parsed.clips.filter(isValidClip);
      return clips.length > 0 ? clips : null;
    } catch (error) {
      return null;
    }
  }

  function saveClipsCache(clips) {
    try {
      localStorage.setItem(STORAGE_CLIPS_CACHE, JSON.stringify({ savedAt: Date.now(), clips }));
    } catch (error) {
      /* almacenamiento lleno o bloqueado: el respaldo es opcional */
    }
  }

  function setLoading() {
    grid.innerHTML = `
      <li class="skeleton" aria-label="Cargando clip…"><div class="skeleton-thumb"></div><div class="skeleton-line"></div><div class="skeleton-line short"></div></li>
      <li class="skeleton" aria-label="Cargando clip…"><div class="skeleton-thumb"></div><div class="skeleton-line"></div><div class="skeleton-line short"></div></li>
      <li class="skeleton" aria-label="Cargando clip…"><div class="skeleton-thumb"></div><div class="skeleton-line"></div><div class="skeleton-line short"></div></li>
    `;
  }

  function renderFallback(title, message) {
    grid.innerHTML = `
      <li class="clips-fallback">
        <a class="clips-cta" href="${TWITCH_CLIPS_URL}" target="_blank" rel="noopener noreferrer">
          <span class="clips-cta-icon" aria-hidden="true">
            <svg class="lucide-anim" width="22" height="22" viewBox="0 0 2400 2800"><path fill="currentColor" d="m2200 1300-400 400h-400l-350 350v-350H600V200h1600z"/><g fill="currentColor"><path d="M500 0 0 500v1800h600v500l500-500h400l900-900V0H500zm1700 1300-400 400h-400l-350 350v-350H600V200h1600v1100z"/><path d="M1700 550h200v600h-200zm-550 0h200v600h-200z"/></g></svg>
          </span>
          <span class="clips-cta-copy">
            <strong>${escapeHtml(title)}</strong>
            <small>${escapeHtml(message)}</small>
          </span>
          <span class="clips-cta-arrow" aria-hidden="true">↗</span>
        </a>
      </li>
    `;
    note.textContent = "Los clips se abren directamente en Twitch.";
  }

  function markSeen(li, clipId) {
    markClipSeen(clipId);
    const thumb = li.querySelector(".clip-thumb");
    if (!thumb || thumb.querySelector(".clip-seen")) return;
    const badge = document.createElement("span");
    badge.className = "clip-seen";
    badge.textContent = "Visto";
    thumb.appendChild(badge);
  }

  function renderClips(clips, options = {}) {
    const valid = (clips || []).filter(isValidClip).slice(0, CLIP_LIMIT);
    if (valid.length === 0) return false;
    grid.innerHTML = "";
    valid.forEach((clip) => {
      const li = document.createElement("li");
      const clipUrl = `https://www.twitch.tv/${TWITCH_LOGIN}/clip/${encodeURIComponent(clip.slug)}`;
      const createdAt = clip.createdAt
        ? new Date(clip.createdAt).toLocaleDateString("es-MX", { day: "numeric", month: "short", year: "numeric" })
        : "";
      const seconds = Number(clip.durationSeconds) || 0;
      const duration = seconds > 0 ? `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}` : "";
      const views = Number(clip.viewCount) > 0
        ? `${clip.viewCount} ${Number(clip.viewCount) === 1 ? "vista" : "vistas"}`
        : "";
      const meta = [createdAt, views, duration].filter(Boolean).join(" · ");
      const isSeen = isClipSeen(clip.id);
      li.innerHTML = `
        <a class="clip-card" href="${clipUrl}" target="_blank" rel="noopener noreferrer" data-clip-id="${escapeHtml(clip.id)}">
          <span class="clip-thumb">
            <img src="${escapeHtml(clip.thumbnailURL || "")}" alt="Miniatura del clip: ${escapeHtml(clip.title)}" width="640" height="360" loading="lazy" decoding="async" draggable="false">
            <span class="clip-badge clip-badge-twitch">Twitch</span>
            <span class="clip-external" title="Se abre en Twitch (nueva pestaña)" aria-hidden="true">↗</span>
            ${isSeen ? '<span class="clip-seen">Visto</span>' : ""}
          </span>
          <span class="clip-info">
            <span class="clip-title">${escapeHtml(clip.title)}</span>
            <span class="clip-meta">${escapeHtml(meta)}</span>
          </span>
        </a>
      `;
      li.querySelector("a").addEventListener("click", () => markSeen(li, clip.id));
      grid.appendChild(li);
    });

    if (valid.length === 1) {
      const hint = document.createElement("li");
      hint.className = "clips-more";
      hint.innerHTML = `
        <span class="clips-more-icon" aria-hidden="true">+</span>
        <span class="clips-more-copy">
          <strong>Más clips próximamente</strong>
          <small>Los nuevos momentos aparecerán aquí en cuanto se publiquen en Twitch.</small>
        </span>
      `;
      grid.appendChild(hint);
    }

    const baseNote = valid.length === 1
      ? "El clip más reciente de vaan.afk en Twitch."
      : `Los últimos ${valid.length} clips de vaan.afk en Twitch.`;
    note.textContent = options.fromCache ? `${baseNote} Mostrando una copia guardada.` : baseNote;
    return true;
  }

  setLoading();

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 8000);

  try {
    const response = await fetch("https://gql.twitch.tv/gql", {
      method: "POST",
      headers: {
        "Client-ID": TWITCH_CLIENT_ID,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ query: CLIPS_QUERY }),
      signal: controller.signal,
    });
    if (!response.ok) throw new Error(`Twitch respondió ${response.status}`);

    let payload;
    try {
      payload = await response.json();
    } catch (parseError) {
      throw new Error("Twitch devolvió una respuesta JSON inválida.");
    }

    if (payload && Array.isArray(payload.errors) && payload.errors.length > 0) {
      throw new Error((payload.errors[0] && payload.errors[0].message) || "Twitch devolvió un error GraphQL.");
    }
    const edges = payload && payload.data && payload.data.user && payload.data.user.clips
      ? payload.data.user.clips.edges
      : null;
    if (!Array.isArray(edges)) throw new Error("La respuesta de Twitch no contiene clips.");

    const clips = edges.map((edge) => edge && edge.node).filter(isValidClip).slice(0, CLIP_LIMIT);
    if (clips.length === 0) throw new Error("Twitch devolvió una lista de clips vacía.");

    saveClipsCache(clips);
    renderClips(clips);
  } catch (error) {
    const aborted = error && error.name === "AbortError";
    const reason = aborted ? "Twitch no respondió a tiempo" : "No se pudo consultar Twitch";
    console.info(`${reason}; se usa el respaldo disponible.`, error);

    const cached = readClipsCache();
    if (cached && renderClips(cached, { fromCache: true })) return;

    renderFallback(
      aborted ? "Twitch no respondió a tiempo" : "No pudimos cargar los clips aquí",
      "Puedes ver los clips directamente en el canal de Twitch.",
    );
  } finally {
    clearTimeout(timeoutId);
  }
}

/* ---------- Fondo animado (canvas) — usa --accent ---------- */

function getThemeColors() {
  const root = document.documentElement;
  const get = (name) => getComputedStyle(root).getPropertyValue(name).trim() || "#E9E6EA";
  return { text: get("--text"), accent: get("--accent") };
}

function initBgCanvas() {
  const canvas = document.getElementById("bgCanvas");
  if (!canvas) return;
  const reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)");
  if (reduceMotion && reduceMotion.matches) return;

  // Detect low-end devices for battery saving
  const isLowEnd = navigator.deviceMemory && navigator.deviceMemory < 4;

  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  let width = 0;
  let height = 0;
  let particles = [];
  let resizeTimer;

  class Particle {
    constructor() {
      this.reset();
    }
    reset() {
      this.x = Math.random() * width;
      this.y = Math.random() * height;
      this.vx = (Math.random() - 0.5) * 0.35;
      this.vy = (Math.random() - 0.5) * 0.35;
      this.size = Math.random() * 1.8 + 0.8;
      this.alpha = Math.random() * 0.35 + 0.08;
    }
    update() {
      this.x += this.vx;
      this.y += this.vy;
      if (this.x < 0 || this.x > width) this.vx *= -1;
      if (this.y < 0 || this.y > height) this.vy *= -1;
    }
    draw() {
      const { accent } = getThemeColors();
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
      ctx.fillStyle = accent;
      ctx.globalAlpha = this.alpha;
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }

  function getParticleCount() {
    // Low-end devices: max 12 particles
    // Mobile (<640px): 22 particles (or 12 if low-end)
    // Desktop: 40 particles (or 12 if low-end)
    if (isLowEnd) return 12;
    return width < 640 ? 22 : 40;
  }

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const count = getParticleCount();
    particles = Array.from({ length: count }, () => new Particle());
  }

  function animate() {
    ctx.clearRect(0, 0, width, height);
    particles.forEach((particle) => {
      particle.update();
      particle.draw();
    });
    for (let i = 0; i < particles.length; i += 1) {
      for (let j = i + 1; j < particles.length; j += 1) {
        const dx = particles[i].x - particles[j].x;
        const dy = particles[i].y - particles[j].y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        if (distance < 120) {
          const { accent } = getThemeColors();
          ctx.beginPath();
          ctx.moveTo(particles[i].x, particles[i].y);
          ctx.lineTo(particles[j].x, particles[j].y);
          ctx.globalAlpha = 0.05 * (1 - distance / 120);
          ctx.strokeStyle = accent;
          ctx.lineWidth = 1;
          ctx.stroke();
          ctx.globalAlpha = 1;
        }
      }
    }
    requestAnimationFrame(animate);
  }

  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(resize, 150);
  }, { passive: true });

  resize();
  animate();
}

/* ---------- Componentes ---------- */

const STACK_TRANSFORMS = [
  { x: 0, y: 0, rotate: 0, scale: 1, opacity: 1 },
  { x: 5, y: 5, rotate: 2, scale: .975, opacity: .86 },
  { x: 10, y: 10, rotate: 4, scale: .95, opacity: .7 },
  { x: 15, y: 15, rotate: 6, scale: .925, opacity: .55 },
  { x: 20, y: 20, rotate: 8, scale: .9, opacity: .4 },
];

function initializeCardStack() {
  const stack = document.getElementById("vaanCarousel");
  const lightbox = document.getElementById("photoLightbox");
  const lightboxImage = document.getElementById("lightboxImage");
  const lightboxCaption = document.getElementById("lightboxCaption");
  if (!stack || !lightbox || !lightboxImage || !lightboxCaption) return;

  let order = Array.from(stack.querySelectorAll(".card-stack-card"));
  let dragging = false;
  let startX = 0;
  let currentX = 0;
  let draggedCard = null;
  let lastTapAt = 0;
  let lastTapCard = null;

  function render() {
    order.forEach((card, index) => {
      const transform = STACK_TRANSFORMS[index];
      card.style.zIndex = String(order.length - index);
      card.style.opacity = String(transform.opacity);
      card.style.transform = `translate(${transform.x}px, ${transform.y}px) rotate(${transform.rotate}deg) scale(${transform.scale})`;
      card.classList.toggle("is-front", index === 0);
      card.tabIndex = index === 0 ? 0 : -1;
    });
  }

  function openPhoto(card) {
    if (!card || !card.classList.contains("is-front")) return;
    const image = card.querySelector("img");
    if (!image) return;
    lightboxImage.src = image.currentSrc || image.src;
    lightboxImage.alt = image.alt;
    lightboxCaption.textContent = `${image.alt} · doble clic o Escape para cerrar`;
    lightbox.showModal();
  }

  function onPointerDown(event) {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    const card = event.target.closest(".card-stack-card");
    if (!card || card !== order[0]) return;
    dragging = true;
    draggedCard = card;
    startX = event.clientX;
    currentX = 0;
    card.setPointerCapture(event.pointerId);
    stack.classList.add("is-dragging");
  }

  function onPointerMove(event) {
    if (!dragging || !draggedCard) return;
    currentX = event.clientX - startX;
    if (Math.abs(currentX) < 3) return;
    draggedCard.style.transform = `translate(${currentX}px, ${Math.abs(currentX) * .035}px) rotate(${currentX / 22}deg) scale(1)`;
  }

  function onPointerUp(event) {
    if (!dragging || !draggedCard) return;
    const card = draggedCard;
    const distance = currentX;
    const wasTap = Math.abs(distance) < 12;
    dragging = false;
    draggedCard = null;
    currentX = 0;
    stack.classList.remove("is-dragging");

    if (Math.abs(distance) >= 55) {
      order.push(order.shift());
      render();
      return;
    }
    render();

    if (wasTap && event.pointerType === "touch") {
      const now = Date.now();
      if (lastTapCard === card && now - lastTapAt < 360) {
        openPhoto(card);
        lastTapAt = 0;
        lastTapCard = null;
      } else {
        lastTapAt = now;
        lastTapCard = card;
      }
    }
  }

  stack.addEventListener("pointerdown", onPointerDown);
  stack.addEventListener("pointermove", onPointerMove);
  stack.addEventListener("pointerup", onPointerUp);
  stack.addEventListener("pointercancel", () => {
    dragging = false;
    draggedCard = null;
    currentX = 0;
    stack.classList.remove("is-dragging");
    render();
  });
  stack.addEventListener("dblclick", (event) => {
    const card = event.target.closest(".card-stack-card");
    if (card && card === order[0]) openPhoto(card);
  });
  stack.addEventListener("click", (event) => {
    const card = event.target.closest(".card-stack-card");
    if (card && card === order[0] && event.detail === 0) openPhoto(card);
  });
  document.getElementById("closeLightbox").addEventListener("click", () => lightbox.close());
  lightbox.addEventListener("click", (event) => {
    if (event.target === lightbox) lightbox.close();
  });
  lightbox.addEventListener("close", () => { lightboxImage.removeAttribute("src"); });
  render();
}

function initializeAboutToggle() {
  const button = document.getElementById("aboutToggle");
  const panel = document.getElementById("about");
  const content = document.getElementById("aboutContent");
  if (!button || !panel || !content) return;
  button.addEventListener("click", () => {
    const expanded = button.getAttribute("aria-expanded") !== "true";
    button.setAttribute("aria-expanded", String(expanded));
    panel.classList.toggle("is-open", expanded);
    content.hidden = !expanded;
  });
}

function initializeNavigation() {
  const links = Array.from(document.querySelectorAll(".dock-link"));
  const sections = links.map((link) => document.getElementById(link.dataset.section)).filter(Boolean);

  function activate(id) {
    links.forEach((link) => {
      const active = link.dataset.section === id;
      link.classList.toggle("is-active", active);
      if (active) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    });
  }

  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver((entries) => {
      const visible = entries.filter((entry) => entry.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio);
      if (visible[0]) activate(visible[0].target.id);
    }, { rootMargin: "-25% 0px -55% 0px", threshold: [0, .2, .5, .8] });
    sections.forEach((section) => observer.observe(section));
  }
  links.forEach((link) => link.addEventListener("click", () => activate(link.dataset.section)));

  document.addEventListener("keydown", (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const target = event.target;
    if (target instanceof HTMLElement && (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName))) return;
    const key = event.key.toLowerCase();
    const index = { "1": 0, "2": 1, "3": 2 }[key];
    if (index !== undefined && links[index]) {
      event.preventDefault();
      links[index].click();
    } else if (key === "t") {
      event.preventDefault();
      document.getElementById("themeTrigger").click();
    }
  });
}

/* ---------- Selector de Tema (Popover) ---------- */

function initializeThemeSelector() {
  const trigger = document.getElementById("themeTrigger");
  const popover = document.getElementById("themePopover");
  if (!trigger || !popover) return;

  let isOpen = false;
  let committedTheme = document.documentElement.dataset.theme || "gravel";
  let previewTimeout = null;

  function open() {
    isOpen = true;
    trigger.setAttribute("aria-expanded", "true");
    popover.hidden = false;
    // Focus first option or current
    const current = popover.querySelector('[aria-selected="true"]') || popover.querySelector(".theme-option");
    if (current) current.focus();
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("click", onClickOutside);
  }

  function close() {
    isOpen = false;
    trigger.setAttribute("aria-expanded", "false");
    popover.hidden = true;
    document.removeEventListener("keydown", onKeyDown);
    document.removeEventListener("click", onClickOutside);
    trigger.focus();
    // Restore committed theme on close without click
    if (document.documentElement.dataset.theme !== committedTheme) {
      applyTheme(committedTheme, false);
    }
  }

  function toggle() {
    isOpen ? close() : open();
  }

  function onKeyDown(event) {
    if (!isOpen) return;
    const options = Array.from(popover.querySelectorAll(".theme-option"));
    const currentIndex = options.findIndex(o => o === document.activeElement);
    if (event.key === "Escape") {
      event.preventDefault();
      close();
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      const next = options[(currentIndex + 1) % options.length];
      next.focus();
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      const prev = options[(currentIndex - 1 + options.length) % options.length];
      prev.focus();
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      const next = options[Math.min(currentIndex + 4, options.length - 1)];
      next.focus();
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      const prev = options[Math.max(currentIndex - 4, 0)];
      prev.focus();
    } else if (event.key === "Home") {
      event.preventDefault();
      options[0].focus();
    } else if (event.key === "End") {
      event.preventDefault();
      options[options.length - 1].focus();
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      if (document.activeElement.classList.contains("theme-option")) {
        document.activeElement.click();
      }
    }
  }

  function onClickOutside(event) {
    if (!popover.contains(event.target) && event.target !== trigger) {
      close();
    }
  }

  function previewTheme(theme) {
    if (theme === committedTheme) return;
    clearTimeout(previewTimeout);
    // Apply immediately for visual preview
    applyTheme(theme, false);
  }

  function commitTheme(theme) {
    committedTheme = theme;
    applyTheme(theme, true);
    close();
  }

  trigger.addEventListener("click", toggle);

  popover.querySelectorAll(".theme-option").forEach(opt => {
    const theme = opt.dataset.theme;
    opt.addEventListener("mouseenter", () => previewTheme(theme));
    opt.addEventListener("focus", () => previewTheme(theme));
    opt.addEventListener("click", () => commitTheme(theme));
  });

  // Restore committed theme when mouse leaves popover entirely
  popover.addEventListener("mouseleave", () => {
    if (isOpen && document.documentElement.dataset.theme !== committedTheme) {
      previewTimeout = setTimeout(() => applyTheme(committedTheme, false), 120);
    }
  });

  popover.addEventListener("mouseenter", () => clearTimeout(previewTimeout));
}

/* ---------- Service Worker ---------- */

async function registerServiceWorker() {
  if (!("serviceWorker" in navigator) || !window.isSecureContext) return;
  try {
    await navigator.serviceWorker.register("sw.js");
    if ("Notification" in window && readPreference(STORAGE_REMINDER) === "on" && Notification.permission === "granted") {
      setReminderButton(true);
      scheduleReminder();
    }
  } catch (error) {
    console.error("No se pudo registrar el Service Worker.", error);
    showToast("No se pudo activar el modo sin conexión.");
  }
}

/* ---------- Inicialización ---------- */

function initialize() {
  initBgCanvas();
  initializeTheme();
  initializeThemeSelector();
  document.getElementById("shareButton").addEventListener("click", shareProfile);
  document.getElementById("calendarButton").addEventListener("click", downloadCalendarEvent);
  document.getElementById("reminderButton").addEventListener("click", toggleReminder);
  document.getElementById("copyDiscord").addEventListener("click", async () => {
    const copied = await copyText(LINKS.discord);
    const button = document.getElementById("copyDiscord");
    button.classList.toggle("is-copied", copied);
    showToast(copied ? "Invitación de Discord copiada." : "No se pudo copiar la invitación.");
    setTimeout(() => button.classList.remove("is-copied"), 1800);
  });

  document.getElementById("resetPreferences").addEventListener("click", () => {
    resetAllPreferences();
  });

  ["tiktok", "twitch", "instagram", "discord"].forEach((platform) => {
    const btn = document.getElementById(`fav-${platform}`);
    if (btn) {
      const pressed = favorites.has(platform);
      btn.setAttribute("aria-pressed", String(pressed));
      btn.addEventListener("click", (event) => {
        event.preventDefault();
        event.stopPropagation();
        toggleFavorite(platform);
      });
    }
  });

  window.addEventListener("online", updateConnectionStatus);
  window.addEventListener("offline", updateConnectionStatus);

  initializeAboutToggle();
  initializeCardStack();
  initializeNavigation();
  updateCountdown();
  setInterval(updateCountdown, 1000);
  registerServiceWorker();

  loadFavorites();
  loadClipsSeen();
  loadVisitCount();
  renderVisitCount();
  updateConnectionStatus();
  loadTwitchClips();
}

document.addEventListener("DOMContentLoaded", initialize, { once: true });