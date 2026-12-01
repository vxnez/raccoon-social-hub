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
const STORAGE_VISIT_COUNT = "vaan.visitCount";
const RING_CIRCUMFERENCE = 2 * Math.PI * 74;
const toast = document.getElementById("toast");
let toastTimer;
let reminderTimer;
let favorites = new Set();
let clipsSeen = new Set();
let visitCount = 0;

function showToast(message) {
  if (!toast) return;
  toast.textContent = message;
  toast.hidden = false;
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toast.hidden = true; }, 2600);
}

function readPreference(key) {
  try {
    return localStorage.getItem(key);
  } catch (error) {
    console.error(`No se pudo leer la preferencia "${key}".`, error);
    return null;
  }
}

function writePreference(key, value) {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch (error) {
    console.error(`No se pudo guardar la preferencia "${key}".`, error);
    showToast("No se pudo guardar esta preferencia en el dispositivo.");
    return false;
  }
}

function loadFavorites() {
  try {
    const raw = localStorage.getItem(STORAGE_FAVORITES);
    if (raw) {
      const arr = JSON.parse(raw);
      if (Array.isArray(arr)) favorites = new Set(arr);
    }
  } catch (error) {
    console.error("No se pudieron cargar los favoritos.", error);
  }
}

function saveFavorites() {
  try {
    writePreference(STORAGE_FAVORITES, JSON.stringify([...favorites]));
  } catch (error) {
    console.error("No se pudieron guardar los favoritos.", error);
  }
}

function loadClipsSeen() {
  try {
    const raw = localStorage.getItem(STORAGE_CLIPS_SEEN);
    if (raw) {
      const arr = JSON.parse(raw);
      if (Array.isArray(arr)) clipsSeen = new Set(arr);
    }
  } catch (error) {
    console.error("No se pudo cargar el historial de clips.", error);
  }
}

function saveClipsSeen() {
  try {
    writePreference(STORAGE_CLIPS_SEEN, JSON.stringify([...clipsSeen]));
  } catch (error) {
    console.error("No se pudo guardar el historial de clips.", error);
  }
}

function loadVisitCount() {
  try {
    const raw = localStorage.getItem(STORAGE_VISIT_COUNT);
    visitCount = raw ? parseInt(raw, 10) || 0 : 0;
    visitCount += 1;
    writePreference(STORAGE_VISIT_COUNT, String(visitCount));
  } catch (error) {
    console.error("No se pudo cargar el contador de visitas.", error);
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

function isClipSeen(clipId) {
  return clipsSeen.has(clipId);
}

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
    applyTheme("dark", true);
    renderVisitCount();
    showToast("Preferencias restablecidas.");
  } catch (error) {
    console.error("No se pudieron restablecer las preferencias.", error);
    showToast("No se pudieron restablecer las preferencias.");
  }
}

const THEME_ICONS = {
  dark: "M20.2 15.1A8.4 8.4 0 0 1 8.9 3.8 8.8 8.8 0 1 0 20.2 15.1Z", // luna (modo oscuro, mostrar sol al pulsar)
  light: "M12 2v2M12 20v2M4.93 4.93l1.42 1.42M17.65 17.65l1.42 1.42M2 12h2M20 12h2M4.93 19.07l1.42-1.42M17.65 6.35l1.42-1.42", // sol (modo claro, mostrar luna al pulsar)
};

function applyTheme(theme, persist) {
  const selected = theme === "light" ? "light" : "dark";
  document.documentElement.dataset.theme = selected;
  const toggle = document.getElementById("themeToggle");
  const themeIcon = document.getElementById("themeIcon");
  if (toggle) {
    const lightMode = selected === "light";
    toggle.setAttribute("aria-pressed", String(lightMode));
    toggle.setAttribute("aria-label", lightMode ? "Cambiar a modo oscuro" : "Cambiar a modo claro");
  }
  if (themeIcon) {
    const nextIcon = THEME_ICONS[lightMode ? "dark" : "light"];
    // Forzar actualización del icono via attribute + morphTo para garantizar re-render
    themeIcon.setAttribute("icon", nextIcon);
    if (typeof themeIcon.morphTo === "function") {
      themeIcon.morphTo(nextIcon);
    }
  }
  const themeColor = document.querySelector('meta[name="theme-color"]');
  if (themeColor) themeColor.content = selected === "dark" ? "#141518" : "#f3f4f6";
  if (persist) writePreference(STORAGE_THEME, selected);
}

function initializeTheme() {
  const preference = readPreference(STORAGE_THEME);
  const systemPrefersLight = window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches;
  applyTheme(preference || (systemPrefersLight ? "light" : "dark"), false);
}

async function copyText(text) {
  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch (error) {
      console.warn("El portapapeles del navegador rechazó la copia; se intentará el método alternativo.", error);
    }
  }

  const field = document.createElement("textarea");
  field.value = text;
  field.setAttribute("readonly", "");
  field.style.position = "fixed";
  field.style.opacity = "0";
  document.body.appendChild(field);
  field.select();
  let copied = false;
  try {
    copied = document.execCommand("copy");
  } catch (error) {
    console.error("No se pudo copiar el texto al portapapeles.", error);
  } finally {
    field.remove();
  }
  return copied;
}

function getZonedParts(date, timeZone) {
  const values = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  return Object.fromEntries(values.filter((part) => part.type !== "literal").map((part) => [part.type, Number(part.value)]));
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
  const panel = document.querySelector(".countdown-panel");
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
  const hoursNode = document.getElementById("cdHours");
  const minutesNode = document.getElementById("cdMinutes");
  const secondsNode = document.getElementById("cdSeconds");
  if (hoursNode) hoursNode.textContent = String(hours).padStart(2, "0");
  if (minutesNode) minutesNode.textContent = String(minutes).padStart(2, "0");
  if (secondsNode) secondsNode.textContent = String(seconds).padStart(2, "0");

  const elapsed = Math.max(0, 86400 - remaining);
  const progress = Math.min(1, elapsed / 86400);
  const ring = document.getElementById("ringProgress");
  if (ring) ring.style.strokeDashoffset = String(RING_CIRCUMFERENCE * (1 - progress));
}

function icsLocalDate(date) {
  const parts = getZonedParts(date, TIME_ZONE);
  const pad = (value) => String(value).padStart(2, "0");
  return `${parts.year}${pad(parts.month)}${pad(parts.day)}T${pad(parts.hour)}${pad(parts.minute)}${pad(parts.second)}`;
}

function icsUtcDate(date) {
  return date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

function downloadCalendarEvent() {
  const start = nextStreamAt();
  const contents = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//vaan.afk//Recordatorio de directo//ES",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VTIMEZONE",
    "TZID:America/Mexico_City",
    "X-LIC-LOCATION:America/Mexico_City",
    "BEGIN:STANDARD",
    "TZOFFSETFROM:-0600",
    "TZOFFSETTO:-0600",
    "TZNAME:CST",
    "DTSTART:19700101T000000",
    "END:STANDARD",
    "END:VTIMEZONE",
    "BEGIN:VEVENT",
    "UID:vaan-afk-daily-stream@vaan.afk",
    `DTSTAMP:${icsUtcDate(new Date())}`,
    `DTSTART;TZID=America/Mexico_City:${icsLocalDate(start)}`,
    "DURATION:PT2H",
    "RRULE:FREQ=DAILY",
    "SUMMARY:Directo diario de vaan.afk",
    "DESCRIPTION:Comienza en TikTok y Twitch a las 21:00, hora de México.",
    `URL:${LINKS.twitch}`,
    "BEGIN:VALARM",
    "TRIGGER:-PT10M",
    "ACTION:DISPLAY",
    "DESCRIPTION:El directo de vaan.afk comienza en 10 minutos.",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
    "",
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

async function shareProfile() {
  const shareData = { title: "vaan.afk", text: "Directos, redes y comunidad Vanchos", url: window.location.href };
  if (navigator.share && (!navigator.canShare || navigator.canShare(shareData))) {
    try {
      await navigator.share(shareData);
      return;
    } catch (error) {
      if (error.name === "AbortError") return;
      console.warn("No se pudo abrir el menú para compartir.", error);
    }
  }
  const copied = await copyText(window.location.href);
  showToast(copied ? "Enlace del perfil copiado." : "No se pudo compartir ni copiar el enlace.");
}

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
  } catch (error) {
    console.error("No se pudo mostrar el recordatorio del directo.", error);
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
    try {
      permission = await Notification.requestPermission();
    } catch (error) {
      console.error("No se pudo solicitar permiso para las notificaciones.", error);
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
      document.getElementById("themeToggle").click();
    }
  });
}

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

function initialize() {
  initializeTheme();
  document.getElementById("themeToggle").addEventListener("click", () => {
    const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    applyTheme(next, true);
  });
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

async function loadTwitchClips() {
  const grid = document.getElementById("clipsGrid");
  const note = document.getElementById("clipsNote");
  if (!grid || !note) return;

  const CLIP_LIMIT = 5;
  const TWITCH_LOGIN = "vaanafk";
  const TWITCH_CLIPS_URL = `https://www.twitch.tv/${TWITCH_LOGIN}/clips?range=all`;

  function setLoading() {
    grid.innerHTML = `<li style="grid-column: 1 / -1; text-align: center; color: var(--muted); font-size: 13px; padding: 24px 0;">Cargando clips recientes de Twitch…</li>`;
  }

  function setError(message) {
    grid.innerHTML = `<li style="grid-column: 1 / -1; text-align: center; color: var(--dim); font-size: 12px; padding: 24px 0;">${message}</li>`;
    note.textContent = "No se pudieron cargar los clips de Twitch en este momento.";
  }

  function renderClips(clips) {
    if (!clips || clips.length === 0) {
      setError("No hay clips recientes disponibles.");
      return;
    }
    grid.innerHTML = "";
    clips.slice(0, CLIP_LIMIT).forEach((clip) => {
      const li = document.createElement("li");
      const thumbnail = clip.thumbnail_url || "";
      // Twitch thumbnails son templates: reemplazar {width}x{height}
      const thumbUrl = thumbnail.replace("{width}", "480").replace("{height}", "270");
      const createdAt = clip.created_at ? new Date(clip.created_at).toLocaleDateString("es-MX", { day: "numeric", month: "short", year: "numeric" }) : "";
      const duration = clip.duration ? `${Math.floor(clip.duration / 60)}:${String(clip.duration % 60).padStart(2, "0")}` : "";
      const views = clip.view_count ? `· ${clip.view_count} vistas` : "";
      const isSeen = isClipSeen(clip.id);
      li.innerHTML = `
        <a class="clip-card" href="${clip.url}" target="_blank" rel="noopener noreferrer" aria-label="Clip de Twitch: ${escapeHtml(clip.title)}" data-clip-id="${escapeHtml(clip.id)}">
          <span class="clip-thumb" aria-hidden="true">
            <img src="${escapeHtml(thumbUrl)}" alt="${escapeHtml(clip.title)}" loading="lazy" decoding="async" draggable="false">
            <span class="clip-badge clip-badge-twitch">Twitch</span>
            <span class="clip-external" aria-label="Se abre en Twitch (nueva pestaña)">↗</span>
            ${isSeen ? '<span class="clip-seen">Visto</span>' : ""}
          </span>
          <span class="clip-info">
            <span class="clip-title">${escapeHtml(clip.title)}</span>
            <span class="clip-meta">${createdAt} ${views} ${duration ? "· " + duration : ""}</span>
          </span>
          <morph-icon class="clip-arrow" icon="M7 17 17 7M7 7h10v10" size="18" label=""></morph-icon>
        </a>
      `;
      li.querySelector("a").addEventListener("click", () => {
        markClipSeen(clip.id);
        const seenBadge = li.querySelector(".clip-seen");
        if (seenBadge) seenBadge.hidden = false;
      });
      grid.appendChild(li);
    });
    note.textContent = `Últimos ${clips.length} clips de vaan.afk en Twitch.`;
  }

  function escapeHtml(text) {
    const div = document.createElement("div");
    div.textContent = text ?? "";
    return div.innerHTML;
  }

  setLoading();

  try {
    // Intento 1: API pública de Twitch (requiere Client-ID, puede fallar sin credenciales)
    const clientId = "kimne78jy33v9b5t1r2c4w6n7z8e3q"; // Client-ID público de ejemplo (Twitch embed)
    const usersResp = await fetch(`https://api.twitch.tv/helix/users?login=${TWITCH_LOGIN}`, {
      headers: { "Client-ID": clientId },
    });
    if (!usersResp.ok) throw new Error(`No se pudo obtener el canal de Twitch (${usersResp.status})`);
    const usersData = await usersResp.json();
    const broadcasterId = usersData.data && usersData.data[0] ? usersData.data[0].id : null;
    if (!broadcasterId) throw new Error("No se encontró el canal de Twitch.");

    const clipsResp = await fetch(
      `https://api.twitch.tv/helix/clips?broadcaster_id=${broadcasterId}&first=${CLIP_LIMIT}`,
      { headers: { "Client-ID": clientId } },
    );
    if (!clipsResp.ok) throw new Error(`No se pudieron obtener los clips (${clipsResp.status})`);
    const clipsData = await clipsResp.json();
    renderClips(clipsData.data || []);
  } catch (error) {
    console.warn("No se pudieron cargar los clips de Twitch vía API.", error);
    // Intento 2: fallback informativo (sitio estático sin backend no puede sortear CORS de la web de Twitch)
    setError("Los clips de Twitch no pudieron cargarse (sitio estático sin backend). Visita el canal de Twitch para ver los clips.");
  }
}

document.addEventListener("DOMContentLoaded", initialize, { once: true });
