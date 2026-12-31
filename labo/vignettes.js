/**
 * Visuels du Catalogue : un seul objet, grand, par effet, avec le vrai effet dessus.
 * Les réglages sont forcés ici pour que l'effet se lise en petit ; la fiche garde les vrais.
 */
import { creerMoteur } from "./moteur.js";
/* vraies illustrations (générées pour sHADEX) : on juge l'effet en conditions réelles */
const IMAGES = ["montagne", "ville", "foret", "interieur", "objet", "abstrait"];
const image = (i) => `<img src="${new URL(`illustrations/${IMAGES[i % IMAGES.length]}.jpg`, import.meta.url)}" alt="">`;

const lignes = `<i class="vg-l"></i><i class="vg-l court"></i><i class="vg-l"></i>`;
const panneau = `<div class="vg-fond" data-fx-fond><div class="vg-blocs">${IMAGES.map((_, i) => `<i>${image(i)}</i>`).join("")}</div></div><div class="vg-panneau" data-fx-panneau>${lignes}<i class="vg-ok"></i></div>`;
const carte = (i) => `<article class="vg-carte" data-fx-carte><div class="vg-ban"><div class="vg-img" data-fx-image>${image(i)}</div></div>${lignes}</article>`;

const MOTS = { lancer: "LANCER", titre: "Titre", sans: "Sans", avec: "Avec" };
const VUES = {
  "flou-arriere-plan": { html: panneau, force: { flou: 4, lumiere: 0.6, lumiereClair: 0.75 }, repos: (r) => r.setAttribute("data-fx-ouvert", "") },
  "profondeur-panneau": { html: panneau, force: { recul: 0.9, duree: 0.9, rebond: 0.45 }, repos: (r) => r.setAttribute("data-fx-ouvert", ""),
    jouer: (r) => { r.removeAttribute("data-fx-ouvert"); clearTimeout(r.minuterie); r.minuterie = setTimeout(() => r.setAttribute("data-fx-ouvert", ""), 450); } },
  aurore: { html: `<div class="vg-entete" data-fx-entete><b data-mot="titre"></b></div>`, force: { intensite: 1, levee: 2200, hauteur: 150 } },
  "halo-curseur": { html: `<div class="vg-duo">${carte(0)}${carte(4)}</div>`, force: { fond: 0.2, force: 1, portee: 260 }, viser: [0.85, 0.7] },
  "relief-cartes": { html: carte(1), force: { angle: 16, perspective: 500, parallaxe: 18 }, viser: [0.92, 0.12] },
  "braise-bouton": { html: `<button class="vg-cta" data-fx-bouton data-mot="lancer"></button>`, force: { nombre: 70 }, jouer: (r) => r.querySelector("button").click() },
  "entree-cascade": { html: `<div class="vg-pile"><i class="vg-titre" data-fx-entete></i>${`<i data-fx-carte></i>`.repeat(3)}</div>`, force: { pas: 140, distance: 28, duree: 0.6 } },
  "grain-mat": { html: `<div class="vg-moitie"><span data-mot="sans"></span></div><div class="vg-moitie" data-fx-surface><span data-mot="avec"></span></div>`, force: { force: 40, taille: 120 } },
};

/** le balisage de la scène d'un effet, pour l'export du code */
export const sceneDe = (fx) => VUES[fx.id]?.html ?? fx.vue?.html ?? "";

export function creerVignette(hote, fx, reglages, mots = MOTS, { grande = false } = {}) {
  // un effet récent porte son propre visuel (fx.vue) ; les premiers sont décrits ci-dessus
  const v = VUES[fx.id] ?? fx.vue;
  if (fx.vue?.css && !document.getElementById(`vue-${fx.id}`)) document.head.appendChild(Object.assign(document.createElement("style"), { id: `vue-${fx.id}`, textContent: fx.vue.css }));
  hote.innerHTML = `<div class="vg vg-${fx.id}${grande ? " grande" : ""}">${v?.html ?? `<b class="vg-sans">${fx.nom}</b>`}</div>`;
  const racine = hote.firstChild;
  // un effet peut porter ses propres mots, dans les 4 langues : vue.mots = { fr: { cle: "…" }, en, es, it }
  const siens = fx.vue?.mots?.[document.documentElement.lang] ?? fx.vue?.mots?.fr;
  racine.querySelectorAll("[data-mot]").forEach((e) => (e.textContent = siens?.[e.dataset.mot] ?? mots[e.dataset.mot]));
  const moteur = creerMoteur(racine);
  // en grand : les vrais réglages ; en vignette : forcés pour que l'effet se lise en petit
  moteur.monter(fx, { ...reglages, ...(grande ? {} : v?.force) });
  v?.repos?.(racine);
  const viser = () => {
    const c = racine.querySelector("[data-fx-carte]");
    if (!v?.viser || !c?.isConnected) return;
    const b = c.getBoundingClientRect();
    c.dispatchEvent(new PointerEvent("pointermove", { bubbles: true, clientX: b.left + b.width * v.viser[0], clientY: b.top + b.height * v.viser[1] }));
  };
  requestAnimationFrame(viser);
  /* effets au curseur seul : « Rejouer » fait passer un curseur simulé sur la carte */
  const balayer = () => {
    const c = racine.querySelector("[data-fx-carte]");
    if (!c?.isConnected) return;
    const depart = performance.now();
    const pas = (t) => {
      if (!c.isConnected) return;
      const k = Math.min(1, (t - depart) / 1100), b = c.getBoundingClientRect();
      c.dispatchEvent(new PointerEvent("pointermove", { bubbles: true, clientX: b.left + b.width * (0.08 + 0.84 * k), clientY: b.top + b.height * (0.5 - 0.38 * Math.sin(k * Math.PI)) }));
      if (k < 1) requestAnimationFrame(pas);
      else viser();
    };
    requestAnimationFrame(pas);
  };
  const jouer = () => (v?.jouer ? v.jouer(racine) : v?.viser ? balayer() : moteur.rejouer(fx.id));
  return { racine, moteur, jouer, reposer: () => setTimeout(viser, 60) };
}
