/**
 * halo-curseur — une lumière chaude suit le curseur sur les cartes et allume leur bord,
 * y compris celui des cartes voisines, à distance.
 * Repris de mORTEX 3.1.3 (mortex/fx/pointer.ts et fx.css, data-fx="spot").
 * Un seul écouteur, une mise à jour par image au plus, rien quand la souris ne bouge pas.
 * Contrat commun : voir README.md du labo.
 */

const CSS = `
@property --fx-x{syntax:"<length>";inherits:false;initial-value:0px}
@property --fx-y{syntax:"<length>";inherits:false;initial-value:0px}
@property --fx-o{syntax:"<number>";inherits:false;initial-value:0}
.fx-halo [data-fx-carte]{position:relative;isolation:isolate}
.fx-halo [data-fx-carte]::before,.fx-halo [data-fx-carte]::after{
 --fx-x:inherit;--fx-y:inherit;--fx-o:inherit;content:"";position:absolute;inset:0;border-radius:inherit;
 pointer-events:none;opacity:var(--fx-o);transition:opacity .4s ease}
.fx-halo [data-fx-carte]::before{z-index:-1;
 background:radial-gradient(var(--fx-halo-taille,380px) circle at var(--fx-x) var(--fx-y),rgba(255,233,196,var(--fx-halo-fond,.085)),transparent 55%)}
.fx-halo [data-fx-carte]::after{z-index:2;padding:1px;
 background:radial-gradient(240px circle at var(--fx-x) var(--fx-y),
  color-mix(in srgb,var(--fx-halo-bord,#f59e0b) calc(var(--fx-halo-force,.75)*100%),transparent),
  color-mix(in srgb,var(--fx-halo-bord,#f59e0b) calc(var(--fx-halo-force,.75)*24%),transparent) 45%,transparent 70%);
 -webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask-composite:exclude}
`;

export const effet = {
  id: "halo-curseur",
  version: 1,
  nom: "Lumière sous le curseur",
  famille: "lumière",
  resume: "Une lueur chaude suit le curseur sur les cartes et allume leur bord.",
  role: "Montrer où l'on est dans une grille de cartes et donner de la matière aux surfaces plates, sans rien déplacer.",
  usages: ["Grille de cartes (Accueil, collections)", "Liste de tuiles cliquables", "Tableau de bord"],
  origine: "sHADEX",
  themes: ["sombre"],
  cibles: ["[data-fx-carte]"],
  parametres: [
    { cle: "portee", nom: "Portée sur les voisines", type: "plage", min: 0, max: 400, pas: 10, defaut: 160, unite: "px" },
    { cle: "taille", nom: "Taille de la lueur", type: "plage", min: 100, max: 700, pas: 10, defaut: 380, unite: "px" },
    { cle: "fond", nom: "Lueur sur la carte", type: "plage", min: 0, max: 0.3, pas: 0.005, defaut: 0.085 },
    { cle: "force", nom: "Éclat du bord", type: "plage", min: 0, max: 1, pas: 0.05, defaut: 0.75 },
    { cle: "bord", nom: "Couleur du bord", type: "couleur", defaut: "#f59e0b" },
  ],
  cout: {
    repos: "Aucun calcul tant que la souris ne bouge pas.",
    actif: "Au plus une mise à jour par image : mesure des cartes, puis trois variables CSS par carte allumée (non héritées, seul l'élément est recalculé).",
    gpu: "Deux pseudo-éléments en dégradé radial par carte allumée. Faible.",
  },
  mouvementReduit: "Inchangé : c'est une lumière, rien ne bouge.",
  swift: {
    piste: "SwiftUI : .onContinuousHover donne la position ; un RadialGradient en .overlay et un .strokeBorder masqué par un second RadialGradient centré sur cette position. Partager la position entre cartes par un @State au niveau de la grille et coordinateSpace(.named(\"grille\")).",
    fichier: "swiftui.swift",
  },

  monter(racine, reglages, ctx) {
    const liberer = injecter("fx-halo-curseur-css", CSS);
    racine.classList.add("fx-halo");
    let r = { ...reglages };
    let event = null;
    let frame = 0;
    let lit = [];

    const dim = () => {
      lit.forEach((c) => c.style.setProperty("--fx-o", "0"));
      lit = [];
    };
    const apply = () => {
      frame = 0;
      const e = event;
      if (!e) return;
      const t0 = performance.now();
      // toutes les mesures d'abord, puis toutes les écritures : pas de mise en page forcée
      const cards = Array.from(racine.querySelectorAll("[data-fx-carte]"));
      const boxes = cards.map((c) => c.getBoundingClientRect());
      const next = [];
      cards.forEach((card, i) => {
        const b = boxes[i];
        const dx = Math.max(b.left - e.clientX, 0, e.clientX - b.right);
        const dy = Math.max(b.top - e.clientY, 0, e.clientY - b.bottom);
        const inside = dx === 0 && dy === 0;
        const o = inside ? 1 : r.portee === 0 ? 0 : Math.max(0, 1 - Math.hypot(dx, dy) / r.portee);
        if (o === 0) return;
        card.style.setProperty("--fx-x", `${Math.round(e.clientX - b.left)}px`);
        card.style.setProperty("--fx-y", `${Math.round(e.clientY - b.top)}px`);
        card.style.setProperty("--fx-o", o.toFixed(2));
        next.push(card);
      });
      lit.filter((c) => !next.includes(c)).forEach((c) => c.style.setProperty("--fx-o", "0"));
      lit = next;
      ctx.compter(performance.now() - t0);
    };
    const onMove = (e) => {
      event = e;
      if (frame === 0) frame = requestAnimationFrame(apply);
    };
    const onLeave = () => {
      event = null;
      dim();
    };
    racine.addEventListener("pointermove", onMove, { passive: true });
    racine.addEventListener("pointerleave", onLeave);
    window.addEventListener("blur", onLeave);

    const appliquer = () => {
      racine.style.setProperty("--fx-halo-taille", `${r.taille}px`);
      racine.style.setProperty("--fx-halo-fond", String(r.fond));
      racine.style.setProperty("--fx-halo-force", String(r.force));
      racine.style.setProperty("--fx-halo-bord", r.bord);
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
        dim();
        racine.querySelectorAll("[data-fx-carte]").forEach((c) => {
          for (const k of ["--fx-x", "--fx-y", "--fx-o"]) c.style.removeProperty(k);
        });
        racine.classList.remove("fx-halo");
        for (const k of ["--fx-halo-taille", "--fx-halo-fond", "--fx-halo-force", "--fx-halo-bord"]) racine.style.removeProperty(k);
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
