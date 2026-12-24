const http = require("http");
const fs = require("fs");
const path = require("path");
const { URL } = require("url");

const ROOT = path.join(__dirname, "..");
const PORT = Number(process.env.PORT) || 4173;

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".ico": "image/x-icon",
};

const routes = {
  "/api/feeds/twitch": require("../api/feeds/twitch"),
  "/api/feeds/kick": require("../api/feeds/kick"),
  "/api/feeds/tiktok": require("../api/feeds/tiktok"),
  "/api/status": require("../api/status"),
};

function sendFile(res, filePath) {
  fs.readFile(filePath, (error, data) => {
    if (error) {
      res.statusCode = 404;
      res.end("No encontrado");
      return;
    }
    res.statusCode = 200;
    res.setHeader("Content-Type", TYPES[path.extname(filePath)] || "application/octet-stream");
    res.end(data);
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://127.0.0.1:${PORT}`);
  const handler = routes[url.pathname];
  if (handler) {
    res.status = (code) => { res.statusCode = code; return res; };
    res.json = (body) => {
      res.setHeader("Content-Type", "application/json; charset=utf-8");
      res.end(JSON.stringify(body));
    };
    try {
      await handler(req, res);
    } catch (error) {
      res.statusCode = 500;
      res.end("Error del servidor");
    }
    return;
  }

  let relative = decodeURIComponent(url.pathname);
  if (relative === "/") relative = "/index.html";
  const filePath = path.normalize(path.join(ROOT, relative));
  if (!filePath.startsWith(ROOT)) {
    res.statusCode = 403;
    res.end("Prohibido");
    return;
  }
  sendFile(res, filePath);
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`vaan.afk en http://127.0.0.1:${PORT}`);
});
