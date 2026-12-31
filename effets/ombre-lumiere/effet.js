/**
 * ombre-lumiere — le curseur joue le rôle d'une lumière : l'ombre de la carte s'étire
 * à l'opposé et un fin éclat marque le bord éclairé. Au départ, la lumière revient en haut.
 * Aucune boucle au repos.
 */

const CSS = `
.fx-ombre{--fx-ombre-k:1}
[data-theme="light"] .fx-ombre{--fx-ombre-k:.45}
.fx-ombre [data-fx-carte]{
 box-shadow:
  inset var(--fx-ombre-ix,0px) var(--fx-ombre-iy,1px) 0 rgba(255,255,255,.11),
  0 0 0 1px var(--border),
  var(--fx-ombre-x,0px) var(--fx-ombre-y,10px) var(--fx-ombre-flou,32px) -4px rgba(0,0,0,calc(var(--fx-ombre-a,.45) * var(--fx-ombre-k))),
  calc(var(--fx-ombre-x,0px) * .3) calc(var(--fx-ombre-y,10px) * .3) 6px -2px rgba(0,0,0,calc(var(--fx-ombre-a,.45) * var(--fx-ombre-k) * .6));
 transition:box-shadow var(--fx-ombre-duree,.45s) cubic-bezier(.2,.8,.2,1)}
[data-fx-reduit] .fx-ombre [data-fx-carte],[data-fx-reduit].fx-ombre [data-fx-carte]{transition:none!important}
`;

export const effet = {
  id: "ombre-lumiere",
  version: 1,
  nom: "Ombre qui suit la lumière",
  famille: "lumière",
  resume: "L'ombre portée tourne avec une lumière virtuelle placée au curseur.",
  role: "Poser un objet au-dessus du fond et faire sentir d'où vient la lumière, sans le déplacer ni le déformer.",
  usages: ["Carte principale d'un écran", "Aperçu d'un document", "Pochette ou jaquette"],
  origine: "sHADEX",
  themes: ["sombre", "clair"],
  cibles: ["[data-fx-carte]"],
  parametres: [
    { cle: "portee", nom: "Longueur de l'ombre", type: "plage", min: 4, max: 48, pas: 1, defaut: 18, unite: "px" },
    { cle: "flou", nom: "Douceur", type: "plage", min: 8, max: 72, pas: 2, defaut: 32, unite: "px" },
    { cle: "opacite", nom: "Densité", type: "plage", min: 0.1, max: 0.8, pas: 0.05, defaut: 0.45 },
    { cle: "duree", nom: "Amorti", type: "plage", min: 0.15, max: 0.7, pas: 0.05, defaut: 0.45, unite: "s" },
  ],
  cout: {
    repos: "Aucun calcul.",
    actif: "Une mesure et quelques variables CSS par image. L'ombre de la carte est redessinée pendant le mouvement.",
    gpu: "Faible sur une carte. À éviter sur des dizaines d'éléments à la fois.",
  },
  mouvementReduit: "L'ombre reste fixe, avec une lumière venant du haut.",
  swift: {
    piste: "SwiftUI : .onContinuousHover sur le conteneur, puis deux .shadow(color:radius:x:y:) sur la forme (une large, une courte) dont x et y sont l'opposé du vecteur curseur moins centre. Animer avec .spring(response: 0.45, dampingFraction: 0.95).",
    fichier: "swiftui.swift",
  },
  textes: {
    en: { nom: "Light-aware shadow", resume: "The drop shadow turns with a virtual light placed at the cursor.", role: "Lift an object off the background and show where the light comes from, without moving or distorting it.", usages: ["Main card of a screen", "Document preview", "Album or game cover"], cout: { repos: "No computation.", actif: "One measurement and a few CSS variables per frame. The card shadow is repainted while moving.", gpu: "Low for one card. Avoid on dozens of elements at once." }, mouvementReduit: "The shadow stays fixed, lit from above.", parametres: { portee: "Shadow length", flou: "Softness", opacite: "Density", duree: "Damping" } },
    es: { nom: "Sombra que sigue la luz", resume: "La sombra gira con una luz virtual situada en el cursor.", role: "Despegar un objeto del fondo y mostrar de dónde viene la luz, sin moverlo ni deformarlo.", usages: ["Tarjeta principal de una pantalla", "Vista previa de un documento", "Carátula"], cout: { repos: "Ningún cálculo.", actif: "Una medida y algunas variables CSS por fotograma. La sombra se redibuja durante el movimiento.", gpu: "Bajo en una tarjeta. Evitar en decenas de elementos a la vez." }, mouvementReduit: "La sombra queda fija, con luz desde arriba.", parametres: { portee: "Longitud de la sombra", flou: "Suavidad", opacite: "Densidad", duree: "Amortiguación" } },
    it: { nom: "Ombra che segue la luce", resume: "L'ombra ruota con una luce virtuale posta sul cursore.", role: "Staccare un oggetto dallo sfondo e far capire da dove viene la luce, senza spostarlo né deformarlo.", usages: ["Scheda principale di una schermata", "Anteprima di un documento", "Copertina"], cout: { repos: "Nessun calcolo.", actif: "Una misura e alcune variabili CSS per fotogramma. L'ombra viene ridisegnata durante il movimento.", gpu: "Basso su una scheda. Da evitare su decine di elementi insieme." }, mouvementReduit: "L'ombra resta fissa, con la luce dall'alto.", parametres: { portee: "Lunghezza dell'ombra", flou: "Morbidezza", opacite: "Densità", duree: "Smorzamento" } },
  },
  vue: {
    html: `<article class="vue-objet" data-fx-carte></article>`,
    css: `.vg.vg-ombre-lumiere{background:var(--surface)}
.vg-ombre-lumiere .vue-objet{width:40%;aspect-ratio:1;border-radius:18px;background:var(--surface-raised)}
.vg-ombre-lumiere.grande .vue-objet{width:min(34%,210px);border-radius:28px}`,
    force: { portee: 30, opacite: 0.65 },
    viser: [0.05, 0],
  },

  monter(racine, reglages, ctx) {
    const liberer = injecter("fx-ombre-lumiere-css", CSS);
    racine.classList.add("fx-ombre");
    let r = { ...reglages };
    let frame = 0, demo = 0, event = null;
    const cartes = () => racine.querySelectorAll("[data-fx-carte]");

    /* (lx, ly) : position de la lumière vue depuis le centre de la carte, entre -1 et 1 */
    const eclairer = (carte, lx, ly) => {
      carte.style.setProperty("--fx-ombre-x", `${(-lx * r.portee).toFixed(1)}px`);
      carte.style.setProperty("--fx-ombre-y", `${(-ly * r.portee).toFixed(1)}px`);
      carte.style.setProperty("--fx-ombre-ix", `${(-lx * 1.5).toFixed(2)}px`);
      carte.style.setProperty("--fx-ombre-iy", `${(-ly * 1.5).toFixed(2)}px`);
    };
    const reposer = () => cartes().forEach((c) => {
      for (const k of ["x", "y", "ix", "iy"]) c.style.removeProperty(`--fx-ombre-${k}`);
    });
    const calculer = () => {
      frame = 0;
      if (!event || ctx.mouvementReduit()) return;
      const t0 = performance.now();
      cartes().forEach((c) => {
        const b = c.getBoundingClientRect();
        let x = (event.clientX - b.left - b.width / 2) / b.width;
        let y = (event.clientY - b.top - b.height / 2) / b.height;
        const n = Math.max(1, Math.hypot(x, y));
        eclairer(c, x / n, y / n);
      });
      ctx.compter(performance.now() - t0);
    };
    const onMove = (e) => {
      cancelAnimationFrame(demo);
      event = e;
      if (frame === 0) frame = requestAnimationFrame(calculer);
    };
    const onLeave = () => {
      cancelAnimationFrame(demo);
      cancelAnimationFrame(frame);
      frame = 0;
      event = null;
      reposer();
    };
    const rejouer = () => {
      onLeave();
      if (ctx.mouvementReduit()) return;
      let debut = 0;
      const pas = (t) => {
        debut ||= t;
        const p = Math.min(1, (t - debut) / 1400);
        const a = Math.PI * (1 - p * p * (3 - 2 * p));
        cartes().forEach((c) => eclairer(c, Math.cos(a), -Math.sin(a)));
        if (p < 1) demo = requestAnimationFrame(pas);
        else reposer();
      };
      demo = requestAnimationFrame(pas);
    };
    racine.addEventListener("pointermove", onMove, { passive: true });
    racine.addEventListener("pointerleave", onLeave);
    window.addEventListener("blur", onLeave);

    const appliquer = () => {
      racine.style.setProperty("--fx-ombre-flou", `${r.flou}px`);
      racine.style.setProperty("--fx-ombre-a", String(r.opacite));
      racine.style.setProperty("--fx-ombre-duree", `${r.duree}s`);
    };
    appliquer();

    return {
      regler(n) { r = { ...r, ...n }; appliquer(); },
      rejouer,
      detruire() {
        onLeave();
        racine.removeEventListener("pointermove", onMove);
        racine.removeEventListener("pointerleave", onLeave);
        window.removeEventListener("blur", onLeave);
        racine.classList.remove("fx-ombre");
        for (const k of ["flou", "a", "duree"]) racine.style.removeProperty(`--fx-ombre-${k}`);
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
