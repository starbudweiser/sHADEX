/**
 * flou-arriere-plan — quand un panneau s'ouvre, tout ce qui est derrière se floute d'un
 * pixel et s'assombrit à peine, au lieu d'être recouvert d'un voile noir.
 * Repris de mORTEX (flatmat.css, Réglages › Apparence › « Derrière un panneau » : Flou),
 * validé sur maquettes/comportement-panneaux.html.
 * Effet purement CSS : l'appli pose data-fx-ouvert sur la racine tant qu'un panneau est ouvert.
 * Contrat commun : voir README.md du labo.
 */

const CSS = `
.fx-flou [data-fx-fond]{transition:filter var(--fx-flou-duree,.28s) ease,transform .5s cubic-bezier(.2,.9,.25,1)}
.fx-flou[data-fx-ouvert] [data-fx-fond],.fx-flou [data-fx-ouvert] [data-fx-fond]{
 filter:blur(var(--fx-flou-px,1px)) brightness(var(--fx-flou-lum,.82)) saturate(var(--fx-flou-sat,1))}
[data-theme="light"] .fx-flou[data-fx-ouvert] [data-fx-fond],[data-theme="light"].fx-flou[data-fx-ouvert] [data-fx-fond],
[data-theme="light"] .fx-flou [data-fx-ouvert] [data-fx-fond]{filter:blur(var(--fx-flou-px,1px)) brightness(var(--fx-flou-lum-clair,.9)) saturate(var(--fx-flou-sat,1))}
[data-fx-reduit] .fx-flou [data-fx-fond],[data-fx-reduit].fx-flou [data-fx-fond]{transition:none!important}
/* même liste de transitions que profondeur-panneau : les deux effets se combinent sans s'annuler */
`;

export const effet = {
  id: "flou-arriere-plan",
  version: 1,
  nom: "Flou derrière les panneaux",
  famille: "flou",
  resume: "L'arrière-plan se floute d'un pixel et s'assombrit à peine derrière un panneau.",
  role: "Faire passer l'appli au second plan quand un panneau ou une fenêtre s'ouvre, sans voile noir : on garde le contexte sous les yeux, mais il ne retient plus l'attention.",
  usages: ["Panneau qui monte du bas", "Fenêtre de confirmation", "Palette de commandes (⌘K)"],
  origine: "sHADEX",
  statut: "validé",
  themes: ["sombre", "clair"],
  cibles: ["[data-fx-fond]", "[data-fx-ouvert] posé par l'appli"],
  parametres: [
    { cle: "flou", nom: "Flou", type: "plage", min: 0, max: 8, pas: 0.25, defaut: 1, unite: "px" },
    { cle: "lumiere", nom: "Luminosité (sombre)", type: "plage", min: 0.4, max: 1, pas: 0.01, defaut: 0.82 },
    { cle: "lumiereClair", nom: "Luminosité (sable)", type: "plage", min: 0.5, max: 1, pas: 0.01, defaut: 0.9 },
    { cle: "saturation", nom: "Saturation", type: "plage", min: 0.4, max: 1.2, pas: 0.02, defaut: 1 },
    { cle: "duree", nom: "Durée de la transition", type: "plage", min: 0, max: 0.8, pas: 0.02, defaut: 0.28, unite: "s" },
  ],
  cout: {
    repos: "Aucun calcul : le fond flouté est mis en cache tant que rien ne bouge dessous.",
    actif: "Aucun code JavaScript ; la transition de 0,28 s est faite par le compositeur.",
    gpu: "Un filtre de flou sur toute la zone de fond : recalculé si le fond change (vidéo, animation en dessous). Faible sinon.",
  },
  mouvementReduit: "Le flou et l'assombrissement s'appliquent d'un coup, sans transition.",
  swift: {
    piste: "SwiftUI : sur la vue de fond, .blur(radius: ouvert ? 1 : 0) et .brightness(ouvert ? -0.18 : 0), animés par .animation(.easeOut(duration: 0.28), value: ouvert). Ne pas utiliser .ultraThinMaterial (c'est un verre, pas le même rendu).",
    fichier: "swiftui.swift",
  },

  monter(racine, reglages) {
    const liberer = injecter("fx-flou-arriere-plan-css", CSS);
    racine.classList.add("fx-flou");
    let r = { ...reglages };
    const vars = {
      "--fx-flou-px": () => `${r.flou}px`,
      "--fx-flou-lum": () => String(r.lumiere),
      "--fx-flou-lum-clair": () => String(r.lumiereClair),
      "--fx-flou-sat": () => String(r.saturation),
      "--fx-flou-duree": () => `${r.duree}s`,
    };
    const appliquer = () => Object.entries(vars).forEach(([k, f]) => racine.style.setProperty(k, f()));
    appliquer();
    return {
      regler(n) {
        r = { ...r, ...n };
        appliquer();
      },
      detruire() {
        racine.classList.remove("fx-flou");
        Object.keys(vars).forEach((k) => racine.style.removeProperty(k));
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
