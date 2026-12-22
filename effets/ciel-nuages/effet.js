/**
 * ciel-nuages : les nuages de la photo sont détachés du ciel, puis reposés devant un ciel reconstruit. Ils dérivent sans fin,
 * plus vite au-dessus de nos têtes qu'à l'horizon, et une déformation fractale fait vivre leurs bords. À l'instant 0, l'image
 * est la photo. Les reliefs ne bougent jamais ; seules les ombres des nuages passent dessus, si la scène a des zones « plan ».
 */
import { GLSL, monterPhoto, vuePhoto } from "../../labo/photo.js";
import { oublier } from "../../labo/gl.js";

/* uM1 : r = ciel, g = reliefs qui reçoivent les ombres. uFond : ciel nu. uNuage, uAlpha, uDense : calque des nuages, large de
   deux images et bouclé ; r, v, b de uAlpha et uDense = couches lointaine, moyenne, proche */
const FRAGMENT = `${GLSL}
uniform sampler2D uFond;uniform sampler2D uNuage;uniform sampler2D uAlpha;uniform sampler2D uDense;
uniform vec3 uD;uniform float uE;uniform float uAge;uniform float uF;uniform float uO;uniform float uOd;uniform float uH;uniform vec2 uB;
/* uX : début et largeur du ciel dans l'image ; toutes les abscisses du calque sont comptées en largeurs de ciel */
uniform vec2 uX;uniform vec3 uN;
/* bruit de valeur qui se répète tous les n carreaux en largeur : le calque de nuages boucle sans couture */
float hp(vec2 i,float n){return h21(vec2(mod(i.x,n),i.y));}
float bp(vec2 p,float n){vec2 i=floor(p),f=p-i;vec2 u=f*f*f*(f*(f*6.-15.)+10.);
 return 2.*mix(mix(hp(i,n),hp(i+vec2(1,0),n),u.x),mix(hp(i+vec2(0,1),n),hp(i+1.,n),u.x),u.y)-1.;}
/* ce qui a changé depuis l'instant 0 : nul au départ, puis un bouillonnement lent qui monte */
float evo(vec2 p,float n,float v){return bp(p-vec2(0.,uAge*v),n)-bp(p,n);}
vec2 evo2(vec2 p,float n,float v){return vec2(evo(p,n,v),evo(p+vec2(0.,57.3),n,v*.8));}
/* couleur des nuages, lecture bicubique : le piqué de la photo est gardé */
vec3 teinte(vec2 p){vec2 s=p*uB,c=floor(s-.5)+.5,f=s-c;
 vec2 w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f);
 vec2 w=w1+w2,t0=(c-1.)/uB,t3=(c+2.)/uB,t=(c+w2/w)/uB;
 vec3 o=texture2D(uNuage,t).rgb*w.x*w.y+texture2D(uNuage,vec2(t.x,t0.y)).rgb*w.x*w0.y+texture2D(uNuage,vec2(t.x,t3.y)).rgb*w.x*w3.y
  +texture2D(uNuage,vec2(t0.x,t.y)).rgb*w0.x*w.y+texture2D(uNuage,vec2(t3.x,t.y)).rgb*w3.x*w.y;
 return clamp(o/(1.-(w0.x+w3.x)*(w0.y+w3.y)),0.,1.);}
float pres(vec2 p,vec3 k){return dot(texture2D(uDense,vec2(fract(p.x),p.y)).rgb,k);}
/* pose une couche de nuages décalée de d (en largeurs d'image). n : finesse des volutes, plus serrées au loin */
vec3 poser(vec3 fond,vec2 uv,float asp,float d,vec3 k,float n){
 /* tout rapetisse vers l'horizon : l'ampleur aussi */
 float e=mix(.16,1.,smoothstep(0.,.75,(uv.y-uH)/max(.05,1.-uH)));
 float X=uv.x-d;vec2 p=vec2(fract(X*.5),uv.y);
 float g1=(.024*e+.004)/uX.y;if(pres(p,k)+pres(p+vec2(g1*.5,0.),k)+pres(p-vec2(g1*.5,0.),k)+pres(p+vec2(0.,g1*asp),k)+pres(p-vec2(0.,g1*asp),k)<.004)return fond;
 vec2 q=vec2(X,uv.y/asp)*n;
 /* déformation fractale : quatre tailles de volutes, les petites plus vives, chacune portée par la précédente */
 vec2 a=evo2(q,2.*n,.030),b=evo2(q*3.+a*.6,6.*n,.075),c=evo2(q*7.+b*.6,14.*n,.15),g=evo2(q*17.+c*.5,34.*n,.28);
 vec2 w=(a*.0150+b*.0085+c*.0042+g*.0017)*e*uE/uX.y;
 vec2 z=vec2(fract((X+w.x)*.5),1.-abs(1.-uv.y-w.y*asp));
 float al=dot(texture2D(uAlpha,z).rgb,k),de=dot(texture2D(uDense,z).rgb,k);
 /* les bords se creusent et bourgeonnent : seule la lisière est touchée */
 float er=(.50*b.x+.42*c.y+.26*g.x*e)*uE*mix(.6,1.,e);
 float li=4.*de*(1.-de);
 al=clamp(al+li*er*mix(.12,.95,smoothstep(0.,.3,al)),0.,1.);
 if(al<.003)return fond;
 vec3 t=teinte(z);
 t*=1.+.05*uE*(a.y+.6*b.y)*al; /* le modelé change avec la forme */
 return mix(fond,t,al);}
vec3 origine(vec3 fond,vec2 uv){vec2 p=vec2(uv.x*.5,uv.y);vec3 a=texture2D(uAlpha,p).rgb,t=teinte(p);return mix(mix(mix(fond,t,a.r),t,a.g),t,a.b);}
void main(){vec2 uv=gl_FragCoord.xy/uR;vec3 base=texture2D(uPhoto,uv).rgb;vec2 m=texture2D(uM1,uv).rg;
 if(uF<=0.||m.r+m.g<.004){gl_FragColor=vec4(base,1.);return;}
 float asp=uR.x/uR.y;vec3 c=base;
 if(m.r>.004){
  vec2 v=vec2((uv.x-uX.x)/uX.y,uv.y);float av=asp*uX.y;
  vec3 nu=texture2D(uFond,v).rgb;
  c=poser(nu,v,av,uD.x,vec3(1,0,0),uN.x);
  c=poser(c,v,av,uD.y,vec3(0,1,0),uN.y);
  c=poser(c,v,av,uD.z,vec3(0,0,1),uN.z);
  /* au ras d'un relief, le pixel mêle ciel et montagne : on n'y change que la part de ciel */
  if(m.r<.85)c=mix(base+(c-origine(nu,v))*smoothstep(0.,.18,m.r),c,smoothstep(.35,.85,m.r));
  c+=(h21(gl_FragCoord.xy)-.5)/255.;
  c=mix(base,c,uF);}
 if(m.g>.004&&uO>0.){
  /* ombres des nuages sur les reliefs, dans le même sens que le vent */
  float d=max(uH-uv.y,.0)+.09;vec2 s=vec2((uv.x-.5)*asp/d,1.2/d);
  float o=bruit(s*vec2(.42,.30)+vec2(-uOd,2.)).x+.4*bruit(s*vec2(1.1,.8)+vec2(-uOd*1.15,7.)).x;
  c*=1.+m.g*uO*uF*(.10-.42*smoothstep(-.25,.55,o))*vec3(1.,.97,.90);}
 gl_FragColor=vec4(clamp(c,0.,1.),1.);}
`;

/* ---------- détacher les nuages : une fois par photo ---------- */

const serrer = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
const doux = (a, b, v) => { const q = serrer((v - a) / (b - a)); return q * q * (3 - 2 * q); };
/** bruit de valeur sur quelques octaves, pour déchirer les raccords comme un bord de nuage */
const alea = (x, y) => { const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return v - Math.floor(v); };
const grain = (x, y) => {
  const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
  return (alea(i, j) * (1 - a) + alea(i + 1, j) * a) * (1 - b) + (alea(i, j + 1) * (1 - a) + alea(i + 1, j + 1) * a) * b;
};
const fractal = (x, y) => 0.55 * grain(x, y) + 0.28 * grain(x * 2.3 + 9, y * 2.3) + 0.17 * grain(x * 5.1, y * 5.1 + 4) - 0.5;

/** petit système linéaire (moindres carrés), pivot de Gauss */
function resoudre(A, b) {
  const n = b.length;
  for (let i = 0; i < n; i++) {
    let p = i;
    for (let k = i + 1; k < n; k++) if (Math.abs(A[k][i]) > Math.abs(A[p][i])) p = k;
    [A[i], A[p]] = [A[p], A[i]]; [b[i], b[p]] = [b[p], b[i]];
    for (let k = i + 1; k < n; k++) { const f = A[k][i] / A[i][i]; for (let j = i; j < n; j++) A[k][j] -= f * A[i][j]; b[k] -= f * b[i]; }
  }
  for (let i = n - 1; i >= 0; i--) { for (let j = i + 1; j < n; j++) b[i] -= A[i][j] * b[j]; b[i] /= A[i][i]; }
  return b;
}

/** trois tableaux 0..1 → canvas l × h ; au-dessous de leur dernière ligne, du noir (aucun ciel visible) */
function peinture(canaux, l, h) {
  const c = document.createElement("canvas");
  c.width = l; c.height = h;
  const x = c.getContext("2d"), im = x.createImageData(l, h), d = im.data;
  canaux.forEach((v, k) => { for (let i = 0, o = k; i < v.length; i++, o += 4) d[o] = v[i] * 255 + 0.5; });
  for (let o = 3; o < d.length; o += 4) d[o] = 255;
  x.putImageData(im, 0, 0);
  return c;
}

/**
 * Calcul découpé en étapes (`yield`), une par image affichée : l'interface ne se fige pas.
 * Photo + masque du ciel → le ciel nu, et les nuages (couleur, opacité) sur un calque deux fois plus large qui boucle.
 * Première moitié : les nuages à leur place. Seconde moitié : les mêmes, réordonnés ; aux jonctions, les nuages coupés par le
 * cadre se terminent par une masse arrondie. Trois couches de distance : un nuage entier appartient à une seule couche.
 */
function* detacher(img, masque, horizon, flouter, largeur) {
  const l0 = Math.min(masque.width, largeur), h = Math.round((masque.height * l0) / masque.width);
  const pixels = (source, x0, l) => { const c = document.createElement("canvas"); c.width = l; c.height = h; const x = c.getContext("2d", { willReadFrequently: true }); x.imageSmoothingQuality = "high"; x.drawImage(source, -x0, 0, l0, h); return x.getImageData(0, 0, l, h).data; };
  // on ne travaille que sur la largeur où le ciel est visible
  let g0 = l0, g1 = -1;
  const entier = pixels(masque, 0, l0);
  for (let i = 0; i < l0 * h; i++) if (entier[i * 4] > 250) { const x = i % l0; if (x < g0) g0 = x; if (x > g1) g1 = x; }
  if (g1 - g0 < 24) return null;
  const l = g1 - g0 + 1, N = l * h, photo = pixels(img, g0, l), zone = pixels(masque, g0, l);
  // 1. un ciel plein cadre : derrière un relief, on prolonge en miroir ce qui est juste au-dessus
  let haut = h, bas = 0;
  const S = [0, 1, 2].map(() => new Float32Array(N)), present = new Uint8Array(l);
  for (let x = 0; x < l; x++) {
    let dernier = -1;
    for (let y = 0; y < h; y++) {
      const i = y * l + x;
      if (zone[i * 4] > 250) { dernier = y; haut = Math.min(haut, y); bas = Math.max(bas, y); present[x] = 1; for (let k = 0; k < 3; k++) S[k][i] = photo[i * 4 + k] / 255; }
      else if (dernier >= 0) { let r = 2 * dernier - y; if (r < 0 || zone[(r * l + x) * 4] <= 250) r = dernier; for (let k = 0; k < 3; k++) S[k][i] = photo[(r * l + x) * 4 + k] / 255; }
      else present[x] |= 0;
    }
  }
  if (bas <= haut) return null;
  // au-dessus d'une zone qui ne touche pas le haut, et colonnes sans ciel : on recopie le plus proche
  for (let x = 0; x < l; x++) if (present[x]) { let y = 0; while (y < h && zone[(y * l + x) * 4] <= 250) y++; for (let j = 0; j < y; j++) for (let k = 0; k < 3; k++) S[k][j * l + x] = S[k][Math.min(2 * y - j, bas) * l + x]; }
  for (let x = 0; x < l; x++) if (!present[x]) { let d = 1; while (d < l && !present[x - d] && !present[x + d]) d++; const s = present[x - d] ? x - d : x + d; for (let y = 0; y < h; y++) for (let k = 0; k < 3; k++) S[k][y * l + x] = S[k][y * l + s]; }
  const H = Math.min(h, bas + Math.ceil(h * 0.04)), n = l * H; // au-dessous, aucun ciel visible

  yield;
  // 2. le ciel nu : dans chaque ligne, les pixels les plus bleus ; puis une surface lisse passée par eux
  const rho = new Float32Array(n);
  for (let i = 0; i < n; i++) rho[i] = serrer(S[0][i] / Math.max(0.02, S[2][i]), 0, 1.3);
  const parLigne = new Float32Array(H), tri = [];
  for (let y = 0; y < H; y++) { tri.length = 0; for (let x = 0; x < l; x += 3) tri.push(rho[y * l + x]); tri.sort((a, b) => a - b); parLigne[y] = tri[Math.floor(tri.length * 0.06)]; }
  flouter(parLigne, 1, H, H * 0.02);
  const bleu = [...parLigne].sort((a, b) => a - b)[H >> 1] < 0.84; // sinon : ciel gris ou couchant, on compare les couleurs
  const base = (x, y) => { const u = x / l - 0.5, v = y / H - 0.5; return [1, u, v, u * u, v * v, u * v, v * v * v]; };
  let poids = new Float32Array(n), fit = null, ref = null;
  for (let i = 0; i < n; i++) poids[i] = zone[i * 4] <= 250 ? 0 : bleu ? 1 - doux(0.02, 0.09, rho[i] - parLigne[(i / l) | 0]) : 1;
  for (let tour = 0; tour < 3; tour++) {
    const A = Array.from({ length: 7 }, (_, i) => Array.from({ length: 7 }, (_, j) => (i === j ? 1e-3 * (i > 2 ? 40 : 1) : 0))), B = [0, 1, 2].map(() => new Array(7).fill(0));
    for (let y = 0; y < H; y += 4) for (let x = 0; x < l; x += 4) {
      const i = y * l + x, p = poids[i];
      if (p < 0.01) continue;
      const e = base(x, y);
      for (let a = 0; a < 7; a++) { for (let b = 0; b < 7; b++) A[a][b] += p * e[a] * e[b]; for (let k = 0; k < 3; k++) B[k][a] += p * e[a] * S[k][i]; }
    }
    fit = B.map((b) => resoudre(A.map((r) => [...r]), b));
    const pas = tour < 2 ? 4 : 1; // seule la dernière surface est calculée en entier
    ref ??= [0, 1, 2].map(() => new Float32Array(n));
    for (let k = 0; k < 3; k++) for (let y = 0; y < H; y += pas) {
      const [a, b, c, d, f, g, q] = fit[k], v = y / H - 0.5, c0 = a + c * v + f * v * v + q * v * v * v, c1 = b + g * v, R = ref[k];
      for (let x = 0; x < l; x += pas) { const u = x / l - 0.5; R[y * l + x] = serrer(c0 + u * (c1 + d * u)); }
    }
    if (pas === 1) yield;
    for (let y = 0; y < H; y += pas) for (let x = 0; x < l; x += pas) {
      const i = y * l + x;
      const e = Math.hypot(S[0][i] - ref[0][i], S[1][i] - ref[1][i], S[2][i] - ref[2][i]);
      poids[i] = zone[i * 4] <= 250 ? 0 : bleu ? (1 - doux(0.03, 0.10, rho[i] - ref[0][i] / Math.max(0.05, ref[2][i]))) * (1 - doux(0.05, 0.13, e)) : 1 / (1 + (e / 0.05) ** 4);
    }
  }
  yield;
  // les petits écarts du vrai ciel (dégradé local) sont repris là où il est visible, et étendus sous les nuages
  const p = Float32Array.from(poids, (q) => q ** 3), brut = p.slice(), P = flouter(p, l, H, l0 * 0.012).slice();
  flouter(P, l, H, l * 0.06);
  const nu = [0, 1, 2].map((k) => {
    const e = new Float32Array(n);
    for (let i = 0; i < n; i++) e[i] = (S[k][i] - ref[k][i]) * brut[i];
    const E = flouter(e, l, H, l0 * 0.012).slice();
    flouter(E, l, H, l * 0.06);
    return ref[k].map((q, i) => serrer(q + (e[i] + (E[i] / (P[i] + 0.03)) * 0.05) / (p[i] + 0.05)));
  });

  yield;
  // 3. opacité et couleur des nuages : photo = opacité × nuage + (1 - opacité) × ciel nu
  const op = new Float32Array(n);
  let total = 0;
  const blancs = []; for (let i = 0; i < n; i += 7) if (rho[i] > 0.8) blancs.push(rho[i]);
  blancs.sort((a, b) => a - b);
  const blanc = blancs.length > 50 ? serrer(blancs[blancs.length >> 1] - 0.03, 0.82, 0.97) : 0.93;
  for (let i = 0; i < n; i++) {
    const s = nu[0][i] / Math.max(0.05, nu[2][i]), ecart = Math.hypot(S[0][i] - nu[0][i], S[1][i] - nu[1][i], S[2][i] - nu[2][i]), e = doux(0.035, 0.2, ecart);
    op[i] = bleu ? Math.max(e * 0.8, serrer(((rho[i] - s) / Math.max(0.15, blanc - s) - 0.035) / 0.93)) : e;
    total += ecart > 0.25;
  }
  if (total < n * 0.02) return null; // ciel vide, uniforme ou voilé : aucun nuage net à détacher, la photo reste telle quelle
  yield;
  // couleur étendue au-delà de la lisière, prise au cœur des nuages seulement : aucun reste de bleu sur les bords
  const coeur = Float32Array.from(op, (q) => serrer((q - 0.8) / 0.2) ** 2 + 2e-3 * q ** 4 + 1e-4), w = flouter(coeur.slice(), l, H, l0 * 0.006), W = flouter(w.slice(), l, H, l * 0.04);
  const coul = [0, 1, 2].map((k) => {
    const v = flouter(coeur.map((q, i) => q * S[k][i]), l, H, l0 * 0.006), V = flouter(v.slice(), l, H, l * 0.04);
    return v.map((q, i) => (q + (V[i] / W[i]) * 0.004) / (w[i] + 0.004));
  });
  yield;
  for (let i = 0; i < n; i++) {
    // au cœur du nuage, la couleur de la photo ; vers la lisière, celle du nuage voisin, pour ne garder aucun reste de ciel
    const g = doux(0.6, 1, op[i]), sur = doux(0.82, 0.98, op[i]), t = 0.1 + 0.9 * sur;
    let P = 0, D = 0;
    for (let k = 0; k < 3; k++) {
      coul[k][i] += Math.max(-t, Math.min(t, serrer((S[k][i] - (1 - op[i]) * nu[k][i]) / Math.max(op[i], 0.2)) - coul[k][i])) * g;
      const f = coul[k][i] - nu[k][i];
      P += (S[k][i] - nu[k][i]) * f; D += f * f;
    }
    if (sur < 1 && op[i] > 0 && D > 0.004) op[i] += (serrer(P / D) - op[i]) * 0.8 * (1 - sur) * doux(0.004, 0.02, D);
  }

  yield;
  // 4. le calque double largeur : la photo, puis ses deux moitiés échangées, coupées là où le ciel est le plus dégagé
  const L = 2 * l, M = L * H, e = Math.round(l * 0.16), jeu = Math.round(l * 0.05), colonne = new Float32Array(l);
  for (let x = 0; x < l; x++) for (let y = 0; y < H; y++) colonne[x] += op[y * l + x];
  flouter(colonne, l, 1, l * 0.02);
  const cout = (x) => colonne[x - jeu] + colonne[x + jeu];
  let coupe = l >> 1;
  for (let x = Math.round(l * 0.3); x < l * 0.7; x++) if (cout(x) < cout(coupe)) coupe = x;
  const A = new Float32Array(M), C = [0, 1, 2].map((k) => { const v = new Float32Array(M); for (let y = 0; y < H; y++) { v.set(coul[k].subarray(y * l, (y + 1) * l), y * L); v.set(coul[k].subarray(y * l, (y + 1) * l), y * L + l); } return v; });
  const copier = (X, x0, x1) => { for (let y = 0; y < H; y++) { A.set(op.subarray(y * l + x0, y * l + x1), y * L + X); for (let k = 0; k < 3; k++) C[k].set(coul[k].subarray(y * l + x0, y * l + x1), y * L + X); } };
  const J = l + jeu + (l - coupe - jeu); // jonction des deux moitiés
  copier(0, 0, l); copier(l + jeu, coupe + jeu, l); copier(J, 0, coupe - jeu);
  yield;
  // un nuage coupé par un bord est terminé par une masse arrondie au contour fractal, faite de sa propre matière
  const terminer = (X0, col, sens, portee, dessous = false) => {
    const pleins = [];
    let debut = -1, couvert = 0;
    for (let y = 0; y <= H; y++) {
      const o = y < H && op[y * l + col] > 0.4;
      couvert += o;
      if (o && debut < 0) debut = y;
      if (!o && debut >= 0) { if (y - debut > 2) pleins.push(debut <= 1 ? [0, y] : [(debut + y) / 2, (y - debut) / 2]); debut = -1; }
    }
    const poser = (o, i, a, i2 = i, m = 0) => { if (a < 0.004) return; const t = a + A[o] * (1 - a), q = (dessous ? a * (1 - A[o]) : a) / t; for (let k = 0; k < 3; k++) C[k][o] += (coul[k][i] + (coul[k][i2] - coul[k][i]) * m - C[k][o]) * q; A[o] = t; };
    // les voiles et les petits restes s'éteignent en douceur
    const fuite = Math.min(portee, Math.round(l * 0.045));
    for (let q = 1; q <= fuite; q++) {
      const X = (X0 + sens * (q - 1) + L) % L, c = serrer(col - sens * q, 0, l - 1);
      for (let y = 0; y < H; y++) { const i = y * l + c; poser(y * L + X, i, op[i] * (1 - doux(0, 1, q / fuite + 0.7 * fractal(X / 22, y / 22) * Math.min(1, q / 6)))); }
    }
    const bouche = couvert > H * 0.8; // ciel couvert : pas de trou, un simple recouvrement
    for (const [yc, demi] of bouche ? [[H / 2, H]] : pleins) {
      const w = Math.min(portee / 1.45, demi * (0.9 + 0.5 * alea(yc, col))), f = 2.6 / demi;
      for (let q = 1; q <= (bouche ? portee : w * 1.45); q++) {
        const X = (X0 + sens * (q - 1) + L) % L, c = serrer(col - sens * q, 0, l - 1), c2 = Math.round(serrer(col - sens * (w * 1.6 - q), 0, l - 1));
        // la matière : en miroir tout contre la coupe, puis recopiée à l'endroit d'un peu plus loin dans le nuage
        const relais = doux(0.05, 0.5, q / w);
        const serre = bouche ? 1 : Math.sqrt(Math.max(0.12, 1 - (q / (w * 1.4)) ** 2));
        for (let y = Math.max(0, Math.floor(yc - demi * 1.5)); y < Math.min(H, yc + demi * 1.5); y++) {
          const r = Math.hypot(q / w, (y - yc) / demi), bord = Math.min(1, (q / w) * 4);
          const ys = Math.round(serrer(Math.abs(yc + (y - yc) / serre), 0, H - 1)), i = ys * l + c, i2 = bouche ? i : ys * l + c2;
          let a = bouche ? op[i] * (1 - doux(0.45, 0.95, q / portee)) : doux(-0.04, 0.10, 1 - r + 0.75 * bord * fractal(X * f, y * f));
          if (!bouche) a *= op[i] + (1 - op[i]) * doux(0, 0.3, q / w);
          if (!bouche) a *= (1 - doux(1.25, 1.45, q / w)) * (1 - doux(1.25, 1.48, Math.abs(y - yc) / demi));
          poser(y * L + X, i, a, i2, relais);
        }
      }
    }
  };
  terminer(l + jeu - 1, coupe + jeu, -1, jeu); terminer(L - jeu, coupe - jeu - 1, 1, jeu);
  terminer(J, l - 1, 1, e, true); terminer(J - 1, 0, -1, e);
  terminer(l, l - 1, 1, e); terminer(L - 1, 0, -1, e);

  yield;
  // 5. chaque nuage (cœur d'un seul tenant, une fois les contacts étroits rompus) va dans une couche, selon la hauteur de sa base au-dessus de l'horizon
  const boucler = (v, r) => { // flou d'un calque dont les deux bords se touchent
    const m = Math.ceil(3 * r) + 2, W = L + 2 * m, g = new Float32Array(W * H), o = new Float32Array(M);
    for (let y = 0; y < H; y++) { const d = v.subarray(y * L, (y + 1) * L); g.set(d, y * W + m); g.set(d.subarray(L - m), y * W); g.set(d.subarray(0, m), y * W + m + L); }
    flouter(g, W, H, r);
    for (let y = 0; y < H; y++) o.set(g.subarray(y * W + m, y * W + m + L), y * L);
    return o;
  };
  const net = boucler(A, l0 * 0.004);
  // la bande au ras de l'horizon est toujours une couche à part : tout y est loin, même ce qui touche un nuage plus proche
  const ras = Float32Array.from({ length: L }, (_, x) => horizon * h - (0.17 + 0.07 * fractal((x / l) * 14, 5) * Math.min(1, x / 40, (L - x) / 40)) * (horizon * h - haut));
  const loin = (c) => ((c / L) | 0) > ras[c % L];
  const num = new Int32Array(M), pile = new Int32Array(M), regions = [null], file = new Int32Array(M);
  let fin = 0;
  for (let o = 0; o < M; o++) {
    if (num[o] || net[o] < 0.8) continue;
    const id = regions.length, rangs = new Uint32Array(H); const cote = loin(o); let p = 0, taille = 0;
    pile[p++] = o; num[o] = id;
    while (p) {
      const c = pile[--p], y = (c / L) | 0, x = c - y * L;
      rangs[y]++; taille++; file[fin++] = c;
      const v = [x ? c - 1 : c + L - 1, x < L - 1 ? c + 1 : c - L + 1, y ? c - L : c, y < H - 1 ? c + L : c];
      for (const w of v) if (!num[w] && net[w] >= 0.8 && loin(w) === cote) { num[w] = id; pile[p++] = w; }
    }
    let s = 0, y = 0; while (y < H - 1 && (s += rangs[y]) < taille * 0.8) y++;
    regions.push({ taille, hauteur: serrer((horizon * h - y) / Math.max(1, horizon * h - haut)) });
  }
  yield;
  // la lisière et les voiles suivent le nuage le plus proche
  for (let t = 0; t < fin; t++) {
    const c = file[t], y = (c / L) | 0, x = c - y * L;
    for (const w of [x ? c - 1 : c + L - 1, x < L - 1 ? c + 1 : c - L + 1, y ? c - L : c, y < H - 1 ? c + L : c]) if (!num[w] && loin(w) === loin(c)) { num[w] = num[c]; file[fin++] = w; }
  }
  const couche = (r) => (!r ? 2 : r.hauteur < 0.2 ? 0 : r.hauteur < 0.45 ? 1 : 2);
  const vitesses = [0, 1, 2].map((k) => { let t = 0, s = 0; for (const r of regions) if (r && couche(r) === k) { t += r.taille; s += r.taille * r.hauteur; } return 0.14 + 0.86 * (t ? s / t : [0.12, 0.32, 0.7][k]); });
  const parts = [0, 1, 2].map((k) => { const v = new Float32Array(M); for (let o = 0; o < M; o++) v[o] = (num[o] ? couche(regions[num[o]]) : loin(o) ? 0 : 2) === k ? 1 : 0; return boucler(v, 1).map((q, o) => q * A[o]); });
  yield;
  const dense = parts.map((v) => boucler(v, l0 * 0.007));
  yield;
  return {
    vitesses, cadre: [g0 / l0, l / l0],
    textures: {
      uFond: peinture(nu, l, h),
      uNuage: peinture(C, L, h),
      uAlpha: peinture(parts, L, h),
      uDense: peinture(dense, L, h),
    },
  };
}

export const scene = {"version":1,"zones":[
  {"type":"ciel","points":[[0,0],[0,0.8187],[0.0127,0.813],[0.0156,0.8088],[0.0342,0.8023],[0.0381,0.7983],[0.0498,0.8002],[0.0527,0.8037],[0.0557,0.8027],[0.0596,0.8066],[0.0654,0.8074],[0.0869,0.8223],[0.0928,0.8199],[0.1064,0.8257],[0.1182,0.823],[0.124,0.8287],[0.1309,0.8296],[0.1426,0.8285],[0.1504,0.8231],[0.1592,0.8238],[0.1621,0.8204],[0.1709,0.8242],[0.1777,0.8204],[0.1895,0.8271],[0.1982,0.8276],[0.2002,0.8303],[0.207,0.8259],[0.2246,0.8256],[0.2285,0.8217],[0.2344,0.8206],[0.2393,0.8166],[0.2422,0.8176],[0.2549,0.8089],[0.2588,0.8113],[0.2637,0.8103],[0.2656,0.8131],[0.2725,0.8086],[0.2803,0.8071],[0.2939,0.808],[0.3105,0.7977],[0.3301,0.8083],[0.3525,0.8071],[0.3584,0.8131],[0.3594,0.8117],[0.3652,0.8177],[0.3672,0.8166],[0.373,0.8211],[0.375,0.8199],[0.3867,0.8257],[0.4121,0.8259],[0.4229,0.8334],[0.4463,0.8407],[0.4795,0.8306],[0.4922,0.8361],[0.498,0.835],[0.5049,0.829],[0.5059,0.8304],[0.5107,0.8264],[0.5166,0.8253],[0.5391,0.8102],[0.5586,0.8144],[0.5811,0.8025],[0.5918,0.8083],[0.6143,0.8148],[0.6211,0.8075],[0.6299,0.8098],[0.6348,0.8086],[0.6357,0.8055],[0.6572,0.8073],[0.668,0.8097],[0.6729,0.8132],[0.6885,0.8129],[0.6924,0.8163],[0.6973,0.8167],[0.7051,0.8236],[0.7119,0.8226],[0.7158,0.8182],[0.7197,0.8185],[0.7295,0.8271],[0.7451,0.8315],[0.7695,0.8209],[0.7812,0.825],[0.8096,0.8166],[0.8184,0.8177],[0.8232,0.8134],[0.8311,0.8115],[0.833,0.8079],[0.8369,0.8101],[0.8398,0.8063],[0.8447,0.8051],[0.8457,0.8017],[0.8564,0.8038],[0.8623,0.8009],[0.8691,0.8023],[0.8799,0.7983],[0.8916,0.7986],[0.8955,0.795],[0.9023,0.7943],[0.9131,0.7884],[0.9199,0.7907],[0.9268,0.7884],[0.9287,0.7913],[0.9395,0.7917],[0.9482,0.7969],[0.9639,0.7905],[0.9697,0.7945],[0.9766,0.7937],[0.9902,0.799],[0.9971,0.7977],[1,0.7997],[1,0]],"horizon":0.875},
  {"type":"plan","points":[[0,0.625],[1,0.625],[1,1],[0,1]],"distance":0.6}
]};

export const effet = {
  id: "ciel-nuages",
  version: 1,
  photo: true,
  nom: "Nuages qui passent",
  famille: "shader",
  resume: "Les nuages d'une photo dérivent et se transforment lentement. Leurs ombres glissent sur les reliefs.",
  role: "Donner de l'air à une grande photo de paysage. L'horizon et les reliefs restent en place.",
  usages: ["Image d'accueil", "Bannière de voyage", "Écran de veille ou d'attente"],
  origine: "sHADEX",
  themes: ["sombre", "clair"],
  cibles: ["[data-fx-photo]", "img"],
  zones: { requises: [["ciel"]], facultatives: ["plan", "cache"] },
  parametres: [
    { cle: "anime", nom: "Animer", type: "interrupteur", defaut: true },
    { cle: "intensite", nom: "Évolution des formes", type: "plage", min: 0, max: 1.6, pas: 0.1, defaut: 1 },
    { cle: "vitesse", nom: "Vitesse", type: "plage", min: 0.3, max: 2, pas: 0.1, defaut: 1, unite: "×" },
    { cle: "ombres", nom: "Ombres au sol", type: "plage", min: 0, max: 1, pas: 0.05, defaut: 0.6 },
    { cle: "gauche", nom: "Vent vers la gauche", type: "interrupteur", defaut: false },
  ],
  cout: {"repos": "Aucun calcul : la photo d'origine, ou la dernière image à l'arrêt.", "actif": "30 images par seconde au plus, seulement quand l'image est visible.", "gpu": "Un shader sur 900 px de large au plus. Moyen pendant l'animation, nul ensuite."},
  mouvementReduit: "La photo reste fixe.",
  swift: { piste: "Metal : détacher une fois les nuages (opacité, couleur, ciel nu) avec vImage, puis .layerEffect(ShaderLibrary.nuages(.image(ciel), .image(nuages), .float(temps))) sous TimelineView(.animation(minimumInterval: 1/30)), en pause hors écran.", fichier: "swiftui.swift" },
  icone: '<path d="M7 14.5h9.5a3.5 3.5 0 0 0 .4-7A5 5 0 0 0 7.4 8.6 3 3 0 0 0 7 14.5z"/><path d="M3 18.5h9M15 18.5h6"/>',
  textes: {
    en: {"nom": "Passing clouds", "resume": "The clouds in a photo drift and slowly change shape. Their shadows slide over the hills.", "role": "Open up a large landscape photo. The horizon and the hills stay in place.", "usages": ["Welcome image", "Travel banner", "Idle or waiting screen"], "cout": {"repos": "No computation: the original photo, or the last frame once stopped.", "actif": "30 frames per second at most, only while the image is visible.", "gpu": "One shader, 900 px wide at most. Moderate while animating, none afterwards."}, "mouvementReduit": "The photo stays still.", "parametres": {"anime": "Animate", "intensite": "Shape change", "vitesse": "Speed", "ombres": "Shadows on the ground", "gauche": "Wind to the left"}},
    es: {"nom": "Nubes que pasan", "resume": "Las nubes de una foto se desplazan y cambian de forma despacio. Sus sombras recorren las colinas.", "role": "Dar aire a una gran foto de paisaje. El horizonte y las colinas quedan en su sitio.", "usages": ["Imagen de bienvenida", "Cabecera de viaje", "Pantalla de reposo o de espera"], "cout": {"repos": "Ningún cálculo: la foto original, o la última imagen al detenerse.", "actif": "30 imágenes por segundo como máximo, solo mientras la imagen es visible.", "gpu": "Un shader de 900 px de ancho como máximo. Medio durante la animación, nulo después."}, "mouvementReduit": "La foto queda fija.", "parametres": {"anime": "Animar", "intensite": "Cambio de las formas", "vitesse": "Velocidad", "ombres": "Sombras en el suelo", "gauche": "Viento hacia la izquierda"}},
    it: {"nom": "Nuvole che passano", "resume": "Le nuvole di una foto si spostano e cambiano forma lentamente. Le loro ombre scorrono sulle colline.", "role": "Dare respiro a una grande foto di paesaggio. L'orizzonte e le colline restano al loro posto.", "usages": ["Immagine di apertura", "Intestazione di viaggio", "Schermata di riposo o di attesa"], "cout": {"repos": "Nessun calcolo: la foto originale, o l'ultima immagine quando si ferma.", "actif": "Al massimo 30 immagini al secondo, solo quando l'immagine è visibile.", "gpu": "Uno shader largo al massimo 900 px. Medio durante l'animazione, nullo dopo."}, "mouvementReduit": "La foto resta ferma.", "parametres": {"anime": "Animare", "intensite": "Cambiamento delle forme", "vitesse": "Velocità", "ombres": "Ombre a terra", "gauche": "Vento verso sinistra"}},
  },
  vue: { ...vuePhoto("ciel-nuages", "ciel.jpg"), force: { intensite: 1 } },
  exemples: [{ nom: "Nuages sur les collines", image: "ciel.jpg", scene }],

  monter(racine, reglages, ctx) {
    let flouter = null, prepare = null, avant = 0, age = 0;
    const derive = [0, 0, 0];
    const jeter = () => { if (prepare?.nuages) for (const c of Object.values(prepare.nuages.textures)) oublier(c); prepare = null; };
    const instance = monterPhoto(racine, reglages, ctx, {
      id: "ciel-nuages",
      fragment: FRAGMENT,
      besoins: effet.zones.requises,
      masques: [[
        { types: ["ciel"], calcul: (z, l, h, outils) => { flouter = outils.flouter; return outils.peindre(z, l, h, 0.003, "dedans"); } },
        { types: ["plan"], adouci: 0.004, sauf: ["ciel"], ensemble: true },
      ]],
      exemple: () => effet.exemples[0],
      uniformes: (r, sc, temps) => {
        const ciel = sc.zones.filter((z) => z.type === "ciel");
        const horizon = ciel.find((z) => z.horizon !== undefined)?.horizon ?? Math.max(...ciel.flatMap((z) => z.points.map((p) => p[1])));
        const masque = instance.masques().uM1;
        if (prepare?.masque !== masque) { // nouvelle photo ou nouvelle scène : on repart de la photo telle quelle
          jeter();
          const petite = racine.classList.contains("vg") && !racine.classList.contains("grande");
          prepare = { masque, etapes: detacher(racine.querySelector("[data-fx-photo] img") ?? racine.querySelector("img"), masque, horizon, flouter, petite ? 512 : 1024) };
        }
        if (prepare.etapes) { // la photo reste affichée jusqu'à la fin du calcul, une étape par image
          const e = prepare.etapes.next();
          if (e.done) { prepare.nuages = e.value; prepare.etapes = null; }
          avant = temps; age = 0; derive.fill(0);
        }
        const dt = Math.max(0, temps - avant), n = prepare.nuages;
        avant = temps; age += dt;
        // les nuages avancent sans jamais revenir ; à l'arrêt, ils restent où ils sont
        if (n) n.vitesses.forEach((v, k) => (derive[k] = (derive[k] + dt * v * (0.0125 / n.cadre[1]) * (r.gauche ? -1 : 1)) % 2));
        prepare.ombre = (prepare.ombre ?? 0) + dt * 0.13 * (r.gauche ? -1 : 1);
        return { ...n?.textures, uB: n ? [n.textures.uNuage.width, n.textures.uNuage.height] : [1, 1], uX: n?.cadre ?? [0, 1], uN: [8, 5, 3].map((k) => Math.max(1, Math.round(k * (n?.cadre[1] ?? 1)))), uD: derive, uE: r.intensite, uAge: age, uF: n ? doux(0, 1.2, age) : 0, uO: r.ombres ?? 0, uOd: prepare.ombre, uH: 1 - horizon };
      },
    });
    const etat = () => {
      const e = instance.etat(), vide = prepare && !prepare.etapes && !prepare.nuages;
      return vide ? { actif: false, alertes: [...e.alertes, "aucun nuage assez net pour être détaché du ciel"] } : e;
    };
    return { ...instance, etat, detruire() { instance.detruire(); jeter(); } };
  },
};
