/**
 * Détacher une matière de son fond, pour la bouger sans entraîner le décor. Une fois par scène, sur le processeur :
 *   matte   : ce qui appartient à la plante ou au liquide (couleur et clarté apprises dans la photo, à l'intérieur des zones)
 *   fond    : la photo, rebouchée derrière la matière avec les pixels voisins du décor
 * Le shader recompose : matière déplacée + (1 − matte déplacée) × fond immobile. Sans déplacement, c'est la photo exacte.
 * Dans le doute, un pixel est rangé dans le décor : une feuille oubliée reste immobile, une barrière qui ondule se voit.
 *
 *   const m = matiere(racine, (px, scene, l, h) => ({ uMat: canvas, uDecor: canvas }));   // dans l'effet
 *   uniformes: (r, scene) => ({ ...m.textures(scene) })   puis   m.jeter() au démontage
 */
import { oublier } from "./gl.js";

/** Début commun des fragments : la recomposition. uMat.r = matte, uDecor = photo rebouchée, uMat.g = là où elle l'est. */
export const GLSL_MATIERE = `
uniform sampler2D uMat;uniform sampler2D uDecor;
/* le décor immobile ; p0 = couleur de la photo à cet endroit */
vec3 decor(vec2 p,vec3 p0){return mix(p0,texture2D(uDecor,p).rgb,texture2D(uMat,p).g);}
/* la matière seule au point p, prémultipliée ; a = sa matte */
vec3 detachee(vec2 p,out float a){a=texture2D(uMat,p).r;if(a<.004){a=0.;return vec3(0.);}vec3 c=lire(p);return clamp(c-(1.-a)*decor(p,c),0.,1.);}
`;

/** Textures calculées une fois par scène et par image. */
export function matiere(racine, calculer) {
  let cle = null, adresse = null, textures = null;
  const jeter = () => { for (const c of Object.values(textures ?? {})) if (c instanceof HTMLCanvasElement) oublier(c); textures = null; cle = null; };
  return {
    jeter,
    textures(scene) {
      const img = (racine.matches("[data-fx-photo]") ? racine : racine.querySelector("[data-fx-photo]")).querySelector("img");
      if (cle === scene && adresse === img.src) return textures;
      jeter();
      const l = Math.min(1024, img.naturalWidth), h = Math.max(2, Math.round((l * img.naturalHeight) / img.naturalWidth));
      textures = calculer(pixels(img, l, h), scene, l, h);
      cle = scene; adresse = img.src;
      return textures;
    },
  };
}

/* ---------- outils ---------- */

const borne = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const doux = (a, b, v) => { const q = borne((v - a) / (b - a)); return q * q * (3 - 2 * q); };

/** photo → trois tableaux 0..1 */
export function pixels(img, l, h) {
  const c = document.createElement("canvas");
  c.width = l; c.height = h;
  const x = c.getContext("2d", { willReadFrequently: true });
  x.imageSmoothingQuality = "high";
  x.fillRect(0, 0, l, h);
  x.drawImage(img, 0, 0, l, h);
  const d = x.getImageData(0, 0, l, h).data;
  return [0, 1, 2].map((k) => { const v = new Float32Array(l * h); for (let i = 0; i < v.length; i++) v[i] = d[i * 4 + k] / 255; return v; });
}

/** trois tableaux 0..1 → canvas opaque (un canal peut manquer) */
export function empaqueter(canaux, l, h) {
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

/** polygones → 0..1, sans fondu */
export function remplirZones(zones, l, h) {
  const v = new Float32Array(l * h);
  if (!zones.length) return v;
  const c = document.createElement("canvas");
  c.width = l; c.height = h;
  const x = c.getContext("2d", { willReadFrequently: true });
  for (const z of zones) { x.beginPath(); z.points.forEach((p) => x.lineTo(p[0] * l, p[1] * h)); x.closePath(); x.fill(); }
  const d = x.getImageData(0, 0, l, h).data;
  for (let i = 0; i < v.length; i++) v[i] = d[i * 4 + 3] / 255;
  return v;
}

/** moyenne en boîte (2 passes), nouvelle copie */
export function moyenne(v, l, h, r) {
  r = Math.max(1, Math.round(r));
  let a = v.slice(), t = new Float32Array(v.length);
  const passe = (src, dst, n, m, pas, saut) => {
    const k = 1 / (2 * r + 1);
    for (let j = 0; j < m; j++) {
      const o = j * saut;
      const lire = (i) => src[o + (i < 0 ? 0 : i >= n ? n - 1 : i) * pas];
      let s = 0;
      for (let i = -r; i <= r; i++) s += lire(i);
      for (let i = 0; i < n; i++) { dst[o + i * pas] = s * k; s += lire(i + r + 1) - lire(i - r); }
    }
  };
  for (let i = 0; i < 2; i++) { passe(a, t, l, h, 1, l); passe(t, a, h, l, l, 1); }
  return a;
}

/** extrême (Math.max = grossir, Math.min = amincir) dans un carré de rayon r */
export function etendre(v, l, h, r, f = Math.max) {
  const t = new Float32Array(v.length), o = new Float32Array(v.length);
  for (let y = 0; y < h; y++) for (let x = 0; x < l; x++) { let e = v[y * l + x]; for (let q = Math.max(0, x - r); q <= Math.min(l - 1, x + r); q++) e = f(e, v[y * l + q]); t[y * l + x] = e; }
  for (let y = 0; y < h; y++) for (let x = 0; x < l; x++) { let e = t[y * l + x]; for (let q = Math.max(0, y - r); q <= Math.min(h - 1, y + r); q++) e = f(e, t[q * l + x]); o[y * l + x] = e; }
  return o;
}

/** Prolonge les pixels sûrs (poids 1) dans les trous (poids 0), du plus proche au plus lointain. */
export function reboucher(canaux, poids, l, h) {
  const niveaux = [{ l, h, p: poids, c: canaux.map((v) => v.map((q, i) => q * poids[i])) }];
  for (let n = niveaux[0]; n.l > 2 && n.h > 2; n = niveaux.at(-1)) {
    const L = (n.l + 1) >> 1, H = (n.h + 1) >> 1;
    const reduire = (v) => {
      const o = new Float32Array(L * H);
      for (let y = 0; y < H; y++) for (let x = 0; x < L; x++) {
        const a = 2 * x, b = Math.min(n.l - 1, a + 1), i = 2 * y * n.l, j = Math.min(n.h - 1, 2 * y + 1) * n.l;
        o[y * L + x] = (v[i + a] + v[i + b] + v[j + a] + v[j + b]) / 4;
      }
      return o;
    };
    niveaux.push({ l: L, h: H, p: reduire(n.p), c: n.c.map(reduire) });
  }
  let dessous = null;
  for (const n of niveaux.reverse()) {
    n.c = n.c.map((v, k) => {
      const o = new Float32Array(n.l * n.h);
      for (let y = 0; y < n.h; y++) for (let x = 0; x < n.l; x++) {
        const i = y * n.l + x, p = Math.min(1, n.p[i] * 4), q = n.p[i] > 1e-5 ? v[i] / n.p[i] : 0;
        let f = q;
        if (dessous && p < 1) {
          const X = borne((x + 0.5) / 2 - 0.5, 0, dessous.l - 1), Y = borne((y + 0.5) / 2 - 0.5, 0, dessous.h - 1);
          const a = Math.min(dessous.l - 2, Math.floor(X)), b = Math.min(dessous.h - 2, Math.floor(Y)), u = X - a, w = Y - b, d = dessous.c[k], j = b * dessous.l + a;
          f = (d[j] * (1 - u) + d[j + 1] * u) * (1 - w) + (d[j + dessous.l] * (1 - u) + d[j + dessous.l + 1] * u) * w;
        }
        o[i] = f + (q - f) * p;
      }
      return o;
    });
    dessous = n;
  }
  return dessous.c;
}

/**
 * Matte fine à partir de semis sûrs : `f` (matière) et `d` (décor) valent 0 ou 1, le reste est la lisière.
 * Rend { a, decor } : la matte est assez forte partout pour que la matière prémultipliée reste une couleur possible.
 */
export function lisiere(px, f, d, l, h) {
  const F = reboucher(px, f, l, h), D = reboucher(px, d, l, h);
  const a = new Float32Array(l * h);
  for (let i = 0; i < a.length; i++) {
    if (d[i]) { for (let k = 0; k < 3; k++) D[k][i] = px[k][i]; continue; }
    let n = 0, s = 0, mini = 0;
    for (let k = 0; k < 3; k++) {
      const e = F[k][i] - D[k][i], g = px[k][i] - D[k][i];
      n += e * g; s += e * e;
      mini = Math.max(mini, g > 0 ? g / (1.001 - D[k][i]) : -g / (D[k][i] + 0.001));
    }
    a[i] = f[i] ? 1 : borne(Math.max(mini, s > 0.004 ? n / s : 0.5));
    if (a[i] < 0.02) { a[i] = 0; for (let k = 0; k < 3; k++) D[k][i] = px[k][i]; }
  }
  return { a, decor: D };
}

/** Couleurs dominantes de la photo (k-moyennes) : rend l'indice de groupe de chaque pixel et le centre des groupes. */
export function palette(px, l, h, k = 28) {
  const N = l * h, pas = Math.max(1, Math.floor(N / 16000)), T = [];
  // clarté, chaud/froid, vert/magenta : la teinte compte plus que la clarté
  const trait = (i) => { const [r, g, b] = [px[0][i], px[1][i], px[2][i]]; return [r * 0.3 + g * 0.59 + b * 0.11, (r - b) * 1.3, (g - (r + b) / 2) * 2]; };
  for (let i = pas >> 1; i < N; i += pas) T.push(trait(i));
  // départs éloignés les uns des autres : toujours le même résultat pour la même photo
  const C = [T[0].slice()], loin = new Float32Array(T.length).fill(Infinity);
  while (C.length < k) {
    const c = C.at(-1); let mieux = 0;
    T.forEach((t, i) => { loin[i] = Math.min(loin[i], (t[0] - c[0]) ** 2 + (t[1] - c[1]) ** 2 + (t[2] - c[2]) ** 2); if (loin[i] > loin[mieux]) mieux = i; });
    C.push(T[mieux].slice());
  }
  const proche = (t) => { let m = 0, e = Infinity; for (let j = 0; j < C.length; j++) { const c = C[j], q = (t[0] - c[0]) ** 2 + (t[1] - c[1]) ** 2 + (t[2] - c[2]) ** 2; if (q < e) { e = q; m = j; } } return m; };
  for (let tour = 0; tour < 7; tour++) {
    const S = C.map(() => [0, 0, 0, 0]);
    for (const t of T) { const s = S[proche(t)]; s[0] += t[0]; s[1] += t[1]; s[2] += t[2]; s[3]++; }
    S.forEach((s, j) => { if (s[3]) C[j] = [s[0] / s[3], s[1] / s[3], s[2] / s[3]]; });
  }
  const groupe = new Uint8Array(N);
  for (let i = 0; i < N; i++) groupe[i] = proche(trait(i));
  return { groupe, k: C.length };
}

/** Ce qui dépasse d'une ligne horizontale de rayon r : épis et tiges ressortent, mur, ciel et barrière s'effacent. */
function saillies(v, l, h, r) {
  const t = new Float32Array(l), o = new Float32Array(v.length), file = new Int32Array(l);
  // extrême glissant sur une ligne (file monotone) : même durée quel que soit r
  const glisser = (lire, ecrire, signe) => {
    let a = 0, b = 0;
    for (let x = 0; x < l + r; x++) {
      if (x < l) { const e = lire(x) * signe; while (b > a && lire(file[b - 1]) * signe <= e) b--; file[b++] = x; }
      if (x >= r) { while (file[a] < x - 2 * r) a++; ecrire(x - r, lire(file[a])); }
    }
  };
  for (let y = 0; y < h; y++) {
    const j = y * l, u = new Float32Array(l);
    glisser((x) => v[j + x], (x, e) => { t[x] = e; }, -1);
    glisser((x) => t[x], (x, e) => { u[x] = e; }, 1);
    for (let x = 0; x < l; x++) o[j + x] = v[j + x] - u[x];
  }
  return o;
}

/** Efface de v les taches (pixels > 0,5 qui se touchent) moins hautes que `haut` ou plus étalées que dressées ; un plumet
 * bien clair a droit à moins de hauteur. */
function elaguer(v, clair, l, h, haut) {
  const vu = new Uint8Array(v.length), pile = new Int32Array(v.length);
  for (let i = 0; i < v.length; i++) {
    if (vu[i] || v[i] <= 0.5) continue;
    let n = 0, lu = 0, x0 = l, x1 = 0, y0 = h, y1 = 0;
    pile[n++] = i; vu[i] = 1;
    while (lu < n) {
      const q = pile[lu++], x = q % l, y = (q / l) | 0;
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      for (const [a, b] of [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]]) {
        const j = b * l + a;
        if (a >= 0 && b >= 0 && a < l && b < h && !vu[j] && v[j] > 0.5) { vu[j] = 1; pile[n++] = j; }
      }
    }
    let lumiere = 0;
    for (let q = 0; q < n; q++) lumiere += clair[pile[q]] / n;
    const H = haut * (1 - 0.65 * doux(0.45, 0.62, lumiere));
    if (y1 - y0 < H || (lumiere < 0.52 && x1 - x0 > 2.2 * (y1 - y0) && y1 - y0 < 3 * H)) for (let q = 0; q < n; q++) v[pile[q]] = 0;
  }
}

/* ---------- plantes ---------- */

/**
 * Feuilles et herbes détachées de ce qu'on voit entre elles.
 * Feuilles : la couleur est-elle végétale, sombre sur le ciel, plus fréquente dans la zone qu'ailleurs dans la photo ?
 * Herbes : tiges et épis ressortent, plus dorés ou plus clairs, sur une ligne horizontale ; plus bas que la dernière chose
 * qui n'est pas une plante (ciel, mur, colline), l'herbe est prise en bloc.
 * Les masses sombres et épaisses (troncs, grosses branches) sont rangées dans le décor.
 */
export function detacherPlantes(px, scene, l, h) {
  const N = l * h, [R, V, B] = px;
  const de = (...t) => scene.zones.filter((z) => t.includes(z.type));
  const large = Math.round(0.016 * l);
  const feuilles = etendre(remplirZones(de("feuillage"), l, h), l, h, large), herbes = etendre(remplirZones(de("herbe"), l, h), l, h, large);
  const cache = etendre(remplirZones(de("cache"), l, h), l, h, 1);
  const clair = new Float32Array(N), vert = new Float32Array(N), dore = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const m = Math.max(R[i], V[i], B[i]) + 0.04;
    clair[i] = R[i] * 0.3 + V[i] * 0.59 + B[i] * 0.11;
    dore[i] = Math.min(R[i], V[i]) - B[i];
    vert[i] = Math.max(dore[i], 0.55 * (R[i] - B[i])) / m; // verts, ors et roux ; négatif pour le ciel
  }
  const P = new Float32Array(N), bois = new Float32Array(N);
  if (de("feuillage").length) {
    const { groupe, k } = palette(px, l, h);
    const S = Array.from({ length: k }, () => ({ f: 0, o: 0 }));
    let nf = 0, no = 0;
    for (let i = 0; i < N; i++) {
      if (cache[i] > 0.5) continue;
      if (feuilles[i] > 0.5) { S[groupe[i]].f++; nf++; } else if (herbes[i] < 0.5) { S[groupe[i]].o++; no++; }
    }
    const sur = Math.min(1, no / (0.12 * N)); // peu de décor hors des zones : cet indice ne vaut rien
    const rare = S.map((s) => sur * borne(Math.log((s.f / Math.max(1, nf) + 0.002) / (s.o / Math.max(1, no) + 0.002)), -2, 2));
    // relief fin : des arbres lointains et flous sont verts eux aussi, mais bien plus lisses que les feuilles nettes de la zone
    const m1 = moyenne(clair, l, h, 4), m2 = moyenne(clair.map((q) => q * q), l, h, 4), relief = m2.map((q, i) => Math.sqrt(Math.max(0, q - m1[i] * m1[i])));
    const vifs = [];
    for (let i = 0; i < N; i += 7) if (feuilles[i] > 0.5 && cache[i] < 0.5 && vert[i] > 0.3) vifs.push(relief[i]);
    const usuel = vifs.sort((a, b) => a - b)[vifs.length >> 1] ?? 0;
    for (let i = 0; i < N; i++) if (feuilles[i] > 0.5 && cache[i] < 0.5) {
      const flou = 1 - doux(0.18 * usuel, 0.45 * usuel, relief[i]);
      P[i] = 1 / (1 + Math.exp(-(1.1 * rare[groupe[i]] + 9 * (vert[i] - 0.17) + 5 * (0.4 - clair[i]) - 4 * flou * (1 - doux(0.4, 0.6, vert[i])))));
      bois[i] = vert[i] < 0.24 && clair[i] < 0.3 ? 1 : 0;
    }
  }
  if (de("herbe").length) {
    const r = Math.round(0.025 * l), sd = saillies(moyenne(dore, l, h, 1), l, h, r), sc = saillies(moyenne(clair, l, h, 1), l, h, r);
    // bas du décor visible, colonne par colonne : ciel, mur, colline (jamais doré ni vert, et assez étendu)
    const nu = new Float32Array(N), e = Math.max(2, Math.round(0.004 * l));
    for (let i = 0; i < N; i++) nu[i] = herbes[i] < 0.5 || (vert[i] < 0.13 && feuilles[i] < 0.5 && cache[i] < 0.5) ? 1 : 0;
    const net = etendre(nu, l, h, e, Math.min), bas = new Float32Array(l), voisin = Math.round(0.2 * l);
    for (let x = 0; x < l; x++) for (let y = h - 1; y >= 0; y--) if (net[y * l + x] && herbes[y * l + x] > 0.5) { bas[x] = y; break; }
    let seuil = new Float32Array(l), tiges = new Float32Array(N);
    for (let x = 0; x < l; x++) for (let q = Math.max(0, x - voisin); q <= Math.min(l - 1, x + voisin); q++) seuil[x] = Math.max(seuil[x], bas[q]);
    seuil = moyenne(seuil, l, 1, 0.05 * l);
    const marge = 0.025 * h, fondu = 0.17 * h;
    for (let y = 0; y < h; y++) for (let x = 0; x < l; x++) {
      const i = y * l + x;
      if (herbes[i] < 0.5 || cache[i] > 0.5) continue;
      // le bloc commence par les tiges les plus claires, puis gagne les creux : pas de couture en travers du champ
      const bloc = seuil[x] ? borne((y - seuil[x] - marge) / fondu) ** 1.5 * 0.3 : 0.3;
      tiges[i] = Math.max(doux(0.05, 0.16, sd[i] + bloc), doux(0.08, 0.2, sc[i]) * doux(0.14, 0.24, vert[i]));
    }
    // une tige est haute : les taches de lumière dans un arbre lointain, un cadre de fenêtre n'en sont pas
    elaguer(tiges, clair, l, h, 0.055 * h);
    for (let i = 0; i < N; i++) P[i] = Math.max(P[i], tiges[i]);
  }
  // troncs et grosses branches : sombres ou gris, et trop épais pour des feuilles
  const e = Math.max(3, Math.round(0.0055 * l));
  const tronc = etendre(etendre(moyenne(bois, l, h, 1).map((q) => (q > 0.6 ? 1 : 0)), l, h, e, Math.min), l, h, e + 1);
  // décision un peu lissée : une feuille ne se coupe pas en deux pour un reflet
  const doucie = moyenne(P, l, h, 1), f = new Float32Array(N), d = new Float32Array(N);
  for (let i = 0; i < N; i++) f[i] = 0.5 * P[i] + 0.5 * doucie[i] > 0.6 && !(tronc[i] && bois[i]) ? 1 : 0;
  const pres = etendre(f, l, h, 2);
  for (let i = 0; i < N; i++) d[i] = pres[i] ? 0 : 1;
  // brindilles et poussières prises pour du décor au milieu des feuilles : écartées, avec leur bord, si elles sont plus
  // sombres que le décor voisin (deux tours : le premier nettoie ce voisinage)
  const autour = moyenne(f, l, h, 0.01 * l);
  if (de("feuillage").length) for (let tour = 0; tour < 2; tour++) {
    const fond = reboucher(px, d, l, h).map((v) => moyenne(v, l, h, 5)), trait = new Float32Array(N);
    for (let i = 0; i < N; i++) if (d[i] && feuilles[i] > 0.5 && cache[i] < 0.5 && !tronc[i]) {
      const e = fond[0][i] * 0.3 + fond[1][i] * 0.59 + fond[2][i] * 0.11;
      if (autour[i] > 0.06 && e - clair[i] > (tour ? 0.07 : 0.11)) trait[i] = 1;
    }
    const t = etendre(trait, l, h, 1);
    for (let i = 0; i < N; i++) if (t[i] && feuilles[i] > 0.5) d[i] = 0;
  }
  const { a, decor } = lisiere(px, f, d, l, h);
  // aux abords d'un cache, la matte s'arrête net
  for (let i = 0; i < N; i++) if (cache[i] > 0.5) { a[i] = 0; for (let c = 0; c < 3; c++) decor[c][i] = px[c][i]; }
  const g = etendre(a.map((q) => (q > 0 ? 1 : 0)), l, h, 1);
  // près d'un tronc, les feuilles ralentissent : elles ne se décollent pas du bois
  const frein = moyenne(etendre(tronc.map((q, i) => (q && bois[i] ? 1 : 0)), l, h, Math.round(0.009 * l)), l, h, 0.012 * l).map((q) => Math.min(1, 1.15 * q));
  return { a, decor, g, frein };
}

/* ---------- liquide versé ---------- */

/** demi-largeur couverte par la carte du filet, en fraction de la largeur de l'image */
export const PORTEE_FILET = 0.05;

/**
 * Filet et liquide détachés du verre et du décor. Rend :
 *   sans  : la photo sans le filet ; decor : sans le filet ni la lisière haute du liquide (ce qu'on voit quand la surface baisse)
 *   matte : r = liquide, g = éclats fixes du verre devant le liquide, b = là où le filet a été effacé
 *   axe   : rg = normale au filet (y vers le HAUT), b = avancement 0..1
 *   rives : r = écart à l'axe (0,5 = dessus), g = demi-largeur photographiée, b = demi-largeur lissée ; unité PORTEE_FILET
 *   haut  : r = là où la surface peut monter et descendre
 *   elan  : longueur du filet, en fraction de la largeur ; finesse : longueur ÷ largeur ; rugueux : 0,3 lisse .. 1 torsadé
 */
export function detacherLiquide(px, scene, l, h) {
  const N = l * h, K = PORTEE_FILET * l, u = l / 1024;
  const de = (...t) => scene.zones.filter((z) => t.includes(z.type));
  const filets = de("filet"), jet = remplirZones(filets, l, h);
  const r1 = Math.max(1, Math.round(2 * u)), r2 = Math.max(2, Math.round(3 * u));
  const bin = (v, s = 0.5) => v.map((q) => (q > s ? 1 : 0));

  // 1. le filet : cœur sûr, décor sûr, lisière entre les deux
  const fJ = bin(etendre(jet, l, h, r1, Math.min)), dJ = bin(etendre(jet, l, h, r2)).map((q) => 1 - q);
  const J = lisiere(px, fJ, dJ, l, h), sans = J.decor;
  // derrière le filet, le décor se lit d'un bord à l'autre, ligne par ligne : le bord du verre passe sans se rompre
  for (let y = 0; y < h; y++) for (let x = 0; x < l; x++) {
    if (dJ[y * l + x]) continue;
    let b = x;
    while (b < l && !dJ[y * l + b]) b++;
    const g = x - 1, L = b - x;
    if (g >= 1 && b < l - 1 && L < 2 * K) for (let q = x; q < b; q++) {
      const t = (q - g) / (L + 1), o = y * l;
      for (let c = 0; c < 3; c++) {
        const v = (px[c][o + g] + px[c][o + g - 1]) / 2 * (1 - t) + (px[c][o + b] + px[c][o + b + 1]) / 2 * t;
        // la trame ligne à ligne se voit au milieu : on y revient au fond doux
        if (J.a[o + q] > 0) sans[c][o + q] += (v - sans[c][o + q]) * Math.min(1, 1.6 * Math.abs(2 * t - 1) + 0.2);
      }
    }
    x = b;
  }
  const efface = moyenne(etendre(J.a.map((q) => (q > 0 ? 1 : 0)), l, h, 1), l, h, 1);

  const nx = new Float32Array(N).fill(0.5), ny = new Float32Array(N).fill(0.5), av = new Float32Array(N);
  const ecart = new Float32Array(N).fill(1), large = new Float32Array(N), lisse = new Float32Array(N);
  let elan = 0.3, finesse = 10, rugueux = 1;
  for (const z of filets) {
    const trace = z.axe.map((p) => [p[0] * l, p[1] * h]), long = trace.reduce((s, p, i) => s + (i ? Math.hypot(p[0] - trace[i - 1][0], p[1] - trace[i - 1][1]) : 0), 0);
    const n = Math.max(12, Math.round(long / 1.5)), a = [];
    for (let i = 0, k = 1, fait = 0; i < n; i++) {
      const but = (i / (n - 1)) * long;
      for (; k < trace.length - 1; k++) { const q = Math.hypot(trace[k][0] - trace[k - 1][0], trace[k][1] - trace[k - 1][1]); if (fait + q >= but) break; fait += q; }
      const q = Math.hypot(trace[k][0] - trace[k - 1][0], trace[k][1] - trace[k - 1][1]) || 1, t = Math.min(1, (but - fait) / q);
      a.push([trace[k - 1][0] + (trace[k][0] - trace[k - 1][0]) * t, trace[k - 1][1] + (trace[k][1] - trace[k - 1][1]) * t]);
    }
    const lisser = (v, k) => v.map((_, i) => { let s = 0, m = 0; for (let j = -k; j <= k; j++) { const w = k + 1 - Math.abs(j), q = v[Math.min(n - 1, Math.max(0, i + j))]; s += w * q; m += w; } return s / m; });
    let ax = lisser(a.map((p) => p[0]), 6), ay = lisser(a.map((p) => p[1]), 6), T, g, d;
    const tangentes = () => { T = ax.map((_, i) => { const p = Math.max(0, i - 9), q = Math.min(n - 1, i + 9), x = ax[q] - ax[p], y = ay[q] - ay[p], m = Math.hypot(x, y) || 1; return [x / m, y / m]; }); };
    // où finit la matière de chaque côté de l'axe
    const rive = (i, sens) => {
      for (let q = 0; q < K * 0.8; q += 0.5) { const x = Math.round(ax[i] - T[i][1] * q * sens), y = Math.round(ay[i] + T[i][0] * q * sens); if (x < 0 || y < 0 || x >= l || y >= h || J.a[y * l + x] < 0.5) return q; }
      return K * 0.8;
    };
    for (let tour = 0; tour < 4; tour++) {
      tangentes();
      g = lisser(ax.map((_, i) => rive(i, -1)), 3); d = lisser(ax.map((_, i) => rive(i, 1)), 3);
      if (tour < 3) { const c = lisser(g.map((q, i) => (d[i] - q) / 2), 2); ax = ax.map((x, i) => x - T[i][1] * c[i]); ay = ay.map((y, i) => y + T[i][0] * c[i]); }
    }
    const w = g.map((q, i) => Math.max(1.5, (q + d[i]) / 2)), W = lisser(w, Math.round(n / 10));
    const moyenneW = W.reduce((s, q) => s + q, 0) / n;
    elan = long / l; finesse = long / (2 * moyenneW);
    // un filet lisse sur la photo ondule peu, un filet torsadé davantage
    rugueux = borne(0.3 + 9 * Math.sqrt(w.reduce((s, q, i) => s + (q / W[i] - 1) ** 2, 0) / n) - 0.25, 0.3, 1);
    const x0 = Math.max(0, Math.floor(Math.min(...ax) - K)), x1 = Math.min(l, Math.ceil(Math.max(...ax) + K)), y0 = Math.max(0, Math.floor(Math.min(...ay) - K)), y1 = Math.min(h, Math.ceil(Math.max(...ay) + K));
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
      let i = 0, m = Infinity;
      for (let j = 0; j < n; j++) { const q = (x - ax[j]) ** 2 + (y - ay[j]) ** 2; if (q < m) { m = q; i = j; } }
      const X = x - ax[i], Y = y - ay[i], e = -X * T[i][1] + Y * T[i][0], suite = X * T[i][0] + Y * T[i][1], o = y * l + x;
      if (Math.abs(e) >= K || ((i === 0 || i === n - 1) && Math.abs(suite) > 14 * u)) continue;
      nx[o] = 0.5 - T[i][1] / 2; ny[o] = 0.5 - T[i][0] / 2;
      av[o] = i / (n - 1);
      ecart[o] = 0.5 + e / K / 2; large[o] = w[i] / K; lisse[o] = W[i] / K;
    }
  }

  // 2. le liquide dans le récipient, sur la photo sans filet
  // les deux zones tracées ne se touchent pas toujours : colonne par colonne, ce qui est entre elles est du liquide
  const plein = remplirZones(de("liquide", "surface"), l, h);
  for (let x = 0; x < l; x++) {
    let y0 = 0, y1 = h - 1;
    while (y0 < h && plein[y0 * l + x] <= 0.5) y0++;
    while (y1 > y0 && plein[y1 * l + x] <= 0.5) y1--;
    for (let y = y0; y < y1; y++) plein[y * l + x] = 1;
  }
  const fL = bin(etendre(plein, l, h, r2, Math.min)), dL = bin(etendre(plein, l, h, r2)).map((q) => 1 - q);
  const { a: liquide, decor } = lisiere(sans, fL, dL, l, h);
  // la surface monte et descend le long de son bord haut, et s'arrête contre les parois
  const haut = new Float32Array(N);
  for (const z of de("surface")) {
    const xs = z.points.map((p) => p[0] * l), a = Math.min(...xs), b = Math.max(...xs), v = remplirZones([z], l, h);
    for (let x = Math.max(0, Math.ceil(a)); x < Math.min(l, b); x++) {
      const t = doux(0, 0.16, Math.min(x - a, b - x) / (b - a));
      let bord = -1;
      for (let y = 0; y < h; y++) if (v[y * l + x] > 0.5) { bord = y; break; }
      if (bord < 0) continue;
      for (let y = Math.max(0, Math.round(bord - 12 * u)); y < Math.min(h, bord + 30 * u); y++) haut[y * l + x] = Math.max(haut[y * l + x], t * doux(-12 * u, -5 * u, y - bord) * (1 - doux(12 * u, 30 * u, y - bord)));
    }
  }
  // ailleurs que sur ce bord, rien ne se découvre : le liquide est plein et garde les pixels de la photo
  for (let i = 0; i < N; i++) if (!haut[i]) { liquide[i] = 1; for (let c = 0; c < 3; c++) decor[c][i] = sans[c][i]; }
  // éclats du verre devant le liquide : grands, clairs et presque blancs, au contraire des bulles
  const terne = new Float32Array(N), teinte = [0, 0, 0]; let nb = 0;
  for (let i = 0; i < N; i++) if (fL[i]) { for (let c = 0; c < 3; c++) teinte[c] += px[c][i]; nb++; }
  const sat = (r, v, b) => { const m = Math.max(r, v, b); return m > 0 ? (m - Math.min(r, v, b)) / m : 0; };
  const S = nb ? sat(...teinte) : 0, C = nb ? (teinte[0] * 0.3 + teinte[1] * 0.59 + teinte[2] * 0.11) / nb : 1;
  for (let i = 0; i < N; i++) if (plein[i]) {
    const c = sans[0][i] * 0.3 + sans[1][i] * 0.59 + sans[2][i] * 0.11;
    terne[i] = doux(0.12, 0.3, c - C) * doux(0.15, 0.4, S - sat(sans[0][i], sans[1][i], sans[2][i]));
  }
  const fixe = moyenne(etendre(etendre(moyenne(terne, l, h, 1), l, h, r2, Math.min), l, h, r2 + 2), l, h, 2);
  return {
    elan, finesse, rugueux,
    sans: empaqueter(sans, l, h), decor: empaqueter(decor, l, h),
    matte: empaqueter([liquide, fixe, efface], l, h), haut: empaqueter([haut], l, h),
    axe: empaqueter([nx, ny, av], l, h), rives: empaqueter([ecart, large, lisse], l, h),
  };
}
