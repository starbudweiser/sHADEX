/* Code d'un effet, prêt à coller : SwiftUI, React, Web, ou demande complète pour une IA. Les réglages en cours sont repris. */
import { $, esc, confirmer } from "./outils.js";
import { creerVignette, sceneDe } from "../labo/vignettes.js";
import { L } from "./i18n.js";

const lire = (chemin) => fetch(new URL(chemin, import.meta.url)).then((r) => (r.ok ? r.text() : "")).catch(() => "");
const pascal = (id) => id.split("-").map((m) => m[0].toUpperCase() + m.slice(1)).join("");
const sansIllustrations = (t) => t.replace(/(?:shadex:\/\/app|https?:\/\/[^"'`\s)]+?)?[./\w]*labo\/illustrations\/[\w-]+\.jpg/g, "votre-image.jpg");
const MODULES = { "labo/photo.js": ["labo/photo.js", "labo/gl.js"], "labo/gl.js": ["labo/gl.js"], "labo/matiere.js": ["labo/matiere.js"], "labo/boucle.js": ["labo/boucle.js"], "labo/nuage.js": ["labo/nuage.js"] };
const VARIABLES = {
  sombre: "--bg:#131316;--surface:#1c1c1f;--surface-raised:#232327;--control:#2c2c31;--control-strong:#404046;--border:#303035;--border-strong:#404046;--text:#e4dccb;--text-strong:#f3ead8;--text-muted:#a29c90;--accent-fill:#0369a1;--action:#fbbf24;--action-pressed:#d97706;--on-action:#1a1a1a;--warning:#ff9f0a;--success:#30d158",
};

/* ---------- SwiftUI ---------- */
function litteral(p, v, ancien, diviseur) {
  if (p.type === "couleur") {
    const [r, g, b] = [1, 3, 5].map((i) => (parseInt(v.slice(i, i + 2), 16) / 255).toFixed(3));
    return `Color(red: ${r}, green: ${g}, blue: ${b})`;
  }
  if (p.type === "interrupteur") return String(!!v);
  const t = String(Math.round((v / diviseur) * 10000) / 10000);
  return ancien.includes(".") && !t.includes(".") ? `${t}.0` : t;
}
/** le fichier porte des repères « // sx:cle » : la valeur par défaut cède la place au réglage en cours */
export function swiftRegle(code, f, reglages) {
  const nom = pascal(f.id);
  return code
    .replace(/^(\s*(?:var|let)\s+\w+[^=\n]*=\s*)(.+?)\s*\/\/ sx:(\w+)(?:\/(\d+))?[^\n]*$/gm, (tout, debut, ancien, cle, div) => {
      const p = f.parametres.find((x) => x.cle === cle);
      return p ? debut + litteral(p, reglages[cle], ancien, Number(div ?? 1)) : debut + ancien;
    })
    .replace(/(MARK: - )?\bEssai(\w*)/g, (t, marque, reste) => (marque ? t : `Essai${nom}${reste}`)) // deux effets cohabitent dans un même projet
    .trim() + "\n";
}
async function swift(f, reglages) {
  const code = await lire(`../effets/${f.id}/swiftui.swift`);
  if (!/import SwiftUI/.test(code)) return null;
  const metal = /ShaderLibrary/.test(code) ? await lire(`../effets/${f.id}/swiftui.metal`) : "";
  return [{ nom: `${pascal(f.id)}.swift`, contenu: swiftRegle(code, f, reglages) }, ...(/stitchable/.test(metal) ? [{ nom: `${pascal(f.id)}.metal`, contenu: metal.trim() + "\n" }] : [])];
}

/* ---------- Web et React ---------- */
async function modules(f) {
  const effet = (await lire(`../effets/${f.id}/effet.js`)).replace(/^\/\*\*[\s\S]*?\*\/\n/, "").replace(/^  textes: \{[\s\S]*?^  \},?\n/m, "");
  const voulus = [...new Set(Object.keys(MODULES).filter((m) => effet.includes(m)).flatMap((m) => MODULES[m]))];
  return [{ nom: `effets/${f.id}/effet.js`, contenu: sansIllustrations(effet) }, ...(await Promise.all(voulus.map(async (m) => ({ nom: m, contenu: await lire(`../${m}`) }))))];
}
function scene(f, source, mots) {
  const t = document.createElement("template");
  t.innerHTML = sceneDe(source);
  const siens = source.vue?.mots?.[document.documentElement.lang] ?? {};
  t.content.querySelectorAll("[data-mot]").forEach((e) => { e.textContent = siens[e.dataset.mot] ?? mots[e.dataset.mot] ?? ""; });
  return sansIllustrations(t.innerHTML) || "<!-- vos éléments, avec les attributs data-fx-* visés par l'effet -->";
}
/* les premiers effets partagent des formes décrites dans app.css : seules celles de leur scène partent avec eux */
function formes(source) {
  if (source.vue?.html) return "";
  const classes = new Set([...sceneDe(source).matchAll(/class="([^"]+)"/g)].flatMap((m) => m[1].split(" ")).concat("vg", "grande"));
  return [...document.styleSheets].flatMap((f) => [...f.cssRules]).filter((r) => r.selectorText && r.selectorText.split(",").some((s) => /^\s*\.vg/.test(s) && (s.match(/\.[\w-]+/g) ?? []).every((c) => classes.has(c.slice(1)) || c === `.vg-${source.id}`)) && r.selectorText !== ".vg" && r.selectorText !== ".vg img").map((r) => r.cssText).join("\n");
}
/* un panneau ouvert se dit par un attribut sur la racine */
const attributs = (f) => (["flou-arriere-plan", "profondeur-panneau"].includes(f.id) ? ' data-fx-ouvert=""' : "");
const css = (source) => `.vg{position:relative;width:100%;height:100%;overflow:hidden;display:flex;align-items:center;justify-content:center}
.vg img{display:block;width:100%;height:100%;object-fit:cover}
${formes(source)}${source.vue?.css ?? ""}`;

async function web(f, reglages, source, mots) {
  const page = `<!-- à servir en local : les modules ne se chargent pas en file:// -->
<!doctype html>
<meta charset="utf-8">
<style>
:root{${VARIABLES.sombre}}
body{margin:0;height:100vh;background:var(--bg);color:var(--text);font:14px system-ui}
${css(source)}
</style>
<div class="vg vg-${f.id} grande"${attributs(f)} id="scene">${scene(f, source, mots)}</div>
<script type="module">
import { effet } from "./effets/${f.id}/effet.js";
const reglages = ${JSON.stringify(reglages, null, 2)};
effet.monter(document.getElementById("scene"), reglages, {
  mouvementReduit: () => matchMedia("(prefers-reduced-motion: reduce)").matches,
  theme: () => "sombre",
  compter: () => {},
});
</${"script"}>
`;
  return [...(await modules(f)), { nom: "exemple.html", contenu: page }];
}

async function react(f, reglages, source, mots) {
  const nom = pascal(f.id);
  const type = { plage: "number", interrupteur: "boolean" };
  const composant = `import { useEffect, useRef, type HTMLAttributes } from "react";
// @ts-ignore : module JavaScript autonome, sans types
import { effet } from "./effets/${f.id}/effet.js";

/** ${f.nom} (sHADEX) : ${f.resume} */
export type Reglages${nom} = {
${f.parametres.map((p) => `  /** ${p.nom}${p.unite ? ` (${p.unite})` : ""} */\n  ${p.cle}: ${type[p.type] ?? "string"};`).join("\n")}
};

const DEFAUT: Reglages${nom} = ${JSON.stringify(reglages, null, 2).replace(/"(\w+)":/g, "$1:")};

type Props = HTMLAttributes<HTMLDivElement> & { reglages?: Partial<Reglages${nom}> };

/** Enveloppe vos éléments : ceux qui portent les attributs data-fx-* reçoivent l'effet. */
export function ${nom}({ reglages, ...reste }: Props) {
  const hote = useRef<HTMLDivElement>(null);
  const instance = useRef<{ regler(v: object): void; detruire(): void } | null>(null);
  const valeurs = { ...DEFAUT, ...reglages };
  const cle = JSON.stringify(valeurs);

  useEffect(() => {
    instance.current = effet.monter(hote.current, valeurs, {
      mouvementReduit: () => matchMedia("(prefers-reduced-motion: reduce)").matches,
      theme: () => (matchMedia("(prefers-color-scheme: light)").matches ? "clair" : "sombre"),
      compter: () => {},
    });
    return () => { instance.current?.detruire(); instance.current = null; };
  }, []);

  useEffect(() => { instance.current?.regler(valeurs); }, [cle]);

  return <div ref={hote} {...reste} />;
}
`;
  const exemple = `import { ${nom} } from "./${nom}";

/* La scène de sHADEX : à remplacer par vos éléments. */
const SCENE = \`${scene(f, source, mots).replace(/[`\\$]/g, "\\$&")}\`;

const STYLE = \`
:root{${VARIABLES.sombre}}
${css(source).replace(/[`\\$]/g, "\\$&")}\`;

export function Exemple() {
  return (
    <div style={{ height: 420 }}>
      <style>{STYLE}</style>
      <${nom} className="vg vg-${f.id} grande"${attributs(f)} dangerouslySetInnerHTML={{ __html: SCENE }} />
    </div>
  );
}
`;
  return [{ nom: `${nom}.tsx`, contenu: composant }, { nom: "Exemple.tsx", contenu: exemple }, ...(await modules(f))];
}

const assembler = (parties) => (parties.length === 1 ? parties[0].contenu : parties.map((p) => `// ===== ${p.nom} =====\n${p.contenu}`).join("\n"));
async function ia(f, reglages, source, mots) {
  const [natif, page] = [await swift(f, reglages), await web(f, reglages, source, mots)];
  return [{ nom: `${f.id}.md`, contenu: `${L("consigne", f.nom)}

${f.role}
${L("reglagesDe")} : ${JSON.stringify(reglages)}
${L("mouvement")} : ${f.mouvementReduit}

${natif ? `## SwiftUI\n\n${assembler(natif)}\n## Web\n\n` : `SwiftUI / Metal : ${f.swift?.piste ?? ""}\n\n`}${assembler(page)}` }];
}

/** rend les fichiers du format demandé, ou null si l'effet n'existe pas dans ce format */
export const codeDe = (sorte, f, reglages, source, mots) => ({ swiftui: swift, react, web, ia })[sorte](f, reglages, source, mots);

/* ---------- la feuille ---------- */
const MOTS_CLES = /(\/\/[^\n]*|\/\*[\s\S]*?\*\/|<!--[\s\S]*?-->)|("(?:\\.|[^"\\\n])*")|\b(import|from|struct|enum|var|let|func|some|return|private|fileprivate|extension|static|export|function|const|type|nil|null|true|false|if|else|for|in|of|new|guard|switch|case|default|async|await)\b|\b(\d+(?:\.\d+)?)\b/g;
/* on colore le code brut, morceau par morceau : l'échappement vient en dernier et ne peut pas être pris pour du code */
function colorer(code) {
  let sortie = "", fin = 0;
  for (const m of code.matchAll(MOTS_CLES)) {
    const b = m[1] ? "i" : m[2] ? "s" : m[3] ? "b" : "u";
    sortie += `${esc(code.slice(fin, m.index))}<${b}>${esc(m[0])}</${b}>`;
    fin = m.index + m[0].length;
  }
  return sortie + esc(code.slice(fin));
}

export function ouvrirExport(dlg, { f, reglages, source, mots, appel, natif, format, garderFormat }) {
  const FORMATS = [["swiftui", "SwiftUI"], ["react", "React"], ["web", "Web"], ["ia", L("formatIA")]];
  dlg.classList.add("code");
  dlg.innerHTML = `<div class="tete"><h3>${L("exporter")} · ${esc(f.nom)}</h3><span class="bascule">${FORMATS.map(([k, n]) => `<button data-k="${k}">${esc(n)}</button>`).join("")}</span></div>
<div class="corps2"><pre tabindex="0"></pre><div class="infos"><div class="mini hote"></div><dl></dl></div></div>
<div class="acts"><button class="b" data-u="fermer">${L("fermer")}</button>${natif ? `<button class="b" data-u="garder">${L("enregistrer")}</button>` : ""}<button class="b pri" data-u="copier">${L("copierTout")}</button></div>`;
  const pre = $("pre", dlg), copier = $("[data-u=copier]", dlg), garder = $("[data-u=garder]", dlg);
  const deja = new Map();
  let sorte = FORMATS.some(([k]) => k === format) ? format : "swiftui", parties = null;
  const ligne = (t, d) => `<div><dt>${esc(t)}</dt><dd>${esc(d)}</dd></div>`;
  const poser = async () => {
    const demande = sorte;
    dlg.querySelectorAll("[data-k]").forEach((b) => b.classList.toggle("on", b.dataset.k === sorte));
    if (!deja.has(demande)) deja.set(demande, await codeDe(demande, f, reglages, source, mots));
    if (sorte !== demande || !pre.isConnected) return;
    parties = deja.get(demande);
    copier.disabled = !parties;
    if (garder) garder.disabled = !parties;
    pre.classList.toggle("texte", demande === "ia" || !parties);
    pre.scrollTop = 0;
    if (!parties) {
      pre.innerHTML = `<strong>${esc(L("sansSwift"))}</strong>\n\n${esc(L("sansSwiftTxt"))}\n${esc(f.swift?.piste ?? "")}`;
      $("dl", dlg).innerHTML = "";
      return;
    }
    pre.innerHTML = colorer(assembler(parties));
    const metal = parties.some((p) => p.nom.endsWith(".metal"));
    const [ou, dep] = { swiftui: ["avecSwift", metal ? "depMetal" : "depSwift"], react: ["avecReact", "depAucune"], web: ["avecWeb", "depAucune"], ia: ["avecIA", "codeJoint"] }[demande];
    $("dl", dlg).innerHTML = ligne(L("marcheAvec"), L(ou)) + ligne(L("dependances"), L(dep)) + ligne(L("vosReglages"), L("repris")) + ligne(L("mouvement"), L("respecte")) + ligne(L("fichiers"), parties.map((p) => p.nom.split("/").pop()).join(", "));
  };
  dlg.querySelectorAll("[data-k]").forEach((b) => (b.onclick = () => { sorte = b.dataset.k; garderFormat(sorte); poser(); }));
  $("[data-u=fermer]", dlg).onclick = () => dlg.close();
  copier.onclick = async () => {
    const texte = assembler(parties);
    if (natif) await appel("copier", { texte });
    else await navigator.clipboard.writeText(texte).catch(() => {});
    confirmer(copier, L("copie"));
  };
  if (garder) garder.onclick = async () => { if ((await appel("enregistrer", { dossier: pascal(f.id), fichiers: parties }))?.fait) confirmer(garder, L("enregistre")); };
  if (!dlg.open) dlg.showModal();
  pre.focus({ preventScroll: true });
  const v = creerVignette($(".mini", dlg), f, reglages, mots);
  $(".mini", dlg).onpointerenter = v.jouer;
  dlg.addEventListener("close", () => { v.moteur.detruire(); dlg.classList.remove("code"); }, { once: true });
  poser();
}
