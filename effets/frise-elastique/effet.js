/**
 * frise-elastique : trois semaines dans une largeur fixe. Sous le curseur, trois jours s'ouvrent en heures ;
 * les autres se resserrent sans disparaître. La position vient d'une densité continue (temps → largeur) dont
 * l'intégrale est constante : la frise ne déborde jamais, et l'instant visé reste exactement sous le curseur.
 */

const CSS = `
.fx-frise [data-fx-frise]{touch-action:pan-y;overflow:visible;cursor:ew-resize}
.fx-frise [data-fx-frise]:focus{outline:none}
.fx-frise [data-fx-frise]:focus-visible .fx-fri-focus{opacity:1}
.fx-frise .fx-fri-focus{fill:none;stroke:var(--action);stroke-width:2;vector-effect:non-scaling-stroke;opacity:0}
.fx-frise .fx-fri-jour{fill:var(--text)}
.fx-frise .fx-fri-trait{stroke:var(--text-muted);stroke-width:1;vector-effect:non-scaling-stroke}
.fx-frise text{text-anchor:middle;font-variant-numeric:tabular-nums;fill:var(--text-muted);pointer-events:none}
.fx-frise .fx-fri-num{font-weight:600}
.fx-frise .fx-fri-num.fx-fri-auj{fill:var(--action);font-weight:700}
[data-theme="light"] .fx-frise .fx-fri-num.fx-fri-auj{fill:var(--action-pressed)}
.fx-frise .fx-fri-ici{stroke:var(--action);stroke-width:1.5;vector-effect:non-scaling-stroke;stroke-linecap:round}
.fx-frise .fx-fri-tete{fill:var(--action)}
[data-theme="light"] .fx-frise .fx-fri-ici{stroke:var(--action-pressed)}[data-theme="light"] .fx-frise .fx-fri-tete{fill:var(--action-pressed)}
`;
const NS = "http://www.w3.org/2000/svg";
const borner = (a, m = 0, M = 1) => Math.max(m, Math.min(M, a));
const doux = (t) => t * t * (3 - 2 * t);
const passe = (a, b, x) => doux(borner((x - a) / (b - a)));

/** intégrale d'un plateau adouci de demi-largeur w, centré en 0 (différence de deux sigmoïdes) */
const DOUCEUR = 0.2;
const lnexp = (x) => (x > 30 ? x : Math.log(1 + Math.exp(x)));
const plateau = (s, w) => DOUCEUR * (lnexp((s + w) / DOUCEUR) - lnexp((s - w) / DOUCEUR));

export const effet = {
  id: "frise-elastique",
  version: 1,
  nom: "Frise élastique",
  famille: "données",
  resume: "La frise s'écarte sous le curseur : les jours s'ouvrent en heures, le reste se resserre.",
  role: "Lire le détail d'une journée sans perdre la vue d'ensemble, et sans zoom ni défilement.",
  usages: ["Planning", "Journal d'événements", "Montage vidéo"],
  origine: "sHADEX",
  themes: ["sombre", "clair"],
  cibles: ["[data-fx-frise] (data-jours, data-aujourdhui, data-evenements)"],
  icone: '<path d="M3 5v14M6.5 5v14M17.5 5v14M21 5v14"/><path d="M10.2 9.5h3.6M10.2 14.5h1.6"/>',
  parametres: [
    { cle: "ouverture", nom: "Agrandissement", type: "plage", min: 2, max: 8, pas: 0.25, defaut: 6, unite: "×" },
    { cle: "jours", nom: "Jours ouverts", type: "plage", min: 1, max: 5, pas: 0.5, defaut: 3 },
    { cle: "ressort", nom: "Souplesse", type: "plage", min: 0.35, max: 1, pas: 0.05, defaut: 0.62 },
  ],
  cout: { repos: "Aucun calcul.", actif: "La position des jours et des événements recalculée à chaque image, jusqu'à l'arrêt du ressort.", gpu: "Très faible : un petit SVG." },
  mouvementReduit: "La frise s'ouvre directement à l'endroit visé, sans ressort.",
  swift: { piste: "SwiftUI : un Canvas (ou Swift Charts avec une échelle maison) dont la fonction temps vers x intègre une densité 1 + k × plateau(t - centre). Le centre est un Animatable suivi par .interactiveSpring(response: 0.3, dampingFraction: 0.62) depuis .onContinuousHover ; .digitalCrownRotation ou les flèches pour avancer d'un jour.", fichier: "swiftui.swift" },
  textes: {
    en: { nom: "Elastic timeline", resume: "The timeline spreads under the cursor: days open into hours, the rest tightens.", role: "Read the detail of one day without losing the big picture, with no zoom and no scrolling.", usages: ["Schedule", "Event log", "Video editing"], cout: { repos: "No work.", actif: "Positions of days and events recomputed each frame until the spring settles.", gpu: "Very low: one small SVG." }, mouvementReduit: "The timeline opens straight at the targeted spot, with no spring.", parametres: { ouverture: "Magnification", jours: "Open days", ressort: "Springiness" } },
    es: { nom: "Cronología elástica", resume: "La cronología se abre bajo el cursor: los días se abren en horas y el resto se aprieta.", role: "Leer el detalle de un día sin perder la visión de conjunto, sin zoom ni desplazamiento.", usages: ["Planificación", "Registro de eventos", "Montaje de vídeo"], cout: { repos: "Sin cálculo.", actif: "La posición de los días y los eventos se recalcula en cada fotograma hasta que el resorte se detiene.", gpu: "Muy bajo: un pequeño SVG." }, mouvementReduit: "La cronología se abre directamente en el punto señalado, sin resorte.", parametres: { ouverture: "Ampliación", jours: "Días abiertos", ressort: "Elasticidad" } },
    it: { nom: "Cronologia elastica", resume: "La cronologia si allarga sotto il cursore: i giorni si aprono in ore, il resto si stringe.", role: "Leggere il dettaglio di una giornata senza perdere la visione d'insieme, senza zoom né scorrimento.", usages: ["Pianificazione", "Registro eventi", "Montaggio video"], cout: { repos: "Nessun calcolo.", actif: "La posizione di giorni ed eventi viene ricalcolata a ogni fotogramma finché la molla si ferma.", gpu: "Molto basso: un piccolo SVG." }, mouvementReduit: "La cronologia si apre direttamente nel punto indicato, senza molla.", parametres: { ouverture: "Ingrandimento", jours: "Giorni aperti", ressort: "Elasticità" } },
  },
  vue: {
    // événements : début (en jours), durée, rangée, teinte
    html: `<div class="fe-carte"><svg class="fe-frise" viewBox="0 0 206 96" data-fx-frise data-jours="21" data-aujourdhui="11.625" data-evenements="0.4 1.9 0 a,2.4 0.35 1 b,3.2 0.5 0 c,3.7 1.6 2 b,4.9 0.4 1 a,6.35 0.45 0 b,6.7 2.1 1 c,8.4 0.4 2 a,9.38 0.42 0 a,10.3 0.32 1 b,10.72 1.1 0 c,11.25 0.4 2 a,11.76 0.34 1 b,12.36 0.5 0 b,12.6 1.3 2 c,14.4 0.4 1 a,15.3 2.2 0 a,16.5 0.4 2 b,17.4 0.5 1 c,18.4 0.4 0 b,18.9 1.6 2 a" tabindex="0" role="slider" aria-label="Jour affiché"></svg></div>`,
    css: `.vg-frise-elastique:not(.grande) .fe-carte{pointer-events:none}
.vg-frise-elastique{--fe-a:#c8975a;--fe-b:#8f9d7d;--fe-c:#a2798a}
[data-theme="light"] .vg-frise-elastique{--fe-a:#be8640;--fe-b:#7b8a65;--fe-c:#91697c}
.vg-frise-elastique .fe-carte{padding:12px 11px 10px;border-radius:16px;background:var(--surface);box-shadow:0 0 0 1px var(--border)}
.vg-frise-elastique .fe-frise{display:block;width:206px;height:96px}
.vg-frise-elastique .fx-fri-num{font-size:9px}.vg-frise-elastique .fx-fri-heure{display:none}
.vg-frise-elastique.grande .fe-carte{padding:26px 24px 22px;border-radius:26px}
.vg-frise-elastique.grande .fe-frise{width:444px;height:207px}
.vg-frise-elastique.grande .fx-fri-num{font-size:7.4px}.vg-frise-elastique.grande .fx-fri-heure{display:block;font-size:4.8px}`,
  },

  monter(racine, reglages, ctx) {
    const liberer = injecter("fx-frise-css", CSS);
    racine.classList.add("fx-frise");
    let r = { ...reglages };
    const svg = racine.querySelector("[data-fx-frise]");
    const [, , L, H] = svg.getAttribute("viewBox").split(" ").map(Number);
    const N = Number(svg.dataset.jours), AUJ = Number(svg.dataset.aujourdhui);
    const evenements = svg.dataset.evenements.split(",").map((t) => { const [d, l, rang, c] = t.trim().split(" "); return { d: +d, l: +l, rang: +rang, c }; });
    // hauteurs : rangées d'événements, graduations, dates
    const BAS = H - 14, RANG = 15, PILULE = 9.5, HAUTR = 13;

    const cree = (nom, classe, parent = svg) => { const e = document.createElementNS(NS, nom); if (classe) e.setAttribute("class", classe); parent.appendChild(e); return e; };
    const regler = (e, a) => { for (const k in a) e.setAttribute(k, typeof a[k] === "number" ? a[k].toFixed(2) : a[k]); };
    const jours = Array.from({ length: N }, (_, i) => {
      const fond = cree("rect", "fx-fri-jour");
      const heures = [6, 12, 18].map((h) => ({ h, trait: cree("line", "fx-fri-trait"), texte: cree("text", "fx-fri-heure") }));
      heures.forEach((q) => (q.texte.textContent = q.h));
      const num = cree("text", `fx-fri-num${i === Math.floor(AUJ) ? " fx-fri-auj" : ""}`);
      num.textContent = i + 1;
      return { fond, heures, num, lundi: i % 7 === 0, auj: i === Math.floor(AUJ) };
    });
    const pilules = evenements.map((v) => { const e = cree("rect"); e.style.fill = `var(--fe-${v.c}, var(--text-muted))`; return { ...v, e }; });
    const ici = cree("line", "fx-fri-ici"), tete = cree("circle", "fx-fri-tete"), cadre = cree("rect", "fx-fri-focus");
    regler(cadre, { x: -5, y: -5, width: L + 10, height: H + 8, rx: 6 });

    let centre = AUJ, vc = 0, but = AUJ, repos = AUJ; // en jours
    let image = 0, avant = 0, film = null;

    /** abscisse d'un instant quand la frise est ouverte en c */
    const echelle = (c) => {
      const k = r.ouverture - 1, w = r.jours / 2;
      const brut = (t) => t + k * plateau(t - c, w);
      const a = brut(0), b = brut(N);
      return (t) => ((brut(t) - a) / (b - a)) * L;
    };
    /** centre à viser pour que l'instant agrandi se trouve exactement sous l'abscisse x */
    const inverser = (x) => {
      let a = 0, b = N;
      for (let i = 0; i < 22; i++) { const m = (a + b) / 2; if (echelle(m)(m) < x) a = m; else b = m; }
      return (a + b) / 2;
    };

    const dessiner = () => {
      const X = echelle(centre);
      const bords = Array.from({ length: N + 1 }, (_, i) => X(i));
      // dates : aujourd'hui d'abord, puis les jours les plus ouverts, puis le début des semaines, jamais l'une contre l'autre
      const milieux = jours.map((_, i) => borner((bords[i] + bords[i + 1]) / 2, 4, L - 4)), places = [];
      const poids = (i) => (jours[i].auj ? 99 : bords[i + 1] - bords[i] + (jours[i].lundi ? 4 : 0));
      for (const i of jours.map((_, i) => i).sort((p, q) => poids(q) - poids(p))) {
        const j = jours[i], base = j.auj || j.lundi ? 1 : passe(12, 15.5, bords[i + 1] - bords[i]);
        const ecart = Math.min(99, ...places.map((x) => Math.abs(x - milieux[i])));
        const o = base * passe(10.5, 13.5, ecart);
        if (o > 0.25) places.push(milieux[i]);
        regler(j.num, { x: milieux[i], y: H - 2 });
        j.num.style.opacity = o.toFixed(3);
      }
      jours.forEach((j, i) => {
        const x = bords[i], l = bords[i + 1] - x, large = passe(13, 24, l);
        regler(j.fond, { x: x + 0.5, y: 0, width: Math.max(0, l - 1), height: BAS, rx: Math.min(3, l * 0.3) });
        j.fond.style.opacity = (0.035 + 0.045 * large).toFixed(3);
        for (const q of j.heures) {
          const xh = X(i + q.h / 24);
          regler(q.trait, { x1: xh, x2: xh, y1: BAS - (q.h === 12 ? 6.5 : 4), y2: BAS - 1 });
          q.trait.style.opacity = (0.6 * large).toFixed(3);
          regler(q.texte, { x: xh, y: BAS - 9 });
          q.texte.style.opacity = (0.75 * (q.h === 12 ? passe(22, 28, l) : passe(28, 33, l))).toFixed(3);
        }
      });
      for (const p of pilules) {
        const a = X(p.d), l = Math.max(4.2, X(p.d + p.l) - a), h = PILULE * (0.62 + 0.38 * passe(4, 16, l));
        const x = borner(a, 0.5, L - l - 0.5);
        regler(p.e, { x, y: HAUTR + p.rang * RANG + (PILULE - h) / 2, width: l, height: h, rx: Math.min(h, l) / 2 });
      }
      const x = X(AUJ);
      regler(ici, { x1: x, x2: x, y1: 5, y2: BAS });
      regler(tete, { cx: x, cy: 4, r: 2.1 });
      svg.setAttribute("aria-valuenow", String(Math.floor(borner(centre, 0, N - 0.01)) + 1));
    };

    /* démonstration : le regard parcourt la frise, puis revient à aujourd'hui */
    const TRAJET = [[0, null], [0.55, 2.6], [0.75, 2.6], [1.6, 17.2], [1.8, 17.2], [2.35, AUJ]];
    const pas = (t) => {
      const debut = performance.now();
      let reste = avant ? Math.min(0.05, (t - avant) / 1000) : 1 / 60;
      avant = t;
      if (film) {
        const x = (t - (film.t0 ??= t)) / 1000, i = TRAJET.findIndex((e) => e[0] > x);
        if (i < 0) { film = null; but = repos = AUJ; }
        else {
          const [a, b] = [TRAJET[i - 1], TRAJET[i]], de = a[1] ?? film.de;
          but = de + (b[1] - de) * doux((x - a[0]) / (b[0] - a[0]));
        }
      }
      while (reste > 1e-5) {
        const dt = Math.min(1 / 240, reste), w0 = film ? 26 : 19;
        reste -= dt;
        vc += (w0 * w0 * (but - centre) - 2 * r.ressort * w0 * vc) * dt;
        centre += vc * dt;
      }
      const fini = !film && Math.abs(but - centre) < 0.002 && Math.abs(vc) < 0.02;
      if (fini) { centre = but; vc = 0; }
      dessiner();
      ctx.compter(performance.now() - debut);
      image = fini ? 0 : requestAnimationFrame(pas);
    };
    const aller = (c) => {
      film = null;
      but = borner(c, 0, N);
      if (ctx.mouvementReduit()) { centre = but; vc = 0; return dessiner(); }
      if (!image) { avant = 0; image = requestAnimationFrame(pas); }
    };

    const ecoute = new AbortController();
    const o = { signal: ecoute.signal };
    const lire = (e) => { const b = svg.getBoundingClientRect(); return inverser(borner((e.clientX - b.left) / b.width) * L); };
    svg.addEventListener("pointermove", (e) => aller(lire(e)), o);
    svg.addEventListener("click", (e) => { repos = lire(e); aller(repos); }, o); // un clic garde ce jour ouvert
    svg.addEventListener("pointerleave", () => aller(repos), o);
    svg.addEventListener("keydown", (e) => {
      const d = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, PageDown: -7, PageUp: 7 }[e.key];
      const v = e.key === "Home" ? 0.5 : e.key === "End" ? N - 0.5 : e.key === "Escape" ? AUJ : d ? borner(Math.floor(but) + d + 0.5, 0.5, N - 0.5) : null;
      if (v === null) return;
      e.preventDefault();
      repos = v;
      aller(v);
    }, o);
    svg.setAttribute("aria-valuemin", "1");
    svg.setAttribute("aria-valuemax", String(N));
    dessiner();

    return {
      regler(p) { r = { ...r, ...p }; if (!image) dessiner(); },
      rejouer() {
        if (ctx.mouvementReduit()) { repos = AUJ; return aller(AUJ); }
        film = { de: centre };
        if (!image) { avant = 0; image = requestAnimationFrame(pas); }
      },
      detruire() {
        ecoute.abort();
        cancelAnimationFrame(image);
        svg.replaceChildren();
        for (const a of ["aria-valuemin", "aria-valuemax", "aria-valuenow"]) svg.removeAttribute(a);
        racine.classList.remove("fx-frise");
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
