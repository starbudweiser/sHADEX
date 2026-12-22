/**
 * pastille-glissante : le fond de sélection glisse d'un onglet à l'autre en s'étirant un peu.
 * La pastille est mesurée sur l'onglet visé ; seul transform est animé (la largeur est posée d'un coup).
 * Contrat : dev/docs/CONTRAT_EFFET.md.
 */

const CSS = `
.fx-pastille [data-fx-onglet]{position:relative;z-index:1;cursor:pointer}
.fx-pastille [data-fx-pastille]{position:absolute;left:0;transform-origin:0 50%;z-index:0;pointer-events:none}
`;

export const effet = {
  id: "pastille-glissante",
  version: 1,
  nom: "Pastille glissante",
  famille: "retour",
  resume: "La sélection glisse d'un onglet à l'autre au lieu de sauter.",
  role: "Relier l'ancien choix au nouveau : on voit d'où l'on vient et dans quel sens on va.",
  usages: ["Onglets d'une vue", "Sélecteur à deux ou quatre positions", "Filtre de période"],
  origine: "sHADEX",
  themes: ["sombre", "clair"],
  cibles: ["[data-fx-onglet]", "[data-fx-pastille] (même parent que les onglets)", "[aria-selected=\"true\"] pour le départ"],
  parametres: [
    { cle: "duree", nom: "Durée", type: "plage", min: 150, max: 700, pas: 10, defaut: 340, unite: "ms" },
    { cle: "etirement", nom: "Étirement en route", type: "plage", min: 0, max: 0.4, pas: 0.01, defaut: 0.14 },
    { cle: "rebond", nom: "Rebond à l'arrivée", type: "plage", min: 0, max: 1, pas: 0.05, defaut: 0.2 },
  ],
  cout: {
    repos: "Aucun calcul.",
    actif: "Deux mesures au clic, puis une animation de transform.",
    gpu: "Composition d'un calque pendant le glissement. Très faible.",
  },
  mouvementReduit: "La pastille change de place d'un coup.",
  swift: {
    piste: "SwiftUI : @Namespace, un Capsule() en .background du seul onglet choisi avec .matchedGeometryEffect(id: \"pastille\", in: ns), et withAnimation(.spring(duration: 0.34, bounce: 0.15)) au changement.",
    fichier: "swiftui.swift",
  },
  textes: {
    en: {
      nom: "Sliding pill",
      resume: "The selection slides from one tab to the next instead of jumping.",
      role: "Link the old choice to the new one: you see where you come from and which way you go.",
      usages: ["Tabs of a view", "Two to four position switch", "Period filter"],
      cout: { repos: "No computation.", actif: "Two measurements on click, then one transform animation.", gpu: "One layer composited during the slide. Very low." },
      mouvementReduit: "The pill changes place at once.",
      parametres: { duree: "Duration", etirement: "Stretch on the way", rebond: "Bounce on arrival" },
    },
    es: {
      nom: "Píldora deslizante",
      resume: "La selección se desliza de una pestaña a otra en vez de saltar.",
      role: "Unir la elección anterior con la nueva: se ve de dónde se viene y hacia dónde se va.",
      usages: ["Pestañas de una vista", "Selector de dos a cuatro posiciones", "Filtro de periodo"],
      cout: { repos: "Ningún cálculo.", actif: "Dos medidas al hacer clic y luego una animación de transform.", gpu: "Composición de una capa durante el deslizamiento. Muy baja." },
      mouvementReduit: "La píldora cambia de sitio de golpe.",
      parametres: { duree: "Duración", etirement: "Estiramiento en el trayecto", rebond: "Rebote al llegar" },
    },
    it: {
      nom: "Pastiglia scorrevole",
      resume: "La selezione scorre da una scheda all'altra invece di saltare.",
      role: "Collegare la vecchia scelta alla nuova: si vede da dove si viene e in che direzione si va.",
      usages: ["Schede di una vista", "Selettore da due a quattro posizioni", "Filtro di periodo"],
      cout: { repos: "Nessun calcolo.", actif: "Due misure al clic, poi un'animazione di transform.", gpu: "Composizione di un livello durante lo scorrimento. Molto bassa." },
      mouvementReduit: "La pastiglia cambia posto di colpo.",
      parametres: { duree: "Durata", etirement: "Allungamento in corsa", rebond: "Rimbalzo all'arrivo" },
    },
  },
  vue: {
    html: `<div class="pg-rail"><span class="pg-pastille" data-fx-pastille></span>${[0, 1, 2].map((i) => `<button type="button" class="pg-onglet" data-fx-onglet aria-selected="${i === 0}"><i></i></button>`).join("")}</div>`,
    css: `
.vg-pastille-glissante .pg-rail{position:relative;display:flex;width:80%;padding:5px;border-radius:999px;background:var(--control)}
.vg-pastille-glissante .pg-onglet{flex:1;height:36px;display:flex;align-items:center;justify-content:center;padding:0;border:0;border-radius:999px;background:transparent}
.vg-pastille-glissante .pg-onglet i{display:block;width:44%;height:7px;border-radius:4px;background:var(--text-muted);transition:opacity .25s;opacity:.65}
.vg-pastille-glissante .pg-onglet[aria-selected="true"] i{background:var(--text-strong);opacity:1}
.vg-pastille-glissante .pg-pastille{top:5px;bottom:5px;border-radius:999px;background:var(--surface-raised);box-shadow:0 0 0 1px var(--border-strong),0 3px 10px rgba(0,0,0,.18)}
.vg-pastille-glissante.grande .pg-rail{width:min(80%,460px);padding:8px}
.vg-pastille-glissante.grande .pg-onglet{height:60px}
.vg-pastille-glissante.grande .pg-onglet i{height:11px;border-radius:6px}
.vg-pastille-glissante.grande .pg-pastille{top:8px;bottom:8px}`,
    force: { duree: 520, etirement: 0.24, rebond: 0.4 },
  },

  monter(racine, reglages, ctx) {
    const liberer = injecter("fx-pastille-glissante-css", CSS);
    racine.classList.add("fx-pastille");
    let r = { ...reglages };
    const pastille = racine.querySelector("[data-fx-pastille]");
    const onglets = () => Array.from(racine.querySelectorAll("[data-fx-onglet]"));
    let choisi = onglets().find((o) => o.getAttribute("aria-selected") === "true") ?? onglets()[0];
    let anim = null;
    let sens = 1;

    const place = (x, l, base) => `translateX(${x}px) scaleX(${l / base})`;
    const poser = () => {
      if (!pastille || !choisi) return;
      pastille.style.width = `${choisi.offsetWidth}px`;
      pastille.style.transform = `translateX(${choisi.offsetLeft}px)`;
    };
    const choisir = (cible) => {
      if (!pastille || !cible || cible === choisi) return;
      /* départ lu sur l'écran : un clic en cours de glissement repart de là où l'on est */
      const p = pastille.getBoundingClientRect();
      const b = pastille.parentElement.getBoundingClientRect();
      const echelle = b.width / pastille.parentElement.offsetWidth || 1;
      const x0 = (p.left - b.left) / echelle - pastille.parentElement.clientLeft;
      const l0 = p.width / echelle;
      choisi?.setAttribute("aria-selected", "false");
      choisi = cible;
      choisi.setAttribute("aria-selected", "true");
      anim?.cancel();
      poser();
      if (ctx.mouvementReduit()) return;
      const x1 = cible.offsetLeft;
      const l1 = cible.offsetWidth;
      const lm = ((l0 + l1) / 2) * (1 + r.etirement);
      const xm = (x0 + l0 / 2 + x1 + l1 / 2) / 2 - lm / 2;
      const depasse = Math.sign(x1 - x0) * r.rebond * 7;
      anim = pastille.animate(
        [
          { transform: place(x0, l0, l1), easing: "cubic-bezier(.4,0,.7,.6)" },
          { transform: place(xm, lm, l1), offset: 0.42, easing: "cubic-bezier(.25,.6,.35,1)" },
          { transform: place(x1 + depasse, l1, l1), offset: 0.8, easing: "ease-in-out" },
          { transform: place(x1, l1, l1) },
        ],
        { duration: r.duree },
      );
    };
    const onClick = (e) => {
      const o = e.target instanceof Element ? e.target.closest("[data-fx-onglet]") : null;
      if (o && racine.contains(o)) choisir(o);
    };
    racine.addEventListener("click", onClick);
    /* la largeur des onglets change avec la fenêtre */
    const veille = new ResizeObserver(() => {
      anim?.cancel();
      poser();
    });
    veille.observe(racine);
    poser();

    return {
      regler(n) {
        r = { ...r, ...n };
      },
      rejouer() {
        const l = onglets();
        const i = l.indexOf(choisi);
        if (i + sens < 0 || i + sens >= l.length) sens = -sens;
        choisir(l[i + sens]);
      },
      detruire() {
        veille.disconnect();
        anim?.cancel();
        racine.removeEventListener("click", onClick);
        pastille?.style.removeProperty("width");
        pastille?.style.removeProperty("transform");
        racine.classList.remove("fx-pastille");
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
