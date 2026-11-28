/* ============================================================
   raccoon-social-hub — v6: card stack drag, blue accent, theme only
   ============================================================ */

const LINKS = {
  tiktok: "https://www.tiktok.com/@vaan.afk",
  instagram: "https://www.instagram.com/vaan.afk/",
  kick: "https://kick.com/vaanafk",
  discord: "https://discord.gg/sa5GYwuwv6",
};

const STORAGE_THEME = "vaan.theme";

// ---------- Validación ----------
(function validateLinks() {
  Object.entries(LINKS).forEach(([key, url]) => {
    if (typeof url !== "string" || !/^https?:\/\/.+/.test(url)) {
      console.warn(`[links] URL inválida para "${key}":`, url);
    }
  });
})();

// ---------- Tema ----------
function applyTheme(theme) {
  const t = theme === "light" ? "light" : "dark";
  document.documentElement.setAttribute("data-theme", t);
  const toggle = document.getElementById("themeToggle");
  if (toggle) toggle.setAttribute("aria-pressed", t === "dark" ? "true" : "false");
  try { localStorage.setItem(STORAGE_THEME, t); } catch (e) {}
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", t === "dark" ? "#141518" : "#F5F4F0");
}
function initTheme() {
  let theme = null;
  try { theme = localStorage.getItem(STORAGE_THEME); } catch (e) {}
  if (!theme) {
    theme = (window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches) ? "light" : "dark";
  }
  applyTheme(theme);
}

// ---------- Copiado ----------
const toast = document.getElementById("toast");
let toastTimer = null;
function showToast(message) {
  if (!toast) return;
  toast.textContent = message;
  toast.hidden = false;
  void toast.offsetWidth;
  toast.classList.add("is-visible");
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.classList.remove("is-visible");
    setTimeout(() => { toast.hidden = true; }, 180);
  }, 2000);
}
async function copyToClipboard(text) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch (e) {}
  try {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.top = "-9999px";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(ta);
    return ok;
  } catch (e) {
    return false;
  }
}

// ---------- Countdown México ----------
function mxNow() {
  return new Date(new Date().toLocaleString("en-US", { timeZone: "America/Mexico_City" }));
}
function isLiveWindow() {
  const n = mxNow();
  const start = new Date(n); start.setHours(21, 0, 0, 0);
  const end = new Date(n); end.setHours(23, 59, 59, 999);
  return n >= start && n <= end;
}
function nextStreamTarget() {
  const n = mxNow();
  const t = new Date(n);
  t.setHours(21, 0, 0, 0);
  if (n >= t) t.setDate(t.getDate() + 1);
  return t;
}

const RING_CIRC = 2 * Math.PI * 70;
function tickCountdown() {
  const card = document.querySelector(".card-countdown");
  const ring = document.getElementById("ringProgress");
  const liveBadge = document.getElementById("liveBadge");
  if (!card) return;

  if (isLiveWindow()) {
    card.classList.add("is-live");
    if (liveBadge) { liveBadge.classList.add("is-live"); liveBadge.textContent = "EN VIVO"; }
    if (ring) ring.style.strokeDashoffset = "0";
    return;
  }
  card.classList.remove("is-live");
  if (liveBadge) { liveBadge.classList.remove("is-live"); liveBadge.textContent = "OFFLINE"; }

  const target = nextStreamTarget();
  const diff = target - mxNow();
  const totalSec = Math.max(0, Math.floor(diff / 1000));
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  const str = [h, m, s].map((x) => String(x).padStart(2, "0")).join("");
  const ids = ["cdH1", "cdH2", "cdM1", "cdM2", "cdS1", "cdS2"];
  str.split("").forEach((ch, i) => {
    const el = document.getElementById(ids[i]);
    if (el && el.textContent !== ch) {
      el.textContent = ch;
      if (typeof anime !== "undefined" && !prefersReducedMotion()) {
        anime({ targets: el, scale: [1, 1.3, 1], duration: 280, easing: "easeOutElastic(1, .6)" });
      }
    }
  });

  if (ring) {
    const elapsed = 86400 - totalSec;
    const frac = Math.min(1, Math.max(0, elapsed / 86400));
    const offset = RING_CIRC * (1 - frac);
    ring.style.strokeDashoffset = String(offset);
  }
}

function prefersReducedMotion() {
  return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

// ---------- Card stack (baraja) ----------
const STACK_TRANSFORMS = [
  { x: 0, y: 0, rot: 0, scale: 1, z: 5, opacity: 1 },
  { x: 6, y: 6, rot: 2, scale: 0.97, z: 4, opacity: 0.85 },
  { x: 12, y: 12, rot: 4, scale: 0.94, z: 3, opacity: 0.7 },
  { x: 18, y: 18, rot: 6, scale: 0.91, z: 2, opacity: 0.55 },
  { x: 24, y: 24, rot: 8, scale: 0.88, z: 1, opacity: 0.4 },
];

function initCardStack() {
  const stack = document.getElementById("vaanCarousel");
  if (!stack) return;
  const cards = Array.from(stack.querySelectorAll(".card-stack-card"));
  if (!cards.length) return;
  let order = cards.slice();
  let isDragging = false;
  let startX = 0;
  let currentX = 0;
  let dragCard = null;

  function renderStack() {
    order.forEach((card, i) => {
      const t = STACK_TRANSFORMS[i] || STACK_TRANSFORMS[STACK_TRANSFORMS.length - 1];
      card.style.zIndex = t.z;
      card.style.opacity = t.opacity;
      card.style.transform = `translate(${t.x}px, ${t.y}px) rotate(${t.rot}deg) scale(${t.scale})`;
      card.classList.toggle("is-front", i === 0);
    });
  }
  renderStack();

  function onPointerDown(e) {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    if (!order[0].contains(e.target)) return;
    isDragging = true;
    dragCard = order[0];
    startX = e.clientX;
    currentX = 0;
    try { dragCard.setPointerCapture(e.pointerId); } catch (err) {}
    stack.classList.add("is-dragging");
    dragCard.style.transition = "none";
  }
  function onPointerMove(e) {
    if (!isDragging || !dragCard) return;
    currentX = e.clientX - startX;
    const rot = currentX / 18;
    dragCard.style.transform = `translate(${currentX}px, ${Math.abs(currentX) * 0.05}px) rotate(${rot}deg) scale(1)`;
  }
  function onPointerUp(e) {
    if (!isDragging || !dragCard) return;
    isDragging = false;
    stack.classList.remove("is-dragging");
    dragCard.style.transition = "";
    const threshold = 60;
    if (Math.abs(currentX) > threshold) {
      const dir = currentX > 0 ? 1 : -1;
      if (typeof anime !== "undefined" && !prefersReducedMotion()) {
        anime({
          targets: dragCard,
          translateX: dir * 420,
          opacity: 0,
          rotate: dir * 18,
          duration: 260,
          easing: "easeInQuad",
          complete: () => {
            order.push(order.shift());
            renderStack();
          }
        });
      } else {
        order.push(order.shift());
        renderStack();
      }
    } else {
      if (typeof anime !== "undefined" && !prefersReducedMotion()) {
        anime({
          targets: dragCard,
          translateX: 0,
          translateY: 0,
          rotate: 0,
          scale: 1,
          duration: 320,
          easing: "easeOutElastic(1, .6)"
        });
      } else {
        renderStack();
      }
    }
    currentX = 0;
    dragCard = null;
  }
  function onPointerCancel() {
    if (!isDragging) return;
    isDragging = false;
    stack.classList.remove("is-dragging");
    if (dragCard) dragCard.style.transition = "";
    renderStack();
    currentX = 0;
    dragCard = null;
  }

  stack.addEventListener("pointerdown", onPointerDown);
  window.addEventListener("pointermove", onPointerMove);
  window.addEventListener("pointerup", onPointerUp);
  window.addEventListener("pointercancel", onPointerCancel);
}

// ---------- Spotlight ----------
function initSpotlight() {
  const cards = document.querySelectorAll(".card, .social-card, .discord-card");
  cards.forEach((card) => {
    const spot = card.querySelector(".spotlight");
    if (!spot) return;
    const color = card.getAttribute("data-spot");
    if (color) spot.style.backgroundColor = color;
    card.addEventListener("mousemove", (e) => {
      const rect = card.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      spot.style.left = x + "px";
      spot.style.top = y + "px";
    });
  });
}

// ---------- Animaciones de entrada ----------
function runEntranceAnimations() {
  if (prefersReducedMotion()) {
    document.querySelectorAll(".anim").forEach((el) => { el.style.opacity = 1; });
    return;
  }
  if (typeof anime === "undefined") {
    document.querySelectorAll(".anim").forEach((el) => { el.style.opacity = 1; });
    return;
  }
  const tl = anime.timeline({ easing: "easeOutExpo" });
  tl.add({ targets: ".card-identity", opacity: [0, 1], translateY: [24, 0], duration: 700, delay: 120 })
    .add({ targets: ".card-countdown", opacity: [0, 1], translateY: [24, 0], duration: 700 }, "-=520")
    .add({ targets: ".card-about", opacity: [0, 1], translateY: [24, 0], duration: 600 }, "-=480")
    .add({ targets: ".socials", opacity: [0, 1], translateY: [16, 0], duration: 400 }, "-=420")
    .add({ targets: ".social-card, .discord-card", opacity: [0, 1], translateY: [20, 0], duration: 520, delay: anime.stagger(90) }, "-=360")
    .add({ targets: ".footer-text", opacity: [0, 1], translateY: [12, 0], duration: 500 }, "-=200");
}

// ---------- Init ----------
document.addEventListener("DOMContentLoaded", () => {
  initTheme();

  const toggle = document.getElementById("themeToggle");
  if (toggle) {
    toggle.addEventListener("click", () => {
      const current = document.documentElement.getAttribute("data-theme");
      applyTheme(current === "dark" ? "light" : "dark");
    });
  }

  const copyBtn = document.querySelector(".copy-btn");
  if (copyBtn) {
    copyBtn.addEventListener("click", async (e) => {
      e.preventDefault();
      e.stopPropagation();
      const url = copyBtn.getAttribute("data-copy") || LINKS.discord;
      const ok = await copyToClipboard(url);
      if (ok) {
        copyBtn.classList.add("is-copied");
        setTimeout(() => copyBtn.classList.remove("is-copied"), 1600);
      }
      showToast(ok ? "Enlace copiado" : "No se pudo copiar");
    });
  }

  const aboutToggle = document.getElementById("aboutToggle");
  const aboutCard = document.getElementById("aboutCard");
  const aboutContent = document.getElementById("aboutContent");
  if (aboutToggle && aboutContent) {
    aboutToggle.addEventListener("click", () => {
      const open = aboutCard.classList.toggle("is-open");
      aboutToggle.setAttribute("aria-expanded", open ? "true" : "false");
      if (open) {
        aboutContent.hidden = false;
        if (typeof anime !== "undefined" && !prefersReducedMotion()) {
          anime({ targets: aboutContent, opacity: [0, 1], translateY: [-8, 0], duration: 320, easing: "easeOutExpo" });
        }
      } else {
        aboutContent.hidden = true;
      }
    });
  }

  document.querySelectorAll("a[href^='http']").forEach((a) => {
    a.setAttribute("target", "_blank");
    a.setAttribute("rel", "noopener noreferrer");
  });

  initSpotlight();
  initCardStack();

  tickCountdown();
  setInterval(tickCountdown, 1000);

  runEntranceAnimations();
});