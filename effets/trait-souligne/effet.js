/**
 * trait-souligne — au survol ou au focus clavier, un trait se dessine sous le lien depuis
 * la gauche, puis s'en va par la droite quand on le quitte.
 * CSS pur ; transform uniquement.
 */

const CSS = `
.fx-trait [data-fx-lien]{position:relative}
.fx-trait [data-fx-lien]::after{content:"";position:absolute;left:0;right:0;bottom:calc(-1 * var(--fx-trait-ecart,6px));height:var(--fx-trait-epaisseur,2px);border-radius:2px;background:var(--fx-trait-couleur,var(--accent-fill));pointer-events:none;
 transform:scaleX(0);transform-origin:right center;transition:transform var(--fx-trait-duree,.4s) cubic-bezier(.65,0,.25,1)}
.fx-trait [data-fx-lien]:hover::after,.fx-trait [data-fx-lien]:focus-visible::after,.fx-trait [data-fx-lien][data-fx-actif]::after,.fx-trait.fx-trait-demo [data-fx-lien]::after{transform:scaleX(1);transform-origin:left center}
.fx-trait.fx-trait-eteint [data-fx-lien]::after{transform:scaleX(0)!important;transform-origin:left center!important;transition:none!important}
[data-fx-reduit] .fx-trait [data-fx-lien]::after,[data-fx-reduit].fx-trait [data-fx-lien]::after{transition:none!important}
`;

export const effet = {
  id: "trait-souligne",
  version: 1,
  nom: "Soulignement dessiné",
  famille: "retour",
  resume: "Au survol, un trait se dessine sous le lien puis s'en va.",
  role: "Signaler qu'un libellé est cliquable sans le souligner en permanence ni changer sa couleur.",
  usages: ["Liens de pied de page", "Titres cliquables d'une liste", "Onglets discrets"],
  origine: "sHADEX",
  themes: ["sombre", "clair"],
  cibles: ["[data-fx-lien]"],
  parametres: [
    { cle: "duree", nom: "Durée du tracé", type: "plage", min: 0.15, max: 0.7, pas: 0.05, defaut: 0.4, unite: "s" },
    { cle: "epaisseur", nom: "Épaisseur", type: "plage", min: 1, max: 5, pas: 0.5, defaut: 2, unite: "px" },
    { cle: "ecart", nom: "Écart sous le texte", type: "plage", min: 1, max: 14, pas: 1, defaut: 6, unite: "px" },
  ],
  cout: {
    repos: "Aucun calcul.",
    actif: "Une transition de transformation, sans JavaScript.",
    gpu: "Négligeable.",
  },
  mouvementReduit: "Le trait apparaît et disparaît d'un coup.",
  swift: {
    piste: "SwiftUI : .overlay(alignment: .bottom) avec un Capsule de 2 pt, .scaleEffect(x: survol ? 1 : 0, anchor: survol ? .leading : .trailing), piloté par .onHover et .animation(.easeInOut(duration: 0.4)).",
    fichier: "swiftui.swift",
  },
  textes: {
    en: { nom: "Drawn underline", resume: "On hover, a line draws itself under the link, then leaves.", role: "Show that a label is clickable without underlining it permanently or changing its colour.", usages: ["Footer links", "Clickable titles in a list", "Understated tabs"], cout: { repos: "No computation.", actif: "A transform transition, no JavaScript.", gpu: "Negligible." }, mouvementReduit: "The line appears and disappears at once.", parametres: { duree: "Drawing duration", epaisseur: "Thickness", ecart: "Gap below text" } },
    es: { nom: "Subrayado dibujado", resume: "Al pasar el cursor, una línea se dibuja bajo el enlace y luego se va.", role: "Indicar que un rótulo se puede pulsar sin subrayarlo siempre ni cambiar su color.", usages: ["Enlaces del pie de página", "Títulos pulsables de una lista", "Pestañas discretas"], cout: { repos: "Ningún cálculo.", actif: "Una transición de transformación, sin JavaScript.", gpu: "Insignificante." }, mouvementReduit: "La línea aparece y desaparece de golpe.", parametres: { duree: "Duración del trazo", epaisseur: "Grosor", ecart: "Separación bajo el texto" } },
    it: { nom: "Sottolineatura disegnata", resume: "Al passaggio del cursore, una linea si disegna sotto il link e poi se ne va.", role: "Segnalare che un'etichetta è cliccabile senza sottolinearla sempre né cambiarne il colore.", usages: ["Link a piè di pagina", "Titoli cliccabili di un elenco", "Schede discrete"], cout: { repos: "Nessun calcolo.", actif: "Una transizione di trasformazione, senza JavaScript.", gpu: "Trascurabile." }, mouvementReduit: "La linea appare e scompare subito.", parametres: { duree: "Durata del tratto", epaisseur: "Spessore", ecart: "Distanza dal testo" } },
  },
  vue: {
    html: `<a class="vue-lien" data-fx-lien href="#" onclick="return false" aria-label="Lien"><i></i></a>`,
    css: `.vg-trait-souligne .vue-lien{display:block;width:52%;padding:6px 0;cursor:pointer;outline-offset:14px}
.vg-trait-souligne .vue-lien i{display:block;height:16px;border-radius:8px;background:var(--text)}
.vg-trait-souligne.grande .vue-lien{width:min(48%,290px);padding:8px 0}
.vg-trait-souligne.grande .vue-lien i{height:26px;border-radius:13px}`,
    repos: (racine) => { if (!racine.classList.contains("grande")) racine.querySelector("[data-fx-lien]").setAttribute("data-fx-actif", ""); },
    force: { epaisseur: 3, ecart: 8, duree: 0.55 },
  },

  monter(racine, reglages) {
    const liberer = injecter("fx-trait-souligne-css", CSS);
    racine.classList.add("fx-trait");
    let r = { ...reglages };
    let minuteur = 0;
    const rejouer = () => {
      clearTimeout(minuteur);
      racine.classList.remove("fx-trait-demo");
      racine.classList.add("fx-trait-eteint");
      void racine.offsetWidth;
      const lien = racine.querySelector("[data-fx-lien]");
      if (lien) void getComputedStyle(lien, "::after").transform;
      racine.classList.remove("fx-trait-eteint");
      racine.classList.add("fx-trait-demo");
      minuteur = setTimeout(() => racine.classList.remove("fx-trait-demo"), 1400);
    };
    const appliquer = () => {
      racine.style.setProperty("--fx-trait-duree", `${r.duree}s`);
      racine.style.setProperty("--fx-trait-epaisseur", `${r.epaisseur}px`);
      racine.style.setProperty("--fx-trait-ecart", `${r.ecart}px`);
    };
    appliquer();
    return {
      regler(n) { r = { ...r, ...n }; appliquer(); },
      rejouer,
      detruire() {
        clearTimeout(minuteur);
        racine.classList.remove("fx-trait", "fx-trait-demo", "fx-trait-eteint");
        for (const k of ["duree", "epaisseur", "ecart"]) racine.style.removeProperty(`--fx-trait-${k}`);
        racine.querySelectorAll("[data-fx-actif]").forEach((e) => e.removeAttribute("data-fx-actif"));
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
