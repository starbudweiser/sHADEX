/**
 * dissolution-page : la page affichée fond en la suivante à travers un bruit doux.
 * Un filtre SVG (turbulence + seuil) découpe la page sortante ; seule la valeur du seuil
 * change à chaque image, pendant la transition uniquement. Clic ou rejouer() : page suivante.
 * Contrat : dev/docs/CONTRAT_EFFET.md.
 */

const CSS = `
.fx-fondu{cursor:pointer}
.fx-fondu [data-fx-page]{visibility:hidden;z-index:0}
.fx-fondu [data-fx-page].fx-fondu-ici{visibility:visible;z-index:1}
.fx-fondu [data-fx-page].fx-fondu-part{visibility:visible;z-index:2}
`;
const NS = "http://www.w3.org/2000/svg";
/* plage utile du bruit : hors de [BAS, HAUT] il n'y a presque aucun pixel */
const BAS = 0.25;
const HAUT = 0.75;
let serie = 0;

export const effet = {
  id: "dissolution-page",
  version: 1,
  nom: "Fondu en bruit doux",
  famille: "transition",
  resume: "Une page se dissout dans la suivante par petites nappes, en 400 ms.",
  role: "Passer d'une vue à une autre de même nature sans coupure ni glissement, avec un peu plus de matière qu'un fondu simple.",
  usages: ["Changement d'onglet principal", "Image suivante d'une galerie", "Passage de l'aperçu au résultat"],
  origine: "sHADEX",
  themes: ["sombre", "clair"],
  cibles: ["[data-fx-page] (au moins deux, superposées)"],
  parametres: [
    { cle: "duree", nom: "Durée", type: "plage", min: 150, max: 700, pas: 10, defaut: 400, unite: "ms" },
    { cle: "grain", nom: "Taille des nappes", type: "plage", min: 20, max: 200, pas: 5, defaut: 90, unite: "px" },
    { cle: "douceur", nom: "Douceur des bords", type: "plage", min: 0.05, max: 0.4, pas: 0.01, defaut: 0.18 },
  ],
  cout: {
    repos: "Aucun calcul.",
    actif: "Une valeur de filtre changée par image pendant la transition (environ 0,4 s).",
    gpu: "Filtre SVG sur la page sortante, le temps de la transition. Modéré sur une grande surface.",
  },
  mouvementReduit: "La page suivante remplace la précédente d'un coup.",
  swift: {
    piste: "SwiftUI et Metal : un [[ stitchable ]] half4 qui compare un bruit de valeur à un seuil (smoothstep), appliqué par .colorEffect(ShaderLibrary.fondu(.float(progres), .float(90))) sur la vue sortante, progres animé par une Transition personnalisée de 0,4 s.",
    fichier: "swiftui.swift",
  },
  textes: {
    en: {
      nom: "Soft noise dissolve",
      resume: "One page dissolves into the next in small patches, in 400 ms.",
      role: "Move between two views of the same kind with no cut and no slide, with a little more texture than a plain cross-fade.",
      usages: ["Main tab change", "Next picture in a gallery", "From preview to result"],
      cout: { repos: "No computation.", actif: "One filter value changed per frame during the transition (about 0.4 s).", gpu: "SVG filter on the outgoing page, during the transition only. Moderate on a large area." },
      mouvementReduit: "The next page replaces the previous one at once.",
      parametres: { duree: "Duration", grain: "Patch size", douceur: "Edge softness" },
    },
    es: {
      nom: "Disolución con ruido suave",
      resume: "Una página se disuelve en la siguiente por pequeñas manchas, en 400 ms.",
      role: "Pasar de una vista a otra del mismo tipo sin corte ni deslizamiento, con algo más de textura que un fundido simple.",
      usages: ["Cambio de pestaña principal", "Imagen siguiente de una galería", "De la vista previa al resultado"],
      cout: { repos: "Ningún cálculo.", actif: "Un valor de filtro cambiado por fotograma durante la transición (unos 0,4 s).", gpu: "Filtro SVG en la página saliente, solo durante la transición. Moderado en una superficie grande." },
      mouvementReduit: "La página siguiente sustituye a la anterior de golpe.",
      parametres: { duree: "Duración", grain: "Tamaño de las manchas", douceur: "Suavidad de los bordes" },
    },
    it: {
      nom: "Dissolvenza a rumore morbido",
      resume: "Una pagina si scioglie nella successiva a piccole chiazze, in 400 ms.",
      role: "Passare da una vista a un'altra dello stesso tipo senza stacco né scorrimento, con un po' più di materia di una dissolvenza semplice.",
      usages: ["Cambio della scheda principale", "Immagine successiva di una galleria", "Dall'anteprima al risultato"],
      cout: { repos: "Nessun calcolo.", actif: "Un valore del filtro cambiato a ogni fotogramma durante la transizione (circa 0,4 s).", gpu: "Filtro SVG sulla pagina uscente, solo durante la transizione. Moderato su una grande superficie." },
      mouvementReduit: "La pagina successiva sostituisce la precedente di colpo.",
      parametres: { duree: "Durata", grain: "Grandezza delle chiazze", douceur: "Morbidezza dei bordi" },
    },
  },
  vue: {
    html: `<div class="dp-cadre"><div class="dp-page dp-un" data-fx-page><i class="dp-rond"></i><i></i><i></i></div><div class="dp-page dp-deux" data-fx-page><i class="dp-bloc"></i><i></i><i></i></div></div>`,
    css: `
.vg-dissolution-page .dp-cadre{position:relative;width:64%;height:72%}
.vg-dissolution-page .dp-page{position:absolute;inset:0;border-radius:12px;padding:16px;display:flex;flex-direction:column;justify-content:flex-end;gap:8px;box-shadow:inset 0 0 0 1px var(--border-strong)}
.vg-dissolution-page .dp-un{background:var(--surface-raised)}
.vg-dissolution-page .dp-deux{background:var(--control-strong);align-items:flex-end}
.vg-dissolution-page .dp-page i{display:block;height:8px;width:72%;border-radius:4px;background:var(--text-muted)}
.vg-dissolution-page .dp-page i:last-child{width:46%}
.vg-dissolution-page .dp-page .dp-rond{width:44px;height:44px;border-radius:50%;background:var(--accent-fill);margin-bottom:auto}
.vg-dissolution-page .dp-page .dp-bloc{width:100%;height:46%;border-radius:8px;background:var(--success);margin-bottom:auto}
.vg-dissolution-page.grande .dp-cadre{width:min(70%,420px)}
.vg-dissolution-page.grande .dp-page{padding:28px;gap:12px;border-radius:16px}
.vg-dissolution-page.grande .dp-page i{height:12px;border-radius:6px}
.vg-dissolution-page.grande .dp-page .dp-rond{width:88px;height:88px;border-radius:50%}
.vg-dissolution-page.grande .dp-page .dp-bloc{height:52%;border-radius:12px}`,
    force: { duree: 650, grain: 60 },
  },

  monter(racine, reglages, ctx) {
    const liberer = injecter("fx-dissolution-page-css", CSS);
    racine.classList.add("fx-fondu");
    let r = { ...reglages };
    const id = `fx-fondu-${Date.now().toString(36)}-${++serie}`;
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("width", "0");
    svg.setAttribute("height", "0");
    svg.setAttribute("aria-hidden", "true");
    svg.style.position = "absolute";
    svg.innerHTML = `<filter id="${id}" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
<feTurbulence type="fractalNoise" numOctaves="2" seed="7" result="bruit"/>
<feColorMatrix in="bruit" type="matrix" result="masque"/>
<feComposite in="SourceGraphic" in2="masque" operator="in"/></filter>`;
    racine.appendChild(svg);
    const bruit = svg.querySelector("feTurbulence");
    const seuil = svg.querySelector("feColorMatrix");

    const pages = Array.from(racine.querySelectorAll("[data-fx-page]"));
    let ici = 0;
    let part = null;
    let frame = 0;
    pages[0]?.classList.add("fx-fondu-ici");

    const decouper = (p) => {
      const w = r.douceur;
      const t = BAS - w + p * (HAUT - BAS + w);
      seuil.setAttribute("values", `0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 ${(1 / w).toFixed(3)} 0 0 0 ${(-t / w).toFixed(3)}`);
    };
    const finir = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      if (!part) return;
      part.classList.remove("fx-fondu-part");
      part.style.removeProperty("filter");
      part = null;
    };
    const suivante = () => {
      if (pages.length < 2) return;
      finir();
      const sortante = pages[ici];
      ici = (ici + 1) % pages.length;
      sortante.classList.remove("fx-fondu-ici");
      pages[ici].classList.add("fx-fondu-ici");
      if (ctx.mouvementReduit()) return;
      part = sortante;
      part.classList.add("fx-fondu-part");
      decouper(0);
      part.style.filter = `url(#${id})`;
      let debut = 0;
      const image = (t) => {
        const t0 = performance.now();
        debut ||= t;
        const x = Math.min(1, (t - debut) / r.duree);
        if (x >= 1) return finir();
        decouper(x * x * (3 - 2 * x));
        frame = requestAnimationFrame(image);
        ctx.compter(performance.now() - t0);
      };
      frame = requestAnimationFrame(image);
    };
    racine.addEventListener("click", suivante);

    const appliquer = () => bruit.setAttribute("baseFrequency", (1 / r.grain).toFixed(5));
    appliquer();

    return {
      regler(n) {
        r = { ...r, ...n };
        appliquer();
      },
      rejouer: suivante,
      detruire() {
        finir();
        racine.removeEventListener("click", suivante);
        pages.forEach((p) => p.classList.remove("fx-fondu-ici"));
        racine.classList.remove("fx-fondu");
        svg.remove();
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
