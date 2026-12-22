import { chargerCatalogue, FAMILLES } from "../effets/catalogue.js";
import { creerScene } from "../labo/scene.js";
import { creerMoteur, reglagesParDefaut } from "../labo/moteur.js";
import { creerVignette } from "../labo/vignettes.js";

const cat = await chargerCatalogue();
const reglages = Object.fromEntries(cat.map((f) => [f.id, reglagesParDefaut(f)]));
const PT = { flou: "#8fb3e0", transition: "#a894f0", shader: "#8fd0b4", lumière: "#e8c87a", "relief 3D": "#e2a0b8", particules: "#e8a57a", matière: "#b7ad98" };
const APPLIS = ["Appli A", "Appli B", "Appli C"];
const q = new URLSearchParams(location.search);
const etat = { org: q.get("org") === "B" ? "B" : "A", design: q.get("design") || "socle", theme: q.get("theme") || "dark", sel: cat[0].id, fiche: false, haut: 380, reduite: false, defil: 0, arrivee: "rebond", jouer: false, cascade: true };

const $ = (s, r = document) => r.querySelector(s);
const fen = $(".fen");
let vivants = [];
const fx = (id = etat.sel) => cat.find((f) => f.id === id);
const el = (html) => { const t = document.createElement("template"); t.innerHTML = html.trim(); return t.content.firstChild; };
const nettoyer = () => { vivants.forEach((m) => m.detruire()); vivants = []; };

function scene(hote, ids, opts, mesure) {
  const s = creerScene(hote, opts);
  const m = creerMoteur(s.racine, { surMesure: mesure });
  ids.forEach((id) => m.monter(fx(id), reglages[id]));
  vivants.push(m);
  return { ...s, moteur: m };
}
/* montre l'effet sélectionné sans attendre : ouvre le panneau ou rejoue */
function demontrer(s, id) {
  if (["flou-arriere-plan", "profondeur-panneau"].includes(id)) s.ouvrir(true);
  else { s.ouvrir(false); s.moteur.rejouer(id); }
}

function liste(multiple, surChoix) {
  const n = el(`<div class="liste"></div>`);
  cat.forEach((f) => {
    const b = el(`<button style="--pt:${PT[f.famille]}" class="${f.id === etat.sel ? "on" : ""}"><i class="pastille"></i>${f.nom}<span class="tag">${etat.theme === "light" && !f.themes.includes("clair") ? "sombre" : f.statut ?? ""}</span></button>`);
    b.onclick = () => surChoix(f.id);
    n.append(b);
  });
  return n;
}

function reglagesVue(s) {
  const f = fx();
  const n = el(`<div><p class="h">RÉGLAGES · ${f.nom}</p></div>`);
  f.parametres.forEach((p) => {
    const v = reglages[f.id][p.cle];
    const type = p.type === "plage" ? "range" : p.type === "couleur" ? "color" : "checkbox";
    const r = el(`<label class="reg"><span>${p.nom}</span>${type === "range"
      ? `<output>${v} ${p.unite ?? ""}</output><input type="range" min="${p.min}" max="${p.max}" step="${p.pas}" value="${v}">`
      : `<input type="${type}" ${type === "color" ? `value="${v}"` : v ? "checked" : ""}>`}</label>`);
    const i = $("input", r);
    i.oninput = () => {
      const val = type === "range" ? Number(i.value) : type === "color" ? i.value : i.checked;
      reglages[f.id][p.cle] = val;
      if (type === "range") $("output", r).textContent = `${val} ${p.unite ?? ""}`;
      s.moteur.regler(f.id, { [p.cle]: val });
    };
    n.append(r);
  });
  const acts = el(`<div class="actions"><button class="b">Par défaut</button><button class="b">Rejouer</button><button class="b pri">Utiliser dans…</button></div>`);
  const [d, j, u] = acts.children;
  d.onclick = () => { reglages[f.id] = reglagesParDefaut(f); s.moteur.regler(f.id, reglages[f.id]); n.replaceWith(reglagesVue(s)); };
  j.onclick = () => demontrer(s, f.id);
  u.onclick = () => utiliser(f);
  n.append(acts);
  return n;
}

const ficheVue = (f = fx()) => el(`<div class="fiche"><p class="h">FICHE · ${f.id}</p><p>${f.role}</p><dl>
<dt>Famille</dt><dd>${FAMILLES[f.famille]} · ${f.themes.join(" et ")}</dd>
<dt>Au repos</dt><dd>${f.cout.repos}</dd><dt>En action</dt><dd>${f.cout.actif}</dd><dt>Carte graphique</dt><dd>${f.cout.gpu}</dd>
<dt>Mouvement réduit</dt><dd>${f.mouvementReduit}</dd></dl></div>`);

function dialogue() {
  const n = el(`<form class="ia"><input placeholder="Demander à l'IA : « ajoute cet effet dans mon appli, sur les cartes »"><button class="b pri">Envoyer</button><span class="rep" hidden></span></form>`);
  n.onsubmit = (e) => {
    e.preventDefault();
    const r = $(".rep", n);
    r.hidden = false;
    r.textContent = `Maquette : l'agent n'est pas branché. Il recevrait « ${$("input", n).value || "…"} » avec ${etat.sel} et ses réglages.`;
  };
  return n;
}
const mesureVue = (n) => (m) => { n.textContent = `${m.imagesParS} images JS/s · ${m.msParS.toFixed(1)} ms/s · ${m.animations} animation(s)`; };
const titre = (t, sous) => el(`<div class="titre"><h1>${t}</h1><small>${sous}</small><span class="sp"></span></div>`);

/* sHADEX s'applique ses propres effets, avec les réglages en cours : les régler se voit aussitôt.
   Web Animations, sur les seuls éléments de l'interface : les scènes d'essai ne sont pas touchées. */
const reduit = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
function arriver(panneau, fond) {
  if (reduit() || etat.arrivee === "sans") return;
  const r = reglages["profondeur-panneau"];
  const rebond = etat.arrivee === "rebond";
  panneau.animate([{ transform: "translateY(100%)" }, { transform: "none" }], {
    duration: rebond ? r.duree * 1000 : 280,
    easing: rebond ? `cubic-bezier(.17,${1 + r.rebond},.32,1)` : "cubic-bezier(.2,.9,.25,1)",
  });
  if (!rebond) return;
  fond.style.transformOrigin = "50% 0";
  fond.animate([{ transform: "none" }, { transform: `scale(${r.recul})`, offset: 0.4 }, { transform: "none" }], { duration: r.duree * 1500, easing: "ease-out" });
}
function cascader(grille) {
  if (reduit()) return;
  const r = reglages["entree-cascade"];
  [...grille.children].forEach((v, i) =>
    v.animate([{ opacity: 0, transform: `translateY(${r.distance}px)` }, { opacity: 1, transform: "none" }], {
      duration: r.duree * 1000, delay: Math.min(i, r.plafond) * r.pas, easing: "cubic-bezier(.2,.9,.25,1)", fill: "backwards",
    }));
}

const VUES = {
  A() {
    const t = titre(fx().nom, fx().resume), mes = el(`<span class="mesure"></span>`);
    const corps = el(`<div class="atelier"><div class="pan gauche"><p class="h">EFFETS · ${cat.length}</p></div><div class="scene"><div class="hote"></div></div><div class="pan droite"></div></div>`);
    t.append(mes);
    fen.append(t, corps);
    const s = scene($(".hote", corps), [etat.sel], {}, mesureVue(mes));
    $(".gauche", corps).append(liste(false, (id) => { etat.sel = id; rendre(); }));
    $(".droite", corps).append(reglagesVue(s), el(`<hr style="border:0;border-top:1px solid var(--border);margin:14px 0">`), ficheVue());
    corps.append(dialogue());
    demontrer(s, etat.sel);
  },
  B() {
    const t = titre("Catalogue", `${cat.length} effets : survolez pour voir jouer, cliquez pour régler`);
    const corps = el(`<div class="catalogue"><div class="grille"></div></div>`);
    fen.append(t, corps);
    cat.forEach((f) => {
      const v = el(`<div class="vig ${etat.fiche && f.id === etat.sel ? "on" : ""}"><div class="scene"><div class="hote"></div></div><div class="txt"><b>${f.nom}</b><span>${f.resume}</span></div></div>`);
      $(".grille", corps).append(v);
      const g = creerVignette($(".hote", v), f, reglages[f.id]);
      vivants.push(g.moteur);
      v.onpointerenter = g.jouer;
      v.onpointerleave = g.reposer;
      v.onclick = () => { etat.jouer = !etat.fiche; etat.sel = f.id; etat.fiche = true; etat.reduite = false; rendre(); };
    });
    corps.append(dialogue());
    const grille = $(".grille", corps);
    if (etat.fiche) {
      const p = el(`<div class="monte"><div class="scene"><div class="hote"></div></div><div class="pan"></div><div class="pan"></div></div>`);
      grille.after(p);
      const barre = el(`<div class="poignee" title="Glisser pour changer la hauteur"><b>${fx().nom}</b><label class="arrivee">Arrivée <select><option value="rebond">Profondeur (sHADEX)</option><option value="simple">Glissement simple</option><option value="sans">Sans</option></select></label><button class="b">Rejouer</button><button class="b">${etat.reduite ? "Agrandir" : "Réduire"}</button><button class="b">Fermer</button></div>`);
      const [rejouer, plier, fermer] = barre.querySelectorAll("button");
      const choix = $("select", barre);
      choix.value = etat.arrivee;
      choix.onchange = () => { etat.arrivee = choix.value; arriver(p, grille); };
      rejouer.onclick = () => arriver(p, grille);
      plier.onclick = () => { etat.reduite = !etat.reduite; rendre(); };
      fermer.onclick = () => { etat.fiche = false; rendre(); };
      barre.onpointerdown = (e) => {
        if (e.target.closest("button,label") || etat.reduite) return;
        const y = e.clientY, h = p.offsetHeight, max = corps.offsetHeight - 180;
        barre.setPointerCapture(e.pointerId);
        barre.onpointermove = (m) => { etat.haut = Math.round(Math.min(max, Math.max(180, h + y - m.clientY))); p.style.height = `${etat.haut}px`; };
        barre.onpointerup = () => { barre.onpointermove = null; };
      };
      p.prepend(barre);
      p.classList.toggle("reduite", etat.reduite);
      if (!etat.reduite) p.style.height = `${Math.min(etat.haut, corps.offsetHeight - 180)}px`;
      if (etat.jouer) { etat.jouer = false; arriver(p, grille); }
      const s = scene($(".hote", p), [etat.sel]);
      const [, , r, fi] = p.children;
      r.append(reglagesVue(s));
      fi.append(ficheVue());
      demontrer(s, etat.sel);
    }
    grille.scrollTop = etat.defil;
    if (etat.cascade) { etat.cascade = false; cascader(grille); }
  },
};

const LEGENDES = {
  A: "Vue Atelier : liste, effet, réglages et fiche. L'interrupteur du bandeau passe au Catalogue.",
  B: "Vue Catalogue : toutes les vignettes en direct ; un clic fait monter la fiche. L'interrupteur du bandeau revient à l'Atelier.",
};

function rendre() {
  etat.defil = $(".grille")?.scrollTop ?? etat.defil;
  nettoyer();
  document.documentElement.dataset.theme = etat.theme;
  fen.dataset.d = etat.design;
  $(".rayon").hidden = etat.design !== "round";
  document.querySelectorAll(".choix").forEach((c) => c.querySelectorAll("button").forEach((b) => b.classList.toggle("on", b.dataset.v === etat[c.dataset.k])));
  $(".legende").textContent = LEGENDES[etat.org];
  fen.innerHTML = `<div class="bandeau"><span class="feux"><i></i><i></i><i></i></span><span class="nom"><em>s</em>HADEX</span><span class="sp"></span><span class="bascule"><button data-v="A">Atelier</button><button data-v="B">Catalogue</button></span><span class="sp"></span><span class="etat"><i></i>Pilotable par MCP et CLI (maquette)</span></div>`;
  fen.querySelectorAll(".bascule button").forEach((b) => {
    b.classList.toggle("on", b.dataset.v === etat.org);
    b.onclick = () => { etat.cascade = b.dataset.v === "B" && etat.org !== "B"; etat.org = b.dataset.v; etat.fiche = false; rendre(); };
  });
  /* bascule rapide du thème, à côté des réglages */
  const th = el(`<button class="b theme" title="Changer de thème">${etat.theme === "dark" ? "☀︎ Sable" : "☾ Sombre"}</button>`);
  th.onclick = () => $(`.choix[data-k="theme"] [data-v="${etat.theme === "dark" ? "light" : "dark"}"]`).click();
  $(".etat", fen).before(th);
  VUES[etat.org]();
  fen.dispatchEvent(new Event("rendu"));
}

const dlg = $(".utiliser");
const u = (k) => $(`[data-u="${k}"]`, dlg);
u("appli").innerHTML = APPLIS.map((a) => `<option>${a}</option>`).join("");
function utiliser(f) {
  const composer = () => {
    u("texte").value = `Ajoute l'effet « ${f.nom} » (${f.id}, v${f.version}) dans ${u("appli").value}${u("but").value ? `, pour : ${u("but").value}` : ""}.\nSource : sHADEX/effets/${f.id}/effet.js\nRéglages : ${JSON.stringify(reglages[f.id])}\nRespecte le mouvement réduit et mesure le CPU avant et après.`;
  };
  u("appli").onchange = u("but").oninput = composer;
  u("copier").textContent = "Copier la demande";
  composer();
  dlg.showModal();
}
u("fermer").onclick = () => dlg.close();
u("copier").onclick = async () => {
  try { await navigator.clipboard.writeText(u("texte").value); u("copier").textContent = "Copiée"; }
  catch { u("texte").select(); u("copier").textContent = "Sélectionnée : ⌘C"; }
};

document.querySelectorAll(".choix button").forEach((b) => (b.onclick = () => { etat[b.parentElement.dataset.k] = b.dataset.v; rendre(); }));
$(".rayon input").oninput = (e) => { fen.style.setProperty("--rr", `${e.target.value}px`); $(".rayon output").textContent = e.target.value; };
rendre();
