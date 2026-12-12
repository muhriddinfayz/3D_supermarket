import { defineConfig } from "vite";

// Lokal tarmoq: faqat shu kompyuter, 192.168.12.x (Ethernet) va 192.168.137.x (hotspot) tarmoqlariga ruxsat
const LAN_PREFIXES = ["192.168.12.", "192.168.137."];
const allowed = (addr = "") => {
  const ip = addr.replace(/^::ffff:/, "");
  return ip === "127.0.0.1" || ip === "::1" || LAN_PREFIXES.some((p) => ip.startsWith(p));
};

const lanOnly = {
  name: "buxdu-lan-only",
  configureServer(server) {
    server.middlewares.use((req, res, next) => {
      if (allowed(req.socket.remoteAddress)) return next();
      res.statusCode = 403;
      res.end("Forbidden");
    });
  },
  configurePreviewServer(server) {
    server.middlewares.use((req, res, next) => {
      if (allowed(req.socket.remoteAddress)) return next();
      res.statusCode = 403;
      res.end("Forbidden");
    });
  },
};

export default defineConfig({
  // Nisbiy yo‘llar: istalgan statik hostingda (masalan GitHub Pages) ishlaydi
  base: "./",
  plugins: [lanOnly],
  server: { host: "0.0.0.0", port: 5173, strictPort: true, allowedHosts: ["192.168.12.1", "192.168.137.1", "localhost"] },
  preview: { host: "0.0.0.0", port: 4173, allowedHosts: ["192.168.12.1", "192.168.137.1", "localhost"] },
});
