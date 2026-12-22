/**
 * lisere-voyageur — au survol, un trait de lumière fait une seule fois le tour du bord,
 * avec une traîne qui s'estompe, puis disparaît.
 * SVG à vitesse constante le long du contour (un dégradé conique accélérerait sur les
 * grands côtés), animé par l'API Web Animations et terminé après un tour.
 */

const NS = "http://www.w3.org/2000/svg";
const CSS = `
.fx-lisere [data-fx-carte]{position:relative}
.fx-lisere .fx-lisere-svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible;pointer-events:none;opacity:0}
.fx-lisere .fx-lisere-svg rect{x:.75px;y:.75px;width:calc(100% - 1.5px);height:calc(100% - 1.5px);fill:none;stroke:var(--fx-lisere-couleur,var(--text-strong));stroke-width:var(--fx-lisere-epaisseur,1.5px);stroke-linecap:round}
[data-fx-reduit] .fx-lisere [data-fx-carte]:hover,[data-fx-reduit].fx-lisere [data-fx-carte]:hover{box-shadow:0 0 0 1px var(--border-strong,var(--text-muted))}
`;

export const effet = {
  id: "lisere-voyageur",
  version: 1,
  nom: "Liseré voyageur",
  famille: "lumière",
  resume: "Au survol, un trait de lumière fait une fois le tour du bord.",
  role: "Désigner l'élément survolé avec un geste élégant qui se termine de lui-même. Un seul tour : une lumière qui tourne sans fin lasse vite.",
  usages: ["Offre recommandée", "Carte d'une nouveauté", "Zone de dépôt de fichier au survol"],
  origine: "sHADEX",
  themes: ["sombre", "clair"],
  cibles: ["[data-fx-carte]"],
  parametres: [
    { cle: "duree", nom: "Durée du tour", type: "plage", min: 0.4, max: 1.6, pas: 0.05, defaut: 0.7, unite: "s" },
    { cle: "longueur", nom: "Longueur de la traîne", type: "plage", min: 8, max: 45, pas: 1, defaut: 22, unite: "%" },
    { cle: "epaisseur", nom: "Épaisseur", type: "plage", min: 1, max: 3, pas: 0.25, defaut: 1.5, unite: "px" },
    { cle: "intensite", nom: "Intensité", type: "plage", min: 0.2, max: 1, pas: 0.05, defaut: 0.7 },
  ],
  cout: {
    repos: "Aucun calcul.",
    actif: "Trois traits SVG animés pendant un tour, puis plus rien.",
    gpu: "Redessin du contour pendant moins d'une seconde. Faible.",
  },
  mouvementReduit: "Le bord s'éclaire simplement, sans parcours.",
  swift: {
    piste: "SwiftUI : RoundedRectangle(cornerRadius:).trim(from: p - 0.22, to: p).stroke(style: StrokeStyle(lineWidth: 1.5, lineCap: .round)), avec p animé de 0 à 1 dans .onHover (Animatable ; découper en deux arcs au passage de 0).",
    fichier: "swiftui.swift",
  },
  textes: {
    en: { nom: "Travelling edge light", resume: "On hover, a streak of light goes once around the border.", role: "Point out the hovered element with an elegant gesture that ends on its own. One lap only: a light that never stops soon gets tiring.", usages: ["Recommended plan", "Card announcing something new", "File drop zone on hover"], cout: { repos: "No computation.", actif: "Three SVG strokes animated for one lap, then nothing.", gpu: "The outline is repainted for under a second. Low." }, mouvementReduit: "The border simply lights up, with no travel.", parametres: { duree: "Lap duration", longueur: "Trail length", epaisseur: "Thickness", intensite: "Intensity" } },
    es: { nom: "Ribete viajero", resume: "Al pasar el cursor, un trazo de luz da una vuelta al borde.", role: "Señalar el elemento apuntado con un gesto elegante que termina solo. Una única vuelta: una luz sin fin cansa pronto.", usages: ["Oferta recomendada", "Tarjeta de una novedad", "Zona para soltar archivos"], cout: { repos: "Ningún cálculo.", actif: "Tres trazos SVG animados durante una vuelta y luego nada.", gpu: "El contorno se redibuja menos de un segundo. Bajo." }, mouvementReduit: "El borde simplemente se ilumina, sin recorrido.", parametres: { duree: "Duración de la vuelta", longueur: "Longitud de la estela", epaisseur: "Grosor", intensite: "Intensidad" } },
    it: { nom: "Filo di luce", resume: "Al passaggio del cursore, un tratto di luce fa un giro del bordo.", role: "Indicare l'elemento puntato con un gesto elegante che si conclude da sé. Un solo giro: una luce senza fine stanca presto.", usages: ["Offerta consigliata", "Scheda di una novità", "Area di rilascio file"], cout: { repos: "Nessun calcolo.", actif: "Tre tratti SVG animati per un giro, poi nulla.", gpu: "Il contorno viene ridisegnato per meno di un secondo. Basso." }, mouvementReduit: "Il bordo si illumina soltanto, senza percorso.", parametres: { duree: "Durata del giro", longueur: "Lunghezza della scia", epaisseur: "Spessore", intensite: "Intensità" } },
  },
  vue: {
    html: `<article class="vue-cadre" data-fx-carte><b></b><b></b></article>`,
    css: `.vg-lisere-voyageur .vue-cadre{width:66%;aspect-ratio:8/5;border-radius:14px;background:var(--surface);box-shadow:0 0 0 1px var(--border);display:flex;flex-direction:column;justify-content:center;align-items:center;gap:9px}
.vg-lisere-voyageur .vue-cadre b{height:8px;width:46%;border-radius:4px;background:var(--control-strong)}
.vg-lisere-voyageur .vue-cadre b:last-child{width:28%}
.vg-lisere-voyageur.grande .vue-cadre{width:min(62%,370px);border-radius:20px;gap:14px}
.vg-lisere-voyageur.grande .vue-cadre b{height:11px;border-radius:6px}`,
    force: { epaisseur: 2, intensite: 1, longueur: 30, duree: 0.7 },
  },

  monter(racine, reglages, ctx) {
    const liberer = injecter("fx-lisere-voyageur-css", CSS);
    racine.classList.add("fx-lisere");
    let r = { ...reglages };
    const tours = new Map(); // carte -> { svg, anims }

    const preparer = (carte) => {
      let t = tours.get(carte);
      if (t) return t;
      const svg = document.createElementNS(NS, "svg");
      svg.setAttribute("class", "fx-lisere-svg");
      svg.setAttribute("aria-hidden", "true");
      for (let i = 0; i < 3; i++) {
        const rect = document.createElementNS(NS, "rect");
        rect.setAttribute("pathLength", "100");
        svg.appendChild(rect);
      }
      carte.appendChild(svg);
      tours.set(carte, (t = { svg, anims: [] }));
      return t;
    };
    const arreter = (t) => { t.anims.forEach((a) => a.cancel()); t.anims = []; };
    const lancer = (carte) => {
      if (ctx.mouvementReduit()) return;
      const t0 = performance.now();
      const t = preparer(carte);
      arreter(t);
      const rayon = Math.max(0, parseFloat(getComputedStyle(carte).borderTopLeftRadius) - 0.75 || 0);
      const temps = { duration: r.duree * 1000, easing: "cubic-bezier(.45,.05,.35,1)", fill: "both" };
      /* trois traits superposés, de tête commune : la traîne s'estompe vers l'arrière */
      [...t.svg.children].forEach((rect, i) => {
        const l = r.longueur * [1, 0.55, 0.22][i];
        rect.setAttribute("rx", String(rayon));
        rect.style.strokeDasharray = `${l} ${100 - l}`;
        rect.style.strokeOpacity = [0.22, 0.4, 1][i];
        t.anims.push(rect.animate([{ strokeDashoffset: l }, { strokeDashoffset: l - 100 }], temps));
      });
      t.anims.push(t.svg.animate(
        [{ opacity: 0 }, { opacity: r.intensite, offset: 0.12 }, { opacity: r.intensite, offset: 0.78 }, { opacity: 0 }],
        { duration: r.duree * 1000, fill: "none" },
      ));
      ctx.compter(performance.now() - t0);
    };
    const onOver = (e) => {
      const carte = e.target instanceof Element ? e.target.closest("[data-fx-carte]") : null;
      if (!carte || !racine.contains(carte) || (e.relatedTarget && carte.contains(e.relatedTarget))) return;
      if (tours.get(carte)?.anims.some((a) => a.playState === "running")) return;
      lancer(carte);
    };
    racine.addEventListener("pointerover", onOver, { passive: true });

    const appliquer = () => racine.style.setProperty("--fx-lisere-epaisseur", `${r.epaisseur}px`);
    appliquer();

    return {
      regler(n) { r = { ...r, ...n }; appliquer(); },
      rejouer: () => racine.querySelectorAll("[data-fx-carte]").forEach(lancer),
      detruire() {
        racine.removeEventListener("pointerover", onOver);
        tours.forEach((t) => { arreter(t); t.svg.remove(); });
        tours.clear();
        racine.classList.remove("fx-lisere");
        racine.style.removeProperty("--fx-lisere-epaisseur");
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
