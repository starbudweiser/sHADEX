/**
 * relief-cartes — la carte survolée penche vers le curseur, son image glisse dessous,
 * puis elle revient en ressort quand le curseur la quitte.
 * Repris de mORTEX 3.1.3 (mortex/fx/pointer.ts et fx.css, data-fx="tilt").
 * Uniquement transform : chaque carte est sur son calque, son contenu n'est pas redessiné.
 * Contrat commun : voir README.md du labo.
 */

const CSS = `
@property --fx-rx{syntax:"<angle>";inherits:false;initial-value:0deg}
@property --fx-ry{syntax:"<angle>";inherits:false;initial-value:0deg}
@property --fx-px{syntax:"<length>";inherits:false;initial-value:0px}
@property --fx-py{syntax:"<length>";inherits:false;initial-value:0px}
.fx-relief [data-fx-carte]{
 transform:perspective(var(--fx-relief-p,900px)) rotateX(var(--fx-rx)) rotateY(var(--fx-ry));
 transition:transform var(--fx-relief-retour,.7s) cubic-bezier(.2,1.35,.35,1);will-change:transform}
.fx-relief [data-fx-carte].fx-relief-vif{transition:transform .12s linear}
.fx-relief [data-fx-carte] [data-fx-image]{
 transform:translate(var(--fx-px),var(--fx-py)) scale(var(--fx-relief-zoom,1.06));
 transition:transform var(--fx-relief-retour,.7s) cubic-bezier(.2,1.35,.35,1)}
.fx-relief [data-fx-carte].fx-relief-vif [data-fx-image]{transition:transform .12s linear}
.fx-relief [data-fx-carte].fx-relief-vif{box-shadow:0 0 0 1px var(--border,#303035),0 14px 30px rgba(0,0,0,var(--fx-relief-ombre,.28))}
[data-fx-reduit] .fx-relief [data-fx-carte],[data-fx-reduit].fx-relief [data-fx-carte],
[data-fx-reduit] .fx-relief [data-fx-image],[data-fx-reduit].fx-relief [data-fx-image]{transform:none!important;transition:none!important}
`;

export const effet = {
  id: "relief-cartes",
  version: 1,
  nom: "Cartes en relief",
  famille: "relief 3D",
  resume: "La carte survolée penche vers le curseur, puis revient en ressort.",
  role: "Rendre une carte tangible sous la souris, comme un objet qu'on peut prendre. À réserver aux cartes illustrées (collections, jeux), discret ailleurs.",
  usages: ["Cartes de collection avec bannière", "Choix d'un jeu", "Vignettes d'une galerie"],
  origine: "sHADEX",
  themes: ["sombre"],
  cibles: ["[data-fx-carte]", "[data-fx-image] (facultatif)"],
  parametres: [
    { cle: "angle", nom: "Inclinaison maximale", type: "plage", min: 0, max: 16, pas: 0.2, defaut: 7, unite: "°" },
    { cle: "perspective", nom: "Perspective", type: "plage", min: 300, max: 2400, pas: 50, defaut: 900, unite: "px" },
    { cle: "retour", nom: "Durée du ressort", type: "plage", min: 0.15, max: 1.6, pas: 0.05, defaut: 0.7, unite: "s" },
    { cle: "parallaxe", nom: "Glissement de l'image", type: "plage", min: 0, max: 24, pas: 1, defaut: 10, unite: "px" },
    { cle: "ombre", nom: "Ombre portée", type: "plage", min: 0, max: 0.6, pas: 0.02, defaut: 0.28 },
  ],
  cout: {
    repos: "Aucun calcul.",
    actif: "Une mesure et deux à quatre variables CSS par image sur la seule carte survolée.",
    gpu: "Composition d'un calque par carte (will-change: transform). Faible ; prévoir la mémoire si la grille compte des centaines de cartes.",
  },
  mouvementReduit: "Aucune inclinaison ni glissement : les cartes restent à plat.",
  swift: {
    piste: "SwiftUI : .onContinuousHover pour la position, puis .rotation3DEffect(.degrees(x), axis: (1,0,0), perspective: 0.4) et un second sur l'axe y ; retour par .animation(.spring(response: 0.5, dampingFraction: 0.55)). L'image glisse par .offset dans un .clipShape. Lire accessibilityReduceMotion depuis l'environnement.",
    fichier: "swiftui.swift",
  },

  monter(racine, reglages, ctx) {
    const liberer = injecter("fx-relief-cartes-css", CSS);
    racine.classList.add("fx-relief");
    let r = { ...reglages };
    let event = null;
    let frame = 0;
    let tilted = null;

    const settle = (card) => {
      card.classList.remove("fx-relief-vif");
      card.style.removeProperty("--fx-rx");
      card.style.removeProperty("--fx-ry");
      const img = card.querySelector("[data-fx-image]");
      img?.style.removeProperty("--fx-px");
      img?.style.removeProperty("--fx-py");
    };
    const apply = () => {
      frame = 0;
      const e = event;
      if (!e) return;
      const t0 = performance.now();
      const target = e.target instanceof Element ? e.target : null;
      const card = !ctx.mouvementReduit() ? target?.closest("[data-fx-carte]") : null;
      if (tilted && tilted !== card) settle(tilted);
      tilted = card && racine.contains(card) ? card : null;
      if (tilted) {
        const b = tilted.getBoundingClientRect();
        const nx = (e.clientX - b.left) / b.width - 0.5;
        const ny = (e.clientY - b.top) / b.height - 0.5;
        tilted.classList.add("fx-relief-vif");
        tilted.style.setProperty("--fx-rx", `${(-ny * r.angle).toFixed(2)}deg`);
        tilted.style.setProperty("--fx-ry", `${(nx * r.angle).toFixed(2)}deg`);
        const img = tilted.querySelector("[data-fx-image]");
        img?.style.setProperty("--fx-px", `${(-nx * r.parallaxe).toFixed(1)}px`);
        img?.style.setProperty("--fx-py", `${(-ny * r.parallaxe * 0.8).toFixed(1)}px`);
      }
      ctx.compter(performance.now() - t0);
    };
    const onMove = (e) => {
      event = e;
      if (frame === 0) frame = requestAnimationFrame(apply);
    };
    const onLeave = () => {
      event = null;
      if (tilted) settle(tilted);
      tilted = null;
    };
    racine.addEventListener("pointermove", onMove, { passive: true });
    racine.addEventListener("pointerleave", onLeave);
    window.addEventListener("blur", onLeave);

    const appliquer = () => {
      racine.style.setProperty("--fx-relief-p", `${r.perspective}px`);
      racine.style.setProperty("--fx-relief-retour", `${r.retour}s`);
      racine.style.setProperty("--fx-relief-zoom", r.parallaxe > 0 ? String(1 + (r.parallaxe * 0.6) / 100) : "1");
      racine.style.setProperty("--fx-relief-ombre", String(r.ombre));
    };
    appliquer();

    return {
      regler(n) {
        r = { ...r, ...n };
        appliquer();
      },
      detruire() {
        cancelAnimationFrame(frame);
        racine.removeEventListener("pointermove", onMove);
        racine.removeEventListener("pointerleave", onLeave);
        window.removeEventListener("blur", onLeave);
        onLeave();
        racine.classList.remove("fx-relief");
        for (const k of ["--fx-relief-p", "--fx-relief-retour", "--fx-relief-zoom", "--fx-relief-ombre"]) racine.style.removeProperty(k);
        liberer();
      },
    };
  },
};

/** feuille de style partagée entre les instances, retirée avec la dernière */
function injecter(id, css) {
  let s = document.getElementById(id);
  if (!s) {
    s = document.createElement("style");
    s.id = id;
    s.textContent = css;
    document.head.appendChild(s);
  }
  s.dataset.n = String((Number(s.dataset.n) || 0) + 1);
  return () => {
    s.dataset.n = String(Number(s.dataset.n) - 1);
    if (Number(s.dataset.n) <= 0) s.remove();
  };
}
