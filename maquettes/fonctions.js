/* Maquettes des quatre nouvelles fonctions, dans la vraie interface. Rien n'est encore dans l'appli :
   la recherche, les effets et les curseurs marchent, l'analyse et l'export sont joués. */
import { chargerCatalogue } from "../effets/catalogue.js";
import { creerVignette } from "../labo/vignettes.js";
import { creerMoteur, reglagesParDefaut } from "../labo/moteur.js";
import { icone } from "../interface/icones.js";

const nom = new URL(import.meta.url).searchParams.get("nom");
const cat = await chargerCatalogue();
const fx = (id) => cat.find((f) => f.id === id);
const $ = (s, r = document) => r.querySelector(s);
const el = (h) => { const t = document.createElement("template"); t.innerHTML = h.trim(); return t.content.firstChild; };
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const PT = { flou: "#8fb3e0", transition: "#a894f0", shader: "#8fd0b4", "lumière": "#e8c87a", "relief 3D": "#e2a0b8", particules: "#e8a57a", "matière": "#b7ad98", retour: "#9fcf9a", texte: "#d9c7a0", "données": "#c9a27e" };
const fen = $(".fen");

/* ---------- le bandeau gagne deux vues ---------- */
const NOMS = { ordonnance: "Ordonnance", signature: "Signature" };
function bandeau() {
  const b = $(".bascule", fen);
  if (!b || $("[data-mq]", b)) return;
  for (const [k, n] of Object.entries(NOMS)) {
    const x = el(`<button data-mq="${k}">${n}</button>`);
    x.onclick = () => VUES[k]();
    b.append(x);
  }
}
function vue(k, titre, sous, actions, corps) {
  [...fen.children].forEach((e) => { if (!e.matches(".bandeau")) e.remove(); });
  fen.querySelectorAll(".bascule button").forEach((b) => b.classList.toggle("on", b.dataset.mq === k));
  const t = el(`<div class="titre"><h1>${titre}</h1><small>${sous}</small><span class="mq-actions"></span></div>`);
  t.lastChild.append(...actions);
  fen.append(t, corps);
}
const bouton = (texte, pri, f) => { const b = el(`<button class="b ${pri ? "pri" : ""}">${texte}</button>`); b.onclick = () => f?.(b); return b; };

/* ---------- 1. recherche par besoin ---------- */
const VIDES = new Set("a au aux avec ce ces cette comment dans de des du elle en est et il ils je la le les leur lui ma me mes mon ne nos on ou où par pas plus pour qu que qui quand sa se ses si son sont sur ta te tes ton trop tu un une vu y sans faut fait faire etre avoir quoi rien bien tout tous toute cela ca comme mais voit savoir sait".split(" "));
const net = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const racines = (s) => net(s).split(/[^a-z0-9]+/).filter((m) => m.length > 1 && !VIDES.has(m)).map((m) => m.replace(/(ements?|ations?|ees?|er|ez|ent|es|s|e)$/, "").slice(0, 7));
/* mots d'un besoin → effets qui y répondent, en plus des mots de la fiche */
const BESOINS = [
  [/continu|suite|coupe|defil|bas de|en dessous|scroll/, ["bords-de-defilement", "lueurs-hors-champ", "entete-condense"]],
  [/attent|attend|\blong|\blent|chargement|patient/, ["progression-fantome", "squelette-souffle", "bain-revelateur", "progression-liquide"]],
  [/erreur|supprim|efface|danger|accident|irrevers|definiti/, ["maintenir-pour-confirmer", "annulation-differee", "poids-des-actions", "validation-de-champ"]],
  [/chang|modifi|nouveau|differ|mis a jour/, ["sillage-changements", "repere-nouveaute", "onde-de-consequence", "loupe-du-temps"]],
  [/secret|confident|prive|cache|partage.*ecran|sensible/, ["buee-de-discretion", "verre-depoli"]],
  [/charge|fouillis|beaucoup|encombr|noye|dense/, ["focus-contextuel", "texte-concentre", "sediment-du-filtre", "densite-vivante"]],
  [/hors ligne|connexion|reseau|deconnect/, ["givre-hors-ligne"]],
  [/\bia\b|agent|robot|assistant/, ["fil-de-l-agent", "brouillon-au-crayon", "encre-qui-seche"]],
  [/photo|contrast|illisible|lisib/, ["contraste-local", "texte-entrouvert"]],
  [/ancien|perim|vieill|fraich|a jour/, ["patine-des-donnees", "loupe-du-temps"]],
  [/depos|gliss|deplac|rang/, ["ombre-d-atterrissage", "cibles-accueillantes", "reordonnement-souple", "zone-de-depot"]],
  [/selection|choisi|coch/, ["selection-fusionnee", "lumiere-du-voisin", "encre-selection"]],
  [/perd|retrouv|ou j|reprendre|place/, ["trace-tiede", "mots-qui-coulent", "suivi-de-lecture"]],
  [/limite|quota|plein|bientot/, ["jauge-incandescente", "ombre-de-l-echeance"]],
];
const index = cat.map((f) => ({ f, champs: [[f.nom, 5], [f.resume, 3], [(f.usages ?? []).join(" "), 2], [f.role, 2]].map(([t, p]) => [new Set(racines(t ?? "")), p]) }));
const rare = (r) => Math.log(1 + index.length / (1 + index.filter((x) => x.champs.some(([m]) => m.has(r))).length));
function chercher(q) {
  const mots = [...new Set(racines(q))], brut = net(q);
  const bonus = new Map();
  BESOINS.forEach(([rx, ids]) => rx.test(brut) && ids.forEach((id, i) => bonus.set(id, (bonus.get(id) ?? 0) + 16 - i * 2)));
  return index.map(({ f, champs }) => {
    let s = bonus.get(f.id) ?? 0;
    for (const m of mots) for (const [set, p] of champs) if (set.has(m)) s += p * rare(m);
    return { f, s };
  }).filter((x) => x.s > 5).sort((a, b) => b.s - a.s).filter((x, _, t) => x.s > t[0].s * 0.42).slice(0, 5).map((x) => x.f);
}
const favoris = new Set(["chiffre-histoire", "lumiere-du-voisin", "fil-de-l-agent"]);
let requete = "", focus = false;
const EXEMPLES = ["on ne voit pas que la liste continue", "l'attente paraît longue", "on supprime par erreur", "on ne voit pas ce qui a changé", "l'écran est trop chargé", "montrer ce que fait l'IA"];
function recherche() {
  const g = $(".atelier .gauche", fen);
  if (!g || $(".mq-cherche", g)) return;
  const champ = el(`<div class="mq-cherche"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><circle cx="10.5" cy="10.500" r="6.500"/><path d="m15.500 15.500 5 5"/></svg><input placeholder="Un effet, ou un besoin…" value="${esc(requete)}"><button title="Effacer" hidden>×</button></div>`);
  const res = el(`<div class="mq-res" hidden></div>`);
  const liste = $(".liste", g), i = $("input", champ), x = $("button", champ);
  $(".h", g).after(champ);
  champ.after(res);
  const ligne = (f) => {
    const b = el(`<button style="--pt:${PT[f.famille]}" class="${$(".titre h1", fen)?.textContent === f.nom ? "on" : ""}">${icone(f.id, f.icone)}<b>${esc(f.nom)}</b><span class="mq-etoile ${favoris.has(f.id) ? "oui" : ""}" title="Favori">${favoris.has(f.id) ? "★" : "☆"}</span><small>${esc(f.resume)}</small></button>`);
    $(".mq-etoile", b).onclick = (e) => { e.stopPropagation(); favoris.has(f.id) ? favoris.delete(f.id) : favoris.add(f.id); montrer(); };
    b.onclick = () => [...liste.querySelectorAll(".corps button")].find((y) => y.title === f.nom)?.click();
    return b;
  };
  const montrer = () => {
    const actif = requete.trim().length > 2;
    x.hidden = !requete;
    liste.hidden = liste.style.display = actif || focus ? "none" : "";
    res.hidden = !(actif || focus);
    res.replaceChildren();
    if (actif) {
      const r = chercher(requete);
      res.append(el(`<p class="h">${r.length ? `${r.length} effet${r.length > 1 ? "s" : ""} pour ce besoin` : "Aucun effet trouvé"}</p>`), ...r.map(ligne));
      const v = el(`<div class="mq-vide">Rien ne convient ? L'agent peut chercher plus loin, ou écrire un effet sur mesure.<button class="b">Demander à l'IA</button></div>`);
      $("button", v).onclick = () => { const c = $(".ia input", fen); c.value = `Trouve ou écris un effet : ${requete}`; c.focus(); };
      res.append(v);
    } else if (focus) {
      res.append(el(`<p class="h">Favoris</p>`), ...[...favoris].map(fx).map(ligne), el(`<p class="h">Besoins fréquents</p>`), ...EXEMPLES.map((e) => { const b = el(`<button class="mq-besoin">« ${esc(e)} »</button>`); b.onpointerdown = (ev) => { ev.preventDefault(); requete = i.value = e; montrer(); }; return b; }));
    }
  };
  i.oninput = () => { requete = i.value; montrer(); };
  i.onfocus = () => { focus = true; montrer(); };
  i.onblur = () => { setTimeout(() => { focus = false; if (i.isConnected) montrer(); }, 160); };
  x.onclick = () => { requete = i.value = ""; montrer(); i.focus(); };
  montrer();
}

/* ---------- 2. code natif ---------- */
const lireReglages = () => Object.fromEntries([...document.querySelectorAll(".droite .reg")].map((r, i) => [fx("flou-arriere-plan").parametres[i]?.cle, Number($("input", r).value)]));
const sat = (r) => (r.saturation === 1 ? "" : ` saturate(${r.saturation})`);
const CODES = {
  SwiftUI: (r) => `import SwiftUI

/// Flou derrière les panneaux (sHADEX)
/// L'appli passe au second plan quand un panneau s'ouvre, sans voile noir.
struct FlouDerriere: ViewModifier {
    var ouvert: Bool

    @Environment(\\.colorScheme) private var theme
    @Environment(\\.accessibilityReduceMotion) private var calme

    func body(content: Content) -> some View {
        content
            .blur(radius: ouvert ? ${r.flou} : 0)
            .colorMultiply(Color(white: ouvert ? lumiere : 1))
${r.saturation === 1 ? "" : `            .saturation(ouvert ? ${r.saturation} : 1)\n`}            .animation(calme ? nil : .easeInOut(duration: ${r.duree}), value: ouvert)
    }

    private var lumiere: Double { theme == .dark ? ${r.lumiere} : ${r.lumiereClair} }
}

extension View {
    func flouDerriere(_ ouvert: Bool) -> some View {
        modifier(FlouDerriere(ouvert: ouvert))
    }
}

// Utilisation :
// ContenuDeLaPage().flouDerriere(panneauOuvert)
`,
  React: (r) => `import type { ReactNode } from "react";

/** Flou derrière les panneaux (sHADEX) */
export function FlouDerriere({ ouvert, children }: { ouvert: boolean; children: ReactNode }) {
  return (
    <div className="fx-fond" data-ouvert={ouvert || undefined}>
      <style>{css}</style>
      {children}
    </div>
  );
}

const css = \`
.fx-fond { transition: filter ${r.duree}s ease; }
.fx-fond[data-ouvert] {
  filter: blur(${r.flou}px) brightness(${r.lumiere})${sat(r)};
}
@media (prefers-color-scheme: light) {
  .fx-fond[data-ouvert] {
    filter: blur(${r.flou}px) brightness(${r.lumiereClair})${sat(r)};
  }
}
@media (prefers-reduced-motion: reduce) {
  .fx-fond { transition: none; }
}\`;

// Utilisation :
// <FlouDerriere ouvert={panneauOuvert}><Page /></FlouDerriere>
`,
  Web: (r) => `/* Flou derrière les panneaux (sHADEX) */
.fond { transition: filter ${r.duree}s ease; }

.panneau-ouvert .fond {
  filter: blur(${r.flou}px) brightness(${r.lumiere})${sat(r)};
}

@media (prefers-color-scheme: light) {
  .panneau-ouvert .fond {
    filter: blur(${r.flou}px) brightness(${r.lumiereClair})${sat(r)};
  }
}

@media (prefers-reduced-motion: reduce) {
  .fond { transition: none; }
}
`,
  "Pour une IA": (r) => `Ajoute l'effet « Flou derrière les panneaux » à mon projet.

But : faire passer l'appli au second plan quand un panneau s'ouvre, sans voile noir.
Réglages : flou ${r.flou} px, luminosité ${r.lumiere} (sombre) et ${r.lumiereClair} (clair),
saturation ${r.saturation}, transition ${r.duree} s.
Mouvement réduit : pas de transition, l'état change d'un coup.

Repère d'abord comment mon projet ouvre ses panneaux, puis choisis la version
SwiftUI, React ou CSS qui lui convient. N'ajoute aucune dépendance.
`,
};
const FAITS = {
  SwiftUI: ["macOS 15, iOS 18 ou plus", "SwiftUI seul", "FlouDerriere.swift"],
  React: ["React 18 ou plus, TypeScript", "Aucune bibliothèque", "FlouDerriere.tsx"],
  Web: ["Tous les navigateurs récents", "CSS seul", "flou-derriere.css"],
  "Pour une IA": ["Claude, Codex, ChatGPT…", "Le code est joint à la demande", "demande.md"],
};
function colorer(code, sorte) {
  if (sorte === "Pour une IA") return esc(code);
  return esc(code).replace(/(\/\/\/?[^\n]*|\/\*[\s\S]*?\*\/)|(&quot;[^\n]*?&quot;)|\b(import|struct|var|let|func|some|return|private|extension|export|function|const|type|nil|true|false)\b|\b(\d+(?:\.\d+)?)\b/g,
    (t, c, s, k, n) => (c ? `<i>${c}</i>` : s ? `<s>${s}</s>` : k ? `<b>${k}</b>` : `<u>${n}</u>`));
}
function codeNatif() {
  const dlg = $("dialog.utiliser"), r = lireReglages(), f = fx("flou-arriere-plan");
  dlg.classList.add("mq-code");
  dlg.innerHTML = `<div class="mq-tete"><h3>Exporter le code · ${esc(f.nom)}</h3><span class="bascule">${Object.keys(CODES).map((k) => `<button data-k="${k}">${k}</button>`).join("")}</span></div>
<div class="corps2"><pre></pre><div class="mq-infos"><div class="mini hote"></div><dl></dl></div></div>
<div class="acts"><button class="b">Fermer</button><button class="b">Enregistrer…</button><button class="b pri">Copier</button></div>`;
  let sorte = "SwiftUI";
  const [ferme, , copie] = dlg.querySelectorAll(".acts button");
  const poser = () => {
    dlg.querySelectorAll("[data-k]").forEach((b) => b.classList.toggle("on", b.dataset.k === sorte));
    $("pre", dlg).innerHTML = colorer(CODES[sorte](r), sorte);
    $("pre", dlg).style.whiteSpace = sorte === "Pour une IA" ? "pre-wrap" : "pre";
    const [ou, dep, fichier] = FAITS[sorte];
    $("dl", dlg).innerHTML = `<div><dt>Fonctionne avec</dt><dd>${ou}</dd></div><div><dt>Dépendances</dt><dd>${dep}</dd></div><div><dt>Vos réglages</dt><dd>Repris dans le code</dd></div><div><dt>Mouvement réduit</dt><dd>Respecté</dd></div><div><dt>Fichier</dt><dd>${fichier}</dd></div>`;
    copie.textContent = "Copier";
  };
  dlg.querySelectorAll("[data-k]").forEach((b) => (b.onclick = () => { sorte = b.dataset.k; poser(); }));
  ferme.onclick = () => dlg.close();
  copie.onclick = () => { navigator.clipboard?.writeText(CODES[sorte](r)).catch(() => {}); copie.textContent = "Copié"; };
  dlg.addEventListener("close", () => { v.moteur.detruire(); dlg.classList.remove("mq-code"); }, { once: true });
  dlg.showModal();
  copie.focus({ focusVisible: false });
  const v = creerVignette($(".mini", dlg), f, r, {});
  poser();
}

/* ---------- 3. ordonnance ---------- */
const PRESCRIPTIONS = [
  { fx: "bords-de-defilement", probleme: "On ne voit pas que la liste continue", pourquoi: "Six commandes, quatre visibles, et rien au bord pour le dire.", ou: [".mq-cadreliste", 1, 0.86], dx: 14, cible: ".mq-cadreliste" },
  { fx: "sillage-changements", probleme: "Les montants changent sans prévenir", pourquoi: "Une actualisation remplace les valeurs : on ne sait plus lesquelles ont bougé.", ou: [".mq-cadreliste", 1, 0.115], dx: 14, cible: ".mq-cadreliste" },
  { fx: "maintenir-pour-confirmer", probleme: "Une suppression part au premier clic", pourquoi: "L'action est définitive et le bouton est à côté de la liste.", ou: [".mq-suppr", 0, 0], cible: ".mq-bas", force: { fond: true } },
  { retirer: true, nomFx: "Halo animé en boucle", probleme: "À retirer : le halo du bouton « Nouvelle »", pourquoi: "Il attire l'œil sans arrêt, sans rien dire, et consomme en permanence.", ou: [".mq-nouveau", 1, 0] },
];
const fr = (n) => n.toLocaleString("fr-FR");
const ARTICLES = [["montagne", "Refuge du lac", 184], ["interieur", "Salon d'hiver", 960], ["objet", "Vase en grès", 74], ["ville", "Maison de pierre", 1240], ["foret", "Sentier du matin", 58], ["abstrait", "Affiche Dunes", 32]];
function ordonnance() {
  const corps = el(`<div class="mq-ord"><div class="mq-scene"><span class="bascule"><button data-e="avant">Avant</button><button data-e="apres">Après</button></span><div class="mq-appli"><header><h4>Commandes</h4><button class="mq-nouveau">Nouvelle</button></header>
<div class="mq-cadreliste"><div class="mq-liste" data-fx-defile tabindex="0">${ARTICLES.map(([i, n, v]) => `<div class="mq-ligne"><img src="${new URL(`../labo/illustrations/${i}.jpg`, import.meta.url)}" alt=""><span>${n}</span><span data-fx-cellule><b data-fx-valeur>${fr(v)}</b></span></div>`).join("")}</div></div>
<div class="mq-bas"><button class="mq-suppr" data-fx-maintien><span data-fx-fond></span>Supprimer la sélection</button></div></div></div><div class="pan"></div></div>`);
  const appli = $(".mq-appli", corps), pan = $(".pan", corps);
  let apres = true, moteurs = [];
  const coche = PRESCRIPTIONS.map(() => true);
  const poserBtn = bouton("Poser les effets cochés", true, (b) => { b.textContent = "Accord demandé…"; setTimeout(() => (b.textContent = "Poser les effets cochés"), 1600); });
  vue("ordonnance", "Ordonnance", "Appli A · 3 effets à poser, 1 à retirer", [bouton("Nouvelle analyse…"), poserBtn], corps);
  const choisir = (i) => {
    corps.querySelectorAll(".mq-pres,.mq-epingle").forEach((x) => x.classList.toggle("on", Number(x.dataset.i) === i));
    if (apres) jouer(i);
  };
  const valeurs = () => [...appli.querySelectorAll("[data-fx-valeur]")];
  const jouer = (i) => {
    const m = moteurs.find((x) => x.i === i);
    if (PRESCRIPTIONS[i].fx === "sillage-changements") {
      const v = valeurs(), t = [184, 960, 74, 1240, 58, 32];
      v.forEach((b, k) => (b.textContent = fr(t[k])));
      setTimeout(() => { if (v[1].isConnected) { v[1].textContent = fr(1015); v[2].textContent = 61; } }, 350);
    } else if (m) m.moteur.rejouer(PRESCRIPTIONS[i].fx);
  };
  const monter = () => {
    moteurs.forEach((x) => x.moteur.detruire());
    moteurs = [];
    appli.classList.toggle("mq-avant", !apres || !coche[3]);
    corps.querySelectorAll("[data-e]").forEach((b) => b.classList.toggle("on", (b.dataset.e === "apres") === apres));
    if (apres) PRESCRIPTIONS.forEach((p, i) => {
      if (!p.fx || !coche[i]) return;
      const moteur = creerMoteur($(p.cible, appli));
      moteur.monter(fx(p.fx), { ...reglagesParDefaut(fx(p.fx)), ...p.force });
      moteurs.push({ i, moteur });
    });
    const n = apres ? (coche[3] ? 0 : 1) : 1;
    $(".jauge i", pan).style.width = n ? "78%" : "12%";
    $(".mq-charge div b", pan).textContent = n ? "Élevée" : "Basse";
  };
  PRESCRIPTIONS.forEach((p, i) => {
    const f = p.fx ? fx(p.fx) : null;
    const n = el(`<label class="mq-pres" data-i="${i}"><span class="num">${i + 1}</span><b>${esc(p.probleme)}</b><input type="checkbox" checked><p>${esc(p.pourquoi)}</p><span class="fx">${f ? icone(f.id, f.icone) + esc(f.nom) : "− " + esc(p.nomFx)}</span></label>`);
    n.onclick = (e) => { if (e.target.matches("input")) return; e.preventDefault(); choisir(i); };
    $("input", n).onchange = (e) => { coche[i] = e.target.checked; monter(); const c = coche.filter(Boolean).length; poserBtn.disabled = !c; };
    pan.append(n);
  });
  pan.append(el(`<div class="mq-charge"><div>Charge de mouvement<b></b></div><div class="jauge"><i></i></div><span>Ce qui bouge sans qu'on l'ait demandé. Une appli reposante reste basse.</span></div>`));
  corps.querySelectorAll("[data-e]").forEach((b) => (b.onclick = () => { apres = b.dataset.e === "apres"; monter(); }));
  requestAnimationFrame(() => {
    const base = appli.getBoundingClientRect(), z = base.width / appli.offsetWidth;
    PRESCRIPTIONS.forEach((p, i) => {
      const b = $(p.ou[0], appli).getBoundingClientRect();
      const e = el(`<button class="mq-epingle" data-i="${i}">${i + 1}</button>`);
      e.style.left = `${(b.left + b.width * p.ou[1] - base.left) / z - 12 + (p.dx ?? 0)}px`;
      e.style.top = `${(b.top + b.height * p.ou[2] - base.top) / z - 12}px`;
      e.onclick = () => choisir(i);
      appli.append(e);
    });
    monter();
    setTimeout(() => choisir(1), 500);
  });
}

/* ---------- 4. signature de mouvement ---------- */
const CURSEURS = [
  { cle: "tempo", nom: "Tempo", bas: "posé", haut: "vif", min: 0.6, max: 1.6, pas: 0.05 },
  { cle: "souplesse", nom: "Souplesse", bas: "ferme", haut: "élastique", min: 0, max: 1, pas: 0.05 },
  { cle: "chaleur", nom: "Chaleur", bas: "neutre", haut: "braise", min: 0, max: 1, pas: 0.05 },
  { cle: "ampleur", nom: "Ampleur", bas: "retenue", haut: "ample", min: 0.4, max: 1.6, pas: 0.05 },
];
const SIGNATURES = {
  "Appli A": [{ tempo: 0.9, souplesse: 0.3, chaleur: 0.6, ampleur: 0.8 }, "Enregistrée"],
  "Feutrée": [{ tempo: 0.7, souplesse: 0.1, chaleur: 0.35, ampleur: 0.6 }, "Lente, sans rebond, discrète"],
  "Précise": [{ tempo: 1.4, souplesse: 0, chaleur: 0, ampleur: 0.5 }, "Rapide et nette, pour un outil"],
  "Chaleureuse": [{ tempo: 0.95, souplesse: 0.55, chaleur: 0.85, ampleur: 1.05 }, "Souple et ambrée"],
  "Joueuse": [{ tempo: 1.2, souplesse: 1, chaleur: 0.65, ampleur: 1.5 }, "Rebonds francs, grands gestes"],
};
const MUR = ["pastille-glissante", "entree-cascade", "lamelles-reversibles", "selection-fusionnee", "relief-cartes", "liste-deroulante"];
const mele = (a, b, k) => "#" + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, "0")).join("");
const teinte = (c) => (c < 0.6 ? mele("#cfc6b4", "#fbbf24", c / 0.6) : mele("#fbbf24", "#f2793a", (c - 0.6) / 0.4));
/** une signature règle chaque effet selon la nature de ses paramètres */
function accorder(f, s) {
  return Object.fromEntries(f.parametres.map((p) => {
    let v = p.defaut;
    if (p.type === "couleur") return [p.cle, teinte(s.chaleur)];
    if (p.type !== "plage") return [p.cle, v];
    if (/rebond|etirement/.test(p.cle)) v = p.min + (p.max - p.min) * s.souplesse;
    else if (p.unite === "s" || p.unite === "ms") v = p.defaut / s.tempo;
    else if (/distance|angle|parallaxe|derive|ecart|arrondi/.test(p.cle)) v = p.defaut * s.ampleur;
    return [p.cle, Math.min(p.max, Math.max(p.min, Math.round(v / p.pas) * p.pas))];
  }));
}
function signature() {
  const corps = el(`<div class="mq-sig"><div class="pan"><p class="h">Signatures</p></div><div class="mq-mur"></div><div class="pan"><p class="h">Réglages communs</p></div></div>`);
  const [g, mur, d] = corps.children;
  let s = { ...SIGNATURES["Appli A"][0] }, choisie = "Appli A", sorte = "CSS", attente = 0;
  vue("signature", "Signature", "Quatre curseurs accordent tous les effets d'une appli", [bouton("Nouvelle"), bouton("Enregistrer", true, (b) => { b.textContent = "Enregistrée"; setTimeout(() => (b.textContent = "Enregistrer"), 1400); })], corps);
  const vivants = MUR.map((id) => {
    const c = el(`<div><div class="hote"></div><span>${esc(fx(id).nom)}</span></div>`);
    mur.append(c);
    const v = creerVignette($(".hote", c), fx(id), reglagesParDefaut(fx(id)), {});
    c.onpointerenter = v.jouer;
    return { id, ...v };
  });
  const pre = el("<pre></pre>");
  const nombre = (v) => String(Math.round(v * 100) / 100);
  const emporter = () => {
    const c = teinte(s.chaleur), t = Math.round(320 / s.tempo), r = Math.round((1 + s.souplesse * 0.6) * 100) / 100;
    pre.textContent = sorte === "CSS" ? `:root {\n  --duree: ${t}ms;\n  --courbe: cubic-bezier(.2, ${r}, .3, 1);\n  --accent: ${c};\n  --ampleur: ${nombre(s.ampleur)};\n}`
      : sorte === "SwiftUI" ? `extension Animation {\n  static let signature =\n    Animation.spring(duration: ${nombre(t / 1000)},\n                     bounce: ${nombre(s.souplesse * 0.5)})\n}`
      : `Tous les mouvements de l'appli durent ${t} ms, ${s.souplesse > 0.5 ? "avec un rebond net" : s.souplesse > 0.15 ? "avec un léger rebond" : "sans rebond"}. Accent ${c}. Ampleur ${nombre(s.ampleur)}.`;
  };
  const appliquer = (vite) => {
    mur.style.setProperty("--action", teinte(s.chaleur));
    vivants.forEach((v) => v.moteur.regler(v.id, accorder(fx(v.id), s)));
    emporter();
    clearTimeout(attente);
    attente = setTimeout(() => vivants.forEach((v, i) => setTimeout(() => v.racine.isConnected && v.jouer(), i * 110)), vite ? 60 : 260);
  };
  const boutons = Object.entries(SIGNATURES).map(([n, [val, sous]], i) => {
    const b = el(`<button class="choix"><b>${n}</b><small>${sous}</small></button>`);
    b.onclick = () => { choisie = n; s = { ...val }; poser(); appliquer(true); };
    if (i === 1) g.append(el(`<p class="h" style="margin-top:10px">Pour démarrer</p>`));
    g.append(b);
    return [n, b];
  });
  const curseurs = CURSEURS.map((c) => {
    const n = el(`<label class="mq-cur"><b>${c.nom}</b><output></output><input type="range" min="${c.min}" max="${c.max}" step="${c.pas}"><small>${c.bas}</small><small>${c.haut}</small></label>`);
    $("input", n).oninput = (e) => { s[c.cle] = Number(e.target.value); $("output", n).textContent = nombre(s[c.cle]); if (choisie !== "Appli A") { choisie = "Appli A"; poser(); } appliquer(); };
    d.append(n);
    return [c.cle, n];
  });
  const poser = () => {
    boutons.forEach(([n, b]) => b.classList.toggle("on", n === choisie));
    curseurs.forEach(([k, n]) => { $("input", n).value = s[k]; $("output", n).textContent = nombre(s[k]); });
  };
  const formats = el(`<span class="bascule"><button>CSS</button><button>SwiftUI</button><button>IA</button></span>`);
  [...formats.children].forEach((b) => (b.onclick = () => { sorte = b.textContent; [...formats.children].forEach((x) => x.classList.toggle("on", x === b)); emporter(); }));
  formats.firstChild.classList.add("on");
  d.append(el(`<p class="h" style="margin-top:6px">Emporter</p>`), formats, pre, el(`<div class="actions"><button class="b">Copier</button><button class="b">Utiliser dans…</button></div>`));
  poser();
  requestAnimationFrame(() => appliquer(true));
}

const VUES = { ordonnance, signature };
new MutationObserver(() => { bandeau(); recherche(); }).observe(fen, { childList: true });
bandeau();
if (nom === "besoin") { requete = EXEMPLES[0]; recherche(); }
else recherche();
if (nom === "code") codeNatif();
VUES[nom]?.();
window.mqPret = true;
