/**
 * tresse-de-mot-de-passe : la solidité se voit dans une corde. Un brin seul s'effiloche ; chaque critère
 * gagné (longueur, variété, unicité) en ajoute ou resserre : deux brins torsadés, trois brins tressés,
 * puis une tresse serrée aux bouts ligaturés. Le changement remonte la corde de gauche à droite.
 * Les croisements sont exacts : chaque brin a une profondeur, et la corde est peinte par courtes
 * tranches opaques, de la plus basse à la plus haute.
 * Le mot de passe est lu sur place, jamais envoyé ni gardé.
 */

const CSS = `
.fx-tresse [data-fx-saisie]{-webkit-text-security:disc;outline:none}
.fx-tresse [data-fx-saisie]::selection{background:color-mix(in srgb,var(--action) 38%,transparent)}
.fx-tresse [data-fx-corde]{position:relative}
.fx-tresse [data-fx-corde] canvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
`;

const borner = (a, b = 0, c = 1) => Math.max(b, Math.min(c, a));
const doux = (u) => u * u * (3 - 2 * u);
const TAU = Math.PI * 2;

const COURANTS = ["password", "motdepasse", "azerty", "qwerty", "123456", "abcdef", "admin", "soleil", "iloveyou", "bonjour", "letmein", "welcome"];
/** critères gagnés ; un mot trop courant ne vaut jamais mieux qu'un brin */
function juger(mot) {
  const bas = mot.toLowerCase();
  const classes = [/[a-zà-ÿ]/, /[A-ZÀ-Þ]/, /\d/, /[^\p{L}\d]/u].filter((x) => x.test(mot)).length;
  let suites = 0;
  for (let i = 2; i < bas.length; i++) {
    const a = bas.charCodeAt(i) - bas.charCodeAt(i - 1), b = bas.charCodeAt(i - 1) - bas.charCodeAt(i - 2);
    if (a === b && Math.abs(a) <= 1) suites++;
  }
  const courant = COURANTS.some((c) => bas.includes(c) && bas.length < c.length + 5);
  const longueur = mot.length >= 9, variete = classes >= 3;
  const unicite = mot.length >= 13 && !suites && new Set(bas).size / bas.length > 0.6;
  const niveau = !mot ? 0 : courant ? 1 : 1 + longueur + variete + unicite;
  return { niveau, criteres: { longueur, variete, unicite: unicite && !courant } };
}

const DEMO = "loutrebru7K!vents";

export const effet = {
  id: "tresse-de-mot-de-passe",
  version: 1,
  nom: "Tresse du mot de passe",
  famille: "matière",
  resume: "La solidité d'un mot de passe se voit : un brin effiloché, deux brins torsadés, puis une tresse serrée.",
  role: "Faire comprendre ce qui rend un mot de passe solide sans jauge rouge ni consigne : longueur, variété et unicité ajoutent chacune un brin ou resserrent la corde.",
  usages: ["Création de compte", "Changement de mot de passe", "Phrase secrète d'un coffre"],
  origine: "sHADEX",
  themes: ["sombre", "clair"],
  cibles: ["[data-fx-saisie]", "[data-fx-corde]"],
  icone: "<path d=\"M3 8c4 0 4 8 9 8s5-8 9-8\"/><path d=\"M3 16c1.8 0 2.8-1.6 3.8-3.3M9.5 9.2C10.2 8.5 11 8 12 8c5 0 5 8 9 8\"/>",
  parametres: [
    { cle: "duree", nom: "Durée d'un tressage", type: "plage", min: 0.2, max: 1.2, pas: 0.05, defaut: 0.5, unite: "s" },
    { cle: "grosseur", nom: "Grosseur des brins", type: "plage", min: 0.6, max: 1.3, pas: 0.05, defaut: 1 },
    { cle: "fibres", nom: "Fibres visibles", type: "plage", min: 0, max: 1, pas: 0.05, defaut: 0.6 },
    { cle: "couleur", nom: "Couleur du second brin", type: "couleur", defaut: "#fbbf24" },
  ],
  cout: { repos: "Aucun calcul, un dessin fixe.", actif: "La corde est redessinée à chaque image pendant le tressage, environ 1 à 2 ms.", gpu: "Faible, un petit canvas 2D." },
  mouvementReduit: "La corde passe directement à son nouvel état.",
  swift: { piste: "SwiftUI : Canvas dans un TimelineView(.animation, paused:). Brins y = A·sin(φ + 2πi/3), profondeur z = sin(2φ) : tracer d'abord les tronçons où z < 0, puis les autres, chacun en trois traits superposés (ombre, corps, reflet). SecureField au-dessus, évaluation locale.", fichier: "swiftui.swift" },
  textes: {
    en: { nom: "Password braid", resume: "See how strong a password is: a frayed strand, two twisted together, then a tight braid.", role: "Explain what makes a password strong with no red gauge and no instructions: length, variety and uniqueness each add a strand or tighten the rope.", usages: ["Creating an account", "Changing a password", "Passphrase for a vault"], cout: { repos: "No work, a still drawing.", actif: "The rope is redrawn each frame while braiding, about 1 to 2 ms.", gpu: "Low, one small 2D canvas." }, mouvementReduit: "The rope goes straight to its new state.", parametres: { duree: "Braiding time", grosseur: "Strand thickness", fibres: "Visible fibres", couleur: "Second strand colour" } },
    es: { nom: "Trenza de la contraseña", resume: "La solidez de una contraseña se ve: un cabo deshilachado, dos retorcidos y luego una trenza prieta.", role: "Hacer entender qué hace fuerte una contraseña sin medidor rojo ni instrucciones: longitud, variedad y unicidad añaden un cabo o aprietan la cuerda.", usages: ["Creación de una cuenta", "Cambio de contraseña", "Frase secreta de una bóveda"], cout: { repos: "Sin cálculo, un dibujo fijo.", actif: "La cuerda se redibuja en cada fotograma mientras se trenza, entre 1 y 2 ms.", gpu: "Bajo, un pequeño canvas 2D." }, mouvementReduit: "La cuerda pasa directamente a su nuevo estado.", parametres: { duree: "Duración del trenzado", grosseur: "Grosor de los cabos", fibres: "Fibras visibles", couleur: "Color del segundo cabo" } },
    it: { nom: "Treccia della password", resume: "La robustezza di una password si vede: un capo sfilacciato, due ritorti, poi una treccia stretta.", role: "Far capire che cosa rende robusta una password senza indicatori rossi né istruzioni: lunghezza, varietà e unicità aggiungono un capo o stringono la corda.", usages: ["Creazione di un account", "Cambio della password", "Frase segreta di una cassaforte"], cout: { repos: "Nessun calcolo, un disegno fermo.", actif: "La corda viene ridisegnata a ogni fotogramma durante l'intreccio, da 1 a 2 ms.", gpu: "Basso, un piccolo canvas 2D." }, mouvementReduit: "La corda passa direttamente al nuovo stato.", parametres: { duree: "Durata dell'intreccio", grosseur: "Spessore dei capi", fibres: "Fibre visibili", couleur: "Colore del secondo capo" } },
  },
  vue: {
    html: `<div class="tm-boite"><input class="tm-champ" data-fx-saisie type="text" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" maxlength="24" aria-label="••••"><div class="tm-corde" data-fx-corde></div></div>`,
    css: `.vg-tresse-de-mot-de-passe .tm-boite{display:grid;gap:12px;width:212px}
.vg-tresse-de-mot-de-passe .tm-champ{box-sizing:border-box;width:100%;height:40px;padding:0 13px 3px;border:1px solid var(--border-strong);border-radius:12px;background:var(--surface);color:var(--text-strong);font:500 15px/1 var(--font-sans);letter-spacing:2px;caret-color:var(--action)}
.vg-tresse-de-mot-de-passe .tm-champ:focus{border-color:var(--text-muted)}
.vg-tresse-de-mot-de-passe:not(.grande) .tm-champ{pointer-events:none}
.vg-tresse-de-mot-de-passe .tm-corde{height:56px}
.vg-tresse-de-mot-de-passe.grande .tm-boite{gap:26px;width:460px}
.vg-tresse-de-mot-de-passe.grande .tm-champ{height:74px;padding:0 26px 7px;border-radius:22px;font-size:34px;letter-spacing:3px}
.vg-tresse-de-mot-de-passe.grande .tm-corde{height:120px}`,
    repos: (racine) => racine.dispatchEvent(new CustomEvent("fx-tresse-repos")),
    jouer: (racine) => racine.dispatchEvent(new CustomEvent("fx-tresse-scenario")),
  },

  monter(racine, reglages, ctx) {
    const liberer = injecter("fx-tresse-css", CSS);
    racine.classList.add("fx-tresse");
    let r = { ...reglages };
    const saisie = racine.querySelector("[data-fx-saisie]");
    const zone = racine.querySelector("[data-fx-corde]");
    const canvas = document.createElement("canvas");
    canvas.setAttribute("aria-hidden", "true");
    zone.append(canvas);
    const c = canvas.getContext("2d");

    let L = 0, H = 0;
    let G = 0; // état continu : 1 brin seul, 2 torsade, 3 tresse, 4 tresse serrée ; entre deux, le front avance
    let but = 0, vibre = 0, temps = 0, image = 0, avant = 0, scene = [], fige = false;

    const mesurer = () => {
      const l = zone.offsetWidth, h = zone.offsetHeight;
      if (!l) return false;
      const d = Math.min(3, window.devicePixelRatio || 1);
      if (l !== L || h !== H || canvas.width !== Math.round(l * d)) {
        L = l; H = h;
        canvas.width = Math.round(l * d);
        canvas.height = Math.round(h * d);
      }
      c.setTransform(canvas.width / l, 0, 0, canvas.height / h, 0, 0);
      return true;
    };
    const teintes = () => {
      const clair = ctx.theme() === "clair", ambre = lire(r.couleur);
      const base = clair ? [[176, 152, 110], melanger(ambre, [176, 78, 0], 0.4), [128, 106, 70]] : [[214, 201, 173], melanger(ambre, [196, 120, 30], 0.18), [158, 142, 112]];
      return { base, nuit: clair ? [58, 38, 12] : [10, 8, 6], jour: clair ? [255, 246, 224] : [255, 250, 236], trait: clair ? [112, 84, 46] : [26, 22, 18] };
    };

    // forme de chaque niveau, en grosseurs de brin : amplitude, longueur d'onde, épaisseur
    const FORMES = [null, { a: 0, o: 9, e: 1 }, { a: 0.52, o: 7.2, e: 1 }, { a: 1.06, o: 8.6, e: 0.94 }, { a: 1.02, o: 5.4, e: 1.02 }];
    const PHASES = [null, [0, 0, 0], [0, Math.PI, Math.PI], [0, TAU / 3, (2 * TAU) / 3], [0, TAU / 3, (2 * TAU) / 3]];

    const dessiner = () => {
      if (!mesurer()) return;
      c.clearRect(0, 0, L, H);
      if (G <= 0.001) return;
      const T = teintes(), w = H * 0.185 * r.grosseur, pas = Math.max(1, L / 260), n = Math.floor(L / pas);
      const bas = borner(Math.floor(G), 1, 3), f = G < 1 ? 0 : G >= 4 ? 1 : G - bas; // de « bas » vers « bas + 1 »
      const marge = w * 0.75, long = L - 2 * marge;
      // la torsade fait un nombre juste de demi-tours : ses deux bouts tombent brins écartés, sans croisement
      const tours = Math.max(1, Math.round((2 * long) / (FORMES[2].o * w))) - 0.12, formes = [...FORMES];
      formes[2] = { ...FORMES[2], o: (2 * long) / (w * tours) };
      const A = formes[bas], B = formes[bas + 1], pa = PHASES[bas], pb = PHASES[bas + 1];
      const bande = L * 0.3, front = f * (L + bande);
      const bout = G < 1 ? doux(G) * n : n;
      const brins = [0, 1, 2].map(() => []);
      let phi = 1.75;
      const lache = borner(1 - (G - 1) / 1.6); // un brin seul pend un peu, une corde est tendue
      for (let i = 0; i <= bout; i++) {
        const u = i / n, x = marge + u * long;
        const s = f <= 0 ? 0 : f >= 1 ? 1 : doux(borner((front - u * L) / bande));
        const amp = (A.a + (B.a - A.a) * s) * w, onde = (A.o + (B.o - A.o) * s) * w, e = (A.e + (B.e - A.e) * s) * w;
        phi += (TAU * (long / n)) / onde;
        const serre = 0.74 + 0.26 * doux(borner(Math.min(u, 1 - u) * long / (w * 2.4)));
        const y0 = H / 2 + lache * w * (0.55 * Math.sin(u * Math.PI) + 0.22 * Math.sin(u * 9 + 0.6)) + vibre * w * Math.sin(u * Math.PI) * Math.cos(temps * 42);
        for (let k = 0; k < 3; k++) {
          // présence du brin : le deuxième arrive avec la torsade, le troisième avec la tresse
          const la = bas > k ? 1 : 0, p = la ? 1 : bas + 1 > k ? s : 0;
          if (k > 0 && p <= 0.02) continue;
          const ph = phi + pa[k] + (pb[k] - pa[k]) * s;
          const torsade = Math.cos(ph), tresse = Math.sin(2 * ph);
          const melange = bas >= 3 ? 1 : bas === 2 ? s : 0; // 0 : torsade, 1 : tresse
          let z = torsade + (tresse - torsade) * melange;
          if (bas === 1) z = 0.5 + (z - 0.5) * s;
          // un brin qui rejoint la corde arrive d'en dessous, par la droite ; son bout reste visible, coupé net
          const libre = (1 - p) ** 1.5, yb = y0 + amp * serre * Math.sin(ph) + libre * H * 0.62;
          if (k > 0 && brins[k].fini) continue;
          if (libre > 0 && yb > H - w * 0.62) { brins[k].fini = true; continue; }
          brins[k].push({ x, y: y0 + amp * serre * Math.sin(ph) + libre * H * 0.62, z: z - libre * 2, e: e * (la ? 1 : 0.55 + 0.45 * p), u, s: la && k === 0 ? s : 1 });
        }
      }
      // brin seul : il s'amincit vers la droite et s'ouvre en fibres ; le front les rassemble
      const effil = bas === 1 ? (i) => doux(borner((i - 0.56) / 0.3)) : () => 0;
      if (bas === 1) for (const p of brins[0]) p.e *= 1 - 0.8 * effil(p.u) * (1 - p.s);
      if (bas === 1 && G >= 0.6) fibresLibres(brins[0], w, T, effil, borner((G - 0.6) / 0.4));

      for (const b of brins) for (let i = 0; i < b.length; i++) {
        const a = b[Math.max(0, i - 1)], d = b[Math.min(b.length - 1, i + 1)], l = Math.hypot(d.x - a.x, d.y - a.y) || 1;
        b[i].nx = (d.y - a.y) / l; b[i].ny = -(d.x - a.x) / l; // normale vers le haut
      }
      const tranches = [];
      brins.forEach((b, k) => { for (let i = 0; i + 1 < b.length; i += 2) tranches.push([b[i].z, k, i]); });
      tranches.sort((x, y) => x[0] - y[0]);
      for (const [, k, i] of tranches) tranche(brins[k], i, Math.min(brins[k].length - 1, i + 3), T, T.base[k], w);
      const liens = borner(G - 2);
      if (liens > 0) {
        const sFin = bas >= 3 ? 1 : doux(borner((front - L) / bande));
        ligature(brins, 0.02 * L + w * 0.35, doux(borner(liens * 3)), w, T);
        ligature(brins, L - 0.02 * L - w * 0.35, borner((sFin - 0.6) / 0.4), w, T);
      }
    };

    const rgb = (t, o = 1) => `rgb(${t.map((v) => Math.round(v)).join(" ")}/${o})`;
    /** contour fermé d'un tronçon, bords décalés de ± k fois l'épaisseur (plus un liseré constant) */
    const ruban = (b, de, a, k0, k1, plus = 0) => {
      c.beginPath();
      for (let i = de; i <= a; i++) { const p = b[i], q = k1 * p.e + plus; i === de ? c.moveTo(p.x + p.nx * q, p.y + p.ny * q) : c.lineTo(p.x + p.nx * q, p.y + p.ny * q); }
      const rond = (p, sens, q0, q1) => {
        // bout arrondi aux vraies extrémités du brin
        const m = (q0 + q1) / 2, ry = (q1 - q0) / 2, tx = -p.ny * sens, ty = p.nx * sens;
        for (let t = 1; t < 9; t++) { const g = (t / 9) * Math.PI, co = Math.cos(g) * sens, si = Math.sin(g); c.lineTo(p.x + p.nx * (m + ry * co) + tx * ry * si * 0.8, p.y + p.ny * (m + ry * co) + ty * ry * si * 0.8); }
      };
      if (a === b.length - 1) rond(b[a], 1, k0 * b[a].e - plus, k1 * b[a].e + plus);
      for (let i = a; i >= de; i--) { const p = b[i], q = k0 * p.e - plus; c.lineTo(p.x + p.nx * q, p.y + p.ny * q); }
      if (de === 0) rond(b[0], -1, k0 * b[0].e - plus, k1 * b[0].e + plus);
      c.closePath();
    };
    // volume d'un brin : bandes de plus en plus claires, décalées vers la lumière [bas, haut, teinte]
    const BANDES = [[-0.5, 0.5, 0.3], [-0.38, 0.49, 0.18], [-0.26, 0.46, 0.08], [-0.1, 0.43, -0.03], [0.04, 0.39, -0.13], [0.16, 0.32, -0.24]];
    const tranche = (b, de, a, T, teinte, w) => {
      ruban(b, de, a, -0.5, 0.5, Math.max(0.5, w * 0.05));
      c.fillStyle = rgb(T.trait);
      c.fill();
      // plus un brin passe bas, plus il est dans l'ombre des autres
      const ombre = 0.46 * borner(-b[de].z) ** 1.2;
      for (const [k0, k1, m] of BANDES) {
        ruban(b, de, a, k0, k1);
        c.fillStyle = rgb(melanger(m >= 0 ? melanger(teinte, T.nuit, m) : melanger(teinte, T.jour, -m), T.nuit, ombre));
        c.fill();
      }
      // fibres en biais : chaque tranche dessine la portion qui la traverse
      if (r.fibres <= 0 || w < 5 || b.length < 3) return;
      const saut = Math.max(2, (w * 0.42) / (b[1].x - b[0].x)), etendue = saut * 1.9;
      c.beginPath();
      for (let q = Math.floor((de - etendue / 2) / saut); q <= (a + etendue / 2) / saut; q++) {
        let pose = false;
        for (let i = de; i <= a; i++) {
          const v = (i - q * saut) / etendue;
          if (Math.abs(v) > 0.5) { pose = false; continue; }
          const p = b[i], h = Math.sin(v * Math.PI) * 0.48 * p.e;
          pose ? c.lineTo(p.x + p.nx * h, p.y + p.ny * h) : c.moveTo(p.x + p.nx * h, p.y + p.ny * h);
          pose = true;
        }
      }
      c.lineCap = "butt";
      c.lineWidth = Math.max(0.6, w * 0.05);
      c.strokeStyle = rgb(melanger(melanger(teinte, T.nuit, 0.42), T.nuit, ombre), 0.5 * r.fibres);
      c.stroke();
    };
    /** bout effiloché du brin seul */
    const fibresLibres = (b, w, T, effil, force) => {
      const n = 9, der = b.at(-1);
      if (!der) return;
      c.lineCap = "round";
      for (let k = 0; k < n; k++) {
        const v = (k / (n - 1)) * 2 - 1, fin = 0.86 + 0.14 * Math.abs(Math.sin(k * 2.7 + 1)), graine = Math.sin(k * 5.3);
        c.beginPath();
        let pose = false;
        for (const p of b) {
          if (p.u < 0.5 || p.u > 0.5 + (fin - 0.5)) continue;
          const o = effil(p.u) * (1 - p.s) * force, q = (p.u - 0.5) / 0.5;
          const y = p.y + v * w * 0.34 * (1 - 0.4 * q) + o * w * (v * 1.35 * q ** 1.4 + graine * 0.3 * Math.sin(q * 5 + k)) + o * w * 0.35 * q * q;
          pose ? c.lineTo(p.x, y) : c.moveTo(p.x, y);
          pose = true;
        }
        c.lineWidth = w * (0.13 + 0.05 * Math.abs(graine));
        c.strokeStyle = rgb(melanger(T.base[0], k % 2 ? T.nuit : T.jour, k % 2 ? 0.28 : 0.12));
        c.stroke();
      }
    };
    /** quelques tours de fil qui serrent la corde */
    const ligature = (brins, x, force, w, T) => {
      if (force <= 0.01) return;
      let haut = Infinity, bas = -Infinity;
      for (const b of brins) for (const p of b) if (Math.abs(p.x - x) < w * 0.7 && p.y < H) { haut = Math.min(haut, p.y - p.e / 2); bas = Math.max(bas, p.y + p.e / 2); }
      if (haut > bas) return;
      const m = (haut + bas) / 2, h = Math.min(w * 1.6, (bas - haut) / 2 + w * 0.1), tours = 4, l = w * 0.3, teinte = melanger(T.base[1], T.nuit, 0.32);
      for (let i = 0; i < tours; i++) {
        // les tours se posent l'un après l'autre
        const pose = borner(force * tours - i);
        if (!pose) continue;
        const cx = x + (i - (tours - 1) / 2) * l * 0.96, hh = h * (1.12 - 0.12 * pose);
        c.globalAlpha = pose;
        const g = c.createLinearGradient(0, m - hh, 0, m + hh);
        g.addColorStop(0, rgb(melanger(teinte, T.nuit, 0.2)));
        g.addColorStop(0.26, rgb(melanger(teinte, T.jour, 0.32)));
        g.addColorStop(0.55, rgb(teinte));
        g.addColorStop(1, rgb(melanger(teinte, T.nuit, 0.5)));
        c.beginPath();
        c.ellipse(cx, m, l * 0.56, hh, 0.05, 0, TAU);
        c.fillStyle = g;
        c.fill();
        c.lineWidth = Math.max(0.5, w * 0.04);
        c.strokeStyle = rgb(T.nuit, 0.45);
        c.stroke();
      }
      c.globalAlpha = 1;
    };

    const arreter = () => { cancelAnimationFrame(image); image = 0; };
    const animer = () => { if (!image) { avant = 0; image = requestAnimationFrame(avancer); } };
    function avancer(h) {
      const debut = performance.now();
      const dt = avant ? Math.min(0.034, (h - avant) / 1000) : 1 / 60;
      avant = h;
      temps += dt;
      const avantG = G, vite = 1 + Math.max(0, Math.abs(but - G) - 1) * 0.8;
      G = but > G ? Math.min(but, G + (dt / r.duree) * vite) : Math.max(but, G - (dt / r.duree) * 1.5 * vite);
      // un niveau atteint : la corde se tend d'un coup sec et vibre à peine
      if (but > avantG && Math.floor(G) > Math.floor(avantG) && G >= 2) { vibre = 0.2; temps = 0; }
      vibre = vibre > 0.004 ? vibre * Math.exp(-dt / 0.11) : 0;
      dessiner();
      ctx.compter(performance.now() - debut);
      image = G !== but || vibre ? requestAnimationFrame(avancer) : 0;
    }
    const evaluer = () => {
      const v = juger(saisie.value);
      if (fige) { fige = false; }
      if (v.niveau !== but) racine.dispatchEvent(new CustomEvent("fx-solidite", { bubbles: true, detail: v }));
      but = v.niveau;
      if (ctx.mouvementReduit()) { arreter(); G = but; vibre = 0; dessiner(); }
      else if (G !== but) animer();
    };

    const couper = () => { scene.forEach(clearTimeout); scene = []; };
    const poser = (mot, etat) => { arreter(); vibre = 0; saisie.value = mot; but = juger(mot).niveau; G = etat ?? but; dessiner(); };
    // scénario : la frappe gagne un critère à la fois, la corde suit
    const scenario = () => {
      couper();
      fige = false;
      if (ctx.mouvementReduit()) return poser(DEMO);
      poser(DEMO.slice(0, 6));
      const instants = [250, 340, 430, /* pause */ 960, 1050, /* pause */ 1600, 1680, 1760, 1840, 1920, 2000];
      instants.forEach((ms, i) => scene.push(setTimeout(() => { saisie.value = DEMO.slice(0, 7 + i); evaluer(); }, ms)));
    };
    // repos : la tresse est en train de se faire, le troisième brin rejoint les deux autres
    const auRepos = () => { couper(); fige = !ctx.mouvementReduit(); poser(DEMO.slice(0, 11), fige ? 2.65 : undefined); };

    const ecoute = new AbortController();
    const o = { signal: ecoute.signal };
    racine.addEventListener("fx-tresse-repos", auRepos, o);
    racine.addEventListener("fx-tresse-scenario", scenario, o);
    saisie.addEventListener("input", () => { couper(); evaluer(); }, o);
    // la main sur le champ interrompt la démonstration ; le mot d'exemple est sélectionné, prêt à être remplacé
    saisie.addEventListener("focus", () => { if (scene.length || fige) { couper(); if (fige) { fige = false; animer(); } saisie.select(); } }, o);
    const veille = new MutationObserver(() => { if (!image) dessiner(); });
    veille.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    const taille = new ResizeObserver(() => { if (!image && zone.offsetWidth !== L) dessiner(); });
    taille.observe(zone);
    dessiner();

    return {
      regler(p) { r = { ...r, ...p }; if (!image) dessiner(); },
      rejouer: scenario,
      detruire() {
        ecoute.abort();
        veille.disconnect();
        taille.disconnect();
        couper();
        arreter();
        canvas.width = canvas.height = 0;
        canvas.remove();
        saisie.value = "";
        racine.classList.remove("fx-tresse");
        liberer();
      },
    };
  },
};

const lire = (hex) => { const v = parseInt(String(hex).replace("#", "").padEnd(6, "0").slice(0, 6), 16) || 0; return [(v >> 16) & 255, (v >> 8) & 255, v & 255]; };
const melanger = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);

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
