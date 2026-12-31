/** Exporte la version SwiftUI de chaque effet avec des réglages changés, puis les compile tous ensemble (macOS et iOS). */
import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { ouvrir } from "./vues.mjs";
const lancer = promisify(execFile), D = await mkdtemp(`${tmpdir()}/shadex-export-`); // un dossier par lancement : plusieurs contrôles peuvent tourner ensemble
const o = await ouvrir(), p = await o.page();
const r = await p.evaluate(async () => {
  const { chargerCatalogue } = await import("/effets/catalogue.js"); const { codeDe } = await import("/interface/export.js");
  const sortie = [];
  for (const f of await chargerCatalogue()) {
    // une valeur différente du défaut pour chaque réglage : on voit s'il arrive dans le code
    const v = Object.fromEntries(f.parametres.map((x) => [x.cle, x.type === "plage" ? Number((x.defaut === x.max ? x.min : Math.min(x.max, x.defaut + x.pas)).toFixed(4)) : x.type === "couleur" ? "#336699" : x.type === "interrupteur" ? !x.defaut : x.defaut]));
    const brut = await fetch(`/effets/${f.id}/swiftui.swift`).then((r) => (r.ok ? r.text() : ""));
    const cles = [...brut.matchAll(/\/\/ sx:(\w+)/g)].map((m) => m[1]);
    const l = await codeDe("swiftui", f, v, f, {});
    const defaut = l && (await codeDe("swiftui", f, Object.fromEntries(f.parametres.map((x) => [x.cle, x.defaut])), f, {}))[0].contenu;
    sortie.push({ id: f.id, photo: !!f.photo, fichiers: l, sans: f.parametres.map((x) => x.cle).filter((c) => !cles.includes(c)), inconnus: cles.filter((c) => !f.parametres.some((x) => x.cle === c)),
      restes: l ? /sx:/.test(l[0].contenu) : false,
      ecart: l && defaut.replace(/\s*\n/g, "\n") !== brut.replace(/[ \t]*\/\/ sx:[^\n]*/g, "").replace(/\s*\n/g, "\n").trim() + "\n" ? defaut.split("\n").filter((x) => !brut.includes(x.trim())).slice(0, 3) : [] });
  }
  return sortie;
});
await o.fermer();
const faits = r.filter((x) => x.fichiers);
console.log(faits.length, "en SwiftUI ; sans :", r.filter((x) => !x.fichiers && !x.photo).map((x) => x.id).join(" "));
for (const x of faits) {
  if (x.sans.length || x.inconnus.length || x.restes) console.log(x.id, "réglages absents :", x.sans.join(","), "inconnus :", x.inconnus.join(","), x.restes ? "REPÈRE RESTANT" : "");
  const e = x.ecart.filter((l) => !/Essai/.test(l)); if (e.length) console.log(x.id, "défauts différents de la fiche :", e.map((l) => l.trim()).join(" ; "));
  for (const f of x.fichiers) await writeFile(`${D}/${f.nom}`, f.contenu);
}
const swift = faits.map((x) => `${D}/${x.fichiers[0].nom}`), metal = faits.flatMap((x) => x.fichiers.slice(1).map((f) => `${D}/${f.nom}`));
const sdk = (await lancer("xcrun", ["--sdk", "iphonesimulator", "--show-sdk-path"])).stdout.trim();
const compiler = async (nom, cmd, args) => { try { const s = await lancer(cmd, args, { maxBuffer: 1e8 }); const l = (s.stdout + s.stderr).split("\n").filter((x) => /error:|warning:/.test(x)); console.log(nom, l.length ? "\n" + [...new Set(l)].slice(0, 25).join("\n") : "ok"); } catch (e) { console.log(nom, "ÉCHEC\n" + [...new Set((e.stdout + e.stderr).split("\n").filter((x) => /error:|warning:/.test(x)))].slice(0, 25).join("\n").replaceAll(D + "/", "")); } };
await Promise.all([
  compiler("macOS", "swiftc", ["-typecheck", "-parse-as-library", "-swift-version", "6", "-target", "arm64-apple-macos15", ...swift]),
  compiler("iOS", "swiftc", ["-typecheck", "-parse-as-library", "-swift-version", "6", "-target", "arm64-apple-ios18.0-simulator", "-sdk", sdk, ...swift]),
  metal.length && compiler("Metal", "xcrun", ["metal", "-fsyntax-only", ...metal]),
]);
