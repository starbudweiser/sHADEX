/**
 * Nuage de pixels : une image ou une icône devient des milliers de points animés.
 * Inspiré du hologramme d'attente de mPIXELS. Chaque effet « nuage-… » choisit un mouvement ;
 * tout le reste (échantillonnage, relief, choix d'image, boucle sobre) est ici.
 */

const CSS = `
.fx-nuage{position:relative}
.fx-nuage .nu-scene{position:relative;width:100%;height:100%;border-radius:10px;overflow:hidden;background:#141210}
.fx-nuage canvas{display:block;width:100%;height:100%}
.fx-nuage .nu-image{position:absolute;right:8px;bottom:8px;display:none;width:32px;height:32px;padding:7px;border:0;border-radius:8px;background:rgba(255,255,255,.1);color:#f2e9dc;cursor:pointer}
.fx-nuage.grande .nu-image{display:block}
.fx-nuage .nu-image:hover{background:rgba(255,255,255,.2)}
.fx-nuage.nu-depot .nu-scene{box-shadow:inset 0 0 0 2px rgba(255,196,107,.8)}
`;
const HTML = `<div class="nu-scene"><canvas></canvas><button type="button" class="nu-image" title="Image / Icon"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="m4 18 5-5 4 4 3-3 4 4"/></svg></button><input type="file" accept="image/*" hidden></div>`;

/** Icône d'exemple dessinée ici : une feuille et sa nervure. */
function icone() {
  const c = document.createElement("canvas");
  c.width = c.height = 200;
  const g = c.getContext("2d");
  const fond = g.createLinearGradient(40, 160, 170, 30);
  fond.addColorStop(0, "#c2641c");
  fond.addColorStop(1, "#ffd489");
  g.fillStyle = fond;
  g.fill(new Path2D("M38 162C22 88 72 28 176 24C178 128 120 184 38 162Z"));
  g.globalCompositeOperation = "destination-out";
  g.lineCap = "round";
  g.lineWidth = 9;
  g.stroke(new Path2D("M34 168C76 128 108 98 150 52M78 126l-4-34M106 98l36 2"));
  return c;
}

/** Points de l'image : fond écarté (transparence, sinon couleur du bord), léger relief bombé. */
function echantillonner(source, nombre) {
  const T = 180;
  const c = document.createElement("canvas");
  c.width = c.height = T;
  const g = c.getContext("2d", { willReadFrequently: true });
  const l = source.naturalWidth || source.width || T;
  const h = source.naturalHeight || source.height || T;
  const k = T / Math.max(l, h);
  g.drawImage(source, (T - l * k) / 2, (T - h * k) / 2, l * k, h * k);
  const d = g.getImageData(0, 0, T, T).data;
  const dedans = (x, y) => x >= (T - l * k) / 2 && x < (T + l * k) / 2 && y >= (T - h * k) / 2 && y < (T + h * k) / 2;
  let vides = 0;
  const bord = [0, 0, 0];
  let nb = 0;
  for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) {
    const i = (y * T + x) * 4;
    if (!dedans(x, y)) continue;
    if (d[i + 3] < 50) vides++;
    else if (!dedans(x - 3, y) || !dedans(x + 3, y) || !dedans(x, y - 3) || !dedans(x, y + 3)) {
      bord[0] += d[i]; bord[1] += d[i + 1]; bord[2] += d[i + 2]; nb++;
    }
  }
  const transparent = vides > l * k * h * k * 0.1;
  const fond = bord.map((v) => v / (nb || 1));
  const garder = (seuil) => {
    const liste = [];
    for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) {
      const i = (y * T + x) * 4;
      if (d[i + 3] < 90 || !dedans(x, y)) continue;
      if (!transparent && Math.hypot(d[i] - fond[0], d[i + 1] - fond[1], d[i + 2] - fond[2]) < seuil) continue;
      liste.push([x, y, i]);
    }
    return liste;
  };
  let liste = garder(34);
  /* sujet trop proche du fond : on garde toute l'image */
  if (liste.length < 500) liste = garder(-1);
  /* mélange stable, puis on ne garde que `nombre` points */
  let graine = 7;
  const alea = () => ((graine = (graine * 16807) % 2147483647) / 2147483647);
  for (let i = liste.length - 1; i > 0; i--) {
    const j = Math.floor(alea() * (i + 1));
    [liste[i], liste[j]] = [liste[j], liste[i]];
  }
  const n = Math.min(nombre, liste.length * 2);
  const P = [];
  for (let i = 0; i < n; i++) {
    const [x, y, o] = liste[i % liste.length];
    const lum = (0.299 * d[o] + 0.587 * d[o + 1] + 0.114 * d[o + 2]) / 255;
    const u = (x + alea() - T / 2) / (T / 2);
    const v = (y + alea() - T / 2) / (T / 2);
    P.push({ x: u, y: v, z: Math.sqrt(Math.max(0, 1 - (u * u + v * v) * 0.8)) * 0.22 + (lum - 0.5) * 0.12 - 0.1,
      r: d[o], g: d[o + 1], b: d[o + 2], lum, f: alea() * 6.283, h: alea() });
  }
  return P;
}

const rvb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) || 0);
const doux = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));

export const MOUVEMENTS = {
  /* relief qui pivote, balayage lumineux et bandes fines */
  hologramme(p, o, t, e) {
    const a = Math.sin(t * 0.65) * 0.5 + (e.cx ?? 0) * 0.5, c = Math.cos(a), s = Math.sin(a);
    o.x = p.x * c - p.z * s + Math.sin(t * 1.4 + p.f + p.y * 4) * 0.008 * e.force;
    o.z = p.x * s + p.z * c;
    o.y = p.y + Math.cos(t * 1.2 + p.f + p.x * 4) * 0.008 * e.force;
    const balai = -1.2 + ((t * 0.6) % 2.4);
    o.a = (0.55 + 0.25 * Math.sin(t * 4.6 + p.f * 3) + Math.max(0, 1 - Math.abs(p.y - balai) / 0.13) * 0.6) * (Math.floor((p.y + 1) * 60) % 4 ? 1 : 0.45);
  },
  /* les points fuient le curseur puis reprennent leur place */
  essaim(p, o, t, e) {
    const px = e.px ?? Math.cos(t * 0.9) * 0.45, py = e.py ?? Math.sin(t * 1.3) * 0.35;
    const dx = p.x - px, dy = p.y - py, q = Math.hypot(dx, dy) || 0.001;
    const k = doux(1 - q / 0.5) * 0.42 * e.force * (0.5 + p.h);
    p.ex = (p.ex ?? 0) + ((dx / q) * k - (p.ex ?? 0)) * 0.12;
    p.ey = (p.ey ?? 0) + ((dy / q) * k - (p.ey ?? 0)) * 0.12;
    o.x = p.x + p.ex + Math.sin(t * 2 + p.f) * 0.004;
    o.y = p.y + p.ey + Math.cos(t * 1.7 + p.f) * 0.004;
    o.z = p.z;
    o.a = 0.9;
  },
  /* les points arrivent en spirale, l'image tient, puis repart */
  vortex(p, o, t, e) {
    const c = t % 6, k = 1 - doux((c - p.h * 0.6) / 1.4) + doux((c - 4.6 - p.h * 0.4) / 1);
    const a = k * (3 + p.h * 2) * e.force, r = 1 + k * (0.5 + p.h) * e.force;
    const cos = Math.cos(a), sin = Math.sin(a);
    o.x = (p.x * cos - p.y * sin) * r;
    o.y = (p.x * sin + p.y * cos) * r;
    o.z = p.z + k * (p.h - 0.5);
    o.a = 1 - k * 0.75;
  },
  /* l'image s'égrène par le haut, tombe, puis se reforme */
  sable(p, o, t, e) {
    const c = t % 6.5, depart = 0.8 + (p.y + 1) * 0.7 + p.h * 0.4;
    const q = Math.max(0, c - depart), retour = doux((c - 4.8 - p.h * 0.3) / 1.2);
    const sol = 0.98 - p.h * 0.16;
    const chute = Math.min(sol - p.y, q * q * 0.9);
    o.x = p.x + Math.sin(p.f * 7) * Math.min(q, 0.8) * 0.16 * e.force * (1 - retour);
    o.y = p.y + Math.max(0, chute) * (1 - retour);
    o.z = p.z;
    o.a = q > 0 ? 0.55 + 0.45 * retour : 1;
  },
  /* une onde circulaire traverse l'image */
  onde(p, o, t, e) {
    const q = Math.hypot(p.x - (e.px ?? 0), p.y - (e.py ?? 0));
    const v = Math.sin(q * 9 - t * 3.4) * Math.exp(-q * 0.9);
    o.x = p.x * (1 + v * 0.05 * e.force);
    o.y = p.y * (1 + v * 0.05 * e.force);
    o.z = p.z + v * 0.16 * e.force;
    o.a = 0.68 + v * 0.6;
  },
};

export const PARAMETRES = [
  { cle: "points", nom: "Nombre de points", type: "plage", min: 1500, max: 14000, pas: 500, defaut: 8000 },
  { cle: "grain", nom: "Taille du point", type: "plage", min: 1, max: 3, pas: 1, defaut: 2 },
  { cle: "force", nom: "Ampleur", type: "plage", min: 0.2, max: 2, pas: 0.1, defaut: 1 },
  { cle: "teinte", nom: "Teinte", type: "couleur", defaut: "#ffc46b" },
  { cle: "origine", nom: "Couleurs de l'image", type: "interrupteur", defaut: false },
];
export const TEXTES_PARAMETRES = {
  en: { points: "Number of points", grain: "Point size", force: "Strength", teinte: "Tint", origine: "Image colours" },
  es: { points: "Número de puntos", grain: "Tamaño del punto", force: "Amplitud", teinte: "Tono", origine: "Colores de la imagen" },
  it: { points: "Numero di punti", grain: "Dimensione del punto", force: "Ampiezza", teinte: "Tinta", origine: "Colori dell'immagine" },
};
export const VUE = {
  html: HTML,
  css: (id) => `.vg-${id} .nu-scene{width:92%;height:92%}.vg-${id}.grande .nu-scene{width:94%;height:min(94%,460px)}`,
};

/** `mouvement` : clé de MOUVEMENTS ; `pose` : instant montré au repos. */
export function monterNuage(racine, reglages, ctx, mouvement, pose) {
  if (!document.getElementById("fx-nuage-css")) {
    const s = document.createElement("style");
    s.id = "fx-nuage-css";
    s.textContent = CSS;
    document.head.appendChild(s);
  }
  racine.classList.add("fx-nuage");
  if (!racine.querySelector("canvas")) racine.innerHTML = HTML;
  const grande = () => racine.classList.contains("grande");
  const canvas = racine.querySelector("canvas");
  const g = canvas.getContext("2d");
  const bouton = racine.querySelector(".nu-image");
  const fichier = racine.querySelector('input[type="file"]');
  let r = { ...reglages };
  let source = icone();
  let points = [];
  let tampon = null;
  let rafale = 0;
  let debut = 0;
  let dernier = 0;
  let visible = false;
  let jusqua = 0;
  const e = { force: 1 };
  const o = {};

  const dessiner = (t) => {
    const L = canvas.width, H = canvas.height;
    if (!L || !H || !tampon) return;
    const px = tampon.data;
    px.fill(0);
    const ech = Math.min(L, H) * 0.42, grain = r.grain;
    const [tr, tg, tb] = rvb(r.teinte);
    e.force = r.force;
    const fn = MOUVEMENTS[mouvement];
    for (const p of points) {
      fn(p, o, t, e);
      const persp = 2.8 / Math.max(1.2, 2.8 - o.z);
      const x = (L / 2 + o.x * persp * ech) | 0, y = (H / 2 + o.y * persp * ech) | 0;
      if (x < 0 || y < 0 || x > L - grain || y > H - grain) continue;
      const clair = 0.45 + p.lum * 0.75;
      const cr = r.origine ? p.r : tr * clair, cg = r.origine ? p.g : tg * clair, cb = r.origine ? p.b : tb * clair;
      const a = Math.min(255, Math.max(0, o.a * (0.75 + o.z) * 255));
      for (let j = 0; j < grain; j++) for (let i = 0; i < grain; i++) {
        const k = ((y + j) * L + x + i) * 4;
        px[k] = cr; px[k + 1] = cg; px[k + 2] = cb;
        px[k + 3] = Math.min(255, px[k + 3] + a);
      }
    }
    g.putImageData(tampon, 0, 0);
  };

  const actif = () => visible && !document.hidden && !document.documentElement.hasAttribute("data-fx-pause")
    && !ctx.mouvementReduit() && (grande() || performance.now() < jusqua);
  const boucle = (ms) => {
    rafale = 0;
    if (!actif()) { if (!grande() || ctx.mouvementReduit()) dessiner(pose); return; }
    if (ms - dernier >= 32) { dernier = ms; const d = performance.now(); dessiner((ms - debut) / 1000); ctx.compter(performance.now() - d); }
    rafale = requestAnimationFrame(boucle);
  };
  const lancer = () => { if (!rafale && actif()) { debut = performance.now() - pose * 1000; rafale = requestAnimationFrame(boucle); } };
  const charger = () => { points = echantillonner(source, r.points); dessiner(pose); lancer(); };

  const taille = () => {
    const L = Math.min(640, canvas.clientWidth), H = Math.round(L * canvas.clientHeight / (canvas.clientWidth || 1));
    if (L < 2 || H < 2) return;
    canvas.width = L; canvas.height = H;
    tampon = g.createImageData(L, H);
    dessiner(pose);
    lancer();
  };
  const ouvrir = (f) => {
    if (!f?.type.startsWith("image/")) return;
    const url = URL.createObjectURL(f);
    const img = new Image();
    img.onload = () => { source = img; charger(); URL.revokeObjectURL(url); };
    img.onerror = () => URL.revokeObjectURL(url);
    /* une URL de données passe la politique de sécurité de l'appli */
    const lecture = new FileReader();
    lecture.onload = () => { img.src = lecture.result; };
    lecture.readAsDataURL(f);
  };
  const bouger = (ev) => {
    const b = canvas.getBoundingClientRect();
    const ech = Math.min(b.width, b.height) * 0.42;
    e.px = (ev.clientX - b.left - b.width / 2) / ech;
    e.py = (ev.clientY - b.top - b.height / 2) / ech;
    e.cx = Math.max(-1, Math.min(1, e.px));
  };
  const sortir = () => { delete e.px; delete e.py; delete e.cx; };
  const clic = (ev) => { if (bouton.contains(ev.target)) fichier.click(); };
  const choix = () => { ouvrir(fichier.files[0]); fichier.value = ""; };
  const survole = (ev) => { ev.preventDefault(); racine.classList.add("nu-depot"); };
  const quitte = () => racine.classList.remove("nu-depot");
  const depot = (ev) => { ev.preventDefault(); quitte(); ouvrir(ev.dataTransfer.files[0]); };
  const ecoutes = [["pointermove", bouger], ["pointerleave", sortir], ["click", clic], ["dragover", survole], ["dragleave", quitte], ["drop", depot]];
  ecoutes.forEach(([n, f]) => racine.addEventListener(n, f));
  fichier.addEventListener("change", choix);
  const taillage = new ResizeObserver(taille);
  taillage.observe(canvas);
  const vue = new IntersectionObserver(([x]) => { visible = x.isIntersecting; lancer(); });
  vue.observe(canvas);
  document.addEventListener("visibilitychange", lancer);
  const pause = new MutationObserver(lancer);
  pause.observe(document.documentElement, { attributeFilter: ["data-fx-pause"] });
  charger();

  return {
    regler(n) {
      const avant = r.points;
      r = { ...r, ...n };
      if (r.points !== avant) charger();
      else dessiner(pose);
    },
    rejouer() { jusqua = performance.now() + 5000; visible = true; cancelAnimationFrame(rafale); rafale = 0; debut = performance.now(); if (actif()) rafale = requestAnimationFrame(boucle); },
    detruire() {
      cancelAnimationFrame(rafale);
      taillage.disconnect(); vue.disconnect(); pause.disconnect();
      document.removeEventListener("visibilitychange", lancer);
      ecoutes.forEach(([n, f]) => racine.removeEventListener(n, f));
      fichier.removeEventListener("change", choix);
      racine.classList.remove("fx-nuage", "nu-depot");
    },
  };
}
