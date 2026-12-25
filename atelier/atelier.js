/** Atelier : ouvre la maquette d'une appli et assigne des effets sHADEX à ses éléments. */
import { IDS } from "./effets/catalogue.js";

const $ = (s) => document.querySelector(s);
const el = (tag, texte, attrs = {}) => Object.assign(document.createElement(tag), { textContent: texte ?? "", ...attrs });

/** Types d'éléments : [nom, sélecteur de détection]. L'ordre compte. Une maquette peut forcer data-shadex="type". */
const TYPES = [
  ["bouton", "button,[role=button],.btn,input[type=button],input[type=submit]"],
  ["champ", "input,textarea,select"],
  ["onglet", "[role=tab],.tab,.onglet"],
  ["lien", "a[href]"],
  ["titre", "h1,h2,h3"],
  ["image", "img,video,canvas,figure"],
  ["ligne", "li,tr,[role=row],[role=option],.row,.ligne"],
  ["carte", ".card,.carte,.tile,[class$=-card],[class$=-carte]"],
  ["panneau", "dialog,aside,[role=dialog],.panel,.panneau,.modal,.sidebar"],
  ["en-tête", "header,.header,.entete"],
  ["zone", "main,section,article,nav,footer,ul,ol,table,form,div"],
];
/** Effets avec aperçu : accroche posée sur la cible, et types conseillés. */
const APERCU = {
  "halo-curseur": ["data-fx-carte", "carte"], "relief-cartes": ["data-fx-carte", "carte image"],
  "entree-cascade": ["data-fx-carte", "carte ligne bouton"], "reflet-inclinaison": ["data-fx-carte", "carte image"],
  "ombre-lumiere": ["data-fx-carte", "carte panneau bouton"], "lisere-voyageur": ["data-fx-carte", "carte panneau bouton champ"],
  "couches-parallaxe": ["data-fx-carte", "carte"],
  "braise-bouton": ["data-fx-bouton", "bouton"], "bouton-aimante": ["data-fx-bouton", "bouton"],
  "aurore": ["data-fx-entete", "en-tête zone titre"], "revelation-titre": ["data-fx-titre", "titre"],
  "dissolution-page": ["data-fx-page", "zone"], "encre-selection": ["data-fx-ligne", "ligne"],
  "mise-au-point": ["data-fx-net", "image carte"], "verre-depoli": ["data-fx-panneau", "panneau en-tête"],
  "halo-champ": ["data-fx-champ", "champ"], "chiffre-roulant": ["data-fx-chiffre", "titre zone"],
  "coche-dessinee": ["data-fx-coche", "bouton ligne"], "focus-contextuel": ["data-fx-element", "carte ligne champ"],
  "intention-devinee": ["data-fx-cible", "bouton lien carte"], "grain-mat": ["data-fx-surface", "zone panneau en-tête"],
  "bords-de-defilement": ["data-fx-defile", "zone"], "trait-souligne": ["data-fx-lien", "lien onglet"],
  "pastille-glissante": ["data-fx-onglet", "onglet"],
};

const vue = $("#vue");
const lienBase = new URL(".", location.href).href;
const fiches = new Map();
await Promise.all(IDS.map(async (id) => {
  try { fiches.set(id, (await import(`./effets/${id}/effet.js`)).effet); } catch (e) { console.error(id, e); }
}));

let db = null, appli = null, sel = null, portee = "un", choisir = true, montages = [], attente = 0, file = Promise.resolve();
let poses = []; // { portee, selecteur, type, nom, effet, reglages }
const applis = new Map();

const local = {
  lire: (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
  ecrire: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
};
const slug = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "appli";

/* ---------- maquette ---------- */
const doc = () => vue.contentDocument;
const typeDe = (n) => n.dataset.shadex || TYPES.find(([, s]) => n.matches(s))?.[0] || "zone";
function selecteur(n) {
  const chemin = [];
  for (let e = n; e && e !== doc().body; e = e.parentElement) {
    if (e.id) { chemin.unshift("#" + CSS.escape(e.id)); return chemin.join(">"); }
    const freres = [...e.parentElement.children].filter((f) => f.tagName === e.tagName);
    chemin.unshift(e.tagName.toLowerCase() + (freres.length > 1 ? `:nth-of-type(${freres.indexOf(e) + 1})` : ""));
  }
  return ["body", ...chemin].join(">");
}
const nomDe = (n) => (n.dataset.nom || n.getAttribute("aria-label") || n.alt || n.placeholder || n.innerText || n.id || n.tagName).trim().split("\n")[0].slice(0, 32) || n.tagName.toLowerCase();
const elements = () => [...doc().body.querySelectorAll("*")].filter((n) => !n.closest("script,style,svg") && (n.dataset.shadex || (n.offsetWidth > 20 && n.offsetHeight > 12 && typeDe(n) !== "zone") || n.matches("main,section,nav,header,footer")));
const cibles = (p) => {
  if (p.portee === "type") return [...doc().body.querySelectorAll("*")].filter((n) => n.offsetWidth && typeDe(n) === p.type);
  try { return [...doc().querySelectorAll(p.selecteur)]; } catch { return []; }
};

async function charger(html, id, nom) {
  appli = { id, nom }; sel = null; poses = []; montages = [];
  await new Promise((ok) => { vue.onload = ok; vue.srcdoc = html; });
  const d = doc();
  // jetons Socle en repli, avant les styles de la maquette, qui gardent la priorité
  d.head.prepend(Object.assign(d.createElement("link"), { rel: "stylesheet", href: lienBase + "tokens.css" }));
  d.head.append(Object.assign(d.createElement("style"), { textContent: ".sx-choix{outline:2px solid #e8862e!important;outline-offset:2px}" }));
  d.documentElement.dataset.theme ||= "dark";
  const s = d.createElement("script");
  s.type = "module";
  s.textContent = `window.__sx = (id) => import(${JSON.stringify(lienBase)} + "effets/" + id + "/effet.js").then((m) => m.effet);`;
  d.body.append(s);
  d.addEventListener("click", (e) => {
    if (!choisir) return;
    e.preventDefault(); e.stopPropagation();
    let n = e.target.closest?.("*");
    while (n && n !== d.body && typeDe(n) === "zone" && !n.matches("main,section,nav,footer") && !(n.offsetWidth > 80 && n.parentElement !== d.body)) n = n.parentElement;
    if (n && n !== d.body) prendre(n);
  }, true);
  const garde = db ? (await db.doc("assignations/" + id).get().catch(() => null))?.data() : local.lire("sx-" + id);
  if (appli.id !== id) return;
  const defauts = (p) => Object.fromEntries((fiches.get(p.effet)?.parametres ?? []).map((q) => [q.cle, q.defaut]));
  poses = (garde?.liste ?? []).map((p) => ({ ...p, reglages: { ...defauts(p), ...p.reglages } }));
  $("#arbre").replaceChildren(...elements().slice(0, 150).map((n) => {
    const b = el("button", `${typeDe(n)} · ${nomDe(n)}`, { title: nomDe(n) });
    b.onclick = () => { n.scrollIntoView({ block: "nearest" }); prendre(n); };
    return b;
  }));
  dessiner(); appliquer();
}

function prendre(n) {
  sel?.classList.remove("sx-choix");
  sel = n; n.classList.add("sx-choix");
  dessiner();
}

/* ---------- effets ---------- */
let serie = 0;
async function appliquer() {
  const tour = ++serie, d = doc();
  montages.forEach((m) => { try { m.instance.detruire(); } catch (e) { console.error(e); } m.marques.forEach(([n, a]) => n.removeAttribute(a)); });
  montages = [];
  for (let i = 0; i < 50 && !vue.contentWindow.__sx; i++) await new Promise((r) => setTimeout(r, 60));
  if (tour !== serie || !vue.contentWindow.__sx) return;
  const groupes = new Map(); // un montage par effet et par parent
  for (const p of poses) {
    if (!APERCU[p.effet]) continue;
    for (const n of cibles(p)) {
      const parents = groupes.get(p.effet) ?? groupes.set(p.effet, new Map()).get(p.effet);
      const g = parents.get(n.parentElement) ?? parents.set(n.parentElement, { noeuds: [], reglages: p.reglages }).get(n.parentElement);
      g.noeuds.push(n);
    }
  }
  for (const [id, parents] of groupes) {
    const fx = await vue.contentWindow.__sx(id).catch((e) => (console.error(e), null));
    if (tour !== serie || !fx) return;
    const attr = APERCU[id][0];
    for (const [racine, g] of parents) {
      const marques = g.noeuds.map((n) => (n.setAttribute(attr, ""), [n, attr]));
      try {
        const instance = fx.monter(racine, { ...g.reglages }, { mouvementReduit: () => false, theme: () => (d.documentElement.dataset.theme === "light" ? "clair" : "sombre"), compter() {} });
        montages.push({ instance, marques });
        instance.rejouer?.();
      } catch (e) { console.error(id, e); marques.forEach(([n, a]) => n.removeAttribute(a)); }
    }
  }
}

/* ---------- inspecteur ---------- */
const memeCible = (p) => (portee === "type" ? p.portee === "type" && p.type === typeDe(sel) : p.portee === "un" && p.selecteur === selecteur(sel));
function dessiner() {
  dessinerPoses();
  const actif = !!sel;
  for (const s of [".seg", "#type", "#cherche"]) $(s).hidden = !actif;
  $("#liste").replaceChildren(); $("#reglages").replaceChildren();
  $("#titre").textContent = actif ? nomDe(sel) : "Clique un élément de l'appli";
  if (!actif) return;
  const type = typeDe(sel), q = slug($("#cherche").value || "");
  $("#type").value = type;
  const rang = (id) => (APERCU[id]?.[1].split(" ").includes(type) ? 0 : APERCU[id] ? 1 : 2);
  const tries = [...fiches.values()].filter((f) => !$("#cherche").value || slug(f.nom).includes(q)).sort((a, b) => rang(a.id) - rang(b.id));
  for (const f of tries) {
    const pose = poses.find((p) => p.effet === f.id && memeCible(p));
    const b = el("button", f.nom, { title: f.resume ?? f.nom });
    b.setAttribute("aria-pressed", !!pose);
    const r = rang(f.id);
    if (r) b.append(el("small", r === 1 ? "autre type" : "sans aperçu"));
    b.onclick = () => {
      if (pose) poses.splice(poses.indexOf(pose), 1);
      else poses.push({ portee, selecteur: portee === "un" ? selecteur(sel) : null, type, nom: nomDe(sel), effet: f.id, reglages: Object.fromEntries((f.parametres ?? []).map((p) => [p.cle, p.defaut])) });
      change();
    };
    $("#liste").append(b);
  }
  for (const p of poses.filter(memeCible)) {
    const f = fiches.get(p.effet);
    if (!f) continue;
    $("#reglages").append(el("h2", f.nom));
    for (const q of f.parametres ?? []) {
      const l = el("label", q.nom), i = el("input");
      if (q.type === "interrupteur") { i.type = "checkbox"; i.checked = !!p.reglages[q.cle]; }
      else if (q.type === "couleur") { i.type = "color"; i.value = p.reglages[q.cle]; }
      else Object.assign(i, { type: "range", min: q.min, max: q.max, step: q.pas, value: p.reglages[q.cle] });
      i.oninput = () => { p.reglages[q.cle] = q.type === "interrupteur" ? i.checked : q.type === "couleur" ? i.value : +i.value; appliquer(); enregistrer(); };
      l.append(i); $("#reglages").append(l);
    }
  }
}
function dessinerPoses() {
  const lignes = poses.map((p) => {
    const d = el("div"), t = el("span", `${p.portee === "type" ? "Tous : " + p.type : p.nom} · ${fiches.get(p.effet)?.nom ?? p.effet}`);
    t.onclick = () => { const n = cibles(p)[0]; if (n) { portee = p.portee; boutonsPortee(); prendre(n); } };
    const x = el("button", "×", { title: "Retirer" });
    x.onclick = () => { poses.splice(poses.indexOf(p), 1); change(); };
    d.append(t, x); return d;
  });
  $("#poses").replaceChildren(...(lignes.length ? lignes : [el("p", "Aucune")]));
}
const change = () => { dessiner(); appliquer(); enregistrer(); };

/* ---------- sortie vers la session ---------- */
const paquet = () => ({
  appli: appli.id, nom: appli.nom, maj: new Date().toISOString(),
  liste: poses.map((p) => ({ ...p, nomEffet: fiches.get(p.effet)?.nom ?? p.effet, apercu: !!APERCU[p.effet] })),
});
function enregistrer() {
  clearTimeout(attente);
  const id = appli.id, p = paquet();
  $("#etat").textContent = "…";
  attente = setTimeout(() => {
    local.ecrire("sx-" + id, p);
    file = file.then(async () => {
      if (!db) { $("#etat").textContent = "Gardé dans ce navigateur"; return; }
      await db.doc("assignations/" + id).set(p);
      $("#etat").textContent = "Enregistré pour la session";
    }).catch(() => { $("#etat").textContent = "Non enregistré : utilise Copier"; });
  }, 500);
}
$("#copier").onclick = async () => {
  if (!appli) return;
  const texte = JSON.stringify(paquet(), null, 1);
  try { await navigator.clipboard.writeText(texte); $("#etat").textContent = "Copié"; }
  catch { const s = $("#secours"); s.hidden = false; s.value = texte; s.select(); s.onblur = () => (s.hidden = true); }
};

/* ---------- commandes ---------- */
const boutonsPortee = () => document.querySelectorAll("[data-p]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.p === portee));
document.querySelectorAll("[data-p]").forEach((b) => (b.onclick = () => { portee = b.dataset.p; boutonsPortee(); dessiner(); }));
$("#type").replaceChildren(...TYPES.map(([t]) => el("option", t, { value: t })));
$("#type").onchange = () => { sel.dataset.shadex = $("#type").value; dessiner(); };
$("#cherche").oninput = () => { dessiner(); };
$("#mode").onclick = () => {
  choisir = !choisir;
  $("#mode").setAttribute("aria-pressed", !choisir);
  if (!choisir) sel?.classList.remove("sx-choix");
};

async function ouvrir(id) {
  const a = applis.get(id);
  if (!a) return;
  try {
    const r = await fetch(a.fichier);
    if (!r.ok) throw new Error(r.status);
    await charger(await r.text(), id, a.nom);
    $("#applis").value = id;
    $("#etat").textContent = "";
  } catch (e) { console.error(e); $("#etat").textContent = `Maquette introuvable : ${a.fichier}`; }
}
function listerApplis() {
  $("#applis").replaceChildren(...[...applis].map(([id, a]) => el("option", a.nom, { value: id })));
  if (appli && applis.has(appli.id)) $("#applis").value = appli.id;
}
$("#applis").onchange = () => { location.hash = $("#applis").value; ouvrir($("#applis").value); };
addEventListener("hashchange", () => ouvrir(location.hash.slice(1)));
$("#fichier").onchange = async (e) => {
  const f = e.target.files[0];
  if (!f) return;
  const nom = f.name.replace(/\.html?$/i, ""), id = slug(nom);
  applis.set(id, applis.get(id) ?? { nom }); listerApplis(); $("#applis").value = id;
  await charger(await f.text(), id, nom);
};

applis.set("exemple", { nom: "Appli Exemple", fichier: "apps/exemple.html" });
listerApplis();
const depart = location.hash.slice(1) || "exemple";
db = (await window.claude?.use("db")) ?? null;
if (db) {
  try { (await db.collection("applis").get()).docs.forEach((d) => applis.set(d.id, d.data())); listerApplis(); }
  catch (e) { console.error(e); }
}
await ouvrir(applis.has(depart) ? depart : "exemple");
