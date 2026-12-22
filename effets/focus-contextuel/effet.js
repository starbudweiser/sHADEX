/**
 * focus-contextuel : les voisins s'estompent autour de l'élément survolé, atteint au clavier ou choisi.
 * Contrat : dev/docs/CONTRAT_EFFET.md.
 */

const CSS = `
.fx-focus [data-fx-element]{transition:opacity var(--fx-focus-duree,260ms) ease,transform var(--fx-focus-duree,260ms) cubic-bezier(.2,.8,.25,1);cursor:pointer}
.fx-focus.fx-focus-actif [data-fx-element]:not(.fx-focus-vise){opacity:var(--fx-focus-reste,.4);transform:scale(var(--fx-focus-echelle,.98))}
[data-fx-reduit] .fx-focus [data-fx-element],.fx-focus[data-fx-reduit] [data-fx-element]{transition:none;transform:none!important}
`;

const image = (n) => new URL(`../../labo/illustrations/${n}.jpg`, import.meta.url).href;

export const effet = {
  id: "focus-contextuel",
  version: 1,
  nom: "Focus contextuel",
  famille: "retour",
  resume: "Les voisins s'estompent autour de l'élément survolé ou choisi.",
  role: "Isoler ce qu'on regarde sans rien masquer : l'élément visé reste net, le reste recule.",
  usages: ["Liste de résultats", "Grille de cartes", "Choix d'un projet ou d'un fichier"],
  origine: "sHADEX",
  themes: ["sombre", "clair"],
  cibles: ["[data-fx-element]", "[aria-selected=\"true\"] pour le choix de départ"],
  icone: `<rect x="3" y="9" width="18" height="6" rx="1.5"/><path d="M6 4.5h12M6 19.5h12"/>`,
  parametres: [
    { cle: "estompage", nom: "Estompage des voisins", type: "plage", min: 0.2, max: 0.75, pas: 0.05, defaut: 0.55 },
    { cle: "retrait", nom: "Retrait des voisins", type: "plage", min: 0, max: 0.06, pas: 0.005, defaut: 0.02 },
    { cle: "duree", nom: "Durée", type: "plage", min: 150, max: 700, pas: 10, defaut: 260, unite: "ms" },
  ],
  cout: {
    repos: "Aucun calcul.",
    actif: "Une transition d'opacité et de transform par élément, au changement de cible.",
    gpu: "Composition pendant la transition. Très faible.",
  },
  mouvementReduit: "L'estompage s'applique d'un coup, sans retrait.",
  swift: {
    piste: "SwiftUI : un @State « vise » alimenté par .onHover et @FocusState ; chaque ligne reçoit .opacity(vise == nil || vise == id ? 1 : 0.45).scaleEffect(vise == nil || vise == id ? 1 : 0.98).animation(.easeOut(duration: 0.26), value: vise).",
    fichier: "swiftui.swift",
  },
  textes: {
    en: {
      nom: "Contextual focus",
      resume: "Neighbours fade around the hovered or selected item.",
      role: "Isolate what you are looking at without hiding anything: the target stays sharp, the rest steps back.",
      usages: ["Result list", "Card grid", "Picking a project or a file"],
      cout: { repos: "No computation.", actif: "One opacity and transform transition per item when the target changes.", gpu: "Compositing during the transition. Very low." },
      mouvementReduit: "The fade applies at once, with no shrink.",
      parametres: { estompage: "Neighbour fade", retrait: "Neighbour shrink", duree: "Duration" },
    },
    es: {
      nom: "Foco contextual",
      resume: "Los vecinos se atenúan alrededor del elemento señalado o elegido.",
      role: "Aislar lo que se mira sin ocultar nada: el elemento queda nítido y el resto retrocede.",
      usages: ["Lista de resultados", "Cuadrícula de tarjetas", "Elegir un proyecto o un archivo"],
      cout: { repos: "Ningún cálculo.", actif: "Una transición de opacidad y transform por elemento al cambiar de objetivo.", gpu: "Composición durante la transición. Muy baja." },
      mouvementReduit: "La atenuación se aplica de golpe, sin encogimiento.",
      parametres: { estompage: "Atenuación de los vecinos", retrait: "Retroceso de los vecinos", duree: "Duración" },
    },
    it: {
      nom: "Fuoco contestuale",
      resume: "I vicini si attenuano attorno all'elemento puntato o scelto.",
      role: "Isolare ciò che si guarda senza nascondere nulla: l'elemento resta nitido, il resto arretra.",
      usages: ["Elenco di risultati", "Griglia di schede", "Scelta di un progetto o di un file"],
      cout: { repos: "Nessun calcolo.", actif: "Una transizione di opacità e transform per elemento al cambio di bersaglio.", gpu: "Composizione durante la transizione. Molto bassa." },
      mouvementReduit: "L'attenuazione si applica di colpo, senza rimpicciolire.",
      parametres: { estompage: "Attenuazione dei vicini", retrait: "Arretramento dei vicini", duree: "Durata" },
    },
  },
  vue: {
    html: `<div class="fc-liste">${["montagne", "ville", "foret"].map((n, i) => `<div class="fc-ligne" data-fx-element tabindex="0" aria-selected="${i === 1}"><img src="${image(n)}" alt=""><span><i></i><i></i></span></div>`).join("")}</div>`,
    css: `
.vg-focus-contextuel .fc-liste{display:flex;flex-direction:column;gap:7px;width:82%}
.vg-focus-contextuel .fc-ligne{display:flex;align-items:center;gap:10px;padding:7px;border-radius:10px;background:var(--surface);box-shadow:0 0 0 1px var(--border)}
.vg-focus-contextuel .fc-ligne:focus-visible{outline:2px solid var(--accent-fill);outline-offset:2px}
.vg-focus-contextuel .fc-ligne img{width:52px;height:36px;object-fit:cover;border-radius:6px}
.vg-focus-contextuel .fc-ligne span{flex:1;display:flex;flex-direction:column;gap:7px}
.vg-focus-contextuel .fc-ligne i{height:6px;border-radius:3px;width:72%;background:var(--text-strong)}
.vg-focus-contextuel .fc-ligne i+i{width:46%;background:var(--text-muted);opacity:.65}
.vg-focus-contextuel.grande .fc-liste{width:min(80%,460px);gap:14px}
.vg-focus-contextuel.grande .fc-ligne{gap:18px;padding:12px;border-radius:14px}
.vg-focus-contextuel.grande .fc-ligne img{width:110px;height:76px}
.vg-focus-contextuel.grande .fc-ligne i{height:11px;border-radius:6px}`,
    force: { estompage: 0.65, retrait: 0.035 },
  },

  monter(racine, reglages) {
    const liberer = injecter("fx-focus-contextuel-css", CSS);
    racine.classList.add("fx-focus");
    let r = { ...reglages };
    const elements = () => Array.from(racine.querySelectorAll("[data-fx-element]"));
    const de = (cible) => {
      const el = cible instanceof Element ? cible.closest("[data-fx-element]") : null;
      return el && racine.contains(el) ? el : null;
    };
    let choisi = elements().find((e) => e.getAttribute("aria-selected") === "true") ?? null;
    let survol = null;
    let clavier = null;
    const montrer = () => {
      const vise = survol ?? clavier ?? choisi;
      elements().forEach((e) => e.classList.toggle("fx-focus-vise", e === vise));
      racine.classList.toggle("fx-focus-actif", !!vise);
    };
    const choisir = (el) => {
      choisi?.setAttribute("aria-selected", "false");
      choisi = el;
      choisi?.setAttribute("aria-selected", "true");
      montrer();
    };
    const ecoutes = {
      pointerover: (e) => { const el = de(e.target); if (el) { survol = el; montrer(); } },
      pointerout: (e) => { if (!de(e.relatedTarget)) { survol = null; montrer(); } },
      focusin: (e) => { clavier = de(e.target); montrer(); },
      focusout: () => { clavier = null; montrer(); },
      click: (e) => { const el = de(e.target); if (el) choisir(el); },
      keydown: (e) => { const el = de(e.target); if (el && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); choisir(el); } },
    };
    for (const [t, f] of Object.entries(ecoutes)) racine.addEventListener(t, f);
    const appliquer = () => {
      racine.style.setProperty("--fx-focus-reste", String(1 - r.estompage));
      racine.style.setProperty("--fx-focus-echelle", String(1 - r.retrait));
      racine.style.setProperty("--fx-focus-duree", `${r.duree}ms`);
    };
    appliquer();
    montrer();
    return {
      regler(n) {
        r = { ...r, ...n };
        appliquer();
      },
      rejouer() {
        const l = elements();
        if (l.length) choisir(l[(l.indexOf(choisi) + 1) % l.length]);
      },
      detruire() {
        for (const [t, f] of Object.entries(ecoutes)) racine.removeEventListener(t, f);
        racine.classList.remove("fx-focus", "fx-focus-actif");
        elements().forEach((e) => e.classList.remove("fx-focus-vise"));
        for (const k of ["--fx-focus-reste", "--fx-focus-echelle", "--fx-focus-duree"]) racine.style.removeProperty(k);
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
