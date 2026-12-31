/**
 * halo-champ — quand un champ prend le focus, une lueur douce se pose autour de lui
 * en se resserrant légèrement. Au départ du focus, elle s'efface.
 * CSS pur pour le focus ; opacity et transform uniquement.
 */

const CSS = `
.fx-halo-champ [data-fx-champ]{position:relative}
.fx-halo-champ [data-fx-champ]::after{content:"";position:absolute;inset:0;border-radius:inherit;pointer-events:none;opacity:0;transform:scale(1.035,1.14);
 box-shadow:0 0 0 1px color-mix(in srgb,var(--fx-halo-couleur,var(--accent-fill)) 80%,transparent),
  0 0 var(--fx-halo-etendue,22px) 2px color-mix(in srgb,var(--fx-halo-couleur,var(--accent-fill)) var(--fx-halo-force,45%),transparent);
 transition:opacity var(--fx-halo-duree,.35s) ease,transform var(--fx-halo-duree,.35s) cubic-bezier(.2,.8,.2,1)}
.fx-halo-champ [data-fx-champ]:focus-within::after,.fx-halo-champ [data-fx-champ][data-fx-actif]::after,.fx-halo-champ.fx-halo-demo [data-fx-champ]::after{opacity:1;transform:none}
.fx-halo-champ.fx-halo-eteint [data-fx-champ]::after{opacity:0!important;transform:scale(1.035,1.14)!important;transition:none!important}
[data-fx-reduit] .fx-halo-champ [data-fx-champ]::after,[data-fx-reduit].fx-halo-champ [data-fx-champ]::after{transform:none!important;transition:none!important}
`;

export const effet = {
  id: "halo-champ",
  version: 1,
  nom: "Halo de saisie",
  famille: "retour",
  resume: "Une lueur douce entoure le champ qui reçoit la saisie.",
  role: "Montrer sans ambiguïté où l'on est en train d'écrire, avec plus de douceur qu'un contour net.",
  usages: ["Champ de recherche", "Formulaire de connexion", "Zone de message"],
  origine: "sHADEX",
  themes: ["sombre", "clair"],
  cibles: ["[data-fx-champ]"],
  parametres: [
    { cle: "etendue", nom: "Étendue de la lueur", type: "plage", min: 4, max: 48, pas: 2, defaut: 22, unite: "px" },
    { cle: "force", nom: "Force de la lueur", type: "plage", min: 15, max: 90, pas: 5, defaut: 45, unite: "%" },
    { cle: "duree", nom: "Durée d'apparition", type: "plage", min: 0.15, max: 0.7, pas: 0.05, defaut: 0.35, unite: "s" },
  ],
  cout: {
    repos: "Aucun calcul.",
    actif: "Une transition d'opacité et d'échelle, gérée par le navigateur.",
    gpu: "Un calque le temps de la transition. Très faible.",
  },
  mouvementReduit: "La lueur apparaît d'un coup, sans se resserrer.",
  swift: {
    piste: "SwiftUI : @FocusState sur le TextField, puis un .overlay RoundedRectangle avec .stroke et deux .shadow de la couleur d'accent, dont .opacity et .scaleEffect suivent le focus avec .animation(.easeOut(duration: 0.35)).",
    fichier: "swiftui.swift",
  },
  textes: {
    en: { nom: "Focus glow", resume: "A soft glow surrounds the field you are typing in.", role: "Show clearly where you are writing, more gently than a hard outline.", usages: ["Search field", "Sign-in form", "Message box"], cout: { repos: "No computation.", actif: "An opacity and scale transition handled by the browser.", gpu: "One layer during the transition. Very low." }, mouvementReduit: "The glow appears at once, without tightening.", parametres: { etendue: "Glow spread", force: "Glow strength", duree: "Fade-in duration" } },
    es: { nom: "Halo de escritura", resume: "Un resplandor suave rodea el campo en el que se escribe.", role: "Mostrar sin ambigüedad dónde se está escribiendo, con más suavidad que un contorno nítido.", usages: ["Campo de búsqueda", "Formulario de acceso", "Cuadro de mensaje"], cout: { repos: "Ningún cálculo.", actif: "Una transición de opacidad y escala gestionada por el navegador.", gpu: "Una capa durante la transición. Muy bajo." }, mouvementReduit: "El resplandor aparece de golpe, sin estrecharse.", parametres: { etendue: "Amplitud del resplandor", force: "Intensidad del resplandor", duree: "Duración de la aparición" } },
    it: { nom: "Alone di digitazione", resume: "Un bagliore morbido circonda il campo in cui si scrive.", role: "Mostrare senza ambiguità dove si sta scrivendo, con più delicatezza di un contorno netto.", usages: ["Campo di ricerca", "Modulo di accesso", "Area messaggio"], cout: { repos: "Nessun calcolo.", actif: "Una transizione di opacità e scala gestita dal browser.", gpu: "Un livello durante la transizione. Molto basso." }, mouvementReduit: "Il bagliore appare subito, senza stringersi.", parametres: { etendue: "Ampiezza del bagliore", force: "Intensità del bagliore", duree: "Durata della comparsa" } },
  },
  vue: {
    html: `<label class="vue-champ" data-fx-champ><i></i><input type="text" aria-label="Champ" autocomplete="off" spellcheck="false"></label>`,
    css: `.vg-halo-champ .vue-champ{width:74%;height:40px;border-radius:12px;padding:0 14px;display:flex;align-items:center;gap:10px;background:var(--surface);box-shadow:0 0 0 1px var(--border);cursor:text}
.vg-halo-champ .vue-champ i{flex:none;width:12px;height:12px;border-radius:50%;border:2px solid var(--text-muted)}
.vg-halo-champ .vue-champ input{flex:1;min-width:0;border:0;outline:0;background:none;color:var(--text-strong);font:inherit;caret-color:var(--accent-fill)}
.vg-halo-champ.grande .vue-champ{width:min(72%,420px);height:62px;border-radius:18px;padding:0 22px;gap:14px;font-size:20px}
.vg-halo-champ.grande .vue-champ i{width:17px;height:17px}`,
    repos: (racine) => { if (!racine.classList.contains("grande")) racine.querySelector("[data-fx-champ]").setAttribute("data-fx-actif", ""); },
    force: { etendue: 26, force: 65 },
  },

  monter(racine, reglages) {
    const liberer = injecter("fx-halo-champ-css", CSS);
    racine.classList.add("fx-halo-champ");
    let r = { ...reglages };
    let minuteur = 0;
    const rejouer = () => {
      clearTimeout(minuteur);
      racine.classList.remove("fx-halo-demo");
      racine.classList.add("fx-halo-eteint");
      void racine.offsetWidth;
      const champ = racine.querySelector("[data-fx-champ]");
      if (champ) void getComputedStyle(champ, "::after").opacity;
      racine.classList.remove("fx-halo-eteint");
      racine.classList.add("fx-halo-demo");
      minuteur = setTimeout(() => racine.classList.remove("fx-halo-demo"), 1600);
    };
    const appliquer = () => {
      racine.style.setProperty("--fx-halo-etendue", `${r.etendue}px`);
      racine.style.setProperty("--fx-halo-force", `${r.force}%`);
      racine.style.setProperty("--fx-halo-duree", `${r.duree}s`);
    };
    appliquer();
    return {
      regler(n) { r = { ...r, ...n }; appliquer(); },
      rejouer,
      detruire() {
        clearTimeout(minuteur);
        racine.classList.remove("fx-halo-champ", "fx-halo-demo", "fx-halo-eteint");
        for (const k of ["etendue", "force", "duree"]) racine.style.removeProperty(`--fx-halo-${k}`);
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
