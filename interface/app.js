/* sHADEX : vues Atelier et Catalogue. La coque Swift garde les données et pilote les agents. */
import { chargerCatalogue } from "../effets/catalogue.js";
import { creerMoteur, reglagesParDefaut } from "../labo/moteur.js";
import { creerVignette } from "../labo/vignettes.js";
import { icone } from "./icones.js";
import { animerLesListes } from "./listes.js";
import { L, LANGUES, choisirLangue, famille } from "./i18n.js";

// dans la maquette, la page parente joue le rôle de la coque
const natif = window.webkit?.messageHandlers?.shadex ?? (window.parent !== window ? window.parent.sxMaquette : undefined);
const appel = (cmd, args = {}) => (natif ? natif.postMessage({ cmd, args }) : Promise.resolve(null));
const PT = { flou: "#8fb3e0", transition: "#a894f0", shader: "#8fd0b4", "lumière": "#e8c87a", "relief 3D": "#e2a0b8", particules: "#e8a57a", "matière": "#b7ad98", retour: "#9fcf9a", texte: "#d9c7a0", "données": "#c9a27e" };

const $ = (s, r = document) => r.querySelector(s);
const el = (h) => { const t = document.createElement("template"); t.innerHTML = h.trim(); return t.content.firstChild; };
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const fen = $(".fen"), dlg = $(".utiliser");
const systemeClair = matchMedia("(prefers-color-scheme: light)");
const reduit = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

const rang = (f) => (f.labo ? 2 : f.photo ? 1 : 0);
const rubrique = (f) => (f.labo ? "labo" : f.photo ? "photo" : null);
const brut = (await chargerCatalogue()).filter((f) => !f.erreur || console.error(f.id, f.erreur))
  .sort((a, b) => rang(a) - rang(b)); // interface, puis Photos, puis Laboratoire
const TEXTES = await import("../effets/textes.js").then((m) => m.TEXTES).catch(() => ({}));
let natifEtat = (await appel("etat")) ?? {};
const prefs = { theme: "auto", langue: navigator.language.slice(0, 2), police: false, texte: 100, zoom: 100, accord: true, majAuto: false, vue: "A", logo: true, cascadeUI: true, flouDialogue: true, grainUI: true, listesUI: true, sel: brut[0].id, arrivee: "rebond", haut: 380, ...natifEtat.prefs };
if (!LANGUES.includes(prefs.langue)) prefs.langue = "en";

const reglages = Object.fromEntries(brut.map((f) => [f.id, { ...reglagesParDefaut(f), ...natifEtat.effets?.[f.id] }]));
const etat = { fiche: false, reduite: false, defil: 0, jouer: false, cascade: false, feuille: false, agent: null };
let vivants = [], cat = brut;

/* fiche d'un effet dans la langue choisie (le français est la source) */
function traduire() {
  choisirLangue(prefs.langue);
  const t = TEXTES[prefs.langue];
  cat = brut.map((f) => {
    const x = f.textes?.[prefs.langue] ?? t?.[f.id];
    return !x ? f : { ...f, ...x, cout: { ...f.cout, ...x.cout }, parametres: f.parametres.map((p) => ({ ...p, nom: x.parametres?.[p.cle] ?? p.nom })) };
  });
}
const fx = (id = prefs.sel) => cat.find((f) => f.id === id) ?? cat[0];
const garder = (k, v) => { prefs[k] = v; appel("pref", { cle: k, valeur: v }); if (k === "grainUI") grainer(); };
let attente = {};
/* le grain mat de sHADEX sur sHADEX : posé sur les fonds (voir app.css), jamais sur les photos ni les images */
let grain = null;
function grainer() {
  grain?.instance.detruire();
  grain = null;
  if (!prefs.grainUI) return;
  const theme = () => (document.documentElement.dataset.theme === "light" ? "clair" : "sombre");
  grain = { instance: fx("grain-mat").monter(document.body, reglages["grain-mat"], { theme, compter() {}, mouvementReduit: () => false }) };
}
new MutationObserver(() => grain?.instance.regler({})).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
function garderEffet(id) {
  if (id === "grain-mat") grain?.instance.regler(reglages[id]);
  clearTimeout(attente[id]);
  attente[id] = setTimeout(() => appel("effet", { id, valeurs: reglages[id] }), 250);
}

const mots = () => ({ lancer: L("mLancer"), titre: L("mTitre"), sans: L("mSans"), avec: L("mAvec") });
const nettoyer = () => { vivants.forEach((m) => m.detruire()); vivants = []; };

/* essai d'un effet : un seul objet, sans fausse interface autour */
const A_PANNEAU = ["flou-arriere-plan", "profondeur-panneau"];
function scene(hote, id) {
  const g = creerVignette(hote, fx(id), reglages[id], mots(), { grande: true });
  vivants.push(g.moteur);
  const ouvrir = (oui) => g.racine.toggleAttribute("data-fx-ouvert", oui);
  if (A_PANNEAU.includes(id)) g.racine.onclick = () => ouvrir(!g.racine.hasAttribute("data-fx-ouvert"));
  return { ...g, ouvrir };
}
function demontrer(s, id) {
  if (!A_PANNEAU.includes(id)) return s.jouer();
  s.ouvrir(false);
  setTimeout(() => s.ouvrir(true), 420);
}

function liste(surChoix) {
  const n = el(`<div class="liste"></div>`);
  const clair = document.documentElement.dataset.theme === "light";
  /* un thème par famille ; les photos et le laboratoire ont le leur ; l'unique « shader » rejoint la lumière */
  const theme = (f) => rubrique(f) ?? (f.famille === "shader" ? "lumière" : f.famille);
  const actuel = cat.find((f) => f.id === prefs.sel);
  const ouverts = new Set((prefs.ouverts ?? (actuel ? theme(actuel) : "")).split(",").filter(Boolean));
  const groupes = new Map();
  cat.forEach((f) => groupes.set(theme(f), [...(groupes.get(theme(f)) ?? []), f]));
  groupes.forEach((effets, cle) => {
    const nom = cle === "photo" || cle === "labo" ? L(cle) : famille(cle);
    const t = el(`<button class="rub" aria-expanded="${ouverts.has(cle)}"><i></i><span class="n">${esc(nom)}</span><span class="nb">${effets.length}</span></button>`);
    const corps = el(`<div class="corps"${ouverts.has(cle) ? "" : " hidden"}></div>`);
    t.onclick = () => {
      corps.hidden = !corps.hidden;
      t.setAttribute("aria-expanded", String(!corps.hidden));
      if (corps.hidden) ouverts.delete(cle);
      else ouverts.add(cle);
      garder("ouverts", [...ouverts].join(","));
      n.dispatchEvent(new Event("scroll"));
    };
    effets.forEach((f) => {
      const b = el(`<button style="--pt:${PT[f.famille]}" class="${f.id === prefs.sel ? "on" : ""}">${icone(f.id, f.icone)}<span class="n">${esc(f.nom)}</span><span class="tag" title="${clair && !f.themes.includes("clair") ? L("sombreSeul") : ""}">${clair && !f.themes.includes("clair") ? "☾" : ""}</span></button>`);
      b.title = f.nom;
      b.onclick = () => surChoix(f.id);
      corps.append(b);
    });
    n.append(t, corps);
  });
  return n;
}

function reglagesVue(s, id = prefs.sel) {
  const f = fx(id);
  const n = el(`<div><p class="h">${L("reglagesDe")} · ${esc(f.nom)}</p></div>`);
  f.parametres.forEach((p) => {
    const v = reglages[f.id][p.cle];
    const type = p.type === "plage" ? "range" : p.type === "couleur" ? "color" : p.type === "choix" ? "select" : "checkbox";
    const champ = type === "range" ? `<output>${esc(v)} ${p.unite ?? ""}</output><input type="range" min="${p.min}" max="${p.max}" step="${p.pas}" value="${esc(v)}">`
      : type === "color" ? `<input type="color" value="${esc(v)}">`
      : type === "select" ? `<select>${(p.choix ?? []).map((c) => `<option ${c === v ? "selected" : ""}>${esc(c)}</option>`).join("")}</select>`
      : `<input type="checkbox" ${v ? "checked" : ""}>`;
    const r = el(`<label class="reg"><span>${esc(p.nom)}</span>${champ}</label>`);
    const i = $("input,select", r);
    i.oninput = () => {
      const val = type === "range" ? Number(i.value) : type === "checkbox" ? i.checked : i.value;
      reglages[f.id][p.cle] = val;
      if (type === "range") $("output", r).textContent = `${val} ${p.unite ?? ""}`;
      s.moteur.regler(f.id, { [p.cle]: val });
      garderEffet(f.id);
    };
    n.append(r);
  });
  const acts = el(`<div class="actions"><button class="b">${L("defaut")}</button><button class="b">${L("rejouer")}</button><button class="b pri">${L("utiliser")}</button><button class="b">${L("exporter")}</button></div>`);
  const [d, j, u, x] = acts.children;
  x.onclick = () => exporter(f);
  if (f.photo) {
    const m = el(`<button class="b">${L("maPhoto")}</button>`);
    m.onclick = () => maPhoto(f);
    acts.append(m);
  }
  d.onclick = () => { reglages[f.id] = reglagesParDefaut(f); s.moteur.regler(f.id, reglages[f.id]); garderEffet(f.id); n.replaceWith(reglagesVue(s, id)); };
  j.onclick = () => demontrer(s, f.id);
  u.onclick = () => utiliser(f);
  n.append(acts);
  return n;
}

function ficheVue(f = fx()) {
  const themes = f.themes.map((t) => L(t === "clair" ? "clair" : "sombreMin")).join(` ${L("et")} `);
  return el(`<div class="fiche"><p class="h">${L("fiche")} · ${f.id}</p><p>${esc(f.role)}</p><dl>
<dt>${L("famille")}</dt><dd>${famille(f.famille)} · ${themes}</dd>
<dt>${L("repos")}</dt><dd>${esc(f.cout.repos)}</dd><dt>${L("action")}</dt><dd>${esc(f.cout.actif)}</dd><dt>${L("gpu")}</dt><dd>${esc(f.cout.gpu)}</dd>
<dt>${L("mouvement")}</dt><dd>${esc(f.mouvementReduit)}</dd></dl></div>`);
}

function dialogue() {
  const n = el(`<form class="ia"><input placeholder="${esc(L("demander"))}"><button class="b pri">${L("envoyer")}</button></form>`);
  n.onsubmit = (e) => {
    e.preventDefault();
    const texte = $("input", n).value.trim();
    if (texte) utiliser(fx(), texte);
  };
  return n;
}
const titre = (t, sous) => el(`<div class="titre"><h1>${esc(t)}</h1><small>${esc(sous)}</small><span class="sp"></span></div>`);

/* sHADEX s'applique ses propres effets, avec les réglages en cours. */
function arriver(panneau, fond) {
  if (reduit() || prefs.arrivee === "sans") return;
  const r = reglages["profondeur-panneau"], rebond = prefs.arrivee === "rebond";
  panneau.animate([{ transform: "translateY(100%)" }, { transform: "none" }], {
    duration: rebond ? r.duree * 1000 : 280, easing: rebond ? `cubic-bezier(.17,${1 + r.rebond},.32,1)` : "cubic-bezier(.2,.9,.25,1)",
  });
  if (!rebond) return;
  fond.style.transformOrigin = "50% 0";
  fond.animate([{ transform: "none" }, { transform: `scale(${r.recul})`, offset: 0.4 }, { transform: "none" }], { duration: r.duree * 1500, easing: "ease-out" });
}
function cascader(grille) {
  if (reduit() || !prefs.cascadeUI) return;
  const r = reglages["entree-cascade"];
  [...grille.children].forEach((v, i) =>
    v.animate([{ opacity: 0, transform: `translateY(${r.distance}px)` }, { opacity: 1, transform: "none" }], {
      duration: r.duree * 1000, delay: Math.min(i, r.plafond) * r.pas, easing: "cubic-bezier(.2,.9,.25,1)", fill: "backwards",
    }));
}

const VUES = {
  A() {
    const t = titre(fx().nom, fx().resume);
    const corps = el(`<div class="atelier"><div class="pan gauche"><p class="h">${L("effets")} · ${cat.length}</p></div><div class="scene"><div class="hote"></div></div><div class="pan droite"></div></div>`);
    fen.append(t, corps);
    const s = scene($(".hote", corps), prefs.sel);
    const l = liste((id) => { garder("sel", id); rendre(); });
    $(".gauche", corps).append(l);
    /* fondu tant qu'il reste des effets sous le bord ; la position est gardée d'un rendu à l'autre */
    const suite = () => l.classList.toggle("suite", l.scrollTop + l.clientHeight < l.scrollHeight - 2);
    l.onscroll = () => { etat.defilListe = l.scrollTop; suite(); };
    l.scrollTop = etat.defilListe ?? 0;
    suite();
    const taille = new ResizeObserver(suite);
    taille.observe(l);
    vivants.push({ detruire: () => taille.disconnect() });
    $(".droite", corps).append(reglagesVue(s), el(`<hr style="border:0;border-top:1px solid var(--border);margin:14px 0">`), ficheVue());
    corps.append(dialogue());
    demontrer(s, prefs.sel);
  },
  B() {
    const t = titre(L("catalogue"), L("catSous", cat.length));
    const corps = el(`<div class="catalogue"><div class="grille"></div></div>`);
    fen.append(t, corps);
    const grille = $(".grille", corps);
    const montages = new Map();
    /* montées une à une, 8 ms par image au plus : le défilement reste fluide */
    const file = [];
    let image = 0;
    const suivantes = () => {
      const debut = performance.now();
      while (file.length && performance.now() - debut < 8) montages.get(file.shift())();
      image = file.length ? requestAnimationFrame(suivantes) : 0;
    };
    const aVoir = new IntersectionObserver((vus) => {
      vus.forEach((x) => { if (x.isIntersecting) { aVoir.unobserve(x.target); file.push(x.target); } });
      image ||= requestAnimationFrame(suivantes);
    }, { root: grille, rootMargin: "700px 0px" });
    vivants.push({ detruire: () => { aVoir.disconnect(); cancelAnimationFrame(image); file.length = 0; } });
    cat.forEach((f) => {
      const v = el(`<div class="vig ${etat.fiche && f.id === prefs.sel ? "on" : ""}" tabindex="0"><div class="scene"><div class="hote"></div></div><div class="txt" style="--pt:${PT[f.famille]}"><b>${icone(f.id, f.icone)}${esc(f.nom)}</b><span>${esc(f.resume)}</span></div></div>`);
      const r = rubrique(f);
      if (r && !grille.querySelector(`[data-r="${r}"]`)) grille.append(el(`<div class="rubrique" data-r="${r}"><h2>${L(r)}</h2><span>${L(`${r}Sous`)}</span></div>`));
      grille.append(v);
      /* une centaine d'effets : chaque vignette n'est montée qu'à l'approche de l'écran */
      let g = null;
      const monter = () => {
        if (g) return g;
        aVoir.unobserve(v);
        g = creerVignette($(".hote", v), f, reglages[f.id], mots());
        vivants.push(g.moteur);
        return g;
      };
      montages.set(v, monter);
      aVoir.observe(v);
      v.onpointerenter = () => monter().jouer();
      v.onpointerleave = () => g?.reposer();
      v.onclick = () => { etat.jouer = !etat.fiche; etat.fiche = true; etat.reduite = false; garder("sel", f.id); rendre(); };
      v.onkeydown = (e) => { if (e.key === "Enter") v.onclick(); };
    });
    corps.append(dialogue());
    if (etat.fiche) {
      const p = el(`<div class="monte"><div class="scene"><div class="hote"></div></div><div class="pan"></div><div class="pan"></div></div>`);
      grille.after(p);
      const barre = el(`<div class="poignee" title="${esc(L("poignee"))}"><b>${esc(fx().nom)}</b><label class="arrivee">${L("arrivee")} <select><option value="rebond">${L("profondeur")}</option><option value="simple">${L("glissement")}</option><option value="sans">${L("sansAnim")}</option></select></label><button class="b">${L("rejouer")}</button><button class="b">${L(etat.reduite ? "agrandir" : "reduire")}</button><button class="b">${L("fermer")}</button></div>`);
      const [rejouer, plier, fermer] = barre.querySelectorAll("button");
      const choix = $("select", barre);
      choix.value = prefs.arrivee;
      choix.onchange = () => { garder("arrivee", choix.value); arriver(p, grille); };
      rejouer.onclick = () => arriver(p, grille);
      plier.onclick = () => { etat.reduite = !etat.reduite; rendre(); };
      fermer.onclick = () => { etat.fiche = false; rendre(); };
      barre.onpointerdown = (e) => {
        if (e.target.closest("button,label") || etat.reduite) return;
        const y = e.clientY, h = p.offsetHeight, max = corps.offsetHeight - 180;
        barre.setPointerCapture(e.pointerId);
        barre.onpointermove = (m) => { prefs.haut = Math.round(Math.min(max, Math.max(180, h + y - m.clientY))); p.style.height = `${prefs.haut}px`; };
        barre.onpointerup = () => { barre.onpointermove = null; garder("haut", prefs.haut); };
      };
      p.prepend(barre);
      p.classList.toggle("reduite", etat.reduite);
      if (!etat.reduite) {
        p.style.height = `${Math.min(prefs.haut, corps.offsetHeight - 180)}px`;
        const s = scene($(".hote", p), prefs.sel);
        const [, , r, fi] = p.children;
        r.append(reglagesVue(s));
        fi.append(ficheVue());
        demontrer(s, prefs.sel);
      }
      if (etat.jouer) { etat.jouer = false; arriver(p, grille); }
    }
    grille.scrollTop = etat.defil;
    if (etat.cascade) { etat.cascade = false; cascader(grille); }
  },
};

/* ---------- conversation avec l'agent ---------- */
function echangeVue() {
  const a = etat.agent;
  if (!a) return null;
  const n = el(`<div class="echange"><div class="fils"><div class="demande">${esc(a.demande)}</div></div></div>`);
  const fils = $(".fils", n);
  const pied = (...b) => { const p = el(`<div class="pied"></div>`); b.forEach(([txt, pri, f]) => { const x = el(`<button class="b ${pri ? "pri" : ""}">${esc(txt)}</button>`); x.onclick = f; p.append(x); }); n.append(p); };
  const fermer = () => { etat.agent = null; rendre(); };
  const bloc = (classe, h) => fils.append(el(`<div class="bloc ${classe}">${h}</div>`));
  if (a.phase === "attente") {
    bloc("attente", `<b>${esc(L("lit", a.appli))}</b><p>${esc(a.etape || L("preparation"))}</p><div class="barre va"><i></i></div>`);
    pied([L("arreter"), false, () => { appel("agent.arreter"); fermer(); }]);
  } else if (a.phase === "accord") {
    const f = a.fichiers.map((x) => `${esc(x.chemin)} · ${x.nouveau ? L("nouveau") : L("lignes", x.plus, x.moins)}`).join("\n");
    bloc("", `<b>${esc(L("aModifier", a.fichiers.length, a.appli))}</b><p>${L("rienChange")}</p><pre>${f}</pre>${a.resume ? `<p>${esc(a.resume.replace(/[`*]/g, ""))}</p>` : ""}`);
    pied([L("refuser"), false, () => { appel("agent.refuser"); fermer(); }], [L("appliquer"), true, () => appel("agent.appliquer")]);
  } else if (a.phase === "applique") {
    bloc("", `<b>${esc(L("applique", a.appli))}</b>`);
    pied([L("annulerChg"), false, () => appel("agent.annuler")], [L("termine"), true, fermer]);
  } else if (a.phase === "annule" || a.phase === "vide") {
    bloc("", `<b>${L(a.phase === "annule" ? "annule" : "aucunChg")}</b>${a.resume ? `<p>${esc(a.resume)}</p>` : ""}`);
    pied([L("termine"), true, fermer]);
  } else {
    bloc("erreur", a.phase === "sansAgent" ? `<b>${L("aucunAgent")}</b><p>${L("aucunAgentTxt")}</p>` : `<b>${L("echec")}</b><p>${esc(a.message)}</p>`);
    pied([L("copier"), false, () => appel("copier", { texte: a.demande })], [L("fermer"), true, fermer]);
  }
  return n;
}

/* ---------- feuille « Utiliser dans… » ---------- */
function utiliser(f, libre) {
  const applis = natifEtat.applis ?? [];
  dlg.innerHTML = `<h3>${L("utiliser")}</h3>
<label>${L("application")}<select data-u="appli">${applis.map((a) => `<option value="${esc(a.dossier)}">${esc(a.nom)}</option>`).join("")}<option value="+">${L("ajouterAppli")}</option></select></label>
<label>${L("pourQuoi")}<input data-u="but" placeholder="${esc(L("exBut"))}" value="${esc(libre)}"></label>
<textarea data-u="texte" readonly rows="8"></textarea>
<div class="acts"><button class="b" data-u="fermer">${L("fermer")}</button><button class="b" data-u="copier">${L("copier")}</button><button class="b pri" data-u="confier">${L("confier")}</button></div>`;
  const u = (k) => $(`[data-u="${k}"]`, dlg);
  const sel = u("appli");
  if (prefs.appli && applis.some((a) => a.dossier === prefs.appli)) sel.value = prefs.appli;
  const appli = () => applis.find((a) => a.dossier === sel.value);
  const composer = () => {
    u("texte").value = L("demandeTexte", f.nom, f.id, f.version, appli()?.nom ?? "…", u("but").value ? L("pour") + u("but").value : "", JSON.stringify(reglages[f.id]));
    u("confier").disabled = !appli();
    u("confier").title = appli() ? "" : L("choisirAppli");
  };
  sel.onchange = async () => {
    if (sel.value === "+") {
      const r = await appel("ajouterAppli");
      if (r?.applis) natifEtat.applis = r.applis;
      if (r?.choisie) prefs.appli = r.choisie;
      dlg.close();
      utiliser(f, u("but").value);
      return;
    }
    garder("appli", sel.value);
    composer();
  };
  u("but").oninput = composer;
  composer();
  u("fermer").onclick = () => dlg.close();
  u("copier").onclick = () => { appel("copier", { texte: u("texte").value }); u("copier").textContent = L("copiee"); };
  u("confier").onclick = () => {
    const a = appli();
    if (!a) return;
    dlg.close();
    const demande = u("texte").value;
    etat.agent = { phase: "attente", demande, appli: a.nom };
    appel("agent.lancer", { demande, dossier: a.dossier, effet: f.id });
    rendre();
  };
  if (!dlg.open) dlg.showModal();
  if (sel.value === "+") sel.selectedIndex = -1;
}

/* ---------- export du code : pour une IA externe ou n'importe quel éditeur ---------- */
const lire = (chemin) => fetch(new URL(chemin, import.meta.url)).then((r) => r.text());
async function codeExport(f, format) {
  const module = (await lire(`../effets/${f.id}/effet.js`)).replace(/^\/\*\*[\s\S]*?\*\/\n/, "").replace(/^  textes: \{[\s\S]*?^  \},?\n/m, "");
  const photo = module.includes("labo/photo.js") ? await lire("../labo/photo.js") : "";
  const matiere = module.includes("labo/matiere.js") ? await lire("../labo/matiere.js") : "";
  const video = module.includes("labo/boucle.js") ? await lire("../labo/boucle.js") : "";
  const nuage = module.includes("labo/nuage.js") ? await lire("../labo/nuage.js") : "";
  const gl = photo || module.includes("labo/gl.js") ? await lire("../labo/gl.js") : "";
  const valeurs = JSON.stringify(reglages[f.id], null, 2);
  const source = brut.find((x) => x.id === f.id);
  const modele = document.createElement("template");
  modele.innerHTML = source.vue?.html ?? "";
  modele.content.querySelectorAll("[data-mot]").forEach((e) => { e.textContent = source.vue.mots?.[prefs.langue]?.[e.dataset.mot] ?? mots()[e.dataset.mot] ?? ""; });
  const fichiers = `// ===== effets/${f.id}/effet.js =====\n${module}${gl ? `\n// ===== labo/gl.js (moteur de shader, à placer dans labo/) =====\n${gl}` : ""}${photo ? `\n// ===== labo/photo.js (socle des effets photo, à placer dans labo/) =====\n${photo}` : ""}${video ? `\n// ===== labo/boucle.js (boucle vidéo de l'exemple, à placer dans labo/) =====\n${video}` : ""}${matiere ? `\n// ===== labo/matiere.js (détourage de la matière, à placer dans labo/) =====\n${matiere}` : ""}${nuage ? `\n// ===== labo/nuage.js (moteur des nuages de pixels, à placer dans labo/) =====\n${nuage}` : ""}`;
  const usage = `<!-- ===== exemple.html (à servir en local, les modules ne se chargent pas en file://) ===== -->
<!doctype html>
<meta charset="utf-8">
<style>
:root{--bg:#131316;--surface:#1c1c1f;--surface-raised:#232327;--control:#2c2c31;--control-strong:#404046;--border:#303035;--border-strong:#404046;--text:#e4dccb;--text-strong:#f3ead8;--text-muted:#a29c90;--accent-fill:#0369a1;--action:#fbbf24;--success:#30d158}
body{margin:0;height:100vh;background:var(--bg);color:var(--text);font:14px system-ui}
.vg{position:relative;width:100%;height:100%;overflow:hidden;display:flex;align-items:center;justify-content:center}
.vg img{display:block;width:100%;height:100%;object-fit:cover}
${source.vue?.css ?? ""}
</style>
<div class="vg vg-${f.id} grande" id="scene">${modele.innerHTML || "<!-- vos éléments, avec les attributs data-fx-* visés par l'effet -->"}</div>
<script type="module">
import { effet } from "./effets/${f.id}/effet.js";
const reglages = ${valeurs};
effet.monter(document.getElementById("scene"), reglages, {
  mouvementReduit: () => matchMedia("(prefers-reduced-motion: reduce)").matches,
  theme: () => "sombre",
  compter: () => {},
});
</${"script"}>`;
  // les illustrations de sHADEX ne suivent pas le code : à remplacer par vos images
  const page = usage.replace(/\.\.\/labo\/illustrations\/\w+\.jpg/g, "votre-image.jpg");
  if (format === "code") return `${fichiers}\n${page}\n`;
  return `${L("consigne", f.nom)}
${f.role}
${L("reglagesDe")} : ${JSON.stringify(reglages[f.id])}
${L("mouvement")} : ${f.mouvementReduit}
SwiftUI / Metal : ${f.swift?.piste ?? ""}

${fichiers}
${page}
`;
}

function exporter(f) {
  dlg.innerHTML = `<h3>${L("exporter")} · ${esc(f.nom)}</h3>
<label>${L("format")}<select data-u="format"><option value="ia">${L("pourIA")}</option><option value="code">${L("pourEditeur")}</option></select></label>
<textarea data-u="texte" readonly rows="14" spellcheck="false" style="font:11px/1.5 var(--font-mono);white-space:pre-wrap;overflow-wrap:anywhere"></textarea>
<div class="acts"><button class="b" data-u="fermer">${L("fermer")}</button><button class="b pri" data-u="copier">${L("copierTout")}</button></div>`;
  const u = (k) => $(`[data-u="${k}"]`, dlg);
  const composer = async () => {
    u("texte").value = await codeExport(f, u("format").value);
    u("copier").textContent = L("copierTout");
  };
  u("format").onchange = composer;
  u("fermer").onclick = () => dlg.close();
  u("copier").onclick = async () => {
    const texte = u("texte").value;
    if (natif) await appel("copier", { texte });
    else await navigator.clipboard.writeText(texte).catch(() => u("texte").select());
    u("copier").textContent = L("copiee");
  };
  composer();
  if (!dlg.open) dlg.showModal();
}

/* ---------- appliquer un effet photo à sa propre image ---------- */
const EN_LANGUE = { fr: "français", en: "anglais", es: "espagnol", it: "italien" }; // la consigne est en français, le refus est affiché
const consignePhoto = (l, h, id) => `Tu regardes une photo de ${l} × ${h} px. Décris les zones qui peuvent s'animer de façon réaliste pour l'effet « ${id} », en JSON, sans aucun texte autour :
{"version":1,"refus":[{"id":"${id}","raison":"…"}],"zones":[{"type":"eau","points":[[x,y],…],"horizon":0.62}]}
Coordonnées de 0 à 1, origine en haut à gauche, 4 décimales. Types permis : eau (plan d'eau en perspective, donne "horizon"), liquide (contenu vu à travers un récipient, rentré de 10 px), surface (dessus du liquide), filet (jet qui tombe, donne "axe" : ligne centrale de la source à l'impact), caustique, reflet (bord fixe devant un filet), fenetre, lumiere (où tombe le jour), feuillage, flamme (la source seule, donne "axe" : [mèche, pointe]), herbe (tiges souples : hautes herbes, blé, roseaux), ciel (tout le ciel visible, donne "horizon" : hauteur y de l'horizon), plan (un relief et tout ce qui est dessous jusqu'au bas de l'image, donne "distance" de 0 = tout près à 1 = le plus loin), chaud (surface d'où sort la vapeur, "hauteur" facultative = hauteur du panache de 0 à 1), sol (sol mouillé ou flaque, donne "horizon"), pluie (là où l'on voit tomber la pluie, l'image entière en extérieur), cache (objet solide devant une zone).
Suis le bord réel à 2 px près, en restant à l'intérieur de la matière : tout ce qui est solide reste dehors. eau-lac exige "eau" ; eau-verre "liquide" ou "caustique" ; vin-verse "filet" ; lumiere-ambiante "fenetre", "lumiere" ou "flamme" ; ciel-nuages "ciel" (ajoute un "plan" pour le sol) ; vent-feuillage "feuillage" ou "herbe" (contour large, "cache" précis sur le tronc, "pied" = hauteur y du sol pour une plante isolée) ; vapeur "chaud" ; flamme-bougie "flamme" (ajoute "lumiere" sur les surfaces éclairées) ; pluie "sol" ou "pluie" ; brume au moins deux "plan" (4 à 8, distances espacées d'au moins 0.08, crêtes suivies à 3 px). Si la photo ne montre pas vraiment ce qu'il faut, laisse "zones" vide et explique dans "refus", avec "raison" rédigée en ${EN_LANGUE[prefs.langue]}.`;
const extraireJSON = (t) => JSON.parse(t.slice(t.indexOf("{"), t.lastIndexOf("}") + 1));

function maPhoto(f) {
  dlg.innerHTML = `<h3>${L("maPhoto")} · ${esc(f.nom)}</h3>
<label>${L("choisirImage")}<input type="file" accept="image/*" data-u="fichier"></label>
<div data-u="scene" data-fx-photo style="position:relative;overflow:hidden;border-radius:8px;display:none"><img alt="" style="display:block;width:100%"></div>
<p data-u="etat" class="h">${L("photoAide")}</p>
<textarea data-u="json" rows="4" spellcheck="false" placeholder="${esc(L("sceneColler"))}" style="font:11px/1.5 var(--font-mono)"></textarea>
<div class="acts"><button class="b" data-u="fermer">${L("fermer")}</button><button class="b" data-u="consigne" disabled>${L("copierConsigne")}</button><button class="b" data-u="appliquer" disabled>${L("appliquer")}</button><button class="b pri" data-u="analyser" disabled>${L("analyser")}</button></div>`;
  const u = (k) => $(`[data-u="${k}"]`, dlg);
  const hote = u("scene"), img = $("img", hote);
  let instance = null, donnees = null;
  const defaire = () => { instance?.detruire(); instance = null; };
  const dire = (t) => { u("etat").textContent = t; };
  u("fichier").onchange = async () => {
    const fichier = u("fichier").files[0];
    if (!fichier) return;
    const source = await createImageBitmap(fichier).catch(() => null);
    if (!source) return dire(L("imageIllisible"));
    defaire();
    const k = Math.min(1, 1600 / Math.max(source.width, source.height));
    const c = Object.assign(document.createElement("canvas"), { width: Math.max(1, Math.round(source.width * k)), height: Math.max(1, Math.round(source.height * k)) });
    c.getContext("2d").drawImage(source, 0, 0, c.width, c.height);
    source.close(); // l'image décodée peut peser des centaines de Mo
    donnees = { image: c.toDataURL("image/jpeg", 0.9), l: c.width, h: c.height };
    img.src = donnees.image;
    hote.style.display = "";
    u("json").value = "";
    u("consigne").disabled = u("appliquer").disabled = false;
    u("analyser").disabled = !natif;
    dire(L("photoPrete"));
  };
  const appliquerScene = () => {
    let recu;
    try { recu = extraireJSON(u("json").value); } catch { return dire(L("sceneInvalide")); }
    defaire();
    instance = f.monter(hote, { ...reglages[f.id], image: donnees.image, scene: recu }, { mouvementReduit: () => matchMedia("(prefers-reduced-motion: reduce)").matches, compter() {} });
    const annoncer = () => {
      const e = instance?.etat?.() ?? { actif: true, alertes: [] };
      dire(e.actif ? L("photoAnimee") : `${L("photoRefus")} ${recu.refus?.[0]?.raison ?? e.alertes.join(" ; ")}`);
    };
    annoncer();
    const moi = instance; // certains effets ne savent qu'après la préparation s'ils conviennent
    setTimeout(() => { if (instance === moi) annoncer(); }, 2500);
  };
  u("appliquer").onclick = appliquerScene;
  u("consigne").onclick = () => { appel("copier", { texte: consignePhoto(donnees.l, donnees.h, f.id) }); u("consigne").textContent = L("copiee"); };
  u("analyser").onclick = async () => {
    const image = donnees.image, bouton = u("analyser");
    bouton.disabled = true;
    dire(L("analyse"));
    const r = await appel("photo.analyser", { image, consigne: consignePhoto(donnees.l, donnees.h, f.id) }).catch((e) => ({ erreur: String(e) }));
    if (!dlg.open || donnees.image !== image || !bouton.isConnected) return;
    bouton.disabled = false;
    if (!r?.texte) return dire(r?.erreur ?? L("sansAgentPhoto"));
    u("json").value = r.texte;
    appliquerScene();
  };
  u("fermer").onclick = () => dlg.close();
  dlg.addEventListener("close", () => { defaire(); appel("photo.arreter"); }, { once: true });
  if (!dlg.open) dlg.showModal();
}

/* ---------- feuille des réglages ---------- */
function feuilleReglages() {
  const select = (k, options) => `<select data-p="${k}">${options.map(([v, t]) => `<option value="${v}" ${String(prefs[k]) === String(v) ? "selected" : ""}>${t}</option>`).join("")}</select>`;
  const inter = (k) => `<button class="inter ${prefs[k] ? "oui" : ""}" role="switch" aria-checked="${!!prefs[k]}" data-i="${k}"></button>`;
  const ligne = (nom, sous, ctl) => `<div class="ligne"><span>${esc(nom)}${sous ? `<small>${esc(sous)}</small>` : ""}</span>${ctl}</div>`;
  const agents = (natifEtat.agents ?? []).map((a) => ligne(a.nom, L(a.trouve ? "trouve" : "absent"), a.trouve ? `<button class="b ${a.branche ? "" : "pri"}" data-a="${a.id}">${L(a.branche ? "retirer" : "connecter")}</button>` : "")).join("");
  const n = el(`<div class="voile"><div class="feuille" role="dialog"><h2>${L("reglagesTitre")}</h2>
<div class="groupe">${ligne(L("theme"), "", select("theme", [["auto", L("auto")], ["dark", L("sombre")], ["light", L("sable")]]))}
${ligne(L("langue"), "", select("langue", [["fr", "Français"], ["en", "English"], ["es", "Español"], ["it", "Italiano"]]))}
${ligne(L("police"), "", inter("police"))}
${ligne(L("logo"), "", inter("logo"))}
${ligne(L("cascadeUI"), "", inter("cascadeUI"))}
${ligne(L("flouDialogue"), "", inter("flouDialogue"))}
${ligne(L("grainUI"), "", inter("grainUI"))}
${ligne(L("listesUI"), "", inter("listesUI"))}
${ligne(L("arriveeFiche"), "", select("arrivee", [["rebond", L("profondeur")], ["simple", L("glissement")], ["sans", L("sansAnim")]]))}
${ligne(L("tailleTexte"), "", select("texte", [100, 115, 130, 150].map((v) => [v, `${v} %`])))}
${ligne(L("tailleUI"), "⌥+ / ⌥− / ⌥0", select("zoom", [90, 100, 110, 125, 150].map((v) => [v, `${v} %`])))}</div>
<div class="groupe">${agents}${ligne(L("autreAgent"), L("autreAgentTxt"), `<button class="b" data-conf>${L("copierConf")}</button>`)}${ligne(L("commande"), "~/.local/bin/shadex", `<button class="b" data-cli>${L(natifEtat.cli ? "retirer" : "installer")}</button>`)}${ligne(L("accord"), "", inter("accord"))}</div>
<div class="groupe">${ligne(L("majAuto"), "", inter("majAuto"))}${ligne(`sHADEX ${natifEtat.version ?? ""}`, "", `<button class="b" data-maj>${L("verifier")}</button>`)}${ligne(L("aPropos"), "", `<button class="b" data-apropos>${L("ouvrir")}</button>`)}</div>
<div class="pied"><button class="b pri" data-fin>${L("termine")}</button></div></div></div>`);
  n.querySelectorAll("[data-p]").forEach((s) => (s.onchange = () => { const k = s.dataset.p; garder(k, ["texte", "zoom"].includes(k) ? Number(s.value) : s.value); rendre(); }));
  n.querySelectorAll("[data-i]").forEach((b) => (b.onclick = () => { garder(b.dataset.i, !prefs[b.dataset.i]); rendre(); if (b.dataset.i === "logo") jouerLogo(); }));
  n.querySelectorAll("[data-a]").forEach((b) => (b.onclick = async () => { b.disabled = true; await rafraichir("brancher", { id: b.dataset.a }); }));
  $("[data-conf]", n).onclick = (e) => { appel("copierConfig"); e.target.textContent = L("copiee"); };
  $("[data-cli]", n).onclick = () => rafraichir("cli");
  $("[data-apropos]", n).onclick = () => appel("aPropos");
  $("[data-maj]", n).onclick = () => appel("maj");
  $("[data-fin]", n).onclick = () => { etat.feuille = false; rendre(); };
  return n;
}
async function rafraichir(cmd, args) {
  const r = await appel(cmd, args);
  if (r) natifEtat = { ...natifEtat, ...r };
  rendre();
}

/* ---------- logo ---------- */
/* un passage court, un effet tiré au hasard ; entre deux passages rien ne tourne */
const DOUX = "cubic-bezier(.3,.1,.2,1)";
const lettres = () => [...fen.querySelectorAll(".nom > *")];
const enVague = (images, duree = 620, pas = 70) => lettres().forEach((l, i) => l.animate(images, { duration: duree, delay: i * pas, easing: DOUX }));
const EFFETS_LOGO = [
  () => enVague([{ transform: "none" }, { transform: "translateY(-3px)" }, { transform: "none" }]),
  () => enVague([{}, { color: "var(--m)" }, {}], 700, 90),
  () => enVague([{ filter: "blur(0)", opacity: 1 }, { filter: "blur(3px)", opacity: 0.35 }, { filter: "blur(0)", opacity: 1 }], 800, 55),
  () => enVague([{ transform: "none" }, { transform: "rotateX(360deg)" }], 800, 80),
  () => lettres().forEach((l, i) => l.animate([{ transform: "none" }, { transform: `translateX(${(i - 2.5) * 1.6}px)` }, { transform: "none" }], { duration: 1400, easing: DOUX })),
  () => enVague([{}, { color: PT.shader, offset: 0.35 }, { color: PT["lumière"], offset: 0.65 }, {}], 900, 80),
];
let dernierLogo = -1, minuterieLogo = 0;
function jouerLogo() {
  clearTimeout(minuterieLogo);
  if (!prefs.logo || reduit()) return;
  if (!document.hidden) {
    let i;
    do i = Math.floor(Math.random() * EFFETS_LOGO.length); while (i === dernierLogo);
    dernierLogo = i;
    EFFETS_LOGO[i]();
  }
  minuterieLogo = setTimeout(jouerLogo, 20000 + Math.random() * 25000);
}

/* sHADEX s'applique « Flou derrière les panneaux », avec les réglages en cours, dès qu'un dialogue est ouvert */
function voiler() {
  const r = reglages["flou-arriere-plan"];
  const clair = document.documentElement.dataset.theme === "light";
  fen.style.setProperty("--voile", `blur(${r.flou}px) brightness(${clair ? r.lumiereClair : r.lumiere}) saturate(${r.saturation})`);
  fen.style.setProperty("--voile-duree", `${r.duree}s`);
  const actif = prefs.flouDialogue && (etat.feuille || dlg.open);
  if (!actif) return fen.classList.remove("derriere");
  void fen.offsetWidth; // la transition part de l'état net, même sur un bandeau tout juste redessiné
  fen.classList.add("derriere");
}
dlg.addEventListener("close", voiler);
new MutationObserver(voiler).observe(dlg, { attributes: true, attributeFilter: ["open"] });

/* ---------- rendu ---------- */
/* le texte grandit seul (mise à jour des tailles calculées), l'interface entière passe par pageZoom */
function grossirTexte() {
  const k = prefs.texte / 100;
  if (k === 1) return;
  const tailles = [...fen.querySelectorAll("*")].filter((e) => !e.closest(".scene")).map((e) => [e, parseFloat(getComputedStyle(e).fontSize)]);
  tailles.forEach(([e, t]) => (e.style.fontSize = `${t * k}px`));
}
function rendre() {
  etat.defil = $(".grille")?.scrollTop ?? etat.defil;
  traduire();
  nettoyer();
  const theme = prefs.theme === "auto" ? (systemeClair.matches ? "light" : "dark") : prefs.theme;
  document.documentElement.dataset.theme = theme;
  document.documentElement.lang = prefs.langue;
  fen.classList.toggle("lisible", !!prefs.police);
  fen.classList.toggle("cat", prefs.vue === "B");
  fen.innerHTML = `<div class="bandeau"><span class="nom" aria-label="sHADEX">${[..."sHADEX"].map((c, i) => (i ? `<i aria-hidden="true">${c}</i>` : `<em aria-hidden="true">${c}</em>`)).join("")}</span>${natifEtat.version ? `<span class="version">${esc(natifEtat.version)}</span>` : ""}<span class="sp"></span><span class="bascule"><button data-v="A">${L("atelier")}</button><button data-v="B">${L("catalogue")}</button></span><span class="sp"></span><button class="b theme">${theme === "dark" ? `☀︎ ${L("sable")}` : `☾ ${L("sombre")}`}</button><button class="b" data-reglages>${L("reglages")}</button></div>`;
  fen.querySelectorAll(".bascule button").forEach((b) => {
    b.classList.toggle("on", b.dataset.v === prefs.vue);
    b.onclick = () => { etat.cascade = b.dataset.v === "B" && prefs.vue !== "B"; etat.fiche = false; garder("vue", b.dataset.v); rendre(); };
  });
  $(".theme", fen).onclick = () => { garder("theme", theme === "dark" ? "light" : "dark"); rendre(); };
  $("[data-reglages]", fen).onclick = () => { etat.feuille = true; rafraichir("etat"); };
  const bandeau = $(".bandeau", fen);
  bandeau.onmousedown = (e) => { if (e.button === 0 && !e.target.closest("button")) appel(e.detail === 2 ? "zoomFenetre" : "glisser"); };
  VUES[prefs.vue === "B" ? "B" : "A"]();
  const e = echangeVue();
  if (e) fen.append(e);
  if (etat.feuille) fen.append(feuilleReglages());
  grossirTexte();
  voiler();
}

/* événements venus de la coque : agent, réglage par MCP, menus */
window.sx = {
  agent(a) {
    etat.agent = { ...etat.agent, ...a };
    const ligne = Object.keys(a).join() === "etape" && $(".bloc.attente p");
    if (ligne) ligne.textContent = a.etape; else rendre();
  },
  effet(id, valeurs) { if (reglages[id]) { Object.assign(reglages[id], valeurs); rendre(); } },
  choisir(id) { if (brut.some((f) => f.id === id)) { garder("sel", id); garder("vue", "A"); rendre(); } },
  ouvrirReglages() { etat.feuille = true; rafraichir("etat"); } /* agents déjà branchés : vérifiés après le démarrage */,
  zoom(z) { prefs.zoom = z; rendre(); },
  reglages: () => reglages,
};
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && etat.feuille) { etat.feuille = false; rendre(); } });
systemeClair.addEventListener("change", () => prefs.theme === "auto" && rendre());
rendre();
setTimeout(jouerLogo, 700);
appel("catalogue", { effets: brut.map(({ monter, vue, textes, icone: _i, ...f }) => ({
  ...f, defauts: reglagesParDefaut(f),
  noms: Object.fromEntries(LANGUES.map((l) => [l, brut.find((x) => x.id === f.id).textes?.[l]?.nom ?? TEXTES[l]?.[f.id]?.nom ?? f.nom])),
})) });
grainer();
animerLesListes(() => prefs.listesUI, () => reglages["liste-deroulante"], reduit);
