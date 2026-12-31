/**
 * fil-a-rompre : tirer un élément hors de son groupe étire un fil visqueux. Le geste résiste, le fil
 * s'amincit et rougit, puis cède : on sent le seuil avant de le franchir. Groupe, fil et élément ne
 * font qu'un seul contour, calculé comme l'union lissée de trois formes puis tracé en courbes.
 * Relâcher avant la rupture ramène l'élément ; rapprocher un élément détaché le ressoude.
 * Clavier : Entrée détache ou rattache, Échap annule.
 */

const CSS = `
.fx-fil{--fx-fil-ton:var(--fx-fil-couleur)}
[data-theme="light"] .fx-fil{--fx-fil-ton:color-mix(in srgb,var(--fx-fil-couleur) 88%,#7a2200)}
.fx-fil [data-fx-scene]{position:relative;isolation:isolate;user-select:none;-webkit-user-select:none}
.fx-fil [data-fx-groupe]{position:relative;background:none!important;box-shadow:none!important}
.fx-fil [data-fx-jeton]{position:relative;z-index:1;cursor:grab;touch-action:none;outline:none}
.fx-fil [data-fx-jeton][data-fx-pris]{z-index:2}
.fx-fil.fx-fil-tenu [data-fx-jeton]{cursor:grabbing}
.fx-fil [data-fx-jeton]:focus-visible{box-shadow:0 0 0 2px var(--text-strong)}
.fx-fil [data-fx-peau]{position:absolute;inset:0;width:100%;height:100%;overflow:visible;pointer-events:none}
.fx-fil [data-fx-peau] [data-n="ombre"]{fill:#000;opacity:.32;filter:blur(calc(var(--fx-fil-u,40px) * .1))}
[data-theme="light"] .fx-fil [data-fx-peau] [data-n="ombre"]{fill:#5a3d12;opacity:.18}
.fx-fil [data-fx-peau] [data-n="corps"]{fill:var(--surface-raised);stroke:var(--border-strong);stroke-width:1}
.fx-fil [data-fx-peau] [data-n="vide"]{fill:color-mix(in srgb,var(--bg) 60%,var(--surface-raised))}
`;

const borner = (a, b = 0, c = 1) => Math.max(b, Math.min(c, a));
const doux = (u) => u * u * (3 - 2 * u);

export const effet = {
  id: "fil-a-rompre",
  version: 1,
  nom: "Fil à rompre",
  famille: "retour",
  resume: "Détacher un élément étire un fil qui s'amincit, rougit, puis rompt : on sent le seuil avant de le franchir.",
  role: "Éviter les détachements accidentels et rendre le geste lisible : tant que le fil tient, relâcher ramène l'élément à sa place.",
  usages: ["Détacher un onglet en fenêtre", "Sortir un calque d'un groupe", "Retirer une personne d'une conversation"],
  origine: "sHADEX",
  themes: ["sombre", "clair"],
  cibles: ["[data-fx-scene]", "[data-fx-groupe]", "[data-fx-jeton]"],
  icone: "<path d=\"M4 3h16v3.5c0 1.5-1 2-2.5 2C14 8.5 13 10 12.5 12M4 3v3.5c0 1.5 1 2 2.5 2C10 8.5 11 10 11.5 12\"/><circle cx=\"12\" cy=\"18\" r=\"3.5\"/>",
  parametres: [
    { cle: "seuil", nom: "Longueur avant rupture", type: "plage", min: 0.8, max: 2.4, pas: 0.1, defaut: 1.3, unite: "× élément" },
    { cle: "resistance", nom: "Résistance du geste", type: "plage", min: 0, max: 0.6, pas: 0.05, defaut: 0.2 },
    { cle: "epaisseur", nom: "Épaisseur du fil", type: "plage", min: 0.15, max: 0.6, pas: 0.05, defaut: 0.35 },
    { cle: "couleur", nom: "Couleur sous tension", type: "couleur", defaut: "#ee6a3c" },
  ],
  cout: { repos: "Aucun calcul.", actif: "Contour recalculé à chaque image pendant le geste, environ 1 ms.", gpu: "Faible, un tracé et son ombre floutée." },
  mouvementReduit: "L'élément suit le geste, le fil casse net au seuil, sans ressort ni oscillation.",
  swift: { piste: "SwiftUI : DragGesture avec translation amortie d / (1 + k·d/seuil). Dessiner groupe, fil et élément dans un Canvas : addFilter(.alphaThreshold) et .blur pour une version simple, ou un champ de distances en Metal (union arrondie) pour un bord net. NSHapticFeedbackManager .levelChange à la rupture.", fichier: "swiftui.swift" },
  textes: {
    en: { nom: "Breaking thread", resume: "Pulling an item out stretches a thread that thins, reddens, then snaps: you feel the limit first.", role: "Prevent accidental detaching and make the gesture readable: while the thread holds, letting go brings the item back.", usages: ["Tearing off a tab into a window", "Taking a layer out of a group", "Removing someone from a conversation"], cout: { repos: "No work.", actif: "Outline recomputed each frame during the gesture, about 1 ms.", gpu: "Low, one path and its blurred shadow." }, mouvementReduit: "The item follows the gesture and the thread snaps cleanly at the limit, with no spring or wobble.", parametres: { seuil: "Length before it snaps", resistance: "Drag resistance", epaisseur: "Thread thickness", couleur: "Colour under tension" } },
    es: { nom: "Hilo que se rompe", resume: "Separar un elemento estira un hilo que adelgaza, enrojece y se rompe: se nota el límite antes de pasarlo.", role: "Evitar separaciones accidentales y hacer legible el gesto: mientras el hilo aguanta, soltar devuelve el elemento a su sitio.", usages: ["Separar una pestaña en una ventana", "Sacar una capa de un grupo", "Quitar a alguien de una conversación"], cout: { repos: "Sin cálculo.", actif: "El contorno se recalcula en cada fotograma durante el gesto, alrededor de 1 ms.", gpu: "Bajo, un trazado y su sombra desenfocada." }, mouvementReduit: "El elemento sigue el gesto y el hilo se corta en el límite, sin muelle ni oscilación.", parametres: { seuil: "Longitud antes de romperse", resistance: "Resistencia del gesto", epaisseur: "Grosor del hilo", couleur: "Color en tensión" } },
    it: { nom: "Filo da spezzare", resume: "Staccare un elemento tende un filo che si assottiglia, arrossisce e si spezza: si sente il limite prima di superarlo.", role: "Evitare distacchi accidentali e rendere leggibile il gesto: finché il filo tiene, rilasciare riporta l'elemento al suo posto.", usages: ["Staccare una scheda in una finestra", "Togliere un livello da un gruppo", "Rimuovere una persona da una conversazione"], cout: { repos: "Nessun calcolo.", actif: "Il contorno viene ricalcolato a ogni fotogramma durante il gesto, circa 1 ms.", gpu: "Basso, un tracciato e la sua ombra sfocata." }, mouvementReduit: "L'elemento segue il gesto e il filo si spezza di netto al limite, senza molla né oscillazione.", parametres: { seuil: "Lunghezza prima della rottura", resistance: "Resistenza del gesto", epaisseur: "Spessore del filo", couleur: "Colore sotto tensione" } },
  },
  vue: {
    html: `<div class="fr-scene" data-fx-scene><div class="fr-groupe" data-fx-groupe>${[
      `<path d="M4 11l8-7 8 7v8.5a1 1 0 0 1-1 1h-5V15h-4v5.5H5a1 1 0 0 1-1-1z"/>`,
      `<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>`,
      `<path d="M12 20s-7.5-4.5-7.5-10A4.2 4.2 0 0 1 12 7.5 4.2 4.2 0 0 1 19.5 10c0 5.5-7.5 10-7.5 10z"/>`,
      `<path d="M5 10a7 7 0 0 1 14 0c0 5 2 6.5 2 6.5H3S5 15 5 10zM10 20a2.2 2.2 0 0 0 4 0"/>`,
      `<circle cx="12" cy="8.5" r="4"/><path d="M4.5 20c1-4 4-5.5 7.5-5.5s6.5 1.5 7.5 5.5"/>`,
    ].map((d, i) => `<span class="fr-jeton" data-fx-jeton aria-label="${i + 1}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg></span>`).join("")}</div></div>`,
    css: `.vg-fil-a-rompre .fr-scene{width:218px;height:129px;display:flex;justify-content:center;align-items:flex-start}
.vg-fil-a-rompre .fr-groupe{display:flex;gap:8px;padding:6px;border-radius:14px;background:var(--surface-raised)}
.vg-fil-a-rompre .fr-jeton{display:grid;place-items:center;width:32px;height:32px;border-radius:9px;background:var(--control-strong);color:var(--text)}
.vg-fil-a-rompre .fr-jeton svg{width:17px;height:17px;pointer-events:none}
.vg-fil-a-rompre.grande .fr-scene{width:460px;height:268px}
.vg-fil-a-rompre.grande .fr-groupe{gap:16px;padding:13px;border-radius:28px}
.vg-fil-a-rompre.grande .fr-jeton{width:66px;height:66px;border-radius:17px}
.vg-fil-a-rompre.grande .fr-jeton svg{width:32px;height:32px}`,
    repos: (racine) => racine.dispatchEvent(new CustomEvent("fx-fil-repos")),
    jouer: (racine) => racine.dispatchEvent(new CustomEvent("fx-fil-scenario")),
  },

  monter(racine, reglages, ctx) {
    const liberer = injecter("fx-fil-css", CSS);
    racine.classList.add("fx-fil");
    let r = { ...reglages };
    const scene = racine.querySelector("[data-fx-scene]");
    const groupe = scene.querySelector("[data-fx-groupe]");
    const jetons = Array.from(groupe.querySelectorAll("[data-fx-jeton]")).map((el) => ({ el, x: 0, y: 0, vx: 0, vy: 0 }));
    const N = jetons.length;
    const NS = "http://www.w3.org/2000/svg";
    const id = `fx-fil-${Math.random().toString(36).slice(2, 8)}`;
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("data-fx-peau", "");
    svg.setAttribute("aria-hidden", "true");
    svg.innerHTML = `<defs><linearGradient id="${id}" gradientUnits="userSpaceOnUse">${[[0, 0], [0.3, 0.55], [0.5, 1], [0.7, 0.55], [1, 0]].map(([o, a]) => `<stop offset="${o}" style="stop-color:var(--fx-fil-ton)" stop-opacity="${a}"/>`).join("")}</linearGradient></defs><path data-n="ombre"/><path data-n="corps"/><rect data-n="vide"/><path data-n="tension" fill="url(#${id})"/>`;
    scene.prepend(svg);
    const noeud = (n) => svg.querySelector(`[data-n="${n}"]`);
    const ombre = noeud("ombre"), corps = noeud("corps"), vide = noeud("vide"), tension = noeud("tension"), degrade = svg.querySelector("linearGradient");

    // géométrie du groupe au repos
    let g = null;
    let ordre = jetons.map((_, i) => i); // éléments du groupe, dans l'ordre
    let tire = -1; // élément sorti ou en train de l'être
    let lie = true; // le fil tient
    let large = 0, vlarge = 0; // largeur animée du groupe, en nombre d'éléments
    let main = null; // position voulue par la main { x, y }
    let bouts = { z: 0, v: 0 }; // longueur des deux bouts après la rupture
    let image = 0, avant = 0, horloge = 0, scenario = null, prise = null, creux = 0;

    const mesurer = () => {
      if (!scene.offsetWidth || N < 2) return false;
      const a = jetons[0].el, b = jetons[1].el;
      const pas = b.offsetLeft - a.offsetLeft, l = a.offsetWidth, marge = (groupe.offsetHeight - a.offsetHeight) / 2;
      // les positions sont prises dans le repère de la scène
      const ox = groupe.offsetLeft, oy = groupe.offsetTop;
      g = { pas, l, marge, cote: l + marge * 2, cx: ox + groupe.offsetWidth / 2, cy: oy + groupe.offsetHeight / 2, r: parseFloat(getComputedStyle(groupe).borderTopLeftRadius) || 12, extra: groupe.offsetWidth - N * pas };
      jetons.forEach((j) => (j.nx = ox + j.el.offsetLeft + l / 2));
      racine.style.setProperty("--fx-fil-u", `${l}px`);
      return true;
    };
    const place = (k, n) => g.cx + (k - (n - 1) / 2) * g.pas;
    const seuil = () => r.seuil * g.l;
    const rectangle = () => ({ x: g.cx, y: g.cy, a: (large * g.pas + g.extra) / 2, b: g.cote / 2, r: g.r });

    /** segment le plus court entre le groupe et l'élément tiré, tous deux arrondis de rayon g.r */
    const ecart = (j) => {
      const R = rectangle(), c = g.cote / 2 - g.r, bx0 = R.a - g.r, by0 = R.b - g.r;
      let gx, gy, cx = j.x, cy = j.y;
      for (let i = 0; i < 2; i++) {
        gx = borner(cx, R.x - bx0, R.x + bx0); gy = borner(cy, R.y - by0, R.y + by0);
        cx = borner(gx, j.x - c, j.x + c); cy = borner(gy, j.y - c, j.y + c);
      }
      const d = Math.hypot(cx - gx, cy - gy) || 1, ux = (cx - gx) / d, uy = (cy - gy) / d;
      return { ax: gx + ux * g.r, ay: gy + uy * g.r, bx: cx - ux * g.r, by: cy - uy * g.r, ux, uy, l: Math.max(0, d - 2 * g.r) };
    };
    /** la main tire, la matière résiste : longueur visible pour une traction donnée */
    const amortir = (x, y, j0) => {
      const dx = x - j0.x, dy = y - j0.y, d = Math.hypot(dx, dy) || 1, S = seuil() + g.cote;
      const k = 1 / (1 + (r.resistance * d) / S);
      return { x: j0.x + dx * k, y: j0.y + dy * k };
    };

    const peindre = () => {
      const formes = [rectangle()];
      const j = jetons[tire];
      let t = 0, e = null;
      if (j) {
        formes.push({ x: j.x, y: j.y, a: g.cote / 2, b: g.cote / 2, r: g.r });
        e = ecart(j);
        t = borner(e.l / seuil());
        const gros = g.l * r.epaisseur;
        if (lie && e.l > 1) {
          // fil : épais aux attaches, resserré au milieu
          const mince = Math.max(1.25, gros * (1 - t) ** 1.15);
          const bout = Math.min(g.r, mince + gros * 0.5), f = bout * 0.8;
          formes.push({ ax: e.ax - e.ux * f, ay: e.ay - e.uy * f, bx: e.bx + e.ux * f, by: e.by + e.uy * f, milieu: mince, bout });
        } else if (!lie && Math.abs(bouts.z) > 0.01) {
          const mx = (e.ax + e.bx) / 2, my = (e.ay + e.by) / 2, L = Math.min(1, seuil() / (e.l || 1)) * Math.max(0, bouts.z);
          for (const [px, py] of [[e.ax, e.ay], [e.bx, e.by]]) formes.push({ ax: px, ay: py, bx: px + (mx - px) * L, by: py + (my - py) * L, pointe: 1.3, base: gros * 0.75 * Math.max(0, bouts.z) + 1 });
        }
      }
      // le raccord naît avec ce qui dépasse : à sa place, l'élément ne gonfle pas le bord du groupe
      const R = formes[0], sort = j ? Math.max(0, Math.abs(j.y - R.y) + g.cote / 2 - R.b, Math.abs(j.x - R.x) + g.cote / 2 - R.a) : 0;
      const d = contour(formes, Math.max(0.01, Math.min(g.l * 0.42, sort * 0.8)), g.l < 50 ? 1.6 : 2.4);
      for (const p of [ombre, corps, tension]) p.setAttribute("d", d);
      ombre.setAttribute("transform", `translate(${(g.l * 0.03).toFixed(2)} ${(g.l * 0.11).toFixed(2)})`);
      const chaud = j ? (lie ? borner(t * 1.25 - 0.15) ** 1.4 : borner(bouts.z) * 0.9) : 0;
      tension.style.opacity = chaud.toFixed(3);
      if (chaud > 0 && e) {
        const m = -g.l * 0.02, { ux, uy } = e;
        for (const [k, v] of [["x1", e.ax - ux * m], ["y1", e.ay - uy * m], ["x2", e.bx + ux * m], ["y2", e.by + uy * m]]) degrade.setAttribute(k, v.toFixed(2));
      }
      // place laissée vide dans le groupe
      vide.style.opacity = (creux * (lie ? 1 : borner(large - ordre.length))).toFixed(3);
      if (creux > 0.01 && lie) {
        const x = place(ordre.indexOf(tire), ordre.length);
        for (const [k, v] of [["x", x - g.l / 2], ["y", g.cy - g.l / 2], ["width", g.l], ["height", g.l], ["rx", g.r - g.marge]]) vide.setAttribute(k, v.toFixed(2));
      }
      jetons.forEach((q) => {
        const x = q.x - q.nx, y = q.y - g.cy;
        q.el.style.transform = Math.abs(x) + Math.abs(y) < 0.02 ? "" : `translate(${x.toFixed(2)}px,${y.toFixed(2)}px)`;
      });
    };

    const arreter = () => { cancelAnimationFrame(image); image = 0; };
    const animer = () => { if (!image) { avant = 0; image = requestAnimationFrame(avancer); } };
    const ressort = (o, p, v, but, k, c, dt) => { o[v] += ((but - o[p]) * k - o[v] * c) * dt; o[p] += o[v] * dt; };
    function avancer(t) {
      const debut = performance.now();
      const dt = avant ? Math.min(0.034, (t - avant) / 1000) : 1 / 60;
      avant = t;
      horloge += dt;
      if (scenario) derouler();
      const net = ctx.mouvementReduit();
      let vivant = !!scenario;
      const j = jetons[tire];

      if (j && main) {
        const j0 = { x: lie ? place(ordre.indexOf(tire), ordre.length) : j.x, y: g.cy };
        if (lie) {
          const but = amortir(main.x, main.y, j0);
          for (const [p, v] of [["x", "vx"], ["y", "vy"]]) net ? (j[p] = but[p]) : ressort(j, p, v, but[p], 1500, 74, dt);
          reclasser(j);
          if (ecart(j).l > seuil() * 0.985) rompre();
        } else {
          for (const [p, v] of [["x", "vx"], ["y", "vy"]]) net ? (j[p] = main[p]) : ressort(j, p, v, main[p], 420, 30, dt);
          if (ecart(j).l < g.l * 0.12 && bouts.z < 0.05) souder(j);
        }
        if (Math.hypot(j.vx, j.vy) > 0.6 || (!lie && Math.hypot(main.x - j.x, main.y - j.y) > 0.1)) vivant = true;
      }
      // chaque élément du groupe rejoint sa place ; ceux d'à côté se penchent un peu vers celui qu'on tire
      const n = ordre.length;
      ordre.forEach((i, k) => {
        const q = jetons[i];
        if (i === tire && main) return;
        const bx = place(k, n);
        if (net) { q.x = bx; q.y = g.cy; q.vx = q.vy = 0; return; }
        const kr = i === tire ? [230, 17] : [260, 26];
        ressort(q, "x", "vx", bx, ...kr, dt);
        ressort(q, "y", "vy", g.cy, ...kr, dt);
        if (Math.abs(q.x - bx) + Math.abs(q.y - g.cy) + (Math.abs(q.vx) + Math.abs(q.vy)) * 0.03 > 0.08) vivant = true;
        else { q.x = bx; q.y = g.cy; q.vx = q.vy = 0; if (i === tire) { q.el.removeAttribute("data-fx-pris"); tire = -1; } }
      });
      const ol = { p: large, v: vlarge };
      if (net) { ol.p = n; ol.v = 0; } else ressort(ol, "p", "v", n, 230, 25, dt);
      if (Math.abs(ol.p - n) + Math.abs(ol.v) * 0.05 > 0.002) vivant = true;
      else { ol.p = n; ol.v = 0; }
      large = ol.p; vlarge = ol.v;
      if (bouts.z || bouts.v) {
        if (net) bouts = { z: 0, v: 0 };
        else {
          ressort(bouts, "z", "v", 0, 700, 34, dt);
          if (Math.abs(bouts.z) + Math.abs(bouts.v) * 0.02 > 0.006) vivant = true;
          else bouts = { z: 0, v: 0 };
        }
      }
      const sorti = tire >= 0 && lie && jetons[tire] ? borner((Math.hypot(jetons[tire].x - place(ordre.indexOf(tire), n), jetons[tire].y - g.cy) / g.l - 0.15) * 2) : lie ? 0 : creux;
      creux = sorti;
      peindre();
      ctx.compter(performance.now() - debut);
      image = vivant ? requestAnimationFrame(avancer) : 0;
    }

    /** tant que l'élément reste contre le groupe, le glisser de côté change son rang */
    const reclasser = (j) => {
      if (ecart(j).l > 1) return;
      const n = ordre.length, k = borner(Math.round((j.x - g.cx) / g.pas + (n - 1) / 2), 0, n - 1), de = ordre.indexOf(tire);
      if (k !== de) { ordre.splice(de, 1); ordre.splice(k, 0, tire); }
    };
    const prevenir = (nom) => { if (!scenario) scene.dispatchEvent(new CustomEvent(nom, { bubbles: true, detail: { element: jetons[tire].el } })); };
    const rompre = () => {
      lie = false;
      bouts = { z: 1, v: -9 };
      ordre = ordre.filter((i) => i !== tire);
      prevenir("fx-detache");
    };
    const souder = (j) => {
      lie = true;
      const n = ordre.length + 1, k = borner(Math.round((j.x - g.cx) / g.pas + (n - 1) / 2), 0, n - 1);
      ordre.splice(k, 0, tire);
      prevenir("fx-rattache");
    };

    const remettre = () => {
      arreter();
      scenario = prise = main = null;
      racine.classList.remove("fx-fil-tenu");
      ordre = jetons.map((_, i) => i);
      tire = -1; lie = true; large = N; vlarge = 0; bouts = { z: 0, v: 0 }; creux = 0;
      for (const j of jetons) { j.el.removeAttribute("data-fx-pris"); Object.assign(j, { x: j.nx, y: g.cy, vx: 0, vy: 0 }); }
    };
    const choisir = (i) => {
      if (tire >= 0 && tire !== i) {
        // un autre élément est déjà sorti : il rentre d'abord
        if (!lie) { lie = true; ordre.push(tire); }
        jetons[tire].el.removeAttribute("data-fx-pris");
      }
      tire = i;
      jetons[i].el.setAttribute("data-fx-pris", "");
    };
    const lacher = () => {
      prise = null;
      racine.classList.remove("fx-fil-tenu");
      if (!lie && main) {
        // un élément détaché se pose sans sortir de la scène
        const m = g.cote / 2;
        main = { x: borner(main.x, m, scene.offsetWidth - m), y: borner(main.y, m, scene.offsetHeight - m) };
      } else main = null;
      animer();
    };

    // scénario : une traction retenue, puis une seconde qui rompt le fil
    const derouler = () => {
      const t = horloge - scenario.t0, i = scenario.i, x0 = place(i, N);
      const tirer = (u, k) => { if (tire !== i) choisir(i); const d = (g.cote + seuil() * k) * u, p = d / Math.max(0.2, 1 - (r.resistance * d) / (seuil() + g.cote)); main = { x: x0 + p * 0.1, y: g.cy + p }; };
      if (t < 0.62) tirer(doux(borner((t - 0.08) / 0.5)), 0.42);
      else if (t < 1.25) main = null;
      else if (lie) tirer(borner((t - 1.25) / 0.6) ** 1.4, 1.06);
      else if (!scenario.fin) { scenario.fin = t; const m = g.cote / 2; main = { x: jetons[i].x + g.l * 0.02, y: Math.min(jetons[i].y + g.l * 0.05, scene.offsetHeight - m) }; }
      if (scenario.fin && t > scenario.fin + 0.5) scenario = null;
    };
    const jouer = () => {
      if (!mesurer()) return;
      if (ctx.mouvementReduit()) return poserAuRepos();
      remettre();
      peindre();
      scenario = { t0: horloge, i: Math.floor(N / 2) };
      animer();
    };
    // repos : le fil est tendu, juste avant la rupture
    const poserAuRepos = () => {
      if (!mesurer()) return;
      remettre();
      const i = Math.floor(N / 2);
      choisir(i);
      Object.assign(jetons[i], { x: g.cx + g.l * 0.16, y: g.cy + g.cote + seuil() * 0.86 });
      creux = 1;
      peindre();
    };

    const ecoute = new AbortController();
    const o = { signal: ecoute.signal };
    racine.addEventListener("fx-fil-repos", poserAuRepos, o);
    racine.addEventListener("fx-fil-scenario", jouer, o);
    const ici = (e) => { const b = scene.getBoundingClientRect(), z = b.width / scene.offsetWidth || 1; return { x: (e.clientX - b.left) / z, y: (e.clientY - b.top) / z }; };
    jetons.forEach((j, i) => {
      j.el.tabIndex = 0;
      j.el.setAttribute("role", "button");
      j.el.addEventListener("pointerdown", (e) => {
        if (e.button !== 0 || !g) return;
        scenario = null;
        choisir(i);
        const p = ici(e);
        prise = { id: e.pointerId, dx: p.x - j.x, dy: p.y - j.y };
        main = lie ? inverser(j, i) : { x: j.x, y: j.y };
        prise.dx = p.x - main.x;
        prise.dy = p.y - main.y;
        racine.classList.add("fx-fil-tenu");
        try { j.el.setPointerCapture(e.pointerId); } catch {}
        animer();
      }, o);
      j.el.addEventListener("pointermove", (e) => {
        if (prise?.id !== e.pointerId) return;
        const p = ici(e);
        main = { x: p.x - prise.dx, y: p.y - prise.dy };
        animer();
      }, o);
      for (const t of ["pointerup", "pointercancel"]) j.el.addEventListener(t, (e) => { if (prise?.id === e.pointerId) lacher(); }, o);
      j.el.addEventListener("keydown", (e) => {
        if (!g) return;
        const saut = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
        if (saut) { e.preventDefault(); jetons[i + saut]?.el.focus(); }
        else if (e.key === "Enter" || e.key === " " || (e.key === "Escape" && tire === i)) {
          e.preventDefault();
          if (e.repeat) return;
          scenario = null;
          if (tire === i && !lie) { souder(j); main = null; }
          else if (e.key !== "Escape") {
            choisir(i);
            // le geste complet, joué à la place de la main
            j.x += 0.01;
            j.y = Math.max(j.y, g.cy + g.cote + seuil() * 0.9);
            main = { x: j.x, y: Math.min(g.cy + g.cote * 1.1 + seuil(), scene.offsetHeight - g.cote / 2) };
            rompre();
          } else main = null;
          animer();
        }
      }, o);
    });
    /** position de la main qui donnerait la position actuelle de l'élément, pour reprendre un geste sans saut */
    const inverser = (j, i) => {
      const x0 = place(ordre.indexOf(i), ordre.length), dx = j.x - x0, dy = j.y - g.cy, d = Math.hypot(dx, dy);
      if (d < 0.5) return { x: j.x, y: j.y };
      const S = seuil() + g.cote, k = 1 / Math.max(0.2, 1 - (r.resistance * d) / S);
      return { x: x0 + dx * k, y: g.cy + dy * k };
    };

    const appliquer = () => racine.style.setProperty("--fx-fil-couleur", r.couleur);
    appliquer();
    if (mesurer()) { remettre(); peindre(); }

    return {
      regler(p) {
        r = { ...r, ...p };
        appliquer();
        if (image || !g) return;
        if (tire >= 0 && lie) poserAuRepos(); else peindre();
      },
      rejouer: jouer,
      detruire() {
        ecoute.abort();
        arreter();
        svg.remove();
        for (const { el } of jetons) {
          el.style.removeProperty("transform");
          for (const a of ["role", "tabindex", "data-fx-pris"]) el.removeAttribute(a);
        }
        racine.classList.remove("fx-fil", "fx-fil-tenu");
        for (const k of ["couleur", "u"]) racine.style.removeProperty(`--fx-fil-${k}`);
        liberer();
      },
    };
  },
};

/** contour de l'union à raccords circulaires (rayon k) de rectangles arrondis et de fils d'épaisseur variable */
function contour(formes, k, pas) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const s of formes) if (s.a) { x0 = Math.min(x0, s.x - s.a); x1 = Math.max(x1, s.x + s.a); y0 = Math.min(y0, s.y - s.b); y1 = Math.max(y1, s.y + s.b); }
  x0 -= 10; y0 -= 10;
  const nx = Math.ceil((x1 + 10 - x0) / pas) + 1, ny = Math.ceil((y1 + 10 - y0) / pas) + 1;
  const champ = new Float32Array(nx * ny), loin = k + 2 * pas;
  for (let j = 0, n = 0; j < ny; j++) {
    const y = y0 + j * pas;
    for (let i = 0; i < nx; i++, n++) {
      const x = x0 + i * pas;
      let proche = 99, somme = 0;
      for (const s of formes) {
        let d;
        if (s.a) {
          const qx = Math.abs(x - s.x) - s.a + s.r, qy = Math.abs(y - s.y) - s.b + s.r;
          if (qx > loin + s.r || qy > loin + s.r) continue;
          d = (qx > 0 && qy > 0 ? Math.hypot(qx, qy) : Math.max(qx, qy)) - s.r;
        } else {
          const vx = s.bx - s.ax, vy = s.by - s.ay, h = Math.max(0, Math.min(1, ((x - s.ax) * vx + (y - s.ay) * vy) / (vx * vx + vy * vy || 1)));
          // fil entier : aminci au milieu ; bout rompu : aminci vers la pointe
          const e = s.pointe ? s.pointe + (s.base - s.pointe) * (1 - h) ** 1.7 : s.milieu + (s.bout - s.milieu) * Math.abs(2 * h - 1) ** 2.6;
          d = Math.hypot(x - s.ax - vx * h, y - s.ay - vy * h) - e;
        }
        if (d < proche) proche = d;
        if (d < k) somme += (k - d) * (k - d);
      }
      champ[n] = Math.max(k, proche) - Math.sqrt(somme);
    }
  }
  return isoligne(champ, nx, ny, pas, x0, y0);
}

/** ligne de niveau 0 d'un champ, en boucles fermées, tracée en quadratiques par les milieux */
function isoligne(champ, nx, ny, pas, x0, y0) {
  // arêtes d'une case : 0 haut, 1 droite, 2 bas, 3 gauche ; l'intérieur reste à gauche du sens de marche
  const CAS = [[], [3, 0], [0, 1], [3, 1], [1, 2], null, [0, 2], [3, 2], [2, 3], [2, 0], null, [2, 1], [1, 3], [1, 0], [0, 3], []];
  const suite = new Map(), points = new Map();
  for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const n = j * nx + i, a = champ[n], b = champ[n + 1], c = champ[n + nx + 1], d = champ[n + nx];
    const cas = (a < 0) | (b < 0) << 1 | (c < 0) << 2 | (d < 0) << 3;
    if (!cas || cas === 15) continue;
    const plein = a + b + c + d < 0;
    const seg = CAS[cas] ?? (cas === 5 ? (plein ? [3, 2, 1, 0] : [3, 0, 1, 2]) : plein ? [0, 3, 2, 1] : [0, 1, 2, 3]);
    const x = x0 + i * pas, y = y0 + j * pas;
    const arete = (q) => {
      const cle = q === 0 ? n * 2 : q === 2 ? (n + nx) * 2 : q === 3 ? n * 2 + 1 : (n + 1) * 2 + 1;
      if (!points.has(cle)) points.set(cle, q === 0 ? [x + pas * a / (a - b), y] : q === 2 ? [x + pas * d / (d - c), y + pas] : q === 3 ? [x, y + pas * a / (a - d)] : [x + pas, y + pas * b / (b - c)]);
      return cle;
    };
    for (let s = 0; s < seg.length; s += 2) suite.set(arete(seg[s]), arete(seg[s + 1]));
  }
  let d = "";
  while (suite.size) {
    const debut = suite.keys().next().value, boucle = [];
    for (let c = debut; suite.has(c);) { boucle.push(points.get(c)); const s = suite.get(c); suite.delete(c); c = s; }
    if (boucle.length < 5) continue;
    const mi = (p, q) => `${((p[0] + q[0]) / 2).toFixed(2)} ${((p[1] + q[1]) / 2).toFixed(2)}`;
    d += `M${mi(boucle.at(-1), boucle[0])}`;
    boucle.forEach((p, i) => (d += `Q${p[0].toFixed(2)} ${p[1].toFixed(2)} ${mi(p, boucle[(i + 1) % boucle.length])}`));
    d += "Z";
  }
  return d;
}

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
