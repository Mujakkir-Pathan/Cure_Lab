const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "..");
const dist = path.join(root, "dist");
const items = ["index.html", "login.html", "dashboard.html", "config.js", "shifa.ico", "css", "js", "assets", "pages"];
const skipFiles = new Set(["package.json", "package-lock.json", "server.js", "scripts", "dist"]);

fs.rmSync(dist, { recursive: true, force: true });
fs.mkdirSync(dist, { recursive: true });

for (const item of items) {
  const source = path.join(root, item);
  if (!fs.existsSync(source)) continue;
  fs.cpSync(source, path.join(dist, item), { recursive: true });
}

for (const entry of fs.readdirSync(root)) {
  if (skipFiles.has(entry) || items.includes(entry) || entry.startsWith(".")) continue;
  const source = path.join(root, entry);
  if (fs.statSync(source).isFile()) {
    fs.copyFileSync(source, path.join(dist, entry));
  }
}

const required = ["index.html", "login.html", "dashboard.html", "config.js", "js/data.js", "js/common.js"];
for (const file of required) {
  if (!fs.existsSync(path.join(dist, file))) {
    console.error(`Missing expected frontend file in build: ${file}`);
    process.exit(1);
  }
}

console.log(`Frontend build complete: ${dist}`);
