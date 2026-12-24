/* ==========================================================================
   raccoon-social-hub — app.js
   Lógica de UI, PWA, localStorage, clips de Twitch y fondo animado
   ========================================================================== */

const LINKS = Object.freeze({
  tiktok: "https://www.tiktok.com/@vaan.afk",
  twitch: "https://www.twitch.tv/vaanafk",
  instagram: "https://www.instagram.com/vaan.afk/",
  kick: "https://kick.com/vaanafk",
  discord: "https://discord.gg/sa5GYwuwv6",
});

const TIME_ZONE = "America/Mexico_City";
const STORAGE_THEME = "vaan.theme";
const STORAGE_REMINDER = "vaan.streamReminder";
const STORAGE_FAVORITES = "vaan.favorites";
const STORAGE_CLIPS_SEEN = "vaan.clipsSeen";
const STORAGE_CLIPS_CACHE = "vaan.clips.cache";
const CLIPS_CACHE_TTL = 30 * 60 * 1000;
const RING_CIRCUMFERENCE = 2 * Math.PI * 70;

// Temas disponibles con sus metadatos para el selector
const THEMES = Object.freeze({
  gravel: { name: "Gravel", hint: "Oscuro base", bg: "#3F363C", accent: "#F4F0F2" },
  mercury: { name: "Mercury", hint: "Claro base", bg: "#F3F0F2", accent: "#3A3238" },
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
    localStorage.removeItem("vaan.visitCount");
    favorites = new Set();
    clipsSeen = new Set();
    document.querySelectorAll(".favorite-button").forEach((btn) => btn.setAttribute("aria-pressed", "false"));
    applyTheme("mercury", true);
    showToast("Preferencias restablecidas.");
  } catch (e) {
    console.error("No se pudieron restablecer las preferencias.", e);
    showToast("No se pudieron restablecer las preferencias.");
  }
}

/* ---------- Tema (8 temas) ---------- */

const THEME_ICON_SVG = `<svg class="lucide-anim" width="20" height="20" viewBox="0 0 24 24" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" fill="none" stroke="currentColor" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/></svg>`;

function applyTheme(theme, persist) {
  const selected = THEMES[theme] ? theme : "mercury";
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
  const initial = preference || "mercury";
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
  const streamHour = current.hour >= 21;
  panel.classList.toggle("is-live", streamHour);

  const liveMessage = document.getElementById("countdownLive");
  const time = document.getElementById("countdownTime");
  if (liveMessage) {
    liveMessage.hidden = !streamHour;
    liveMessage.textContent = "Horario del directo · 21:00 MX";
  }
  if (time) time.hidden = streamHour;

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
  const shareData = { title: "vaan.afk", text: "Directos, redes y Comunidad del Machape", url: window.location.href };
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

/* ---------- Feeds: Twitch, Kick y TikTok ---------- */

const FEEDS = Object.freeze({
  twitch: {
    endpoint: "/api/feeds/twitch",
    grid: "twitchGrid",
    note: "twitchNote",
    label: "Twitch",
    profileUrl: "https://www.twitch.tv/vaanafk/clips?range=all",
    emptyTitle: "Todavía no hay clips de Twitch para mostrar aquí",
  },
  kick: {
    endpoint: "/api/feeds/kick",
    grid: "kickGrid",
    note: "kickNote",
    label: "Kick",
    profileUrl: "https://kick.com/vaanafk/clips",
    emptyTitle: "Los clips de Kick se abren en el canal",
  },
  tiktok: {
    endpoint: "/api/feeds/tiktok",
    grid: "tiktokGrid",
    note: "tiktokNote",
    label: "TikTok",
    profileUrl: "https://www.tiktok.com/@vaan.afk",
    emptyTitle: "Todavía no hay TikToks para mostrar aquí",
  },
});

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text ?? "";
  return div.innerHTML;
}

function setFeedLoading(grid) {
  grid.innerHTML = `
    <li class="skeleton" aria-label="Cargando…"><div class="skeleton-thumb"></div><div class="skeleton-line"></div><div class="skeleton-line short"></div></li>
    <li class="skeleton" aria-label="Cargando…"><div class="skeleton-thumb"></div><div class="skeleton-line"></div><div class="skeleton-line short"></div></li>
    <li class="skeleton" aria-label="Cargando…"><div class="skeleton-thumb"></div><div class="skeleton-line"></div><div class="skeleton-line short"></div></li>
  `;
}

function renderFeedEmpty(feed, payload) {
  const grid = document.getElementById(feed.grid);
  const note = document.getElementById(feed.note);
  if (!grid || !note) return;
  const missing = Array.isArray(payload && payload.missing) ? payload.missing : [];
  const message = (payload && payload.message) || feed.emptyTitle;
  const profileUrl = (payload && payload.profileUrl) || feed.profileUrl;
  const missingHtml = missing.length
    ? `<p>Variables de entorno pendientes:</p>${missing.map((name) => `<code>${escapeHtml(name)}</code>`).join("")}`
    : "";
  grid.innerHTML = `
    <li class="feed-empty">
      <strong>${escapeHtml(feed.emptyTitle)}</strong>
      <p>${escapeHtml(message)}</p>
      ${missingHtml}
      <p><a href="${escapeHtml(profileUrl)}" target="_blank" rel="noopener noreferrer">Abrir ${escapeHtml(feed.label)}</a></p>
    </li>
  `;
  note.textContent = missing.length
    ? `${feed.label}: faltan secretos del servidor para cargar este feed.`
    : `${feed.label}: ${message}`;
}

function renderFeedItems(feed, items) {
  const grid = document.getElementById(feed.grid);
  const note = document.getElementById(feed.note);
  if (!grid || !note) return;
  grid.innerHTML = "";
  items.forEach((item) => {
    const li = document.createElement("li");
    const createdAt = item.createdAt
      ? new Date(item.createdAt).toLocaleDateString("es-MX", { day: "numeric", month: "short", year: "numeric" })
      : "";
    const seconds = Number(item.durationSeconds) || 0;
    const duration = seconds > 0 ? `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}` : "";
    const views = Number(item.views) > 0
      ? `${item.views} ${Number(item.views) === 1 ? "vista" : "vistas"}`
      : "";
    const meta = [createdAt, views, duration].filter(Boolean).join(" · ");
    const seen = isClipSeen(`${feed.label}:${item.id}`);
    li.innerHTML = `
      <a class="clip-card tilt-card" href="${escapeHtml(item.url)}" target="_blank" rel="noopener noreferrer">
        <span class="clip-thumb">
          <img src="${escapeHtml(item.thumbnail || "")}" alt="" width="640" height="360" loading="lazy" decoding="async" draggable="false">
          <span class="clip-badge">${escapeHtml(feed.label)}</span>
          ${seen ? '<span class="clip-seen">Visto</span>' : ""}
        </span>
        <span class="clip-info">
          <span class="clip-title">${escapeHtml(item.title || feed.label)}</span>
          <span class="clip-meta">${escapeHtml(meta)}</span>
        </span>
      </a>
    `;
    li.querySelector("a").addEventListener("click", () => markClipSeen(`${feed.label}:${item.id}`));
    grid.appendChild(li);
  });
  note.textContent = items.length === 1
    ? `El momento más reciente en ${feed.label}.`
    : `Los últimos ${items.length} momentos en ${feed.label}.`;
}

async function updateCommunityFeed(key, payload, items) {
  const slot = document.querySelector(`[data-network-feed="${key}"]`);
  if (!slot) return;
  if (payload.ok && items.length) {
    slot.textContent = `Último en ${FEEDS[key].label}: ${items[0].title || FEEDS[key].label}`;
    return;
  }
  const missing = Array.isArray(payload.missing) ? payload.missing : [];
  slot.textContent = missing.length
    ? `Sin momentos aquí. Faltan: ${missing.join(", ")}.`
    : (payload.message || `Abre ${FEEDS[key].label} para ver lo más reciente.`);
}

async function loadFeed(key) {
  const feed = FEEDS[key];
  const grid = document.getElementById(feed.grid);
  const note = document.getElementById(feed.note);
  if (!feed || !grid || !note) return;
  setFeedLoading(grid);
  note.textContent = `Cargando ${feed.label}…`;
  try {
    const response = await fetch(feed.endpoint, { headers: { Accept: "application/json" } });
    const payload = await response.json();
    const items = Array.isArray(payload && payload.items) ? payload.items.filter((item) => item && item.id && item.url) : [];
    updateCommunityFeed(key, payload || {}, items);
    if (payload && payload.ok && items.length) {
      renderFeedItems(feed, items);
      return;
    }
    renderFeedEmpty(feed, payload || {});
  } catch (error) {
    const fallback = {
      message: "No se pudo consultar este feed. Si abres la página como archivo local, usa el servidor de desarrollo.",
      profileUrl: feed.profileUrl,
      missing: [],
    };
    updateCommunityFeed(key, fallback, []);
    renderFeedEmpty(feed, fallback);
  }
}

function initializeFeedTabs() {
  const tabs = Array.from(document.querySelectorAll(".feed-tab"));
  if (!tabs.length) return;
  function activate(key) {
    tabs.forEach((tab) => {
      const active = tab.dataset.feed === key;
      tab.classList.toggle("is-active", active);
      tab.setAttribute("aria-selected", String(active));
      const panel = document.getElementById(`feed-${tab.dataset.feed}`);
      if (panel) panel.hidden = !active;
    });
  }
  tabs.forEach((tab) => {
    tab.addEventListener("click", () => activate(tab.dataset.feed));
  });
}

function loadAllFeeds() {
  Object.keys(FEEDS).forEach((key) => loadFeed(key));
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
  let orbs = [];
  let resizeTimer;
  const orbColors = ["#E1306C", "#5865F2", "#9146FF", "#53FC18", "#25F4EE"];

  class Particle {
    constructor() {
      this.reset();
    }
    reset() {
      this.x = Math.random() * width;
      this.y = Math.random() * height;
      this.vx = (Math.random() - 0.5) * 0.7;
      this.vy = (Math.random() - 0.5) * 0.7;
      this.size = Math.random() * 2.2 + 0.9;
      this.alpha = Math.random() * 0.4 + 0.1;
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
    if (isLowEnd) return 16;
    return width < 640 ? 28 : 56;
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
    const orbCount = width < 640 ? 3 : 5;
    orbs = Array.from({ length: orbCount }, (_, index) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: (width < 640 ? 70 : 110) + Math.random() * 50,
      vx: (Math.random() - 0.5) * 0.35,
      vy: (Math.random() - 0.5) * 0.35,
      color: orbColors[index % orbColors.length],
    }));
  }

  function animate() {
    ctx.clearRect(0, 0, width, height);
    orbs.forEach((orb) => {
      orb.x += orb.vx;
      orb.y += orb.vy;
      if (orb.x < -orb.r || orb.x > width + orb.r) orb.vx *= -1;
      if (orb.y < -orb.r || orb.y > height + orb.r) orb.vy *= -1;
      const gradient = ctx.createRadialGradient(orb.x, orb.y, 0, orb.x, orb.y, orb.r);
      gradient.addColorStop(0, orb.color);
      gradient.addColorStop(1, "transparent");
      ctx.globalAlpha = 0.12;
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(orb.x, orb.y, orb.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    });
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

function initializePhotoStage() {
  const image = document.getElementById("photoStageImage");
  const main = document.getElementById("photoStageMain");
  const thumbs = Array.from(document.querySelectorAll(".photo-thumb"));
  const lightbox = document.getElementById("photoLightbox");
  const lightboxImage = document.getElementById("lightboxImage");
  const lightboxCaption = document.getElementById("lightboxCaption");
  if (!image || !main || !thumbs.length || !lightbox || !lightboxImage || !lightboxCaption) return;

  const photos = thumbs.map((thumb, index) => {
    const img = thumb.querySelector("img");
    return {
      src: img ? img.getAttribute("src") : "",
      alt: `vaan.afk, foto ${index + 1}`,
    };
  });
  let index = 0;
  let startX = 0;

  function show(next) {
    index = (next + photos.length) % photos.length;
    image.style.opacity = "0.35";
    window.setTimeout(() => {
      image.src = photos[index].src;
      image.alt = photos[index].alt;
      image.style.opacity = "1";
    }, 120);
    thumbs.forEach((thumb, thumbIndex) => {
      const active = thumbIndex === index;
      thumb.classList.toggle("is-active", active);
      thumb.setAttribute("aria-selected", String(active));
      if (active) thumb.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
    });
    const hint = document.getElementById("photoStageHint");
    if (hint) hint.textContent = `Foto ${index + 1} de ${photos.length}. Elige una miniatura, usa las flechas, el teclado o desliza. Toca la foto para ampliarla.`;
  }

  function open() {
    lightboxImage.src = photos[index].src;
    lightboxImage.alt = photos[index].alt;
    lightboxCaption.textContent = `${photos[index].alt} · Escape para cerrar`;
    lightbox.showModal();
  }

  thumbs.forEach((thumb) => thumb.addEventListener("click", () => show(Number(thumb.dataset.index))));
  document.getElementById("photoPrev").addEventListener("click", () => show(index - 1));
  document.getElementById("photoNext").addEventListener("click", () => show(index + 1));
  main.addEventListener("click", open);
  main.addEventListener("pointerdown", (event) => { startX = event.clientX; });
  main.addEventListener("pointerup", (event) => {
    const delta = event.clientX - startX;
    if (Math.abs(delta) > 40) show(index + (delta < 0 ? 1 : -1));
  });
  document.getElementById("closeLightbox").addEventListener("click", () => lightbox.close());
  lightbox.addEventListener("click", (event) => { if (event.target === lightbox) lightbox.close(); });
  lightbox.addEventListener("close", () => { lightboxImage.removeAttribute("src"); });
  document.addEventListener("keydown", (event) => {
    if (lightbox.open) return;
    const gallery = document.getElementById("photoStage");
    if (!gallery || !gallery.contains(document.activeElement) && document.activeElement !== document.body) {
      if (!gallery || !gallery.matches(":hover")) return;
    }
    if (event.key === "ArrowLeft") show(index - 1);
    if (event.key === "ArrowRight") show(index + 1);
  });
}

function stateLabel(network) {
  if (!network) return "Desconocido";
  if (network.platform === "discord") {
    if (typeof network.viewers === "number") return `${network.viewers} en línea`;
    return "Desconocido";
  }
  if (network.state === "live") return "En directo";
  if (network.state === "offline") return "Fuera de directo";
  return "Desconocido";
}

function followerLabel(network) {
  if (!network || typeof network.followers !== "number") return "Seguidores no disponibles";
  if (network.platform === "discord") return `${network.followers} miembros`;
  return `${network.followers} seguidores`;
}

async function loadNetworkStatus() {
  try {
    const response = await fetch("/api/status", { headers: { Accept: "application/json" } });
    const payload = await response.json();
    const networks = payload && payload.networks ? payload.networks : {};
    Object.keys(networks).forEach((key) => {
      const network = networks[key];
      const chip = document.querySelector(`.live-chip[data-network="${key}"]`);
      if (chip) {
        chip.classList.toggle("is-live", network.state === "live");
        chip.classList.toggle("is-offline", network.state === "offline");
        chip.classList.toggle("is-unknown", network.state === "unknown");
        chip.classList.toggle("is-active", network.state === "active");
        const text = chip.querySelector(".live-chip-text");
        const labels = { tiktok: "TikTok", twitch: "Twitch", kick: "Kick", instagram: "Instagram", discord: "Discord" };
        const label = labels[key] || key;
        if (text) text.textContent = `${label} · ${stateLabel(network)}`;
        chip.title = network.message || "";
        if (network.watchUrl) chip.href = network.watchUrl;
      }
      const card = document.querySelector(`.social-card[data-platform="${key}"]`);
      if (card) {
        card.classList.toggle("is-live", network.state === "live");
        card.classList.toggle("is-offline", network.state === "offline");
        card.classList.toggle("is-unknown", network.state === "unknown");
        card.classList.toggle("is-active", network.state === "active");
      }
      const meta = document.querySelector(`[data-network-meta="${key}"]`);
      const extra = document.querySelector(`[data-network-extra="${key}"]`);
      const followStatus = document.querySelector(`[data-follow-status="${key}"]`);
      if (meta) meta.textContent = `${stateLabel(network)} · ${followerLabel(network)}`;
      if (followStatus) followStatus.textContent = `${stateLabel(network)} · ${followerLabel(network)}`;
      if (extra) {
        const missing = Array.isArray(network.missing) && network.missing.length
          ? ` Faltan: ${network.missing.join(", ")}.`
          : "";
        extra.textContent = `${network.message || ""}${missing}`.trim();
      }
    });
    const discordMeta = document.getElementById("discordBannerMeta");
    const meetCommunity = document.getElementById("meetCommunityMeta");
    if (networks.discord) {
      const members = typeof networks.discord.followers === "number" ? `${networks.discord.followers} miembros` : "miembros no disponibles";
      const online = typeof networks.discord.viewers === "number" ? `${networks.discord.viewers} en línea` : "presencia no disponible";
      const text = `Servidor de Discord · ${members} · ${online}. Avisos del directo, partidas y charla más cerca.`;
      if (discordMeta) discordMeta.textContent = text;
      if (meetCommunity) meetCommunity.textContent = `${members} · ${online}`;
    }
    const discordFeed = document.querySelector('[data-network-feed="discord"]');
    if (discordFeed && networks.discord) {
      discordFeed.textContent = networks.discord.message || "Servidor de Discord de la Comunidad del Machape.";
    }
    const instagramFeed = document.querySelector('[data-network-feed="instagram"]');
    if (instagramFeed && networks.instagram) {
      instagramFeed.textContent = typeof networks.instagram.followers === "number"
        ? `${networks.instagram.followers} seguidores en Instagram.`
        : "Instagram sigue siendo el lugar del día a día. Los seguidores se muestran solo si Meta los devuelve.";
    }
  } catch (error) {
    document.querySelectorAll(".live-chip-text").forEach((node) => {
      node.textContent = node.textContent.replace("…", "Desconocido");
    });
  }
}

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

function initializeReveal() {
  const nodes = document.querySelectorAll(".reveal");
  if (!nodes.length) return;
  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    nodes.forEach((node) => node.classList.add("is-visible"));
    return;
  }
  if (!("IntersectionObserver" in window)) {
    nodes.forEach((node) => node.classList.add("is-visible"));
    return;
  }
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.16, rootMargin: "0px 0px -8% 0px" });
  nodes.forEach((node) => observer.observe(node));
}

function initializeScrollProgress() {
  const bar = document.getElementById("scrollProgress");
  if (!bar) return;
  const update = () => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const ratio = max > 0 ? window.scrollY / max : 0;
    bar.style.width = `${Math.min(100, Math.max(0, ratio * 100))}%`;
  };
  update();
  window.addEventListener("scroll", update, { passive: true });
}

function initializeTilt() {
  if (!(window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches)) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  document.querySelectorAll(".social-card, .follow-card, .follow-hero, .meet-card").forEach((card) => {
    card.classList.add("tilt-card");
    card.addEventListener("pointermove", (event) => {
      const rect = card.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width - 0.5;
      const y = (event.clientY - rect.top) / rect.height - 0.5;
      card.style.transform = `translateY(-3px) rotateX(${(-y * 6).toFixed(2)}deg) rotateY(${(x * 8).toFixed(2)}deg)`;
    });
    card.addEventListener("pointerleave", () => {
      card.style.transform = "";
    });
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

  function syncFromScroll() {
    const header = document.querySelector(".topbar");
    const headerBottom = header ? header.getBoundingClientRect().bottom : 120;
    const marker = window.scrollY + headerBottom + 24;
    let current = sections[0];
    sections.forEach((section) => {
      if (section.offsetTop <= marker) current = section;
    });
    const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 8;
    if (atBottom) current = sections[sections.length - 1];
    if (current) activate(current.id);
  }
  syncFromScroll();
  window.addEventListener("scroll", syncFromScroll, { passive: true });
  links.forEach((link) => link.addEventListener("click", () => activate(link.dataset.section)));

  document.addEventListener("keydown", (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const target = event.target;
    if (target instanceof HTMLElement && (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName))) return;
    const key = event.key.toLowerCase();
    const index = { "1": 0, "2": 1, "3": 2, "4": 3, "5": 4 }[key];
    if (index !== undefined && links[index]) {
      event.preventDefault();
      links[index].click();
      const section = document.getElementById(links[index].dataset.section);
      if (section) section.scrollIntoView({ behavior: "smooth", block: "start" });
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
    if (!popover.contains(event.target) && !trigger.contains(event.target)) {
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
  const copyDiscord = document.getElementById("copyDiscord");
  if (copyDiscord) {
    copyDiscord.addEventListener("click", async () => {
      const copied = await copyText(LINKS.discord);
      copyDiscord.classList.toggle("is-copied", copied);
      showToast(copied ? "Invitación de Discord copiada." : "No se pudo copiar la invitación.");
      setTimeout(() => copyDiscord.classList.remove("is-copied"), 1800);
    });
  }

  document.getElementById("resetPreferences").addEventListener("click", () => {
    resetAllPreferences();
  });

  ["tiktok", "twitch", "instagram", "kick", "discord"].forEach((platform) => {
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

  initializeCardStack();
  initializePhotoStage();
  initializeNavigation();
  initializeReveal();
  initializeScrollProgress();
  initializeTilt();
  initializeFeedTabs();
  updateCountdown();
  setInterval(updateCountdown, 1000);
  registerServiceWorker();

  loadFavorites();
  loadClipsSeen();
  loadAllFeeds();
  loadNetworkStatus();
  setInterval(loadNetworkStatus, 60000);
}

document.addEventListener("DOMContentLoaded", initialize, { once: true });