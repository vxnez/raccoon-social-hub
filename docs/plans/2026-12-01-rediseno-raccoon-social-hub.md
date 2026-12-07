# Rediseño y mejora drástica de raccoon-social-hub

> **For agentic workers:** REQUIRED SUB-SKILL: Use executing-plans to implement this plan task-by-task. Steps use checkbox (`- [x]`) syntax for tracking.

**Goal:** Auditar y mejorar drasticamente la página web raccoon-social-hub (HTML/CSS/JS/PWA), aplicando mejores prácticas de diseño frontend, accesibilidad, SEO y rendimiento, y subir los cambios a GitHub (origin/main).

**Architecture:** Sitio estático de una sola página (index.html + styles.css + app.js + PWA). Se conserva la identidad y el contenido actual (marca vaan.afk, cuenta regresiva de directo 21:00 MX, carrusel de fotos, redes sociales, PWA con service worker). Se añaden capas de SEO (meta og/twitter, canonical, JSON-LD), accesibilidad (skip link, focus management), rendimiento (imágenes, fuentes, preload) y un rediseño visual moderno (tipografía, animaciones sutiles, estados hover, micro-interacciones) sin cambiar la estructura de navegación ni los enlaces existentes.

**Tech Stack:** HTML5, CSS3 (custom properties, grid, flexbox), JavaScript vanilla (ES modules), PWA (manifest.webmanifest, sw.js), morphicons (iconos animados).

---

### Task 1: Auditoría y documentación del estado actual

**Files:**
- Read: `index.html`, `styles.css`, `app.js`, `manifest.webmanifest`, `sw.js`, `package.json`

- [x] **Step 1: Revisar index.html y anotar hallazgos (SEO, a11y, semántica)**

Leer el HTML completo. Anotar: faltan og:image, twitter:image, canonical, robots, JSON-LD; no hay skip link; faltan tamaños de icono PNG en el manifest; algunas imágenes sin dimensiones explícitas.

- [x] **Step 2: Revisar styles.css y anotar hallazgos (rendimiento, diseño, responsive)**

Leer el CSS completo. Anotar: custom properties bien definidos para dark/light, prefers-reduced-motion presente, media queries para móvil, grid.svg como fondo, sin font-display optimizado en preload de fuentes.

- [x] **Step 3: Revisar app.js y sw.js y anotar hallazgos (PWA, lógica, rendimiento)**

Leer ambos archivos. Anotar: SW con caché de shell estático, notificaciones, recordatorio de directo; app.js con countdown, card stack, navegación por teclado, IntersectionObserver.

- [x] **Step 4: Commit de auditoría**

```bash
git add -A
git commit -m "docs: registrar auditoría inicial de raccoon-social-hub"
```

---

### Task 2: SEO y metadatos sociales

**Files:**
- Modify: `index.html`

- [x] **Step 1: Añadir canonical, robots y meta adicionales**

Añadir `<link rel="canonical" href="https://vxnez.github.io/raccoon-social-hub/">`, `<meta name="robots" content="index, follow">`, y meta `og:url`, `og:site_name`, `twitter:site`, `twitter:creator`.

- [x] **Step 2: Añadir og:image y twitter:image**

Añadir `<meta property="og:image" content="assets/og-image.png">` y `<meta name="twitter:image" content="assets/og-image.png">` (se crea el asset en Task 4).

- [x] **Step 3: Añadir JSON-LD estructurado (Persona)**

Añadir `<script type="application/ld+json">` con @type Person, nombre vaan.afk, descripción, URLs de redes sociales, imagen.

- [x] **Step 4: Commit de SEO**

```bash
git add index.html
git commit -m "feat(seo): añadir canonical, og/twitter images, robots y JSON-LD"
```

---

### Task 3: Accesibilidad y navegación por teclado

**Files:**
- Modify: `index.html`, `styles.css`

- [x] **Step 1: Añadir skip-to-content link**

Añadir `<a class="skip-link" href="#main-content">Saltar al contenido</a>` al inicio de `<body>` y estilos correspondientes en CSS (oculto por defecto, visible al focus).

- [x] **Step 2: Mejorar ARIA y focus visible**

Añadir `id="main-content"` a `<main>`, revisar `aria-label` en botones de icono, asegurar `focus-visible` consistente, añadir `aria-current` en dock activo.

- [x] **Step 3: Commit de accesibilidad**

```bash
git add index.html styles.css
git commit -m "feat(a11y): añadir skip link y mejorar ARIA/focus"
```

---

### Task 4: Rendimiento — imágenes y fuentes

**Files:**
- Create: `assets/og-image.png` (generar imagen para redes sociales)
- Modify: `index.html`, `styles.css`

- [x] **Step 1: Generar og-image.png**

Crear imagen 1200x630 para Open Graph/Twitter con la marca vaan.afk (raccoon, colores de marca, texto "Directos, redes y comunidad Vanchos").

- [x] **Step 2: Optimizar imágenes del carrusel (vaan (1-5).jpg)**

Añadir `width` y `height` explícitas a las imágenes del carrusel, asegurar `loading="lazy"` en todas excepto la primera (`fetchpriority="high"`).

- [x] **Step 3: Optimizar carga de fuentes (font-display, preload)**

Añadir `font-display: swap` implícito vía Google Fonts (ya usa display=swap), preload de la fuente Plus Jakarta Sans woff2 si es posible, o mantener preconnect.

- [x] **Step 4: Commit de rendimiento**

```bash
git add assets/og-image.png index.html styles.css
git commit -m "perf: optimizar imágenes, fuentes y metadatos de rendimiento"
```

---

### Task 5: Rediseño visual (capa de diseño drástica)

**Files:**
- Modify: `styles.css`

- [x] **Step 1: Refinar sistema de tokens (colores, tipografía, espaciado)**

Actualizar `--radius`, `--shadow`, añadir tokens de transición, elevación, y paleta de acento más refinada. Mantener dark/light.

- [x] **Step 2: Mejorar tipografía y jerarquía**

Ajustar escalas de `h1`, `h2`, `eyebrow`, cuerpo; mejorar `line-height`, `letter-spacing`; jerarquía visual más clara en About y Comunidad.

- [x] **Step 3: Pulir componentes (paneles, botones, badges, tarjetas sociales)**

Refinar bordes, sombras, estados hover/active, transiciones suaves, badges de directo más llamativos, tarjetas sociales con mejor jerarquía de icono/título.

- [x] **Step 4: Añadir animaciones sutiles (entrada, hover, countdown)**

Keyframes para fade-in de paneles al cargar, pulso del punto de estado en directo, animación del anillo de cuenta regresiva, micro-interacciones en botones.

- [x] **Step 5: Commit de rediseño visual**

```bash
git add styles.css
git commit -m "feat(design): rediseño visual con tokens refinados, tipografía y animaciones"
```

---

### Task 6: PWA — manifest y service worker

**Files:**
- Modify: `manifest.webmanifest`, `sw.js`

- [x] **Step 1: Añadir iconos PNG de fallback al manifest**

Añadir entradas de icono en varios tamaños (192, 512) con propósito any/maskable (usando assets existentes o generando PNG).

- [x] **Step 2: Mejorar estrategias de caché del service worker**

Añadir caché en tiempo de ejecución para imágenes y fuentes, estrategia stale-while-revalidate para assets no críticos.

- [x] **Step 3: Commit de PWA**

```bash
git add manifest.webmanifest sw.js
git commit -m "feat(pwa): iconos PNG en manifest y caché de tiempo de ejecución en SW"
```

---

### Task 7: Funcionalidades adicionales (opcional, de alto impacto)

**Files:**
- Modify: `index.html`, `app.js`, `styles.css`

- [x] **Step 1: Añadir indicador de estado en vivo basado en hora real**

Refinar el countdown para mostrar "En directo" con más precisión y añadir badge animado cuando es hora de directo.

- [x] **Step 2: Añadir sección de clips recientes / destacados (placeholder visual)**

Añadir una sección ligera de "Clips recientes" con tarjetas placeholder (sin depender de API externa).

- [x] **Step 3: Commit de funcionalidades**

```bash
git add index.html app.js styles.css
git commit -m "feat: indicador de directo y sección de clips recientes"
```

---

### Task 8: Pruebas, revisión final y despliegue a Git

**Files:**
- Modify: todos los archivos cambiados

- [x] **Step 1: Verificación local (abrir index.html, revisar consola, responsive)**

Abrir la página en navegador, revisar errores de consola, probar modo claro/oscuro, navegación por teclado, carrusel, PWA (manifest válido).

- [x] **Step 2: Revisar cambios pendientes y hacer commit final**

```bash
git add -A
git commit -m "chore: limpieza final antes del despliegue"
```

- [x] **Step 3: Subir a GitHub (origin/main)**

```bash
git push origin main
```

- [x] **Step 4: Confirmar despliegue exitoso**

Verificar que `git status` esté limpio y que el remoto refleje los cambios.

---

**Criterios de aceptación:**
- [x] Página carga sin errores de consola
- [x] Meta tags SEO (canonical, og, twitter, robots, JSON-LD) presentes
- [x] Skip link funcional y focus visible claro
- [x] Modo claro/oscuro funcionando
- [x] PWA instalable (manifest válido, SW registrado)
- [x] Cambios subidos a `origin/main` en GitHub
