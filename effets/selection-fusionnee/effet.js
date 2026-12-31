/**
 * selection-fusionnee : les éléments choisis partagent un seul contour. Chaque tuile choisie est un
 * rectangle arrondi dans un champ de distances ; leur union lissée donne la ligne, relevée par
 * « marching squares » et tracée en courbes. Le contour reste donc net à toute échelle, soude les
 * voisins par des raccords concaves et passe par un vrai col quand une tuile s'en va.
 */

const CSS = `
.fx-fusion{--fx-fusion-ton:var(--fx-fusion-couleur);--fx-fusion-fond:color-mix(in srgb,var(--fx-fusion-couleur) 62%,#d8431f)}
[data-theme="light"] .fx-fusion{--fx-fusion-ton:color-mix(in srgb,var(--fx-fusion-couleur) 58%,#8a3f00)}
.fx-fusion [data-fx-grille]{position:relative;touch-action:none;user-select:none;-webkit-user-select:none}
.fx-fusion [data-fx-tuile]{position:relative;cursor:pointer}
.fx-fusion [data-fx-tuile]:focus-visible{outline:2px solid var(--text-strong);outline-offset:-5px}
.fx-fusion [data-fx-trace]{position:absolute;left:0;top:0;width:100%;height:100%;overflow:visible;pointer-events:none;z-index:1}
.fx-fusion [data-fx-trace] path{fill:color-mix(in srgb,var(--fx-fusion-fond) 24%,transparent);stroke:var(--fx-fusion-ton);stroke-width:var(--fx-fusion-trait,2px);stroke-linejoin:round}
`;

const DEPART = [8, 3, 5, 6, 7];
const borner = (a, b = 0, c = 1) => Math.max(b, Math.min(c, a));

export const effet = {
  id: "selection-fusionnee",
  version: 1,
  nom: "Sélection fusionnée",
  famille: "retour",
  resume: "Les éléments choisis se soudent sous un seul contour, comme des gouttes qui se touchent.",
  role: "Montrer d'un coup d'œil ce qui sera déplacé, exporté ou supprimé ensemble. Les voisins fusionnent, un élément à part garde son propre contour.",
  usages: ["Photothèque", "Sélection de créneaux dans un agenda", "Cellules d'un tableau"],
  origine: "sHADEX",
  themes: ["sombre", "clair"],
  cibles: ["[data-fx-grille]", "[data-fx-tuile]"],
  icone: "<path d=\"M5.5 3h4a2.5 2.5 0 0 1 2.5 2.5v3A3.5 3.5 0 0 0 15.5 12h3a2.5 2.5 0 0 1 2.5 2.5v4a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 18.5v-13A2.5 2.5 0 0 1 5.5 3z\"/><rect x=\"16.5\" y=\"3\" width=\"4.5\" height=\"4.5\" rx=\"1\"/>",
  parametres: [
    { cle: "raccord", nom: "Rondeur des raccords", type: "plage", min: 6, max: 32, pas: 1, defaut: 22, unite: "px" },
    { cle: "marge", nom: "Écart autour des éléments", type: "plage", min: 3, max: 8, pas: 0.5, defaut: 6, unite: "px" },
    { cle: "duree", nom: "Durée de la soudure", type: "plage", min: 0.2, max: 0.9, pas: 0.05, defaut: 0.5, unite: "s" },
    { cle: "couleur", nom: "Couleur", type: "couleur", defaut: "#fbbf24" },
  ],
  cout: { repos: "Aucun calcul.", actif: "Contour recalculé à chaque image pendant la soudure, environ 1 à 2 ms pour douze éléments.", gpu: "Négligeable, un seul tracé vectoriel." },
  mouvementReduit: "Le contour prend sa forme finale immédiatement.",
  swift: { piste: "SwiftUI : Canvas avec un symbole par élément, addFilter(.alphaThreshold(min: 0.5)) puis addFilter(.blur(radius: 6)) pour la version rapide. Pour un trait net, calculer le champ de distances en Metal (colorEffect, union lissée exponentielle) et tracer l'isoligne par smoothstep sur fwidth(d).", fichier: "swiftui.swift" },
  textes: {
    en: { nom: "Fused selection", resume: "Selected items melt into one outline, like drops of water that touch.", role: "Show at a glance what will be moved, exported or deleted together. Neighbours fuse, an item on its own keeps its own outline.", usages: ["Photo library", "Picking slots in a calendar", "Table cells"], cout: { repos: "No work.", actif: "Outline recomputed each frame while fusing, about 1 to 2 ms for twelve items.", gpu: "Negligible, a single vector path." }, mouvementReduit: "The outline takes its final shape at once.", parametres: { raccord: "Joint roundness", marge: "Gap around items", duree: "Fusing time", couleur: "Colour" } },
    es: { nom: "Selección fusionada", resume: "Los elementos elegidos se sueldan en un solo contorno, como gotas que se tocan.", role: "Mostrar de un vistazo lo que se moverá, exportará o eliminará a la vez. Los vecinos se fusionan y un elemento aislado conserva su propio contorno.", usages: ["Fototeca", "Elegir franjas en una agenda", "Celdas de una tabla"], cout: { repos: "Sin cálculo.", actif: "El contorno se recalcula en cada fotograma durante la fusión, entre 1 y 2 ms para doce elementos.", gpu: "Insignificante, un solo trazado vectorial." }, mouvementReduit: "El contorno adopta su forma final de inmediato.", parametres: { raccord: "Redondez de las uniones", marge: "Espacio alrededor", duree: "Duración de la fusión", couleur: "Color" } },
    it: { nom: "Selezione fusa", resume: "Gli elementi scelti si saldano in un unico contorno, come gocce che si toccano.", role: "Mostrare a colpo d'occhio ciò che verrà spostato, esportato o eliminato insieme. I vicini si fondono, un elemento isolato mantiene il proprio contorno.", usages: ["Libreria di foto", "Scelta delle fasce in un'agenda", "Celle di una tabella"], cout: { repos: "Nessun calcolo.", actif: "Il contorno viene ricalcolato a ogni fotogramma durante la fusione, da 1 a 2 ms per dodici elementi.", gpu: "Trascurabile, un solo tracciato vettoriale." }, mouvementReduit: "Il contorno assume subito la forma finale.", parametres: { raccord: "Rotondità dei raccordi", marge: "Spazio attorno agli elementi", duree: "Durata della fusione", couleur: "Colore" } },
  },
  vue: {
    html: `<div class="sf-grille" data-fx-grille data-fx-colonnes="4" aria-label="Éléments">${Array.from({ length: 12 }, () => `<div class="sf-tuile" data-fx-tuile><i></i></div>`).join("")}</div>`,
    css: `.vg-selection-fusionnee .sf-grille{display:grid;grid-template-columns:repeat(4,44px);grid-auto-rows:36px;gap:11px}
.vg-selection-fusionnee .sf-tuile{border-radius:8px;background-color:var(--surface-raised);box-shadow:inset 0 0 0 1px var(--border)}
.vg-selection-fusionnee .sf-tuile i{position:absolute;left:8px;bottom:8px;width:16px;height:4px;border-radius:2px;background:var(--text-muted);opacity:.45}
.vg-selection-fusionnee .sf-tuile:nth-child(3n+2) i{width:22px}
.vg-selection-fusionnee.grande .sf-grille{grid-template-columns:repeat(4,98px);grid-auto-rows:78px;gap:18px}
.vg-selection-fusionnee.grande .sf-tuile{border-radius:14px}
.vg-selection-fusionnee.grande .sf-tuile i{left:16px;bottom:16px;width:34px;height:7px;border-radius:4px}
.vg-selection-fusionnee.grande .sf-tuile:nth-child(3n+2) i{width:50px}`,
    repos: (racine) => racine.dispatchEvent(new CustomEvent("fx-fusion-repos")),
    jouer: (racine) => racine.dispatchEvent(new CustomEvent("fx-fusion-scenario")),
    force: { raccord: 13, marge: 4 },
  },

  monter(racine, reglages, ctx) {
    const liberer = injecter("fx-fusion-css", CSS);
    racine.classList.add("fx-fusion");
    let r = { ...reglages };
    const grille = racine.querySelector("[data-fx-grille]");
    const tuiles = Array.from(grille.querySelectorAll("[data-fx-tuile]"));
    const colonnes = Number(grille.getAttribute("data-fx-colonnes")) || 4;
    const NS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("data-fx-trace", "");
    svg.setAttribute("aria-hidden", "true");
    const chemin = svg.appendChild(document.createElementNS(NS, "path"));
    grille.append(svg);

    // p : présence dans le contour, v : sa vitesse, sens : côté d'où la matière arrive ou s'arrache
    const etats = tuiles.map(() => ({ choisi: false, p: 0, v: 0, sens: null, part: false }));
    let boites = [], image = 0, avant = 0, scene = [];

    const mesurer = () => {
      boites = tuiles.map((t) => ({ x: t.offsetLeft, y: t.offsetTop, l: t.offsetWidth, h: t.offsetHeight }));
      const rayon = parseFloat(getComputedStyle(tuiles[0]).borderTopLeftRadius) || 8;
      boites.rayon = rayon;
      boites.large = grille.offsetWidth;
      boites.haute = grille.offsetHeight;
      return boites.large > 0;
    };
    const voisins = (i) => {
      const c = i % colonnes, v = [];
      if (c > 0) v.push([i - 1, -1, 0]);
      if (c < colonnes - 1 && i + 1 < tuiles.length) v.push([i + 1, 1, 0]);
      if (i >= colonnes) v.push([i - colonnes, 0, -1]);
      if (i + colonnes < tuiles.length) v.push([i + colonnes, 0, 1]);
      return v;
    };

    /** formes à unir pour l'état courant : rectangles arrondis (centre, demi-tailles, rayon) et cols (segments épais) */
    const formes = () => {
      const f = [], m = r.marge;
      etats.forEach((e, i) => {
        if (e.p <= 0.004) return;
        const b = boites[i];
        const hx = b.l / 2 + m, hy = b.h / 2 + m, cx = b.x + b.l / 2, cy = b.y + b.h / 2;
        const p = e.p, R = boites.rayon + m;
        const pousser = (x, y, a, c, rond = R) => { if (a > 0.3 && c > 0.3) f.push({ x, y, a, b: c, r: Math.min(rond, a, c) }); };
        if (!e.sens || p >= 0.999 && !e.part) return pousser(cx, cy, hx * p, hy * p);
        const [sx, sy] = e.sens;
        if (!e.part) {
          // la matière coule depuis le voisin : une langue ronde avance, puis s'élargit
          const large = borner(0.34 + p * 0.9, 0, Math.max(1, p)), reste = 1 - borner(p);
          const a = sx ? hx * p : hx * large, c = sy ? hy * p : hy * large, racines = r.marge * 2.5 * reste;
          return pousser(cx + sx * (hx - a + racines), cy + sy * (hy - c + racines), a + Math.abs(sx) * racines, c + Math.abs(sy) * racines, R * (1 + reste * 1.2));
        }
        // départ : la goutte se retire vers le bord opposé, un col la retient puis cède
        const q = 1 - p;
        const fx = hx * (1 - 0.92 * borner(q * 1.12)), fy = hy * (1 - 0.92 * borner(q * 1.12));
        const recul = Math.min(1, q * 1.5);
        const ox = cx - sx * (hx - fx) * recul * 0.45, oy = cy - sy * (hy - fy) * recul * 0.45;
        pousser(ox, oy, fx, fy);
        const col = Math.min(hx, hy) * 0.62 * (1 - q / 0.62) ** 1.5;
        const ax = cx + sx * (hx + m), ay = cy + sy * (hy + m);
        if (q < 0.62 && col > 1.6) f.push({ ax, ay, bx: ox, by: oy, r: col });
        else {
          // après la rupture, chaque bout se rétracte
          const z = borner(1 - (q - 0.5) / 0.22);
          if (z > 0.02) {
            const mx = (ax + ox) / 2, my = (ay + oy) / 2;
            f.push({ ax, ay, bx: ax + (mx - ax) * 0.9 * z, by: ay + (my - ay) * 0.9 * z, r: 1.6 + 2 * z });
            f.push({ ax: ox, ay: oy, bx: ox + (mx - ox) * 0.9 * z, by: oy + (my - oy) * 0.9 * z, r: 1.6 + 2 * z });
          }
        }
      });
      // carré de quatre éléments choisis : une goutte bouche le trou laissé au croisement
      etats.forEach((e, i) => {
        const q = i + colonnes + 1;
        if (i % colonnes === colonnes - 1 || !etats[q]) return;
        const z = borner((Math.min(e.p, etats[i + 1].p, etats[q - 1].p, etats[q].p) - 0.7) / 0.3);
        if (!z) return;
        const b = boites[i], c = boites[q], a = ((c.x - b.x - b.l) / 2 + boites.rayon * 0.5) * z;
        f.push({ x: (b.x + b.l + c.x) / 2, y: (b.y + b.h + c.y) / 2, a, b: a, r: a });
      });
      return f;
    };

    const tracer = () => {
      const f = formes();
      if (!f.length) return chemin.setAttribute("d", "");
      const k = r.raccord, pas = boites.large < 300 ? 2 : 3, bord = r.marge + 8;
      const nx = Math.ceil((boites.large + bord * 2) / pas) + 1, ny = Math.ceil((boites.haute + bord * 2) / pas) + 1;
      const champ = new Float32Array(nx * ny);
      for (let j = 0, n = 0; j < ny; j++) {
        const y = j * pas - bord;
        for (let i = 0; i < nx; i++, n++) {
          const x = i * pas - bord;
          // union à raccord circulaire : hors des jonctions, chaque forme garde son bord exact
          let proche = 99, somme = 0;
          for (const s of f) {
            let d;
            if (s.a !== undefined) {
              const qx = Math.abs(x - s.x) - s.a + s.r, qy = Math.abs(y - s.y) - s.b + s.r;
              if (qx > k + s.r || qy > k + s.r) continue;
              d = (qx > 0 && qy > 0 ? Math.hypot(qx, qy) : Math.max(qx, qy)) - s.r;
            } else {
              const vx = s.bx - s.ax, vy = s.by - s.ay;
              const h = borner(((x - s.ax) * vx + (y - s.ay) * vy) / (vx * vx + vy * vy || 1));
              d = Math.hypot(x - s.ax - vx * h, y - s.ay - vy * h) - s.r;
            }
            if (d < proche) proche = d;
            if (d < k) somme += (k - d) * (k - d);
          }
          champ[n] = Math.max(k, proche) - Math.sqrt(somme);
        }
      }
      chemin.setAttribute("d", isoligne(champ, nx, ny, pas, bord));
    };

    const arreter = () => { cancelAnimationFrame(image); image = 0; };
    const animer = () => { if (!image) { avant = 0; image = requestAnimationFrame(avancer); } };
    function avancer(t) {
      const debut = performance.now();
      const dt = avant ? Math.min(0.034, (t - avant) / 1000) : 1 / 60;
      avant = t;
      let vivant = false;
      const w = 5.6 / r.duree;
      for (const e of etats) {
        const but = e.choisi ? 1 : 0;
        if (e.p === but && !e.v) continue;
        if (e.choisi) {
          e.v += (w * w * (1 - e.p) - 2 * 0.78 * w * e.v) * dt;
          e.p += e.v * dt;
        } else {
          e.v = 0;
          e.p -= dt / (r.duree * 1.05);
        }
        if (e.choisi ? Math.abs(1 - e.p) < 0.002 && Math.abs(e.v) < 0.03 : e.p <= 0) { e.p = but; e.v = 0; e.part = false; e.sens = null; }
        else vivant = true;
      }
      tracer();
      ctx.compter(performance.now() - debut);
      image = vivant ? requestAnimationFrame(avancer) : 0;
    }

    /** choisir ou écarter une tuile ; « point » : endroit du clic, pour savoir quel voisin la tire */
    const poser = (i, choisi, sec) => {
      const e = etats[i];
      if (e.choisi === choisi) return;
      e.choisi = choisi;
      tuiles[i].setAttribute("aria-selected", String(choisi));
      const v = voisins(i).filter(([n]) => etats[n].choisi).sort((a, b) => etats[b[0]].p - etats[a[0]].p)[0];
      if (choisi) { if (e.p <= 0.02) { e.sens = v ? [v[1], v[2]] : null; e.v = 0; } e.part = false; }
      else { e.sens = v ? [v[1], v[2]] : null; e.part = !!v; e.p = Math.min(1, e.p); }
      if (sec || ctx.mouvementReduit()) { e.p = choisi ? 1 : 0; e.v = 0; e.sens = null; e.part = false; if (!sec) { mesurer(); tracer(); } }
      else { if (!boites.length) mesurer(); animer(); }
    };
    const fixer = (liste) => {
      arreter();
      tuiles.forEach((_, i) => { poser(i, liste.includes(i), true); Object.assign(etats[i], { p: etats[i].choisi ? 1 : 0, v: 0, sens: null, part: false }); });
      if (mesurer()) tracer();
    };
    const prevenir = () => grille.dispatchEvent(new CustomEvent("fx-selection", { bubbles: true, detail: { choisis: etats.flatMap((e, i) => (e.choisi ? [i] : [])) } }));

    const couper = () => { scene.forEach(clearTimeout); scene = []; };
    const scenario = () => {
      couper();
      if (ctx.mouvementReduit()) return fixer(DEPART);
      fixer([8, 5]);
      const suite = [[200, 6, true], [560, 10, true], [900, 3, true], [1260, 7, true], [1840, 10, false]];
      for (const [ms, i, c] of suite) if (tuiles[i]) scene.push(setTimeout(() => poser(i, c), ms));
    };

    const ecoute = new AbortController();
    const o = { signal: ecoute.signal };
    racine.addEventListener("fx-fusion-repos", () => { couper(); fixer(DEPART); }, o);
    racine.addEventListener("fx-fusion-scenario", scenario, o);

    // clic : ajoute ou retire ; en glissant, le geste s'applique à toutes les tuiles traversées
    let geste = null;
    grille.addEventListener("pointerdown", (e) => {
      const i = tuiles.indexOf(e.target.closest?.("[data-fx-tuile]"));
      if (i < 0 || e.button !== 0) return;
      couper();
      mesurer();
      geste = { id: e.pointerId, choisi: !etats[i].choisi };
      poser(i, geste.choisi);
      prevenir();
    }, o);
    grille.addEventListener("pointermove", (e) => {
      if (geste?.id !== e.pointerId) return;
      const i = tuiles.indexOf(document.elementFromPoint(e.clientX, e.clientY)?.closest?.("[data-fx-tuile]"));
      if (i >= 0 && etats[i].choisi !== geste.choisi) { poser(i, geste.choisi); prevenir(); }
    }, o);
    for (const t of ["pointerup", "pointercancel"]) window.addEventListener(t, () => (geste = null), o);
    grille.addEventListener("keydown", (e) => {
      const i = tuiles.indexOf(e.target);
      if (i < 0) return;
      const saut = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -colonnes, ArrowDown: colonnes }[e.key];
      if (saut) {
        e.preventDefault();
        const j = i + saut;
        if (!tuiles[j] || (Math.abs(saut) === 1 && Math.floor(j / colonnes) !== Math.floor(i / colonnes))) return;
        tuiles[i].tabIndex = -1;
        tuiles[j].tabIndex = 0;
        tuiles[j].focus();
      } else if (e.key === " " || e.key === "Enter") {
        e.preventDefault();
        couper();
        poser(i, !etats[i].choisi);
        prevenir();
      }
    }, o);

    grille.setAttribute("role", "listbox");
    grille.setAttribute("aria-multiselectable", "true");
    tuiles.forEach((t, i) => { t.setAttribute("role", "option"); t.setAttribute("aria-selected", "false"); t.setAttribute("aria-label", String(i + 1)); t.tabIndex = i ? -1 : 0; });
    const appliquer = () => racine.style.setProperty("--fx-fusion-couleur", r.couleur);
    appliquer();

    return {
      regler(p) { r = { ...r, ...p }; appliquer(); if (!image && mesurer()) tracer(); },
      rejouer: scenario,
      detruire() {
        ecoute.abort();
        couper();
        arreter();
        svg.remove();
        for (const a of ["role", "aria-multiselectable"]) grille.removeAttribute(a);
        for (const t of tuiles) for (const a of ["role", "aria-selected", "aria-label", "tabindex"]) t.removeAttribute(a);
        racine.classList.remove("fx-fusion");
        racine.style.removeProperty("--fx-fusion-couleur");
        liberer();
      },
    };
  },
};

/** ligne de niveau 0 d'un champ, en boucles fermées, tracée en quadratiques par les milieux */
function isoligne(champ, nx, ny, pas, bord) {
  // arêtes d'une case : 0 haut, 1 droite, 2 bas, 3 gauche ; l'intérieur reste à gauche du sens de marche
  const CAS = [[], [3, 0], [0, 1], [3, 1], [1, 2], null, [0, 2], [3, 2], [2, 3], [2, 0], null, [2, 1], [1, 3], [1, 0], [0, 3], []];
  const suite = new Map(), points = new Map();
  for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const n = j * nx + i, a = champ[n], b = champ[n + 1], c = champ[n + nx + 1], d = champ[n + nx];
    const cas = (a < 0) | (b < 0) << 1 | (c < 0) << 2 | (d < 0) << 3;
    if (!cas || cas === 15) continue;
    const plein = a + b + c + d < 0;
    const seg = CAS[cas] ?? (cas === 5 ? (plein ? [3, 2, 1, 0] : [3, 0, 1, 2]) : plein ? [0, 3, 2, 1] : [0, 1, 2, 3]);
    const x = i * pas - bord, y = j * pas - bord;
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
    for (let k = debut; suite.has(k);) { boucle.push(points.get(k)); const s = suite.get(k); suite.delete(k); k = s; }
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
