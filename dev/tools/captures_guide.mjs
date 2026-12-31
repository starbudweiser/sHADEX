/**
 * Refait les captures des guides (dev/docs/img/<vue>-<fr|en>.png) dans « sHADEX Dev », en sombre, fenêtre en arrière-plan.
 *   DEV=1 ./build_app.sh && node dev/tools/captures_guide.mjs [vue…]
 * Remplace les réglages et les applis déclarées de la version Dev (jamais ceux de l'appli installée).
 */
import { execFileSync, execFile } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { fileURLToPath } from "node:url";
const RACINE = fileURLToPath(new URL("../..", import.meta.url)).replace(/\/$/, "");
const APPLI = `${RACINE}/sHADEX Dev.app`, CLI = `${APPLI}/Contents/Resources/bin/shadex`, DONNEES = `${homedir()}/Library/Application Support/sHADEX Dev`;
const DEMO = `${RACINE}/dev/work/essais/Demo`;
const pause = (ms) => new Promise((f) => setTimeout(f, ms));
const js = (code) => execFileSync(CLI, ["js", code], { encoding: "utf8", timeout: 30000 }).trim();
const OUTILS = `const { L } = await import(new URL("i18n.js", location.href).href); const q = (s) => document.querySelector(s), att = (ms) => new Promise((f) => setTimeout(f, ms));
const clic = (t) => { const b = [...document.querySelectorAll("button")].find((x) => x.offsetParent && x.textContent.trim() === t); if (!b) throw new Error("bouton absent : " + t); b.click(); };
const ecrire = (e, t) => { e.focus(); e.value = t; e.dispatchEvent(new Event("input", { bubbles: true })); };`;
const CHOISI = "chiffre-histoire";
const ACCORD = {
  fr: { demande: "Ajoute l'effet « Chiffre et son histoire » au total du tableau de bord.", resume: "Effet ajouté au total du tableau de bord. Le chiffre reste fixe si le mouvement est réduit." },
  en: { demande: "Add the “Number with its history” effect to the dashboard total.", resume: "Effect added to the dashboard total. The number stays still when motion is reduced." },
};
const FICHIERS = [{ chemin: "web/total.js", nouveau: true }, { chemin: "web/index.html", plus: 6, moins: 1 }, { chemin: "web/style.css", plus: 4, moins: 0 }];
const VUES = {
  atelier: [{}],
  recherche: [{}, (l) => `ecrire(q(".cherche input"), ${JSON.stringify(l === "fr" ? "on supprime par erreur" : "people delete by mistake")});`],
  catalogue: [{ vue: "B" }],
  fiche: [{ vue: "B", arrivee: "sans" }, () => `q(".grille .vig:nth-child(4)").click();`],
  ordonnance: [{ vue: "O" }, () => `clic(L("voirExemple"));`],
  signature: [{ vue: "S", signatures: { Demo: { tempo: 1.1, souplesse: 0.45, chaleur: 0.6, ampleur: 0.8 } }, signature: "Demo" }],
  photo: [{ sel: "eau-lac" }, () => `clic(L("maPhoto")); await att(300);
    const image = await (await fetch(new URL("../labo/illustrations/montagne.jpg", location.href))).blob(), t = new DataTransfer();
    t.items.add(new File([image], "photo.jpg", { type: "image/jpeg" }));
    const f = q('[data-u="fichier"]'); f.files = t.files; f.dispatchEvent(new Event("change")); await att(900);
    const { scene } = await import(new URL("../effets/eau-lac/effet.js", location.href).href);
    ecrire(q('[data-u="json"]'), JSON.stringify(scene)); q('[data-u="json"]').blur(); q('[data-u="appliquer"]').click(); await att(2600);`],
  utiliser: [{}, () => `clic(L("utiliser"));`],
  accord: [{}, (l) => `window.sx.agent(${JSON.stringify({ phase: "accord", appli: "Demo", fichiers: FICHIERS, ...ACCORD[l] })});`],
  exporter: [{ sel: "bords-de-defilement", format: "swiftui" }, () => `clic(L("exporter"));`],
  reglages: [{ zoom: 125, logo: true }, () => `window.sx.ouvrirReglages();`],
};
const voulues = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(VUES);
const arreter = async () => { try { execFileSync("/usr/bin/pkill", ["-f", "sHADEX Dev.app/Contents/MacOS/sHADEX"]); } catch { /* pas lancée */ } await pause(700); };
mkdirSync(DEMO, { recursive: true });
execFileSync("/usr/bin/defaults", ["write", "fr.stephan.shadex.dev", "NSWindow Frame fenetre-1280", "60 180 1760 1132 0 0 3440 1409 "]); // 1760 px de large, interface à 140 %
writeFileSync(`${DONNEES}/applis.json`, JSON.stringify([{ nom: "Demo", dossier: DEMO }]));
for (const langue of ["fr", "en"]) for (const nom of voulues) {
  const [prefs, faire] = VUES[nom];
  await arreter();
  writeFileSync(`${DONNEES}/reglages.json`, JSON.stringify({ vue: "A", sel: CHOISI, ouverts: prefs.sel === "eau-lac" ? "photo" : prefs.sel ? "lumière" : "données", theme: "dark", langue, logo: false, zoom: 140, ...prefs }));
  execFile("/usr/bin/open", ["-g", APPLI, "--args", "-AppleLanguages", `(${langue})`]);
  await pause(2200);
  if (faire) js(`${OUTILS} ${faire(langue)} return 1`);
  await pause(1200);
  execFileSync(CLI, ["preview", "aucun", `${RACINE}/dev/docs/img/${nom}-${langue}.png`], { timeout: 30000 });
}
await arreter();
console.log(voulues.length * 2, "captures");
