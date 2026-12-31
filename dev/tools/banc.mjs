/**
 * Banc d'essai d'un effet, sans fenêtre : contrôle le contrat et capture une planche.
 *   node dev/tools/banc.mjs <id> [<id>…]              planche dans dev/work/essais/neuf/<id>.png
 *   node dev/tools/banc.mjs <id> --plein 900 [--clair] une seule image, taille réelle ×2, 900 ms après « Rejouer »
 *   … --plein 0 --largeur 420                          la scène dans une fenêtre étroite
 *   node dev/tools/banc.mjs <id> --souris "0.2,0.5 0.8,0.5" [--clic]   vrai curseur (fractions de la scène), puis image
 * Planche : ligne 1 sombre (repos, puis 5 instants), ligne 2 sable (idem), ligne 3 vignettes sombre et sable (repos, jeu).
 */
import http from "node:http";
import { readFile, mkdir, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { extname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
const { chromium } = createRequire("/opt/homebrew/lib/node_modules/")("playwright");

const RACINE = resolve(fileURLToPath(new URL("../..", import.meta.url)));
const SORTIE = join(RACINE, "dev/work/essais/neuf");
const TYPES = { ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".html": "text/html", ".jpg": "image/jpeg", ".png": "image/png", ".mp4": "video/mp4", ".woff2": "font/woff2" };
const PAGE = `<!doctype html><html lang="fr" data-theme="dark"><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; media-src blob:; object-src 'none'">
<link rel="stylesheet" href="/interface/app.css"><style>html,body{margin:0;overflow:hidden;background:var(--bg)}#h{position:relative;overflow:hidden}</style></head>
<body class="fen" data-d="mat" style="display:block;padding:0;border:0"><div id="h" class="hote"></div></body></html>`;

const args = process.argv.slice(2);
const option = (n) => { const i = args.indexOf(n); return i < 0 ? null : args.splice(i, 2)[1]; };
const drapeau = (n) => { const i = args.indexOf(n); return i < 0 ? false : (args.splice(i, 1), true); };
const largeur = Number(option("--largeur")) || 0;
const plein = option("--plein"), souris = option("--souris"), clic = drapeau("--clic"), clair = drapeau("--clair"), vignette = drapeau("--vignette");
const ids = args;

const serveur = http.createServer(async (q, r) => {
  const p = decodeURIComponent(new URL(q.url, "http://x").pathname);
  if (p === "/") return r.writeHead(200, { "content-type": "text/html" }).end(PAGE);
  try { const f = await readFile(join(RACINE, p)); r.writeHead(200, { "content-type": TYPES[extname(p)] ?? "application/octet-stream", "cache-control": "no-store" }).end(f); }
  catch { r.writeHead(404).end(); }
});
await new Promise((ok) => serveur.listen(0, "127.0.0.1", ok));
const base = `http://127.0.0.1:${serveur.address().port}/`;
await mkdir(SORTIE, { recursive: true });
const nav = await chromium.launch();
const pause = (ms) => new Promise((ok) => setTimeout(ok, ms));

async function ouvrir(id, { theme = "dark", grande = true, echelle = 1, reduit = false, l = grande ? 620 : 262, h = grande ? 420 : 190 }) {
  const page = await nav.newPage({ viewport: { width: l, height: h }, deviceScaleFactor: echelle });
  const erreurs = [];
  page.on("pageerror", (e) => erreurs.push(e.message));
  page.on("console", (m) => m.type() === "error" && erreurs.push(m.text()));
  await page.goto(base);
  await page.evaluate(async ({ id, theme, grande, reduit, h }) => {
    document.documentElement.dataset.theme = theme;
    if (reduit) document.documentElement.setAttribute("data-fx-reduit", "");
    const hote = document.getElementById("h");
    hote.style.height = h + "px";
    const raf = window.requestAnimationFrame.bind(window);
    window.__raf = 0;
    window.requestAnimationFrame = (f) => { window.__raf++; return raf(f); };
    const { effet } = await import(`/effets/${id}/effet.js`);
    const { creerVignette } = await import("/labo/vignettes.js");
    const { reglagesParDefaut } = await import("/labo/moteur.js");
    await document.fonts.ready;
    window.__fx = effet;
    window.__g = creerVignette(hote, effet, reglagesParDefaut(effet), {}, { grande });
  }, { id, theme, grande, reduit, h });
  await pause(600);
  return { page, erreurs };
}

const controler = (e) => {
  const m = [];
  const exige = (c, t) => { if (!c) m.push(t); };
  for (const k of ["id", "nom", "famille", "resume", "role", "usages", "themes", "icone", "parametres", "cout", "mouvementReduit", "swift", "textes", "vue"]) exige(e[k], `champ ${k} absent`);
  exige(e.parametres?.length >= 2 && e.parametres?.length <= 5, "2 à 5 paramètres");
  for (const g of ["en", "es", "it"]) {
    const t = e.textes?.[g];
    exige(t?.nom && t?.resume && t?.role && t?.usages?.length === e.usages?.length && t?.cout?.repos && t?.cout?.actif && t?.cout?.gpu && t?.mouvementReduit, `traduction ${g} incomplète`);
    for (const p of e.parametres ?? []) exige(t?.parametres?.[p.cle], `traduction ${g} du paramètre ${p.cle}`);
  }
  if (/data-mot=/.test(e.vue?.html ?? "")) for (const g of ["fr", "en", "es", "it"]) for (const [, c] of e.vue.html.matchAll(/data-mot="([^"]+)"/g)) exige(e.vue.mots?.[g]?.[c], `mot ${c} (${g})`);
  exige(!/[\u2014\u2013]/.test(JSON.stringify([e.nom, e.resume, e.role, e.usages, e.cout, e.mouvementReduit, e.textes, e.swift])), "tiret cadratin dans les textes");
  exige((e.resume ?? "").length <= 130, "résumé de plus de 130 signes");
  return m;
};

async function traiter(id) {
  const ennuis = [];
  if (plein || souris) {
    const { page, erreurs } = await ouvrir(id, { theme: clair ? "light" : "dark", grande: !vignette, echelle: largeur ? 1 : 2, ...(largeur && { l: largeur, h: 440 }) });
    if (Number(plein)) { await page.evaluate(() => { window.__g.jouer(); }); await pause(Number(plein)); }
    if (souris) {
      const pts = souris.trim().split(/\s+/).map((p) => p.split(",").map(Number));
      const v = page.viewportSize();
      for (const [x, y] of pts) await page.mouse.move(x * v.width, y * v.height, { steps: 14 });
      if (clic) await page.mouse.click(pts.at(-1)[0] * v.width, pts.at(-1)[1] * v.height);
      await pause(450);
    }
    const f = join(SORTIE, `${id}-${largeur ? "etroit" : "plein"}.png`);
    await page.screenshot({ path: f });
    console.log(f, erreurs.join(" ; "));
    await page.close();
    return;
  }
  const temps = [160, 450, 900, 1600, 2800];
  // les deux thèmes, les vignettes et le mouvement réduit passent en même temps
  const enGrand = async (theme) => {
    const { page, erreurs } = await ouvrir(id, { theme });
    if (theme === "dark") ennuis.push(...controler(await page.evaluate(() => JSON.parse(JSON.stringify(window.__fx)))));
    const ligne = [await page.screenshot()];
    await page.evaluate(() => { window.__g.jouer(); });
    let avant = 0;
    for (const t of temps) { await pause(Math.max(0, t - avant)); avant = t; ligne.push(await page.screenshot()); }
    if (theme === "dark") {
      await pause(4200);
      const repos = await page.evaluate(async () => {
        window.__raf = 0;
        await new Promise((ok) => setTimeout(ok, 700));
        return { raf: window.__raf, anim: document.getAnimations().filter((a) => a.playState === "running").length };
      });
      if (repos.raf > 2 || repos.anim) ennuis.push(`tourne encore 7 s après « Rejouer » : ${repos.raf} images, ${repos.anim} animations`);
      const reste = await page.evaluate(async () => {
        const styles = [...document.head.querySelectorAll("style")].map((s) => s.id).filter((i) => i.startsWith("fx-"));
        const r = window.__g.racine;
        window.__g.moteur.detruire();
        await new Promise((ok) => setTimeout(ok, 200));
        const s2 = [...document.head.querySelectorAll("style")].map((s) => s.id).filter((i) => i.startsWith("fx-"));
        const cl = [...r.classList].filter((c) => c.startsWith("fx-"));
        window.__raf = 0;
        await new Promise((ok) => setTimeout(ok, 300));
        return { styles, s2, cl, raf: window.__raf };
      });
      if (reste.s2.length || reste.cl.length || reste.raf) ennuis.push(`detruire() laisse : ${JSON.stringify(reste)}`);
    }
    ennuis.push(...erreurs);
    await page.close();
    return ligne;
  };
  const enPetit = async (theme) => {
    const petites = [];
    const { page, erreurs } = await ouvrir(id, { theme, grande: false });
    petites.push(await page.screenshot());
    await page.evaluate(() => { window.__g.jouer(); });
    await pause(450); petites.push(await page.screenshot());
    await pause(700); petites.push(await page.screenshot());
    ennuis.push(...erreurs);
    await page.close();
    return petites;
  };
  const enCalme = async () => {
    const r = await ouvrir(id, { reduit: true });
    await r.page.evaluate(() => { window.__g.jouer(); });
    await pause(350);
    const image = await r.page.screenshot();
    if (r.erreurs.length) ennuis.push("mouvement réduit : " + r.erreurs.join(" ; "));
    await r.page.close();
    return image;
  };
  const [sombre, sable, p1, p2, calme] = await Promise.all([enGrand("dark"), enGrand("light"), enPetit("dark"), enPetit("light"), enCalme()]);
  const vues = [sombre, sable], petites = [...p1, ...p2];

  const p = await nav.newPage({ viewport: { width: 6 * 420 + 70, height: 1000 } });
  const img = (b, w) => `<img style="width:${w}px;border-radius:6px" src="data:image/png;base64,${b.toString("base64")}">`;
  await p.setContent(`<body style="margin:10px;background:#777;display:inline-block">${vues.map((l) => `<div style="display:flex;gap:8px;margin-bottom:8px">${l.map((b) => img(b, 420)).join("")}</div>`).join("")}<div style="display:flex;gap:8px;align-items:flex-start">${petites.map((b) => img(b, 262)).join("")}${img(calme, 420)}</div></body>`);
  const f = join(SORTIE, `${id}.png`);
  await writeFile(f, await p.locator("body").screenshot());
  await p.close();
  console.log(`${id} : ${ennuis.length ? "À CORRIGER\n  - " + [...new Set(ennuis)].join("\n  - ") : "conforme"}\n  ${f}`);
}
// trois effets à la fois : au-delà, les instants capturés prennent du retard
const file = [...ids];
await Promise.all(Array.from({ length: 3 }, async () => { while (file.length) { const id = file.shift(); await traiter(id).catch((x) => console.log(`${id} : ÉCHEC ${x.message}`)); } }));
await nav.close();
serveur.close();
