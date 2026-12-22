/**
 * entree-cascade — à l'ouverture d'une page, le titre puis les cartes montent en place,
 * l'un après l'autre.
 * Repris de mORTEX 3.1.3 (fx.css, data-fx="stagger").
 * Jouée une fois, uniquement opacity et transform. L'appli appelle rejouer() à chaque
 * changement de page (ou remonte l'effet).
 * Contrat commun : voir README.md du labo.
 */

const CSS = `
.fx-cascade.fx-cascade-joue [data-fx-entete],.fx-cascade.fx-cascade-joue [data-fx-carte]{
 animation:fx-cascade-in var(--fx-cascade-duree,.46s) cubic-bezier(.2,.9,.25,1) backwards;
 animation-delay:calc(var(--fx-cascade-i,0) * var(--fx-cascade-pas,40ms))}
@keyframes fx-cascade-in{from{opacity:0;transform:translateY(var(--fx-cascade-dist,10px))}}
[data-fx-reduit] .fx-cascade [data-fx-entete],[data-fx-reduit] .fx-cascade [data-fx-carte],
[data-fx-reduit].fx-cascade [data-fx-entete],[data-fx-reduit].fx-cascade [data-fx-carte]{animation:none!important}
`;

export const effet = {
  id: "entree-cascade",
  version: 1,
  nom: "Entrée des pages en cascade",
  famille: "transition",
  resume: "Le titre puis les cartes montent en place quand une page s'ouvre.",
  role: "Montrer l'ordre de lecture d'une page à son ouverture : d'abord le titre, puis les cartes dans l'ordre. Une seule fois, puis tout est immobile.",
  usages: ["Changement de page", "Arrivée d'une liste de résultats", "Premier affichage d'un tableau de bord"],
  origine: "sHADEX",
  themes: ["sombre", "clair"],
  cibles: ["[data-fx-entete]", "[data-fx-carte]"],
  parametres: [
    { cle: "pas", nom: "Écart entre les cartes", type: "plage", min: 0, max: 160, pas: 5, defaut: 40, unite: "ms" },
    { cle: "distance", nom: "Distance parcourue", type: "plage", min: 0, max: 40, pas: 1, defaut: 10, unite: "px" },
    { cle: "duree", nom: "Durée", type: "plage", min: 0.15, max: 1.2, pas: 0.01, defaut: 0.46, unite: "s" },
    { cle: "plafond", nom: "Cartes décalées au plus", type: "plage", min: 1, max: 12, pas: 1, defaut: 4 },
  ],
  cout: {
    repos: "Aucun calcul.",
    actif: "Une animation CSS par élément, une seule fois (environ 0,6 s en tout).",
    gpu: "Composition pendant l'entrée seulement. Faible.",
  },
  mouvementReduit: "La page s'affiche d'un coup, sans montée.",
  swift: {
    piste: "SwiftUI : un @State « apparu » passé à true dans .onAppear ; chaque élément reçoit .opacity(apparu ? 1 : 0).offset(y: apparu ? 0 : 10) et .animation(.easeOut(duration: 0.46).delay(Double(min(i, 4)) * 0.04), value: apparu).",
    fichier: "swiftui.swift",
  },

  monter(racine, reglages) {
    const liberer = injecter("fx-entree-cascade-css", CSS);
    racine.classList.add("fx-cascade");
    let r = { ...reglages };
    const indexer = () => {
      const tete = Array.from(racine.querySelectorAll("[data-fx-entete]"));
      const cartes = Array.from(racine.querySelectorAll("[data-fx-carte]"));
      tete.forEach((el) => el.style.setProperty("--fx-cascade-i", "0"));
      cartes.forEach((el, i) => el.style.setProperty("--fx-cascade-i", String(Math.min(i + 1, r.plafond))));
    };
    const jouer = () => {
      indexer();
      racine.classList.remove("fx-cascade-joue");
      void racine.offsetWidth;
      racine.classList.add("fx-cascade-joue");
    };
    const appliquer = () => {
      racine.style.setProperty("--fx-cascade-pas", `${r.pas}ms`);
      racine.style.setProperty("--fx-cascade-dist", `${r.distance}px`);
      racine.style.setProperty("--fx-cascade-duree", `${r.duree}s`);
    };
    appliquer();
    jouer();
    return {
      regler(n) {
        r = { ...r, ...n };
        appliquer();
      },
      rejouer: jouer,
      detruire() {
        racine.classList.remove("fx-cascade", "fx-cascade-joue");
        racine.querySelectorAll("[data-fx-entete],[data-fx-carte]").forEach((el) => el.style.removeProperty("--fx-cascade-i"));
        for (const k of ["--fx-cascade-pas", "--fx-cascade-dist", "--fx-cascade-duree"]) racine.style.removeProperty(k);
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
