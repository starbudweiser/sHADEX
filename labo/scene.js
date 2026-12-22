/**
 * Scène de test commune : une petite appli (bandeau avec bouton principal, barre latérale,
 * titre de page, grille de cartes illustrées, panneau qui monte du bas). Elle porte les
 * attributs data-fx-* que les effets savent viser (voir README.md, « Scène »).
 */

const CARTES = [
  ["Projet A", "Dossier · 24 éléments", 0],
  ["Projet B", "Dossier · 18 éléments", 1],
  ["Projet C", "Dossier · 32 éléments", 2],
  ["Projet D", "Dossier · 12 éléments", 3],
  ["Projet E", "Dossier · 27 éléments", 4],
  ["Projet F", "Dossier · 9 éléments", 5],
];

/* paysages en aplats (ciel, trois plans de montagnes, astre) : contenu illustré, pas d'interface */
const PALETTES = [
  ["#2a3550", "#3c4a6b", "#56658a", "#7c8bb0", "#f3d6a1"],
  ["#2d2a40", "#463f5e", "#675b80", "#9787a8", "#e8c7d8"],
  ["#22383a", "#335150", "#4f706b", "#7b9b90", "#e9e2b8"],
  ["#3a2c2a", "#56403a", "#7a5a4d", "#a88372", "#f6cf9a"],
  ["#1f2b3a", "#2f4357", "#4d6680", "#7c95ad", "#dfe8f0"],
  ["#2e3428", "#475138", "#677451", "#93a076", "#f1e3ad"],
];

export function banniere(i) {
  const [ciel, a, b, c, astre] = PALETTES[i % PALETTES.length];
  const s = (i * 37) % 60;
  return `<svg viewBox="0 0 320 120" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
<rect width="320" height="120" fill="${ciel}"/>
<circle cx="${220 + s}" cy="34" r="13" fill="${astre}"/>
<path d="M0 78 L${40 + s} 40 L${90 + s} 70 L${150 + s / 2} 30 L${215} 66 L260 44 L320 72 V120 H0Z" fill="${c}"/>
<path d="M0 92 L60 62 L${110 + s / 2} 86 L170 58 L230 90 L${280 - s / 3} 66 L320 84 V120 H0Z" fill="${b}"/>
<path d="M0 104 L50 90 L120 106 L190 88 L250 104 L320 94 V120 H0Z" fill="${a}"/>
</svg>`;
}

const NAV = ["Accueil", "Fichiers", "Modèles", "Projets", "Réglages"];

/**
 * Construit la scène dans `hote` et rend ses commandes.
 * @param {HTMLElement} hote
 * @param {{ nom?: string, compact?: boolean }} [opts]
 */
export const EXEMPLE = {
  nom: "Exemple", ouvrir: "Ouvrir un panneau", lancer: "▶ LANCER", nav: NAV, titre: "Projets", sous: "Six projets prêts à ouvrir",
  carte: (l) => `Projet ${l}`, meta: (n) => `Dossier · ${n} éléments`, question: "Archiver « Projet A » ?",
  detail: "24 éléments, 1,2 Go. Les fichiers d'origine restent en place : rien n'est supprimé.", annuler: "Annuler", archiver: "Archiver",
};

export function creerScene(hote, opts = {}) {
  const t = opts.textes ?? EXEMPLE;
  const nom = opts.nom ?? t.nom;
  hote.innerHTML = `
<div class="sc${opts.compact ? " sc-compact" : ""}" data-fx-scene>
  <div class="sc-fond" data-fx-fond>
    <div class="sc-band" data-fx-surface>
      <span class="sc-lights"><i></i><i></i><i></i></span>
      <b class="sc-brand">${nom}</b>
      <span class="sc-sp"></span>
      <button class="sc-ghost" data-sc-ouvrir>${t.ouvrir}</button>
      <button class="sc-play" data-fx-bouton>${t.lancer}</button>
    </div>
    <div class="sc-body">
      <aside class="sc-side" data-fx-surface>${t.nav.map((n, i) => `<span class="sc-nav${i === 3 ? " on" : ""}">${n}</span>`).join("")}</aside>
      <main class="sc-main" data-fx-surface>
        <header class="sc-head" data-fx-entete><h2>${t.titre}</h2><p>${t.sous}</p></header>
        <div class="sc-grid">${CARTES.map(
          ([, , i]) => `<article class="sc-card" data-fx-carte><div class="sc-ban"><div class="sc-img" data-fx-image>${banniere(i)}</div></div><div class="sc-txt"><b>${t.carte("ABCDEF"[i])}</b><span>${t.meta([24, 18, 32, 12, 27, 9][i])}</span></div></article>`,
        ).join("")}</div>
      </main>
    </div>
  </div>
  <div class="sc-sheet" data-fx-panneau role="dialog" aria-label="Panneau d'essai">
    <h3>${t.question}</h3>
    <p>${t.detail}</p>
    <div class="sc-acts"><button class="sc-ghost" data-sc-fermer>${t.annuler}</button><button class="sc-pri" data-sc-fermer>${t.archiver}</button></div>
  </div>
  <div class="sc-catch" data-sc-fermer></div>
</div>`;
  const racine = hote.querySelector(".sc");
  const ouvrir = (oui) => {
    if (oui) racine.setAttribute("data-fx-ouvert", "");
    else racine.removeAttribute("data-fx-ouvert");
    racine.dispatchEvent(new CustomEvent("fx:panneau", { detail: oui }));
  };
  racine.addEventListener("click", (e) => {
    const t = e.target instanceof Element ? e.target : null;
    if (t?.closest("[data-sc-ouvrir]")) ouvrir(true);
    else if (t?.closest("[data-sc-fermer]")) ouvrir(false);
  });
  return { racine, ouvrir, ouvert: () => racine.hasAttribute("data-fx-ouvert") };
}
