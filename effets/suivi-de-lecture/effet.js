/**
 * suivi-de-lecture : la ligne lue se met en avant, un repère de progression suit le défilement.
 * Le point de lecture descend avec la progression, la première et la dernière ligne sont donc atteintes.
 * Contrat : dev/docs/CONTRAT_EFFET.md.
 */

const CSS = `
.fx-suivi-cadre{position:relative}
.fx-suivi [data-fx-defile]{position:relative}
.fx-suivi [data-fx-ligne]{position:relative;isolation:isolate;opacity:var(--fx-suivi-reste,.45);transition:opacity var(--fx-suivi-duree,240ms) ease}
.fx-suivi [data-fx-ligne]::before{content:"";position:absolute;inset:0;z-index:-1;border-radius:6px;background:var(--control);opacity:0;transition:opacity var(--fx-suivi-duree,240ms) ease}
.fx-suivi [data-fx-ligne].fx-suivi-lue{opacity:1}
.fx-suivi [data-fx-ligne].fx-suivi-lue::before{opacity:1}
.fx-suivi-rail{position:absolute;width:var(--fx-suivi-epaisseur,3px);border-radius:9px;overflow:hidden;background:var(--control);pointer-events:none}
.fx-suivi-rail i{display:block;width:100%;height:100%;background:var(--accent-fill);transform-origin:50% 0;transform:scaleY(0)}
[data-fx-reduit] .fx-suivi [data-fx-ligne],[data-fx-reduit] .fx-suivi [data-fx-ligne]::before,.fx-suivi[data-fx-reduit] [data-fx-ligne],.fx-suivi[data-fx-reduit] [data-fx-ligne]::before{transition:none}
`;

const LARGEURS = [92, 78, 86, 64, 94, 80, 70, 90, 58, 84, 96, 74, 88, 52];

export const effet = {
  id: "suivi-de-lecture",
  version: 1,
  nom: "Suivi de lecture",
  famille: "retour",
  resume: "La ligne lue se met en avant et un repère de progression suit le défilement.",
  role: "Garder sa place dans un long texte et savoir ce qu'il reste à lire.",
  usages: ["Article ou documentation", "Journal d'événements", "Conditions ou notes de version"],
  origine: "sHADEX",
  themes: ["sombre", "clair"],
  cibles: ["[data-fx-defile] (zone qui défile, dans un parent)", "[data-fx-ligne]"],
  icone: `<path d="M4 6h10M4 18h10"/><rect x="3" y="10" width="12" height="4" rx="1"/><path d="M20 4v16"/>`,
  parametres: [
    { cle: "attenuation", nom: "Retrait des autres lignes", type: "plage", min: 0, max: 0.7, pas: 0.05, defaut: 0.5 },
    { cle: "epaisseur", nom: "Épaisseur du repère", type: "plage", min: 2, max: 6, pas: 1, defaut: 3, unite: "px" },
    { cle: "duree", nom: "Durée", type: "plage", min: 150, max: 700, pas: 10, defaut: 240, unite: "ms" },
  ],
  cout: {
    repos: "Aucun calcul.",
    actif: "Une mesure des lignes par image pendant le défilement.",
    gpu: "Un transform pour le repère et des opacités. Très faible.",
  },
  mouvementReduit: "La ligne lue change d'un coup et le rejeu ne défile pas en douceur.",
  swift: {
    piste: "SwiftUI : ScrollView avec .scrollPosition(id:anchor:) pour connaître la ligne lue, .onScrollGeometryChange pour la progression, puis un Capsule() en .overlay(alignment: .trailing) mis à l'échelle en hauteur.",
    fichier: "swiftui.swift",
  },
  textes: {
    en: {
      nom: "Reading tracker",
      resume: "The line being read stands out and a progress marker follows the scroll.",
      role: "Keep your place in a long text and see how much is left.",
      usages: ["Article or documentation", "Event log", "Terms or release notes"],
      cout: { repos: "No computation.", actif: "One line measurement per frame while scrolling.", gpu: "One transform for the marker and a few opacities. Very low." },
      mouvementReduit: "The read line changes at once and replay does not scroll smoothly.",
      parametres: { attenuation: "Fade of other lines", epaisseur: "Marker thickness", duree: "Duration" },
    },
    es: {
      nom: "Seguimiento de lectura",
      resume: "La línea leída destaca y un indicador de avance sigue el desplazamiento.",
      role: "No perder el sitio en un texto largo y saber cuánto queda.",
      usages: ["Artículo o documentación", "Registro de eventos", "Condiciones o notas de versión"],
      cout: { repos: "Ningún cálculo.", actif: "Una medida de las líneas por fotograma al desplazar.", gpu: "Un transform para el indicador y unas opacidades. Muy baja." },
      mouvementReduit: "La línea leída cambia de golpe y la repetición no se desplaza con suavidad.",
      parametres: { attenuation: "Atenuación de las demás líneas", epaisseur: "Grosor del indicador", duree: "Duración" },
    },
    it: {
      nom: "Segnalibro di lettura",
      resume: "La riga letta risalta e un indicatore di avanzamento segue lo scorrimento.",
      role: "Non perdere il segno in un testo lungo e sapere quanto resta.",
      usages: ["Articolo o documentazione", "Registro eventi", "Condizioni o note di versione"],
      cout: { repos: "Nessun calcolo.", actif: "Una misura delle righe per fotogramma durante lo scorrimento.", gpu: "Un transform per l'indicatore e qualche opacità. Molto bassa." },
      mouvementReduit: "La riga letta cambia di colpo e la ripetizione non scorre in modo fluido.",
      parametres: { attenuation: "Attenuazione delle altre righe", epaisseur: "Spessore dell'indicatore", duree: "Durata" },
    },
  },
  vue: {
    html: `<div class="sl-carte"><div class="sl-texte" data-fx-defile tabindex="0">${LARGEURS.map((l) => `<p data-fx-ligne><i style="width:${l}%"></i></p>`).join("")}</div></div>`,
    css: `
.vg-suivi-de-lecture .sl-carte{width:80%;padding:8px 14px 8px 8px;border-radius:12px;background:var(--surface);box-shadow:0 0 0 1px var(--border)}
.vg-suivi-de-lecture .sl-texte{height:138px;overflow-y:auto;scrollbar-width:none;padding-right:6px}
.vg-suivi-de-lecture .sl-texte p{margin:0;padding:8px}
.vg-suivi-de-lecture .sl-texte i{display:block;height:6px;border-radius:3px;background:var(--text-strong)}
.vg-suivi-de-lecture.grande .sl-carte{width:min(80%,460px);padding:14px 24px 14px 14px}
.vg-suivi-de-lecture.grande .sl-texte{height:300px}
.vg-suivi-de-lecture.grande .sl-texte p{padding:14px}
.vg-suivi-de-lecture.grande .sl-texte i{height:10px;border-radius:5px}`,
    repos: (racine) => {
      const z = racine.querySelector("[data-fx-defile]");
      requestAnimationFrame(() => { z.scrollTop = (z.scrollHeight - z.clientHeight) * 0.4; });
    },
    force: { attenuation: 0.65, epaisseur: 4 },
  },

  monter(racine, reglages, ctx) {
    const liberer = injecter("fx-suivi-de-lecture-css", CSS);
    racine.classList.add("fx-suivi");
    let r = { ...reglages };
    const zone = racine.querySelector("[data-fx-defile]");
    const cadre = zone?.parentElement;
    const rail = document.createElement("div");
    rail.className = "fx-suivi-rail";
    rail.setAttribute("aria-hidden", "true");
    const plein = document.createElement("i");
    rail.appendChild(plein);
    cadre?.classList.add("fx-suivi-cadre");
    cadre?.appendChild(rail);
    let image = 0;

    const mesurer = () => {
      image = 0;
      if (!zone) return;
      const course = zone.scrollHeight - zone.clientHeight;
      const p = course > 0 ? Math.min(1, Math.max(0, zone.scrollTop / course)) : 0;
      const point = zone.scrollTop + zone.clientHeight * p;
      const lignes = Array.from(zone.querySelectorAll("[data-fx-ligne]"));
      const lue = lignes.find((l) => l.offsetTop + l.offsetHeight > point) ?? lignes[lignes.length - 1];
      lignes.forEach((l) => l.classList.toggle("fx-suivi-lue", l === lue));
      plein.style.transform = `scaleY(${p})`;
      rail.style.top = `${zone.offsetTop}px`;
      rail.style.height = `${zone.offsetHeight}px`;
      rail.style.left = `${zone.offsetLeft + zone.offsetWidth + 4}px`;
    };
    const demander = () => {
      if (!image) image = requestAnimationFrame(mesurer);
    };
    zone?.addEventListener("scroll", demander, { passive: true });
    const veille = new ResizeObserver(demander);
    if (zone) veille.observe(zone);
    const appliquer = () => {
      racine.style.setProperty("--fx-suivi-reste", String(1 - r.attenuation));
      racine.style.setProperty("--fx-suivi-epaisseur", `${r.epaisseur}px`);
      racine.style.setProperty("--fx-suivi-duree", `${r.duree}ms`);
    };
    appliquer();
    mesurer();
    return {
      regler(n) {
        r = { ...r, ...n };
        appliquer();
        demander();
      },
      rejouer() {
        if (!zone) return;
        const course = zone.scrollHeight - zone.clientHeight;
        const suite = zone.scrollTop >= course - 2 ? 0 : Math.min(course, zone.scrollTop + course * 0.3);
        zone.scrollTo({ top: suite, behavior: ctx.mouvementReduit() ? "auto" : "smooth" });
      },
      detruire() {
        cancelAnimationFrame(image);
        veille.disconnect();
        zone?.removeEventListener("scroll", demander);
        rail.remove();
        cadre?.classList.remove("fx-suivi-cadre");
        racine.classList.remove("fx-suivi");
        zone?.querySelectorAll("[data-fx-ligne]").forEach((l) => l.classList.remove("fx-suivi-lue"));
        for (const k of ["--fx-suivi-reste", "--fx-suivi-epaisseur", "--fx-suivi-duree"]) racine.style.removeProperty(k);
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
