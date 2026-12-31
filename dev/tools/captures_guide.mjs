/**
 * Refait les captures des guides (dev/docs/img/<vue>-<fr|en>.png), toujours en sombre, en 1760 × 1132.
 *   node dev/tools/captures_guide.mjs [vue…]
 */
import { ouvrir, RACINE } from "./vues.mjs";
import { scene } from "../../effets/eau-lac/effet.js";
const clic = (p, t) => p.evaluate((t) => [...document.querySelectorAll("button")].find((b) => b.offsetParent && b.textContent.trim() === t)?.click(), t);
const texte = (p, cle, ...a) => p.evaluate(async ([c, a]) => (await import("/interface/i18n.js")).L(c, ...a), [cle, a]);
const bouton = async (p, cle) => clic(p, await texte(p, cle));
const CHOISI = "chiffre-histoire";
const accord = {
  fr: { demande: "Ajoute l'effet « Chiffre et son histoire » au total du tableau de bord.", resume: "Effet ajouté au total du tableau de bord. Le chiffre reste fixe si le mouvement est réduit." },
  en: { demande: "Add the “Number with its history” effect to the dashboard total.", resume: "Effect added to the dashboard total. The number stays still when motion is reduced." },
};
const VUES = {
  atelier: [{ sel: CHOISI }, () => {}],
  recherche: [{ sel: CHOISI }, (p, l) => p.fill(".cherche input", l === "fr" ? "on supprime par erreur" : "people delete by mistake")],
  catalogue: [{ vue: "B", sel: "halo-curseur" }, () => {}],
  fiche: [{ vue: "B", sel: "halo-curseur", arrivee: "sans" }, (p) => p.evaluate(() => document.querySelector(".grille .vig:nth-child(4)")?.click())],
  ordonnance: [{ vue: "O" }, (p) => bouton(p, "voirExemple")],
  signature: [{ vue: "S", signatures: { "Appli A": { tempo: 0.62, souplesse: 0.45, chaleur: 0.6, ampleur: 0.5 } }, signature: "Appli A" }, () => {}],
  photo: [{ sel: "eau-lac" }, async (p) => {
    await bouton(p, "maPhoto");
    await p.setInputFiles('[data-u="fichier"]', `${RACINE}/labo/illustrations/montagne.jpg`);
    await p.waitForSelector('[data-u="appliquer"]:not([disabled])');
    await p.fill('[data-u="json"]', JSON.stringify(scene));
    await p.click('[data-u="appliquer"]');
    await p.waitForTimeout(2600);
  }],
  utiliser: [{ sel: CHOISI }, (p) => bouton(p, "utiliser")],
  accord: [{ sel: CHOISI }, (p, l) => p.evaluate((a) => window.sx.agent({ phase: "accord", appli: "Demo", fichiers: [{ chemin: "web/total.js", nouveau: true }, { chemin: "web/index.html", plus: 6, moins: 1 }, { chemin: "web/style.css", plus: 4, moins: 0 }], ...a }), accord[l])],
  exporter: [{ sel: "bords-de-defilement", format: "swiftui" }, (p) => bouton(p, "exporter")],
  reglages: [{ sel: CHOISI }, (p) => p.evaluate(() => window.sx.ouvrirReglages())],
};
const voulues = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(VUES);
await Promise.all(["fr", "en"].map(async (langue) => {
  const o = await ouvrir([`--lang=${langue}`]);
  const file = [...voulues];
  await Promise.all([1, 2, 3].map(async () => {
    while (file.length) {
      const nom = file.shift(), [prefs, faire] = VUES[nom];
      const p = await o.page({ vue: "A", langue, theme: "dark", ...prefs }, { l: 1280, h: 823, echelle: 1.375 });
      await p.waitForTimeout(700);
      await faire(p, langue);
      await p.waitForTimeout(2200);
      await p.screenshot({ path: `${RACINE}/dev/docs/img/${nom}-${langue}.png` });
      const e = p.erreurs.filter((x) => !/416/.test(x));
      if (e.length) console.log(nom, langue, e.join(" | "));
      await p.close();
    }
  }));
  await o.fermer();
}));
console.log(voulues.length * 2, "captures");
