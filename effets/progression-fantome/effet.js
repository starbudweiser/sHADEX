/**
 * progression-fantome : la barre court contre elle-même. Le fantôme rejoue, seconde par seconde, la
 * même tâche telle qu'elle s'est déroulée la dernière fois ; l'écart entre les deux fronts est coté en
 * secondes (négatif : moins de temps que la dernière fois). Rien n'est estimé, tout est mesuré.
 * Pour de vrai : envoyer « fx-avancer » avec { valeur: 0 à 1 } ; au bout, la course devient le fantôme.
 */

const CSS = `
.fx-fantome{--fx-fantome-ton:var(--fx-fantome-couleur)}
[data-theme="light"] .fx-fantome{--fx-fantome-ton:color-mix(in srgb,var(--fx-fantome-couleur) 74%,#d06000)}
.fx-fantome [data-fx-barre]{position:relative;cursor:pointer;outline:none;--fx-fantome-arrondi:calc(var(--fx-fantome-h,40px) * .3)}
.fx-fantome [data-fx-barre]:focus-visible [data-n="piste"]{outline:2px solid var(--text-strong);outline-offset:4px}
.fx-fantome [data-n]{position:absolute;pointer-events:none}
.fx-fantome [data-n="piste"]{left:0;right:0;bottom:0;height:var(--fx-fantome-h);border-radius:var(--fx-fantome-arrondi);overflow:hidden;background:var(--control)}
.fx-fantome :is([data-n="pale"],[data-n="plein"],[data-n="bord"],[data-n="fonce"]){inset:0;border-radius:var(--fx-fantome-arrondi);transform:translateX(-100%)}
.fx-fantome [data-n="pale"]{background:color-mix(in srgb,var(--text-strong) 13%,transparent)}
.fx-fantome [data-n="plein"]{overflow:hidden;background:linear-gradient(rgb(255 255 255/.09),transparent 50%,rgb(90 40 0/.08)) var(--fx-fantome-ton)}
.fx-fantome [data-n="fonce"]{background:rgb(110 34 0/.3)}
.fx-fantome [data-n="bord"]{box-sizing:border-box;border:calc(var(--fx-fantome-h) * .03 + .7px) solid var(--text-strong);-webkit-mask-image:linear-gradient(to left,#000 calc(var(--fx-fantome-arrondi) * .7),transparent var(--fx-fantome-arrondi));mask-image:linear-gradient(to left,#000 calc(var(--fx-fantome-arrondi) * .7),transparent var(--fx-fantome-arrondi))}
.fx-fantome [data-n="plein"] [data-n="bord"]{border-color:#5c2600}
.fx-fantome [data-n="cote"]{left:0;bottom:calc(var(--fx-fantome-h) * 1.16);height:calc(var(--fx-fantome-h) * .13);box-sizing:border-box;border:solid var(--text-muted);border-width:calc(var(--fx-fantome-h) * .012 + .6px);border-bottom:0;border-radius:3px 3px 0 0}
.fx-fantome [data-n="ecart"]{left:0;bottom:calc(var(--fx-fantome-h) * 1.37);font-size:calc(var(--fx-fantome-h) * .62);line-height:1;font-weight:700;letter-spacing:-.02em;font-variant-numeric:tabular-nums;white-space:nowrap;color:var(--text-muted);transition:color .3s ease}
.fx-fantome [data-n="ecart"].avance{color:var(--fx-fantome-ton)}
[data-theme="light"] .fx-fantome [data-n="ecart"].avance{color:color-mix(in srgb,var(--fx-fantome-ton) 62%,#6b2f00)}
`;

const borner = (a, b = 0, c = 1) => Math.max(b, Math.min(c, a));

// courses de démonstration : [secondes, avancement]
const COURSES = [
  [[0, 0], [6, 0.21], [12, 0.38], [18, 0.5], [24, 0.6], [32, 0.71], [40, 0.86], [48, 1]],
  [[0, 0], [6, 0.09], [12, 0.22], [18, 0.4], [24, 0.63], [30, 0.8], [36, 0.92], [42, 1]],
  [[0, 0], [5, 0.17], [11, 0.27], [18, 0.36], [25, 0.62], [32, 0.88], [38, 1]],
  [[0, 0], [7, 0.13], [14, 0.34], [21, 0.58], [28, 0.68], [36, 0.8], [45, 1]],
];

/** courbe monotone passant par les mesures : avancement au temps t, et temps d'un avancement donné */
const courbe = (pts) => {
  const n = pts.length, m = [], s = [];
  for (let i = 0; i < n - 1; i++) s.push((pts[i + 1][1] - pts[i][1]) / Math.max(1e-6, pts[i + 1][0] - pts[i][0]));
  for (let i = 0; i < n; i++) m.push(i === 0 ? s[0] : i === n - 1 ? s[n - 2] : s[i - 1] * s[i] <= 0 ? 0 : (2 * s[i - 1] * s[i]) / (s[i - 1] + s[i]));
  const fin = pts[n - 1][0];
  const a = (t) => {
    if (t <= pts[0][0]) return pts[0][1];
    if (t >= fin) return pts[n - 1][1];
    let i = 0;
    while (pts[i + 1][0] < t) i++;
    const h = pts[i + 1][0] - pts[i][0], u = (t - pts[i][0]) / h, v = 1 - u;
    return pts[i][1] * (1 + 2 * u) * v * v + h * m[i] * u * v * v + pts[i + 1][1] * u * u * (3 - 2 * u) - h * m[i + 1] * u * u * v;
  };
  const quand = (p) => { let b = 0, c = fin; for (let i = 0; i < 26; i++) { const k = (b + c) / 2; if (a(k) < p) b = k; else c = k; } return (b + c) / 2; };
  return { a, quand, fin };
};

export const effet = {
  id: "progression-fantome",
  version: 1,
  nom: "Progression fantôme",
  famille: "retour",
  resume: "Un fantôme montre où en était la même tâche la dernière fois : on sait si l'on est en avance.",
  role: "Remplacer le « temps restant » inventé par une comparaison vraie. −6 s veut dire six secondes de moins que la dernière fois, au même point.",
  usages: ["Export ou rendu répété", "Sauvegarde quotidienne", "Compilation d'un projet"],
  origine: "sHADEX",
  themes: ["sombre", "clair"],
  cibles: ["[data-fx-barre]"],
  icone: "<rect x=\"3\" y=\"9\" width=\"10\" height=\"7\" rx=\"2\" fill=\"currentColor\"/><path d=\"M15.5 9H18a2.5 2.5 0 0 1 2.5 2.5v2A2.5 2.5 0 0 1 18 16h-2.5\" stroke-dasharray=\"2.2 2\"/><path d=\"M13 5.5V4h7v1.5\"/>",
  parametres: [
    { cle: "duree", nom: "Durée de la démonstration", type: "plage", min: 1.5, max: 8, pas: 0.5, defaut: 3, unite: "s" },
    { cle: "presence", nom: "Présence du fantôme", type: "plage", min: 0.2, max: 1, pas: 0.05, defaut: 0.7 },
    { cle: "couleur", nom: "Couleur", type: "couleur", defaut: "#fbbf24" },
  ],
  cout: { repos: "Aucun calcul.", actif: "Quelques largeurs et un texte mis à jour à chaque image pendant la tâche.", gpu: "Négligeable." },
  mouvementReduit: "La barre et l'écart se mettent à jour normalement ; la démonstration montre directement le résultat.",
  swift: { piste: "SwiftUI : TimelineView(.animation, paused:) et deux Capsule superposées ; enregistrer les mesures [(secondes, avancement)] de chaque course dans SwiftData, les interpoler avec UnitCurve ou une spline monotone, et inverser la courbe pour l'écart en secondes. Text(...).contentTransition(.numericText(value:)).", fichier: "swiftui.swift" },
  textes: {
    en: { nom: "Ghost progress", resume: "A ghost shows where the same task stood last time, so you know whether you are ahead.", role: "Replace the made-up “time remaining” with a true comparison. −6 s means six seconds less than last time, at the same point.", usages: ["Repeated export or render", "Daily backup", "Building a project"], cout: { repos: "No work.", actif: "A few widths and one text updated each frame during the task.", gpu: "Negligible." }, mouvementReduit: "The bar and the gap update as usual; the demo shows the result at once.", parametres: { duree: "Demo duration", presence: "Ghost presence", couleur: "Colour" } },
    es: { nom: "Progreso fantasma", resume: "Un fantasma muestra por dónde iba la misma tarea la última vez: se sabe si se va por delante.", role: "Sustituir el «tiempo restante» inventado por una comparación real. −6 s significa seis segundos menos que la última vez, en el mismo punto.", usages: ["Exportación o render repetidos", "Copia de seguridad diaria", "Compilación de un proyecto"], cout: { repos: "Sin cálculo.", actif: "Unos pocos anchos y un texto actualizados en cada fotograma durante la tarea.", gpu: "Insignificante." }, mouvementReduit: "La barra y la diferencia se actualizan con normalidad; la demostración muestra directamente el resultado.", parametres: { duree: "Duración de la demostración", presence: "Presencia del fantasma", couleur: "Color" } },
    it: { nom: "Avanzamento fantasma", resume: "Un fantasma mostra a che punto era la stessa attività l'ultima volta: si sa se si è in anticipo.", role: "Sostituire il «tempo rimanente» inventato con un confronto vero. −6 s vuol dire sei secondi in meno dell'ultima volta, allo stesso punto.", usages: ["Esportazione o rendering ripetuti", "Backup quotidiano", "Compilazione di un progetto"], cout: { repos: "Nessun calcolo.", actif: "Qualche larghezza e un testo aggiornati a ogni fotogramma durante l'attività.", gpu: "Trascurabile." }, mouvementReduit: "La barra e lo scarto si aggiornano normalmente; la dimostrazione mostra subito il risultato.", parametres: { duree: "Durata della dimostrazione", presence: "Presenza del fantasma", couleur: "Colore" } },
  },
  vue: {
    html: `<div class="pf-carte"><div class="pf-tete"><i></i><u></u><u></u></div><div class="pf-barre" data-fx-barre></div></div>`,
    css: `.vg-progression-fantome .pf-carte{box-sizing:border-box;width:218px;padding:14px;border-radius:15px;background:var(--surface);box-shadow:0 0 0 1px var(--border)}
.vg-progression-fantome .pf-tete{display:flex;align-items:center;gap:7px;margin-bottom:11px}
.vg-progression-fantome i{width:8px;height:8px;border-radius:50%;background:var(--text-muted);opacity:.5}
.vg-progression-fantome u{width:62px;height:6px;border-radius:3px;background:var(--text);opacity:.75}
.vg-progression-fantome u+u{width:28px;height:4px;margin-left:auto;background:var(--text-muted);opacity:.42}
.vg-progression-fantome .pf-barre{height:73px;--fx-fantome-h:36px}
.vg-progression-fantome.grande .pf-carte{width:474px;padding:30px;border-radius:28px}
.vg-progression-fantome.grande .pf-tete{gap:14px;margin-bottom:22px}
.vg-progression-fantome.grande i{width:16px;height:16px}
.vg-progression-fantome.grande u{width:150px;height:12px;border-radius:6px}
.vg-progression-fantome.grande u+u{width:62px;height:8px;border-radius:4px}
.vg-progression-fantome.grande .pf-barre{height:150px;--fx-fantome-h:74px}`,
    repos: (racine) => racine.dispatchEvent(new CustomEvent("fx-fantome-repos")),
    jouer: (racine) => racine.dispatchEvent(new CustomEvent("fx-fantome-scenario")),
  },

  monter(racine, reglages, ctx) {
    const liberer = injecter("fx-fantome-css", CSS);
    racine.classList.add("fx-fantome");
    let r = { ...reglages };
    const barre = racine.querySelector("[data-fx-barre]");
    const n = {};
    const creer = (nom, dans) => { const e = document.createElement("span"); e.setAttribute("data-n", nom); e.setAttribute("aria-hidden", "true"); dans.append(e); return e; };
    n.piste = creer("piste", barre);
    n.pale = creer("pale", n.piste);
    // un seul bord pour la silhouette : clair quand elle est devant, sombre quand la barre pleine la recouvre
    n.bord = creer("bord", n.piste);
    n.plein = creer("plein", n.piste);
    n.fonce = creer("fonce", n.plein);
    n.dedans = creer("bord", n.plein);
    n.cote = creer("cote", barre);
    n.ecart = creer("ecart", barre);

    let large = 0, numero = 0;
    let fantome = courbe(COURSES[0]), course = courbe(COURSES[1]);
    let t = 0; // secondes de la tâche
    let image = 0, avant = 0, mesures = null, fige = false, larges = {};

    const mesurer = () => {
      large = barre.offsetWidth;
      if (!large) return false;
      // largeurs des textes « −8 s » mesurées une fois, pour les centrer sans relire la mise en page
      larges = {};
      return true;
    };
    const texte = (s) => (s ? `${s < 0 ? "\u2212" : "+"}${Math.abs(s)}\u00a0s` : "0\u00a0s");

    /** p : avancement réel ; la position du fantôme est la sienne au même instant */
    const peindre = (p) => {
      // chaque forme fait toute la largeur et glisse depuis la gauche, découpée par la piste
      const L = (v) => large * v, glisser = (el, v) => (el.style.transform = `translateX(${(L(v) - large).toFixed(2)}px)`);
      const g = fantome.a(t);
      glisser(n.plein, p);
      glisser(n.pale, g);
      glisser(n.bord, g);
      for (const e of [n.fonce, n.dedans]) glisser(e, 1 + g - p);
      for (const e of [n.pale, n.fonce, n.bord, n.dedans]) e.style.opacity = r.presence.toFixed(2);
      // écart en secondes : le temps qu'avait pris le fantôme pour atteindre le même point
      const ecart = p <= 0 ? 0 : Math.round(t - fantome.quand(p));
      const a = L(Math.min(p, g)), b = L(Math.max(p, g));
      n.cote.style.transform = `translateX(${a.toFixed(2)}px)`;
      n.cote.style.width = `${(b - a).toFixed(2)}px`;
      n.cote.style.opacity = borner((b - a) / (large * 0.03)).toFixed(3);
      const s = texte(ecart);
      if (n.ecart.textContent !== s) { n.ecart.textContent = s; n.ecart.classList.toggle("avance", ecart < 0); }
      larges[s] ??= n.ecart.offsetWidth;
      n.ecart.style.transform = `translateX(${borner((a + b) / 2 - larges[s] / 2, 0, large - larges[s]).toFixed(2)}px)`;
      barre.setAttribute("aria-valuenow", String(Math.round(p * 100)));
      barre.setAttribute("aria-valuetext", `${Math.round(p * 100)} %, ${s}`);
    };

    const arreter = () => { cancelAnimationFrame(image); image = 0; };
    const animer = () => { if (!image) { avant = 0; image = requestAnimationFrame(avancer); } };
    function avancer(h) {
      const debut = performance.now();
      const dt = avant ? Math.min(0.034, (h - avant) / 1000) : 1 / 60;
      avant = h;
      // la démonstration accélère le temps : une tâche de 48 s se joue en quelques secondes
      t = Math.min(course.fin, t + (dt * COURSES[0].at(-1)[0]) / r.duree);
      peindre(course.a(t));
      ctx.compter(performance.now() - debut);
      image = t < course.fin ? requestAnimationFrame(avancer) : 0;
    }

    const courir = (contre, celleci) => {
      arreter();
      fige = false;
      mesures = null;
      if (!mesurer()) return;
      fantome = contre;
      course = celleci;
      t = 0;
      if (ctx.mouvementReduit()) { t = course.fin; return peindre(1); }
      peindre(0);
      animer();
    };
    const scenario = () => { numero = 1; courir(courbe(COURSES[0]), courbe(COURSES[1])); };
    // une nouvelle course se mesure à la précédente
    const relancer = () => { const c = numero; numero = (numero + 1) % COURSES.length; courir(courbe(COURSES[c]), courbe(COURSES[numero])); };
    const auRepos = () => {
      arreter();
      mesures = null;
      if (!mesurer()) return;
      numero = 1;
      fantome = courbe(COURSES[0]);
      course = courbe(COURSES[1]);
      t = 31;
      fige = true;
      peindre(course.a(t));
    };

    const ecoute = new AbortController();
    const o = { signal: ecoute.signal };
    racine.addEventListener("fx-fantome-repos", auRepos, o);
    racine.addEventListener("fx-fantome-scenario", scenario, o);
    barre.addEventListener("click", relancer, o);
    barre.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); if (!e.repeat) relancer(); } }, o);
    // vraie tâche : chaque avancement reçu est horodaté ; la course finie devient le prochain fantôme
    racine.addEventListener("fx-avancer", (e) => {
      const v = borner(Number(e.detail?.valeur) || 0);
      if (!large && !mesurer()) return;
      arreter();
      if (!mesures) { mesures = { debut: performance.now(), pts: [[0, 0]] }; fige = false; }
      t = (performance.now() - mesures.debut) / 1000;
      const d = mesures.pts.at(-1);
      if (t > d[0] && v > d[1]) mesures.pts.push([t, v]);
      peindre(v);
      if (v >= 1) { if (mesures.pts.length > 1) fantome = courbe(mesures.pts); mesures = null; }
    }, o);

    barre.tabIndex = 0;
    for (const [a, b] of [["role", "progressbar"], ["aria-valuemin", "0"], ["aria-valuemax", "100"]]) barre.setAttribute(a, b);
    const appliquer = () => racine.style.setProperty("--fx-fantome-couleur", r.couleur);
    appliquer();
    if (mesurer()) peindre(0);

    return {
      regler(p) { r = { ...r, ...p }; appliquer(); if (!image && !mesures && mesurer()) peindre(course.a(t)); },
      rejouer: scenario,
      detruire() {
        ecoute.abort();
        arreter();
        for (const e of [n.piste, n.cote, n.ecart]) e.remove();
        for (const a of ["role", "tabindex", "aria-valuemin", "aria-valuemax", "aria-valuenow", "aria-valuetext"]) barre.removeAttribute(a);
        racine.classList.remove("fx-fantome");
        racine.style.removeProperty("--fx-fantome-couleur");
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
