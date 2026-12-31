/**
 * brume-d-incertitude : la courbe est nette jusqu'à aujourd'hui, puis elle se dissout en brume.
 * La densité des grains EST la probabilité : resserrée demain, large et diluée dans trois semaines.
 * Au survol, la brume se condense autour du jour visé et montre sa plage (8 chances sur 10).
 * La brume est un canvas (une image par changement) ; le trait et les chiffres sont en SVG, nets à toute échelle.
 */

const CSS = `
.fx-brume [data-fx-brume]{position:relative}
.fx-brume [data-fx-brume]>canvas,.fx-brume [data-fx-brume]>svg{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.fx-brume .fx-br-net{fill:none;stroke:currentColor;stroke-linecap:round;stroke-linejoin:round}
.fx-brume .fx-br-jour{stroke:var(--text-muted);stroke-width:1;opacity:.32}
.fx-brume .fx-br-ici{stroke:var(--text-muted);stroke-width:1;stroke-dasharray:1 4;stroke-linecap:round;opacity:.7}
.fx-brume .fx-br-point{fill:currentColor;stroke:var(--surface)}
.fx-brume svg text{fill:var(--text-strong);text-anchor:middle;font-weight:600;font-variant-numeric:tabular-nums}
`;
const NS = "http://www.w3.org/2000/svg";
const borner = (a) => Math.max(0, Math.min(1, a));
const doux = (t) => t * t * (3 - 2 * t);
const entre = (a, b, t) => a + (b - a) * t;

/* série de démonstration, sans fin : une saison prévisible, et l'imprévu */
const saison = (d) => 50 + 10 * Math.sin(d * 0.36 + 0.5);
const ecartVrai = (d) => 6.5 * Math.sin(d * 0.93 + 1.2) + 4.2 * Math.sin(d * 1.71 + 0.3);
const reel = (d) => saison(d) + ecartVrai(d);
const PASSE = 15, AVENIR = 12; // jours visibles avant et après aujourd'hui
const BAS = 26, HAUT = 82; // valeurs aux bords du graphique

/** bruit partagé : grains fins, plus de lentes nappes qui rendent la brume vivante */
let bruit = null;
const COTE = 256;
function semer() {
  if (bruit) return bruit;
  let g = 7919;
  const hasard = () => ((g = (g * 16807) % 2147483647) / 2147483647);
  const grille = (n) => Float32Array.from({ length: n * n }, hasard);
  const [a, b] = [grille(8), grille(19)];
  const lire = (t, n, x, y) => {
    const xi = Math.floor(x) % n, yi = Math.floor(y) % n, fx = doux(x % 1), fy = doux(y % 1);
    const x2 = (xi + 1) % n, y2 = (yi + 1) % n;
    return entre(entre(t[yi * n + xi], t[yi * n + x2], fx), entre(t[y2 * n + xi], t[y2 * n + x2], fx), fy);
  };
  bruit = new Float32Array(COTE * COTE);
  for (let y = 0; y < COTE; y++) for (let x = 0; x < COTE; x++) {
    const nappe = 0.6 * lire(a, 8, (x / COTE) * 8, (y / COTE) * 8) + 0.4 * lire(b, 19, (x / COTE) * 19, (y / COTE) * 19);
    bruit[y * COTE + x] = 0.72 * hasard() + 0.28 * nappe;
  }
  return bruit;
}

export const effet = {
  id: "brume-d-incertitude",
  version: 1,
  nom: "Brume d'incertitude",
  famille: "données",
  resume: "La courbe est nette jusqu'à aujourd'hui, puis se dissout en brume selon l'incertitude.",
  role: "Empêcher de lire une prévision comme une certitude : plus l'avenir est lointain, plus la brume est large et diluée.",
  usages: ["Prévision de trésorerie", "Météo", "Charge à venir d'une équipe"],
  origine: "sHADEX",
  themes: ["sombre", "clair"],
  cibles: ["[data-fx-brume]"],
  icone: '<path d="M3 15l4-5 4 3 2-3"/><path d="M15.5 9.5h.01M18 7h.01M18 11h.01M21 4.5h.01M21 9h.01M21 13.5h.01M15.5 12.5h.01M18.5 15h.01" stroke-width="2.2" stroke-linecap="round"/>',
  parametres: [
    { cle: "etalement", nom: "Vitesse d'étalement", type: "plage", min: 0.5, max: 1.6, pas: 0.05, defaut: 1 },
    { cle: "densite", nom: "Densité de la brume", type: "plage", min: 0.4, max: 1, pas: 0.05, defaut: 0.8 },
    { cle: "grain", nom: "Grain", type: "plage", min: 0, max: 1, pas: 0.05, defaut: 0.7 },
  ],
  cout: { repos: "Aucun calcul.", actif: "Une image de brume (700 px de large au plus) par changement, au survol et à l'arrivée de données.", gpu: "Très faible : un canvas recopié." },
  mouvementReduit: "Les nouvelles données et la plage visée s'affichent sans animation.",
  swift: { piste: "Swift Charts pour le passé (LineMark), puis un Canvas ou un .colorEffect Metal posé sur chartPlotStyle : densité = gaussienne(y, médiane(x), sigma(x)) comparée à un bruit fixe. chartXSelection donne le jour visé, RuleMark(yStart:yEnd:) sa plage.", fichier: "swiftui.swift" },
  textes: {
    en: { nom: "Fog of uncertainty", resume: "The curve is sharp up to today, then dissolves into fog as uncertainty grows.", role: "Stop a forecast from being read as a certainty: the further ahead, the wider and thinner the fog.", usages: ["Cash forecast", "Weather", "Upcoming team workload"], cout: { repos: "No work.", actif: "One fog image (700 px wide at most) per change, on hover and when data arrives.", gpu: "Very low: one canvas copy." }, mouvementReduit: "New data and the targeted range appear with no animation.", parametres: { etalement: "Spread rate", densite: "Fog density", grain: "Grain" } },
    es: { nom: "Bruma de incertidumbre", resume: "La curva es nítida hasta hoy y luego se disuelve en bruma según la incertidumbre.", role: "Evitar que una previsión se lea como una certeza: cuanto más lejano el futuro, más ancha y diluida la bruma.", usages: ["Previsión de tesorería", "Meteorología", "Carga futura de un equipo"], cout: { repos: "Sin cálculo.", actif: "Una imagen de bruma (700 px de ancho como máximo) por cambio, al pasar el cursor y al llegar datos.", gpu: "Muy bajo: un canvas copiado." }, mouvementReduit: "Los datos nuevos y el intervalo señalado aparecen sin animación.", parametres: { etalement: "Velocidad de dispersión", densite: "Densidad de la bruma", grain: "Grano" } },
    it: { nom: "Foschia d'incertezza", resume: "La curva è nitida fino a oggi, poi si dissolve in foschia con l'incertezza.", role: "Evitare che una previsione sembri una certezza: più il futuro è lontano, più la foschia è ampia e diluita.", usages: ["Previsione di cassa", "Meteo", "Carico futuro di un team"], cout: { repos: "Nessun calcolo.", actif: "Un'immagine di foschia (700 px di larghezza al massimo) a ogni cambiamento, al passaggio del cursore e all'arrivo dei dati.", gpu: "Molto basso: un canvas copiato." }, mouvementReduit: "I nuovi dati e l'intervallo indicato compaiono senza animazione.", parametres: { etalement: "Velocità di dispersione", densite: "Densità della foschia", grain: "Grana" } },
  },
  vue: {
    html: `<div class="bi-carte"><div class="bi-graphe" data-fx-brume></div></div>`,
    css: `.vg-brume-d-incertitude:not(.grande) .bi-carte{pointer-events:none}
.vg-brume-d-incertitude .bi-carte{width:230px;height:158px;border-radius:16px;background:var(--surface);box-shadow:0 0 0 1px var(--border)}
.vg-brume-d-incertitude .bi-graphe{color:#dd9f57;margin:12px 14px;height:134px;font-size:11px;--fx-br-trait:2.2px;cursor:crosshair}
[data-theme="light"] .vg-brume-d-incertitude .bi-graphe{color:#ad6426}
.vg-brume-d-incertitude.grande .bi-carte{width:488px;height:330px;border-radius:26px}
.vg-brume-d-incertitude.grande .bi-graphe{margin:24px 28px;height:282px;font-size:17px;--fx-br-trait:3.6px}`,
    force: { densite: 0.95 },
  },

  monter(racine, reglages, ctx) {
    const liberer = injecter("fx-brume-css", CSS);
    racine.classList.add("fx-brume");
    let r = { ...reglages };
    const zone = racine.querySelector("[data-fx-brume]");
    const toile = document.createElement("canvas");
    const svg = document.createElementNS(NS, "svg");
    toile.setAttribute("aria-hidden", "true");
    svg.setAttribute("aria-hidden", "true");
    svg.innerHTML = `<g></g><line class="fx-br-ici"/><path class="fx-br-net"/><circle class="fx-br-point"/><circle class="fx-br-point"/><text></text><text></text><text></text>`;
    zone.append(toile, svg);
    const [jours, repere, net, point, visee, texte, plusHaut, plusBas] = svg.children;
    const c2d = toile.getContext("2d");

    let auj = 20, debutVue = auj - PASSE; // en jours, tous deux glissent pendant l'arrivée des données
    let l = 0, h = 0, image = 0, avant = 0;
    let vise = null, xVise = 0, force = 0; // survol : jour visé et condensation (0 à 1)
    let scene = null, couleur = [221, 159, 87];

    const etendue = PASSE + AVENIR;
    const versX = (d) => ((d - debutVue) / etendue) * l;
    const versY = (v) => h * (0.9 - ((v - BAS) / (HAUT - BAS)) * 0.84);
    const sigma = (k) => 1.9 * r.etalement * Math.pow(Math.max(0, k), 0.74);
    /** prévision faite aujourd'hui : elle part avec la bonne pente, puis revient vers la saison */
    const mediane = (d) => {
      const k = d - auj;
      if (k <= 0) return reel(d);
      const pente = (ecartVrai(auj) - ecartVrai(auj - 0.05)) / 0.05;
      return saison(d) + ecartVrai(auj) * Math.exp(-k / 3) + pente * k * Math.exp(-k / 1.1) * 0.8;
    };

    const peindreBrume = () => {
      const w = toile.width, ht = toile.height, ech = w / l;
      const px = c2d.createImageData(w, ht), t = px.data, n = semer();
      const [R, V, B] = couleur, x0 = versX(auj), trait = parseFloat(getComputedStyle(zone).getPropertyValue("--fx-br-trait")) || 2.5;
      const pxVal = (h * 0.84) / (HAUT - BAS), fen = l * 0.052;
      const avenir = doux(borner((xVise - x0) / (l * 0.05))), gain = ctx.theme() === "clair" ? 1.3 : 1;
      for (let x = Math.max(0, Math.floor(x0 * ech)); x < w; x++) {
        const cx = (x + 0.5) / ech, d = debutVue + (cx / l) * etendue, k = d - auj;
        if (k < 0) continue;
        const s = Math.max(trait * 0.42, sigma(k) * pxVal), m = versY(mediane(d));
        // diluée en s'étalant, et fondue avant le bord : jamais de coupure nette
        const bord = Math.sqrt(doux(borner((l - cx) / (l * 0.2))));
        const pic = Math.min(1, Math.pow((trait * 1.15) / s, 0.42)) * bord;
        const pres = Math.exp(-(((cx - xVise) / fen) ** 2)) * force;
        const loin = 1 - 0.45 * force * (1 - pres) * avenir;
        const portee = s * 3.1, y1 = Math.max(0, Math.floor((m - portee) * ech)), y2 = Math.min(ht - 1, Math.ceil((m + portee) * ech));
        for (let y = y1; y <= y2; y++) {
          const z = Math.abs((y + 0.5) / ech - m) / s;
          let p = pic * Math.exp(-z * z * 0.5) * loin;
          if (pres > 0.01) p = entre(p, borner((1.28 - z) * s * 1.1 + 0.5) * (0.62 + 0.3 * pic) * Math.sqrt(bord), Math.min(1, pres * 1.05));
          if (p < 0.004) continue;
          const seuil = 0.04 + 0.92 * n[(y % COTE) * COTE + ((x + (y >> 8) * 91) % COTE)];
          const grains = borner((p * 1.25 - seuil) / 0.22 + 0.5);
          // près d'aujourd'hui la brume est encore le trait lui-même : pleine, sans grain
          const g = r.grain * borner(k / 1.6);
          const a = entre(p, grains * (0.35 + 0.65 * p) + p * 0.18, g) * entre(1, r.densite, borner(k)) * bord * gain;
          const i = (y * w + x) * 4;
          t[i] = R; t[i + 1] = V; t[i + 2] = B; t[i + 3] = 255 * Math.min(1, a);
        }
      }
      c2d.putImageData(px, 0, 0);
    };

    const poser = (e, x, y, n) => { e.setAttribute("cx", x.toFixed(2)); e.setAttribute("cy", y.toFixed(2)); e.setAttribute("r", n); };
    const ecrire = (e, x, y, v, o) => { e.setAttribute("x", x.toFixed(2)); e.setAttribute("y", y.toFixed(2)); e.textContent = Math.round(v); e.style.opacity = o; };
    const dessiner = () => {
      if (!l) return;
      const debut = performance.now();
      const trait = parseFloat(getComputedStyle(zone).getPropertyValue("--fx-br-trait")) || 2.5;
      const corps = parseFloat(getComputedStyle(zone).fontSize);
      peindreBrume();
      // un trait par jour, en bas : on voit le temps avancer
      let g = "";
      for (let d = Math.ceil(debutVue); d <= debutVue + etendue; d++) {
        const x = versX(d), bout = borner(Math.min(x, l - x) / (l * 0.05));
        g += `<line class="fx-br-jour" x1="${x.toFixed(2)}" x2="${x.toFixed(2)}" y1="${h}" y2="${(h - (d % 7 ? 3 : 7) * (trait / 2.6)).toFixed(2)}" style="opacity:${(bout * 0.4).toFixed(2)}"/>`;
      }
      jours.innerHTML = g;
      const n = 90, pts = [];
      for (let i = 0; i <= n; i++) { const d = debutVue + ((auj - debutVue) * i) / n; pts.push(`${versX(d).toFixed(2)} ${versY(reel(d)).toFixed(2)}`); }
      net.setAttribute("d", `M${pts.join("L")}`);
      net.style.strokeWidth = trait;
      const xa = versX(auj), ya = versY(reel(auj));
      poser(point, xa, ya, trait * 1.75);
      point.style.strokeWidth = trait * 0.8;
      for (const [a, v] of [["x1", xa], ["x2", xa], ["y1", ya + trait * 4], ["y2", h - trait * 3.5]]) repere.setAttribute(a, v.toFixed(2));
      // le chiffre se pose au-dessus (ou au-dessous) de tout ce qui passe sous sa largeur
      const bord = (x, f, sens) => {
        let y = sens < 0 ? Infinity : -Infinity;
        for (let i = -4; i <= 4; i++) y = sens < 0 ? Math.min(y, versY(f(debutVue + ((x + (i / 4) * corps * 0.75) / l) * etendue))) : Math.max(y, versY(f(debutVue + ((x + (i / 4) * corps * 0.75) / l) * etendue)));
        return y;
      };
      const courbe = (d) => (d <= auj ? reel(d) : -1e4);
      ecrire(texte, xa, bord(xa, courbe, -1) - corps * 0.85, reel(auj), 1 - force * borner(1.6 - Math.abs(xVise - xa) / (corps * 1.6)));

      const d = debutVue + (xVise / l) * etendue, futur = d > auj + 0.4, m = mediane(d), e = 1.28 * sigma(d - auj);
      poser(visee, versX(d), versY(m), force > 0.02 ? trait * 1.35 * force : 0);
      visee.style.strokeWidth = trait * 0.7;
      ecrire(plusHaut, versX(d), bord(versX(d), futur ? (q) => mediane(q) + 1.28 * sigma(q - auj) : courbe, -1) - corps * 0.62, futur ? m + e : m, force);
      ecrire(plusBas, versX(d), bord(versX(d), (q) => mediane(q) - 1.28 * sigma(q - auj), 1) + corps * 1.2, m - e, futur ? force : 0);
      ctx.compter(performance.now() - debut);
    };

    const pas = (t) => {
      const dt = avant ? Math.min(0.05, (t - avant) / 1000) : 1 / 60;
      avant = t;
      let bouge = false;
      if (scene) {
        const x = (t - (scene.t0 ??= t)) / 1000;
        // les données arrivent, la brume recule ; puis la fenêtre suit
        auj = scene.auj + scene.jours * doux(borner(x / 1.25));
        debutVue = scene.auj - PASSE + scene.jours * doux(borner((x - 0.75) / 1.3));
        if (x >= 2.05) scene = null;
        bouge = true;
      }
      const veut = vise === null ? 0 : 1;
      force += (veut - force) * (1 - Math.exp(-dt / 0.09));
      if (Math.abs(veut - force) < 0.005) force = veut;
      else bouge = true;
      if (vise !== null) {
        xVise += (vise - xVise) * (1 - Math.exp(-dt / 0.05));
        if (Math.abs(vise - xVise) < 0.2) xVise = vise;
        else bouge = true;
      }
      dessiner();
      image = bouge ? requestAnimationFrame(pas) : 0;
    };
    const lancer = () => {
      if (ctx.mouvementReduit()) {
        if (scene) { auj = scene.auj + scene.jours; debutVue = auj - PASSE; scene = null; }
        force = vise === null ? 0 : 1;
        if (vise !== null) xVise = vise;
        return dessiner();
      }
      if (!image) { avant = 0; image = requestAnimationFrame(pas); }
    };

    const teinter = () => {
      couleur = (getComputedStyle(zone).color.match(/[\d.]+/g) ?? [221, 159, 87]).slice(0, 3).map(Number);
      if (!image) dessiner();
    };
    const mesurer = () => {
      l = zone.clientWidth;
      h = zone.clientHeight;
      if (!l) return;
      const ech = Math.min(700 / l, 1.6);
      toile.width = Math.round(l * ech);
      toile.height = Math.round(h * ech);
      teinter();
    };
    const taille = new ResizeObserver(mesurer);
    taille.observe(zone);
    const theme = new MutationObserver(teinter);
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

    const ecoute = new AbortController();
    const o = { signal: ecoute.signal };
    zone.addEventListener("pointermove", (e) => {
      const b = zone.getBoundingClientRect();
      const x = Math.max(l * 0.03, Math.min(l * 0.93, ((e.clientX - b.left) / b.width) * l));
      if (vise === null && force < 0.05) xVise = x;
      vise = x;
      lancer();
    }, o);
    zone.addEventListener("pointerleave", () => { vise = null; lancer(); }, o);
    mesurer();

    return {
      regler(p) { r = { ...r, ...p }; if (!image) dessiner(); },
      rejouer() {
        // relancée en plein mouvement : la scène repart de l'état qu'elle allait atteindre
        if (scene) { auj = scene.auj; debutVue = auj - PASSE; }
        scene = { auj, jours: 7 };
        lancer();
      },
      detruire() {
        ecoute.abort();
        taille.disconnect();
        theme.disconnect();
        cancelAnimationFrame(image);
        toile.remove();
        svg.remove();
        racine.classList.remove("fx-brume");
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
