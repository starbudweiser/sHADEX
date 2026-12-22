/**
 * profondeur-panneau — le panneau arrive avec un léger rebond, son bord haut s'éclaire
 * un instant, et l'appli recule d'un cheveu derrière lui.
 * Repris de mORTEX 3.1.3 (fx.css, data-fx="depth").
 * Effet purement CSS : l'appli pose data-fx-ouvert sur la racine tant qu'un panneau est ouvert,
 * et son panneau entre par une transition de transform (voir README.md, « Scène »).
 */

const CSS = `
/* même liste de transitions que flou-arriere-plan : les deux effets se combinent sans s'annuler */
.fx-prof [data-fx-fond]{transition:filter var(--fx-flou-duree,.28s) ease,transform .5s cubic-bezier(.2,.9,.25,1);transform-origin:50% 0}
.fx-prof[data-fx-ouvert] [data-fx-fond],.fx-prof [data-fx-ouvert] [data-fx-fond]{transform:scale(var(--fx-prof-recul,.985))}
.fx-prof [data-fx-panneau]{
 transition-duration:var(--fx-prof-duree,.62s)!important;
 transition-timing-function:var(--fx-prof-courbe,cubic-bezier(.17,1.2,.32,1))!important;
 box-shadow:0 0 0 1px var(--border,#303035),0 28px 70px rgba(0,0,0,.42),0 6px 18px rgba(0,0,0,.25)}
.fx-prof.fx-prof-bord [data-fx-panneau]::before{content:"";position:absolute;left:8%;right:8%;top:0;height:1px;pointer-events:none;
 background:linear-gradient(90deg,transparent,rgba(255,236,205,.32) 30%,rgba(255,236,205,.32) 70%,transparent)}
.fx-prof.fx-prof-bord [data-fx-panneau]::after{content:"";position:absolute;inset:0;border-radius:inherit;pointer-events:none;opacity:0;
 background:linear-gradient(rgba(245,158,11,var(--fx-prof-lueur,.09)),transparent 110px)}
.fx-prof.fx-prof-bord[data-fx-ouvert] [data-fx-panneau]::after,.fx-prof.fx-prof-bord [data-fx-ouvert] [data-fx-panneau]::after{
 animation:fx-prof-bord 1.3s ease-out .3s 1}
@keyframes fx-prof-bord{20%{opacity:1}to{opacity:0}}
[data-fx-reduit] .fx-prof [data-fx-fond],[data-fx-reduit].fx-prof [data-fx-fond]{transform:none!important;transition:none!important}
[data-fx-reduit] .fx-prof [data-fx-panneau],[data-fx-reduit].fx-prof [data-fx-panneau]{transition-duration:.15s!important;transition-timing-function:ease!important}
[data-fx-reduit] .fx-prof [data-fx-panneau]::after,[data-fx-reduit].fx-prof [data-fx-panneau]::after{animation:none!important}
`;

export const effet = {
  id: "profondeur-panneau",
  version: 1,
  nom: "Profondeur derrière les panneaux",
  famille: "transition",
  resume: "Le panneau arrive en léger rebond et l'appli recule derrière lui.",
  role: "Donner du poids à l'arrivée d'un panneau : il vient devant, l'appli s'efface d'un cheveu. Se combine avec « Flou derrière les panneaux ».",
  usages: ["Panneau qui monte du bas", "Fiche de détail", "Assistant en plusieurs étapes"],
  origine: "sHADEX",
  themes: ["sombre"],
  cibles: ["[data-fx-fond]", "[data-fx-panneau]", "[data-fx-ouvert] posé par l'appli"],
  parametres: [
    { cle: "recul", nom: "Recul de l'appli", type: "plage", min: 0.95, max: 1, pas: 0.001, defaut: 0.985, unite: "×" },
    { cle: "duree", nom: "Durée de l'arrivée", type: "plage", min: 0.2, max: 1.2, pas: 0.02, defaut: 0.62, unite: "s" },
    { cle: "rebond", nom: "Rebond", type: "plage", min: 0, max: 0.5, pas: 0.02, defaut: 0.2 },
    { cle: "bord", nom: "Bord éclairé", type: "interrupteur", defaut: true },
    { cle: "lueur", nom: "Lueur d'arrivée", type: "plage", min: 0, max: 0.3, pas: 0.01, defaut: 0.09 },
  ],
  cout: {
    repos: "Aucun calcul.",
    actif: "Transitions de transform et une animation d'opacité de 1,3 s, faites par le compositeur.",
    gpu: "Le fond passe sur son propre calque pendant le recul. Faible.",
  },
  mouvementReduit: "Le panneau apparaît en 0,15 s sans rebond ; l'appli ne recule pas.",
  swift: {
    piste: "SwiftUI : .transition(.move(edge: .bottom)) avec .animation(.spring(response: 0.55, dampingFraction: 0.78)) pour le rebond ; le fond reçoit .scaleEffect(ouvert ? 0.985 : 1, anchor: .top). Le bord éclairé est un Rectangle de 1 pt en .overlay(alignment: .top).",
    fichier: "swiftui.swift",
  },

  monter(racine, reglages) {
    const liberer = injecter("fx-profondeur-panneau-css", CSS);
    racine.classList.add("fx-prof");
    let r = { ...reglages };
    const appliquer = () => {
      racine.style.setProperty("--fx-prof-recul", String(r.recul));
      racine.style.setProperty("--fx-prof-duree", `${r.duree}s`);
      // rebond : le 2e point de contrôle dépasse 1 d'autant
      racine.style.setProperty("--fx-prof-courbe", `cubic-bezier(.17,${(1 + r.rebond).toFixed(2)},.32,1)`);
      racine.style.setProperty("--fx-prof-lueur", String(r.lueur));
      racine.classList.toggle("fx-prof-bord", !!r.bord);
    };
    appliquer();
    return {
      regler(n) {
        r = { ...r, ...n };
        appliquer();
      },
      detruire() {
        racine.classList.remove("fx-prof", "fx-prof-bord");
        for (const k of ["--fx-prof-recul", "--fx-prof-duree", "--fx-prof-courbe", "--fx-prof-lueur"]) racine.style.removeProperty(k);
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
