const fs = require("fs");
const path = require("path");

const source = path.join(__dirname, "..", "node_modules", "morphicons", "dist");
const destination = path.join(__dirname, "..", "assets", "vendor", "morphicons");

fs.rmSync(destination, { recursive: true, force: true });
fs.cpSync(source, destination, { recursive: true });
