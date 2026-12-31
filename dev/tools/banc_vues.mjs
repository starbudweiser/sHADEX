/**
 * Capture les vues de sHADEX sans fenêtre : langues, thèmes, tailles. Signale les erreurs, les textes tronqués et les débordements.
 *   node dev/tools/banc_vues.mjs            toutes les combinaisons, dans dev/work/essais/vues/
 */
import { mkdir } from "node:fs/promises";
import { ouvrir, RACINE } from "./vues.mjs";
const D = `${RACINE}/dev/work/essais/vues`;
await mkdir(D, { recursive: true });
const clic = (p, t) => p.evaluate((t) => [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === t)?.click(), t);
const texte = (p, cle) => p.evaluate(async (c) => (await import("/interface/i18n.js")).L(c), cle);
const VUES = {
  recherche: [{ vue: "A" }, async (p, l) => { const b = { fr: "l'attente paraît longue", en: "the wait feels long", es: "la espera se hace larga", it: "l'attesa sembra lunga" }[l]; await p.fill(".cherche input", b); }],
  favoris: [{ vue: "A", favoris: ["chiffre-histoire", "fil-de-l-agent"] }, (p) => p.focus(".cherche input")],
  code: [{ vue: "A", sel: "flou-arriere-plan", format: "swiftui" }, async (p) => clic(p, await texte(p, "exporter"))],
  accueil: [{ vue: "O" }, () => {}],
  exemple: [{ vue: "O" }, async (p) => clic(p, await texte(p, "voirExemple"))],
  signature: [{ vue: "S", signatures: { "Appli A": { tempo: 0.9, souplesse: 0.3, chaleur: 0.6, ampleur: 0.8 } }, signature: "Appli A" }, () => {}],
  sansagent: [{ vue: "O" }, () => {}, { agent: false }],
};
const CAS = [["fr", "dark", 1280, 800], ["fr", "light", 1280, 800], ["en", "dark", 1060, 640], ["es", "light", 1060, 640], ["it", "dark", 1060, 640], ["it", "light", 1280, 800, 130]];
const o = await ouvrir();
const travaux = Object.entries(VUES).flatMap(([nom, v]) => CAS.map((c) => [nom, v, c]));
const file = [...travaux];
await Promise.all(Array.from({ length: 6 }, async () => {
  while (file.length) {
    const [nom, [prefs, faire, opt], [langue, theme, l, h, taille = 100]] = file.shift();
    const p = await o.page({ ...prefs, langue, theme, texte: taille }, { l, h, ...opt });
    await faire(p, langue);
    await p.waitForTimeout(1300);
    const defauts = await p.evaluate(() => {
      const vus = [], zone = document.querySelector("dialog[open]") ?? document.querySelector(".fen");
      for (const e of zone.querySelectorAll("*")) {
        if (e.closest(".scene,.hote,.ecran,svg,pre") || !e.offsetParent) continue;
        const s = getComputedStyle(e);
        if (e.scrollWidth > e.clientWidth + 1 && s.overflowX !== "visible" && s.overflowX !== "auto" && s.display !== "inline" && e.textContent.trim()) vus.push(`tronqué ${e.className || e.tagName} « ${e.textContent.trim().slice(0, 40)} »`);
        const b = e.getBoundingClientRect(), q = e.parentElement.getBoundingClientRect();
        if (e.matches("button,b,small,span,select") && b.width && (b.right > q.right + 2 || b.left < q.left - 2) && !e.matches(".epingle,.etoile,.oter")) vus.push(`déborde ${e.className || e.tagName} « ${e.textContent.trim().slice(0, 40)} »`);
      }
      const d = document.scrollingElement;
      if (d.scrollWidth > d.clientWidth) vus.push("la page déborde");
      return [...new Set(vus)].slice(0, 6);
    });
    const id = `${nom}-${langue}-${theme}-${l}${taille > 100 ? `-${taille}` : ""}`;
    await p.screenshot({ path: `${D}/${id}.png` });
    if (defauts.length || p.erreurs.length) console.log(id, "\n   " + [...p.erreurs, ...defauts].join("\n   "));
    await p.close();
  }
}));
console.log(travaux.length, "captures");
await o.fermer();
