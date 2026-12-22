/**
 * Socle des effets « Photos » : une image + une scène (zones décrites en JSON, voir dev/docs/SCENE_PHOTO.md) → des
 * masques adoucis lus par le shader. Aucun effet ne connaît d'image particulière : tout vient de la scène.
 *
 *   const instance = monterPhoto(racine, reglages, ctx, { id, fragment, zones, masques, flot, fond, exemple, uniformes });
 *
 * Réglages reconnus en plus de ceux de l'effet : `image` (adresse) et `scene` (objet), qui remplacent l'exemple.
 * Au repos, la photo d'origine est affichée telle quelle : rien n'est calculé avant la première image animée.
 */
import { dessiner, oublier } from "./gl.js";

export const TYPES = ["eau", "liquide", "surface", "filet", "caustique", "fenetre", "lumiere", "feuillage", "flamme", "reflet", "cache",
  "ciel", "herbe", "chaud", "sol", "pluie", "plan"];

const ZONES = 64, POINTS = 1000, POINTS_AXE = 100;

/** Nettoie une scène reçue de l'extérieur : garde les zones valides, dit pourquoi les autres sont écartées. */
export function normaliserScene(brut) {
  const alertes = [], zones = [];
  const nombre = (v) => typeof v === "number" && Number.isFinite(v);
  const borne = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  // une scène vient d'une IA ou d'un collage : au-delà de ces tailles, le calcul des masques figerait la fenêtre
  const ligne = (l, max = POINTS) => (Array.isArray(l) && l.length <= max && l.every((p) => Array.isArray(p) && nombre(p[0]) && nombre(p[1])) ? l.map((p) => [borne(p[0]), borne(p[1])]) : null);
  for (const [i, z] of (Array.isArray(brut?.zones) ? brut.zones.slice(0, ZONES) : []).entries()) {
    const points = ligne(z?.points);
    if (!TYPES.includes(z?.type)) { alertes.push(`zone ${i} : type inconnu « ${z?.type} »`); continue; }
    if (!points || points.length < 3) { alertes.push(`zone ${i} (${z.type}) : contour invalide`); continue; }
    const axe = ligne(z.axe, POINTS_AXE);
    if (z.type === "plan" && !nombre(z.distance)) { alertes.push(`zone ${i} (plan) : distance manquante`); continue; }
    if (z.type === "filet" && (!axe || axe.length < 2)) { alertes.push(`zone ${i} (filet) : axe manquant`); continue; }
    zones.push({
      type: z.type, points,
      intensite: nombre(z.intensite) ? borne(z.intensite) : 1,
      ...(nombre(z.adouci) && { adouci: borne(z.adouci, 0, 0.3) }),
      ...(nombre(z.horizon) && { horizon: borne(z.horizon, -1, 1) }),
      ...(nombre(z.pied) && { pied: borne(z.pied) }),
      ...(nombre(z.hauteur) && { hauteur: borne(z.hauteur, 0.05, 1) }),
      ...(nombre(z.distance) && { distance: borne(z.distance) }),
      ...(axe && { axe }),
      ...(ligne([z.impact]) && { impact: ligne([z.impact])[0] }),
    });
  }
  if (brut?.zones?.length > ZONES) alertes.push(`${ZONES} zones au plus : les suivantes sont ignorées`);
  if (!zones.length && !alertes.length) alertes.push("aucune zone");
  return { version: 1, zones, alertes };
}

/** Une scène convient-elle à un effet ? `besoins` : liste de groupes, il faut au moins un type de chaque groupe. */
export const convient = (scene, besoins) => besoins.every((g) => scene.zones.some((z) => g.includes(z.type)));

/** Début commun des fragments. y des uniformes et des coordonnées : 0 en BAS. Unité U : 1/1024 de la largeur. */
export const GLSL = `precision highp float;
uniform vec2 uR;uniform sampler2D uPhoto;uniform sampler2D uM1;uniform sampler2D uM2;uniform float uT;uniform float uA;
const float U=1./1024.;
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec2 h22(vec2 p){return vec2(h21(p),h21(p+71.7));}
/* bruit de valeur lissé (quintique), centré : -1..1, avec sa pente en yz */
vec3 bruit(vec2 p){vec2 i=floor(p),f=p-i;vec2 u=f*f*f*(f*(f*6.-15.)+10.),d=30.*f*f*(f*(f-2.)+1.);
 float a=h21(i),b=h21(i+vec2(1,0)),c=h21(i+vec2(0,1)),e=h21(i+1.);float k=a-b-c+e;
 return 2.*vec3(a+(b-a)*u.x+(c-a)*u.y+k*u.x*u.y-.5,d*(vec2(b-a,c-a)+k*u.yx));}
/* lecture bicubique (Catmull-Rom) : une photo décalée d'une fraction de pixel garde son piqué */
vec3 lire(vec2 uv){vec2 s=uv*uR,c=floor(s-.5)+.5,f=s-c;
 vec2 w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f);
 vec2 w12=w1+w2,t0=(c-1.)/uR,t3=(c+2.)/uR,t12=(c+w2/w12)/uR;
 vec3 o=texture2D(uPhoto,vec2(t12.x,t12.y)).rgb*w12.x*w12.y;
 o+=texture2D(uPhoto,vec2(t12.x,t0.y)).rgb*w12.x*w0.y+texture2D(uPhoto,vec2(t12.x,t3.y)).rgb*w12.x*w3.y;
 o+=texture2D(uPhoto,vec2(t0.x,t12.y)).rgb*w0.x*w12.y+texture2D(uPhoto,vec2(t3.x,t12.y)).rgb*w3.x*w12.y;
 return clamp(o/(1.-(w0.x+w3.x)*(w0.y+w3.y)),0.,1.);}
float lum(vec3 c){return dot(c,vec3(.299,.587,.114));}
`;

/* ---------- masques : polygones → image adoucie ---------- */

/** flou en boîte, 3 passes (proche d'un flou gaussien), sur place */
function flouter(v, l, h, r) {
  r = Math.round(r);
  if (r < 1) return v;
  const t = new Float32Array(v.length);
  const passe = (src, dst, n, m, pas, saut) => {
    const k = 1 / (2 * r + 1);
    for (let j = 0; j < m; j++) {
      const o = j * saut;
      const lire = (i) => src[o + Math.min(n - 1, Math.max(0, i)) * pas];
      let s = 0;
      for (let i = -r; i <= r; i++) s += lire(i);
      for (let i = 0; i < n; i++) { dst[o + i * pas] = s * k; s += lire(i + r + 1) - lire(i - r); }
    }
  };
  for (let i = 0; i < 3; i++) { passe(v, t, l, h, 1, l); passe(t, v, h, l, l, 1); }
  return v;
}

/** Peint des zones dans un tableau l × h. `bord` : "dedans" (rien ne dépasse du contour), "centre" ou "dehors". */
function peindre(zones, l, h, adouci, bord, ensemble = false) {
  const total = new Float32Array(l * h);
  // `ensemble` : les zones qui se touchent sont fondues en une seule avant l'adoucissement (pas de couture entre elles)
  for (const z of ensemble && zones.length ? [{ contours: zones.map((q) => q.points), intensite: Math.max(...zones.map((q) => q.intensite)) }] : zones) {
    const a = z.adouci ?? adouci;
    const r = (a * l) / 2;
    const marge = Math.ceil(r * 3) + 2; // la zone continue hors de l'image : pas de fondu sur le cadre
    const L = l + 2 * marge, H = h + 2 * marge;
    const c = document.createElement("canvas");
    c.width = L; c.height = H;
    const x = c.getContext("2d", { willReadFrequently: true });
    const loin = (v, n) => (v <= 0.002 ? -marge : v >= 0.998 ? n + marge : v * n) + marge;
    for (const points of z.contours ?? [z.points]) {
      x.beginPath();
      points.forEach((p) => x.lineTo(loin(p[0], l), loin(p[1], h)));
      x.closePath();
      x.fill();
    }
    const d = x.getImageData(0, 0, L, H).data;
    const v = new Float32Array(L * H);
    for (let i = 0; i < v.length; i++) v[i] = d[i * 4 + 3] / 255;
    flouter(v, L, H, r);
    const doux = (e) => { const q = Math.min(1, Math.max(0, e)); return q * q * (3 - 2 * q); };
    for (let j = 0; j < h; j++) for (let i = 0; i < l; i++) {
      let m = v[(j + marge) * L + i + marge];
      if (bord === "dedans") m = doux((m - 0.5) / 0.46);
      else if (bord === "dehors") m = doux(m / 0.5);
      const o = j * l + i;
      total[o] = Math.max(total[o], m * z.intensite);
    }
  }
  return total;
}

/** 3 tableaux (0..1) → canvas opaque */
function empaqueter(canaux, l, h) {
  const c = document.createElement("canvas");
  c.width = l; c.height = h;
  const x = c.getContext("2d"), im = x.createImageData(l, h);
  for (let i = 0; i < l * h; i++) {
    for (let k = 0; k < 3; k++) im.data[i * 4 + k] = canaux[k] ? canaux[k][i] * 255 + 0.5 : 0;
    im.data[i * 4 + 3] = 255;
  }
  x.putImageData(im, 0, 0);
  return c;
}

/**
 * Écoulement. rg : vitesse × 0,6 (y vers le HAUT, 128 = nul). b : avancement le long du filet (0 = source, 1 = impact)
 * dans un filet, proximité de l'impact ailleurs. Dans un filet, les lignes de courant épousent les deux rives du contour :
 * la matière s'écarte dans les renflements et se resserre dans les étranglements. Dans un liquide : deux rouleaux qui
 * plongent sous l'impact et remontent le long des bords.
 */
function ecoulement(scene, l, h) {
  const vx = new Float32Array(l * h), vy = new Float32Array(l * h), b = new Float32Array(l * h);
  const filets = scene.zones.filter((z) => z.type === "filet");
  const boite = (pts, m = 0) => {
    const x = pts.map((p) => p[0] * l), y = pts.map((p) => p[1] * h);
    return [Math.max(0, Math.floor(Math.min(...x)) - m), Math.min(l, Math.ceil(Math.max(...x)) + m), Math.max(0, Math.floor(Math.min(...y)) - m), Math.min(h, Math.ceil(Math.max(...y)) + m)];
  };
  for (const z of scene.zones.filter((z) => z.type === "liquide")) {
    const [x0, x1, y0, y1] = boite(z.points);
    const but = z.impact ?? filets[0]?.axe.at(-1);
    const xi = Math.min(x1 - 8, Math.max(x0 + 8, but ? but[0] * l : (x0 + x1) / 2));
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
      const gauche = x < xi, W = gauche ? xi - x0 : x1 - xi, H = y1 - y0;
      const u = gauche ? (x - x0) / W : (x1 - x) / W, v = (y - y0) / H, i = y * l + x;
      vx[i] = (gauche ? 1 : -1) * Math.sin(Math.PI * u) * Math.cos(Math.PI * v) * 0.8;
      vy[i] = Math.cos(Math.PI * u) * Math.sin(Math.PI * v) * 0.8;
    }
  }
  for (const z of filets) {
    const [ix, iy] = [z.axe.at(-1)[0] * l, z.axe.at(-1)[1] * h], s = 0.075 * l;
    for (let y = 0; y < h; y++) for (let x = 0; x < l; x++) b[y * l + x] = Math.max(b[y * l + x], Math.exp(-(((x - ix) ** 2) / (s * s) + ((y - iy) ** 2) / (s * s * 0.3))));
  }
  for (const z of filets) {
    const trace = z.axe.map((p) => [p[0] * l, p[1] * h]);
    const longueur = trace.reduce((s, p, i) => s + (i ? Math.hypot(p[0] - trace[i - 1][0], p[1] - trace[i - 1][1]) : 0), 0);
    const a = reechantillonner(trace, Math.max(2, longueur / 1500)), n = a.length;
    const c = z.points.map((p) => [p[0] * l, p[1] * h]);
    const lisser = (v, k) => v.map((_, i) => { let q = 0, m = 0; for (let j = -k; j <= k; j++) if (v[i + j] !== undefined) { q += v[i + j]; m++; } return q / m; });
    const k = Math.min(8, n >> 2);
    const ax = lisser(a.map((p) => p[0]), k), ay = lisser(a.map((p) => p[1]), k);
    const pente = (v, i) => (v[Math.min(n - 1, i + 1)] - v[Math.max(0, i - 1)]);
    const T = ax.map((_, i) => { const x = pente(ax, i), y = pente(ay, i), q = Math.hypot(x, y) || 1; return [x / q, y / q]; });
    // distance de l'axe à chaque rive, le long de la normale (-Ty, Tx)
    const rive = (i, sens) => {
      const dx = -T[i][1] * sens, dy = T[i][0] * sens;
      let mieux = Infinity;
      c.forEach((p, j) => {
        const q = c[(j + 1) % c.length], ex = q[0] - p[0], ey = q[1] - p[1], det = dx * ey - dy * ex;
        if (Math.abs(det) < 1e-9) return;
        const px = p[0] - ax[i], py = p[1] - ay[i], t = (px * ey - py * ex) / det, u = (px * dy - py * dx) / det;
        if (t > 0 && u >= 0 && u <= 1) mieux = Math.min(mieux, t);
      });
      return mieux;
    };
    const combler = (v) => { const ok = v.filter(Number.isFinite).sort((p, q) => p - q), med = ok[ok.length >> 1] ?? 5; return lisser(v.map((q) => (Number.isFinite(q) ? Math.min(q, med * 2.5) : med)), 3); };
    const d1 = combler(ax.map((_, i) => rive(i, 1))), d0 = combler(ax.map((_, i) => rive(i, -1)));
    const [x0, x1, y0, y1] = boite(z.points, 4);
    const px = new Float32Array(l * h), py = new Float32Array(l * h), poids = new Float32Array(l * h);
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
      let i = 0, mieux = Infinity;
      for (let j = 0; j < n; j++) { const d = (x - ax[j]) ** 2 + (y - ay[j]) ** 2; if (d < mieux) { mieux = d; i = j; } }
      const N = [-T[i][1], T[i][0]], e = (x - ax[i]) * N[0] + (y - ay[i]) * N[1];
      if (e > d1[i] + 5 || e < -d0[i] - 5) continue;
      const f = Math.min(1, Math.max(0, (e + d0[i]) / (d0[i] + d1[i]))), pas = 2 * (i > 0 && i < n - 1 ? 2 : 1);
      const lat = Math.min(1, Math.max(-1, ((f * pente(d1, i) - (1 - f) * pente(d0, i)) / pas)));
      const o = y * l + x;
      px[o] = T[i][0] + N[0] * lat;
      py[o] = -(T[i][1] + N[1] * lat);
      poids[o] = 1;
      b[o] = i / (n - 1);
    }
    // léger lissage : le courant ne garde pas la trace des points de l'axe
    const w = poids.slice();
    for (const v of [px, py, w]) flouter(v, l, h, 0.0025 * l);
    for (let i = 0; i < w.length; i++) if (poids[i]) { vx[i] = px[i] / w[i]; vy[i] = py[i] / w[i]; }
  }
  const code = (v) => v.map((q) => (Math.max(-1, Math.min(1, q * 0.6)) * 127 + 128) / 255);
  return empaqueter([code(vx), code(vy), b], l, h);
}

/** ligne brisée → points régulièrement espacés */
function reechantillonner(pts, pas) {
  const sortie = [];
  for (let k = 0; k < pts.length - 1; k++) {
    const [a, c] = [pts[k], pts[k + 1]], n = Math.max(1, Math.round(Math.hypot(c[0] - a[0], c[1] - a[1]) / pas));
    for (let i = 0; i < n; i++) sortie.push([a[0] + ((c[0] - a[0]) * i) / n, a[1] + ((c[1] - a[1]) * i) / n]);
  }
  sortie.push(pts.at(-1));
  return sortie;
}

/** La matière d'une zone, étendue en douceur au-delà de son contour (ce qu'on verrait derrière un relief) : réductions
 * successives pondérées par le masque, puis chaque trou est rempli par le niveau plus petit. */
function prolonger(canaux, masque, l, h) {
  const niveaux = [{ l, h, p: masque, c: canaux.map((v) => v.map((q, i) => q * masque[i])) }];
  for (let n = niveaux[0]; n.l > 2 && n.h > 2; n = niveaux.at(-1)) {
    const L = n.l >> 1, H = n.h >> 1;
    const reduire = (v) => { const o = new Float32Array(L * H); for (let y = 0; y < H; y++) for (let x = 0; x < L; x++) { const i = 2 * y * n.l + 2 * x; o[y * L + x] = (v[i] + v[i + 1] + v[i + n.l] + v[i + n.l + 1]) / 4; } return o; };
    niveaux.push({ l: L, h: H, p: reduire(n.p), c: n.c.map(reduire) });
  }
  let dessous = null;
  for (const n of niveaux.reverse()) {
    n.c = n.c.map((v, k) => {
      const o = new Float32Array(n.l * n.h);
      for (let y = 0; y < n.h; y++) for (let x = 0; x < n.l; x++) {
        const i = y * n.l + x, p = Math.min(1, n.p[i] * 4), q = n.p[i] > 1e-4 ? v[i] / n.p[i] : 0;
        let f = q;
        if (dessous) {
          const X = Math.min(dessous.l - 1.001, Math.max(0, (x + 0.5) / 2 - 0.5)), Y = Math.min(dessous.h - 1.001, Math.max(0, (y + 0.5) / 2 - 0.5));
          const a = Math.floor(X), b = Math.floor(Y), u = X - a, w = Y - b, d = dessous.c[k], j = b * dessous.l + a;
          f = (d[j] * (1 - u) + d[j + 1] * u) * (1 - w) + (d[j + dessous.l] * (1 - u) + d[j + dessous.l + 1] * u) * w;
        }
        o[i] = f + (q - f) * p;
      }
      return o;
    });
    dessous = n;
  }
  return empaqueter(dessous.c, l, h);
}

/** Fond de comparaison : couleur moyenne à l'intérieur des zones, ou photo débarrassée de ses filets clairs. */
function fondDe(image, scene, spec, l, h) {
  const c = document.createElement("canvas");
  c.width = l; c.height = h;
  const x = c.getContext("2d", { willReadFrequently: true });
  x.imageSmoothingQuality = "high";
  x.drawImage(image, 0, 0, l, h);
  const d = x.getImageData(0, 0, l, h).data;
  const canaux = [0, 1, 2].map((k) => { const v = new Float32Array(l * h); for (let i = 0; i < v.length; i++) v[i] = d[i * 4 + k] / 255; return v; });
  if (spec.mode === "ouverture") {
    // seulement autour des zones concernées : le calcul reste court en pleine définition
    const r = Math.max(2, Math.round(spec.rayon * l)), pts = scene.zones.filter((z) => spec.types.includes(z.type)).flatMap((z) => z.points);
    if (!pts.length) return empaqueter(canaux, l, h);
    const x0 = Math.max(0, Math.floor(Math.min(...pts.map((p) => p[0])) * l) - 3 * r), x1 = Math.min(l, Math.ceil(Math.max(...pts.map((p) => p[0])) * l) + 3 * r);
    const y0 = Math.max(0, Math.floor(Math.min(...pts.map((p) => p[1])) * h) - 3 * r), y1 = Math.min(h, Math.ceil(Math.max(...pts.map((p) => p[1])) * h) + 3 * r);
    const L = x1 - x0, H = y1 - y0, t = new Float32Array(L * H);
    const extreme = (src, dst, f, pas, n, m, saut) => {
      for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) {
        let e = src[j * saut + i * pas];
        for (let q = Math.max(0, i - r); q <= Math.min(n - 1, i + r); q++) e = f(e, src[j * saut + q * pas]);
        dst[j * saut + i * pas] = e;
      }
    };
    const morceaux = canaux.map(() => new Float32Array(L * H)), clair = new Float32Array(L * H);
    canaux.forEach((v, k) => {
      const w = new Float32Array(L * H);
      for (let j = 0; j < H; j++) w.set(v.subarray((j + y0) * l + x0, (j + y0) * l + x1), j * L);
      morceaux[k].set(w);
      for (const f of [Math.min, Math.max]) { extreme(w, t, f, 1, L, H, L); extreme(t, w, f, L, H, L, 1); }
      for (let i = 0; i < w.length; i++) clair[i] += (morceaux[k][i] - w[i]) * [0.299, 0.587, 0.114][k];
    });
    // les filets clairs sont effacés et rebouchés avec la matière voisine ; tout le reste garde les pixels de la photo
    const m = clair.map((e) => { const q = Math.min(1, Math.max(0, (e - 0.045) / 0.05)); return q * q * (3 - 2 * q); });
    const grossir = Math.max(1, Math.round(0.0025 * l));
    const large = new Float32Array(m.length);
    for (let y = 0; y < H; y++) for (let x = 0; x < L; x++) {
      let e = 0;
      for (let b = -grossir; b <= grossir; b++) for (let a = -grossir; a <= grossir; a++) { const X = x + a, Y = y + b; if (X >= 0 && Y >= 0 && X < L && Y < H) e = Math.max(e, m[Y * L + X]); }
      large[y * L + x] = e;
    }
    flouter(large, L, H, 0.002 * l);
    const libre = large.map((q) => (1 - q) ** 2 + 1e-4), poids = flouter(libre.slice(), L, H, 0.006 * l);
    canaux.forEach((v, k) => {
      const s = flouter(morceaux[k].map((q, i) => q * libre[i]), L, H, 0.006 * l);
      for (let y = 0; y < H; y++) for (let x = 0; x < L; x++) { const i = y * L + x; v[(y + y0) * l + x + x0] += (s[i] / poids[i] - morceaux[k][i]) * large[i]; }
    });
    return empaqueter(canaux, l, h);
  }
  if (spec.mode === "prolonge") return prolonger(canaux, peindre(scene.zones.filter((z) => spec.types.includes(z.type)), l, h, 0.004, "dedans"), l, h);
  const sortie = canaux.map((v) => v.slice());
  for (const types of spec.groupes) {
    const zones = scene.zones.filter((z) => types.includes(z.type));
    if (!zones.length) continue;
    const m = peindre(zones, l, h, 0, "centre"), poids = flouter(m.slice(), l, h, spec.rayon * l);
    canaux.forEach((v, k) => {
      const s = flouter(v.map((q, i) => q * m[i]), l, h, spec.rayon * l);
      for (let i = 0; i < s.length; i++) if (m[i] > 0.01 && poids[i] > 1e-3) sortie[k][i] = s[i] / poids[i];
    });
  }
  return empaqueter(sortie, l, h);
}

/* ---------- montage ---------- */

const CSS = `
.fx-photo [data-fx-photo]{position:relative;overflow:hidden}
.fx-photo [data-fx-photo]>img,.fx-photo-toile{display:block;width:100%;height:100%;object-fit:cover}
.fx-photo-toile{position:absolute;inset:0;pointer-events:none}
`;

/** Vue commune : une photo encadrée. */
export const vuePhoto = (id, image) => ({
  html: `<div data-fx-photo><img src="../labo/illustrations/${image}" alt=""></div>`,
  css: `.vg-${id} [data-fx-photo]{width:88%;aspect-ratio:8/5;border-radius:12px;background:var(--surface-raised);box-shadow:0 0 0 1px var(--border),0 10px 24px rgba(0,0,0,.22)}
.vg-${id}.grande [data-fx-photo]{width:min(94%,900px);border-radius:16px}`,
});

const LARGEUR = 900, PAS = 1000 / 30, MONTEE = 1.1, DESCENTE = 0.7, DEMO = 7000;

export function monterPhoto(racine, reglages, ctx, def) {
  const hote = racine.matches("[data-fx-photo]") ? racine : racine.querySelector("[data-fx-photo]");
  const img = hote?.querySelector("img");
  const inerte = { regler() {}, rejouer() {}, detruire() {}, etat: () => ({ actif: false, alertes: ["aucune image"] }) };
  if (!img) return inerte;
  const liberer = injecter("fx-photo-css", CSS);
  racine.classList.add("fx-photo");
  const toile = document.createElement("canvas");
  toile.className = "fx-photo-toile";
  toile.setAttribute("aria-hidden", "true");
  toile.style.visibility = "hidden";
  hote.append(toile);

  const origine = img.getAttribute("src");
  const vignette = racine.classList.contains("vg") && !racine.classList.contains("grande");
  let r = { ...reglages };
  let scene = null, apte = false;     // scène nettoyée, et assez complète pour cet effet
  let calques = null, source = null;  // textures : par scène, et par taille
  let frame = 0, avant = 0, temps = def.depart ?? 20, force = 0, survol = false, visible = false, demo = 0, echec = false;

  const calme = () => ctx.mouvementReduit() || Boolean(racine.closest("[data-fx-reduit]"));
  const veut = () => apte && !echec && visible && !document.hidden && !document.documentElement.hasAttribute("data-fx-pause") && r.anime !== false && !calme() && (!vignette || survol || performance.now() < demo);

  const jeter = () => { for (const c of Object.values(calques ?? {})) oublier(c); calques = null; };
  const jeterSource = () => { if (source) oublier(source); source = null; };
  const choisir = () => {
    const ex = def.exemple(r);
    scene = normaliserScene(r.scene ?? ex.scene);
    apte = convient(scene, def.besoins);
    if (scene.alertes.length) console.warn(`${def.id} :`, scene.alertes.join(" ; "));
    const adresse = r.image ?? (ex.image ? new URL(`illustrations/${ex.image}`, import.meta.url).href : origine);
    if (adresse && img.getAttribute("src") !== adresse) img.src = adresse;
    jeter(); jeterSource();
    toile.style.visibility = "hidden";
    echec = false;
  };

  /** masques calculés une fois par scène, à la première image animée */
  const preparer = () => {
    const l = Math.min(1024, img.naturalWidth), h = Math.max(2, Math.round((l * img.naturalHeight) / img.naturalWidth));
    const canal = (c) => {
      if (!c) return null;
      // `calcul` : un effet peut tirer autre chose qu'un simple masque de ses zones (éloignement, souplesse…)
      const zones = scene.zones.filter((z) => c.types.includes(z.type));
      const m = c.calcul ? c.calcul(zones, l, h, { peindre, flouter }) : peindre(zones, l, h, c.adouci, c.bord ?? "dedans", c.ensemble);
      if (c.sansCache) return m;
      if (c.types.includes("cache")) return m;
      const otes = scene.zones.filter((z) => z.type === "cache" || c.sauf?.includes(z.type));
      if (otes.length) { const o = peindre(otes, l, h, c.adouciCache ?? 0.004, "dehors"); for (let i = 0; i < m.length; i++) m[i] *= 1 - o[i]; }
      return m;
    };
    calques = {};
    def.masques.forEach((m, i) => (calques[`uM${i + 1}`] = empaqueter(m.map(canal), l, h)));
    if (def.flot) calques.uFlot = ecoulement(scene, l, h);
    if (def.fond) calques.uFond = def.fond.mode === "ouverture" ? fondDe(img, scene, def.fond, l, h) : fondDe(img, scene, def.fond, l >> 1, h >> 1);
  };
  /** la photo réduite à la taille exacte du canvas : hors des zones, le rendu est identique à la photo */
  const ajuster = () => {
    const b = hote.getBoundingClientRect(), a = img.naturalWidth / img.naturalHeight;
    const large = Math.max(hote.clientWidth, hote.clientHeight * a) || b.width;
    const l = Math.round(Math.min(LARGEUR, img.naturalWidth, large * Math.min(window.devicePixelRatio || 1, 2))), h = Math.round(l / a);
    if (l < 8 || h < 8) return false;
    if (source && source.width === l && source.height === h) return true;
    jeterSource();
    source = document.createElement("canvas");
    source.width = l; source.height = h;
    const x = source.getContext("2d");
    x.imageSmoothingQuality = "high";
    x.fillRect(0, 0, l, h);
    x.drawImage(img, 0, 0, l, h);
    toile.width = l; toile.height = h;
    return true;
  };
  const peindreImage = () => {
    if (!img.complete || !img.naturalWidth || !ajuster()) return false;
    if (!calques) preparer();
    const e = force * force * (3 - 2 * force);
    const ok = dessiner(toile, def.fragment, { uPhoto: source, ...calques, uT: temps, uA: e, ...def.uniformes(r, scene, temps) });
    if (ok) toile.style.visibility = "";
    return ok;
  };

  const image = (t) => {
    frame = 0;
    const va = veut();
    if (!va && force <= 0) { avant = 0; return; }
    if (avant && t - avant < PAS - 4) return relancer(); // 30 images par seconde au plus
    const dt = avant ? Math.min(0.1, (t - avant) / 1000) : 1 / 30;
    avant = t;
    // l'effet monte et redescend en douceur : au repos, l'image est exactement la photo
    force = calme() || !apte ? 0 : Math.min(1, Math.max(0, force + (va ? dt / (def.montee ?? MONTEE) : -dt / DESCENTE)));
    temps += dt * (r.vitesse ?? 1);
    const t0 = performance.now();
    try { if (!peindreImage() && img.complete) echec = true; }
    catch (e) { console.error(def.id, e); echec = true; toile.style.visibility = "hidden"; force = 0; }
    ctx.compter(performance.now() - t0);
    if (va || force > 0) relancer();
    else avant = 0;
  };
  const relancer = () => { if (!frame && !document.hidden) frame = requestAnimationFrame(image); };
  const reveiller = () => { if (veut() || force > 0) relancer(); };

  const entrer = () => { survol = true; reveiller(); };
  const sortir = () => { survol = false; demo = 0; };
  const cacher = () => { if (document.hidden) { cancelAnimationFrame(frame); frame = 0; avant = 0; } else reveiller(); };
  const charger = () => { jeter(); jeterSource(); reveiller(); };
  racine.addEventListener("pointerenter", entrer);
  racine.addEventListener("pointerleave", sortir);
  document.addEventListener("visibilitychange", cacher);
  img.addEventListener("load", charger);
  const vue = new IntersectionObserver((l) => { visible = l.at(-1).isIntersecting; reveiller(); });
  vue.observe(hote);
  const theme = new MutationObserver(reveiller);
  for (const n of [document.documentElement, document.body]) theme.observe(n, { attributes: true, attributeFilter: ["data-fx-reduit", "data-fx-pause"] });
  choisir();
  reveiller();

  return {
    regler(n) {
      const change = ["image", "scene", ...(def.choix ?? [])].some((k) => k in n && n[k] !== r[k]);
      r = { ...r, ...n };
      if (change) choisir();
      reveiller();
    },
    rejouer() { demo = performance.now() + DEMO; reveiller(); },
    /** pour l'interface : l'effet s'applique-t-il à cette scène, et sinon pourquoi */
    etat: () => ({ actif: apte && !echec, alertes: scene.alertes }),
    /** masques calculés (canvas uM1, uM2…), pour afficher les zones par-dessus la photo ; null avant la première image */
    masques: () => calques,
    /** pour les essais : une image à un instant donné, effet à pleine force */
    figer(t) { cancelAnimationFrame(frame); frame = 0; visible = false; temps = t; force = 1; const ok = peindreImage(); force = 0; return ok; },
    detruire() {
      cancelAnimationFrame(frame);
      frame = 0;
      vue.disconnect(); theme.disconnect();
      racine.removeEventListener("pointerenter", entrer);
      racine.removeEventListener("pointerleave", sortir);
      document.removeEventListener("visibilitychange", cacher);
      img.removeEventListener("load", charger);
      if (origine !== null && img.getAttribute("src") !== origine) img.src = origine;
      jeter(); jeterSource();
      toile.remove();
      racine.classList.remove("fx-photo");
      liberer();
    },
  };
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
