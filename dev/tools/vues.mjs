/** Ouvre l'interface de sHADEX sans fenêtre, avec une coque jouée. Sert aux bancs d'essai des vues. */
import http from "node:http";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { extname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
const { chromium } = createRequire("/opt/homebrew/lib/node_modules/")("playwright");
export const RACINE = resolve(fileURLToPath(new URL("../..", import.meta.url)));
const TYPES = { ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".html": "text/html", ".jpg": "image/jpeg", ".png": "image/png", ".mp4": "video/mp4", ".ttf": "font/ttf", ".swift": "text/plain", ".metal": "text/plain" };

/** args : options de lancement de Chromium (langue des boutons natifs, par exemple) */
export async function ouvrir(args = []) {
  const serveur = http.createServer(async (q, r) => {
    const chemin = join(RACINE, decodeURIComponent(new URL(q.url, "http://x").pathname));
    const d = chemin.startsWith(RACINE) ? await readFile(chemin).catch(() => null) : null;
    if (!d) return r.writeHead(404).end();
    r.writeHead(200, { "content-type": TYPES[extname(chemin)] ?? "application/octet-stream" }).end(d);
  });
  await new Promise((f) => serveur.listen(0, "127.0.0.1", f));
  const nav = await chromium.launch({ args });
  const base = `http://127.0.0.1:${serveur.address().port}`;
  return {
    base,
    /** prefs : préférences de départ ; l, h : taille ; agent : un agent est-il installé ? */
    async page(prefs = {}, { l = 1280, h = 800, agent = true, reponse = {}, echelle = 1 } = {}) {
      const p = await nav.newPage({ viewport: { width: l, height: h }, deviceScaleFactor: echelle });
      p.erreurs = [];
      p.on("pageerror", (e) => p.erreurs.push(e.message));
      p.on("console", (m) => m.type() === "error" && p.erreurs.push(m.text()));
      await p.addInitScript(({ prefs, agent, reponse }) => {
        window.__appels = [];
        window.webkit = { messageHandlers: { shadex: { postMessage: async ({ cmd, args }) => {
          window.__appels.push({ cmd, args });
          if (cmd === "etat") return { prefs: { theme: "dark", langue: "fr", grainUI: true, ...prefs }, version: "1.1.1", applis: [{ nom: "Appli A", dossier: "/a" }], agents: [{ id: "claude", nom: "Claude Code", trouve: agent }] };
          return reponse[cmd] ?? {};
        } } } };
      }, { prefs, agent, reponse });
      await p.goto(`${base}/interface/index.html`);
      await p.waitForFunction(() => window.sx && document.querySelector(".bandeau"));
      return p;
    },
    async fermer() { await nav.close(); serveur.close(); },
  };
}
