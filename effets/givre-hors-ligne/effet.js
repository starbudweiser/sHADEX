/**
 * givre-hors-ligne : sans connexion, le givre gagne les bords du contenu, qui reste lisible au centre. Les cristaux ne
 * sont pas un bruit : ils poussent vraiment (tiges, branches à 60°, arrêt au contact du voisin), une seule fois, dans
 * une carte où chaque pixel retient l'instant où la glace l'atteint et son relief. Le shader ne fait que lire cette
 * carte. Au retour, la fonte part du centre et laisse un film d'eau qui sèche.
 */
import { dessiner, oublier } from "../../labo/gl.js";

const CSS = `
.fx-givre [data-fx-gel]{position:relative}
.fx-givre-calque{position:absolute;inset:0;width:100%;height:100%;border-radius:inherit;pointer-events:none;z-index:3}
.fx-givre [data-fx-gel]:focus{outline:none}
.fx-givre [data-fx-gel]:focus-visible{outline:2px solid var(--text-strong);outline-offset:4px}
`;

const FRAGMENT = `
precision highp float;
uniform vec2 uR; uniform vec2 uT; uniform sampler2D uG; uniform sampler2D uI; uniform vec4 uBoite; uniform vec2 uCadre; uniform float uImage;
uniform float uP; uniform float uF; uniform float uRefr; uniform float uOpac; uniform float uClair;
float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float bruit(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(h21(i), h21(i + vec2(1., 0.)), f.x), mix(h21(i + vec2(0., 1.)), h21(i + 1.), f.x), f.y); }
float fbm(vec2 p){ float s = 0., a = .5; for (int i = 0; i < 4; i++) { s += a * bruit(p); p = mat2(.8, .6, -.6, .8) * p * 2.03 + 7.1; a *= .5; } return s; }
/* relief de la glace déjà formée en un point */
float glace(vec2 uv){ vec3 g = texture2D(uG, uv).rgb; return g.g * smoothstep(uP + .004, uP - .035, g.r); }
void main(){
  vec2 uv = gl_FragCoord.xy / uR, px = 1. / uR;
  vec2 p = vec2(uv.x, 1. - uv.y) * uT;                                   /* pixels de la carte, y vers le bas */
  float cote = min(uT.x, uT.y);
  vec2 b = min(p, uT - p); float bord = min(b.x, b.y) / cote;             /* distance au bord, 0 à 0,5 */
  float coin = length(max(.34 - b / cote, 0.)) ;

  /* fonte : part du centre, contourne les cristaux les plus épais */
  vec2 q = (p - uT * .5) / uT;
  float n1 = fbm(p / cote * 7.), rayon = length(q) * 1.38 + (n1 - .5) * .22;
  float epais = glace(uv);
  float age = uF * 1.75 - rayon;                                          /* > 0 : la fonte est passée ici */
  float reste = uF <= 0. ? 1. : 1. - smoothstep(-.02, .16, age - epais * .13);
  float mouille = uF <= 0. ? 0. : smoothstep(-.03, .09, age) * (1. - smoothstep(.18, .62, age));

  /* relief et pente des cristaux */
  vec2 e = px * 1.3; float hx = glace(uv + vec2(e.x, 0.)) - glace(uv - vec2(e.x, 0.)), hy = glace(uv - vec2(0., e.y)) - glace(uv + vec2(0., e.y));
  vec2 pente = vec2(hx, hy) * reste;

  /* voile de givre fin entre les cristaux : il suit leur front avec un peu de retard */
  float front = uP * .74 * (.3 + 1.2 * n1) + coin * .42 * uP;
  float voile = smoothstep(front, front * .05, bord) * smoothstep(0., .1, uP);
  voile *= voile;
  float poudre = .70 + .30 * bruit(p * 1.3) + .22 * (fbm(p * .16) - .5);
  voile *= poudre * reste;

  /* au bord la glace est épaisse et blanche ; au front, fine comme du verre */
  float dense = smoothstep(front * 2.1, 0., bord);
  float a = clamp(voile * .82 + epais * reste * mix(.30, .66, dense), 0., 1.) * uOpac;
  /* lumière d'en haut à gauche sur les arêtes de glace */
  float jour = dot(pente, vec2(.62, .78));
  vec3 glaceC = mix(vec3(.82, .865, .90), vec3(.96, .975, .99), clamp(epais * .8 + voile * .35, 0., 1.));
  glaceC += jour * mix(.55, .4, uClair);
  glaceC -= max(-jour, 0.) * vec3(.20, .15, .11) * mix(.6, 1.6, uClair);
  glaceC = clamp(glaceC, 0., 1.);

  vec3 c = glaceC * a; float alpha = a;
  /* l'image est réfractée par la glace, ternie par le froid, puis plus dense sous le film d'eau */
  vec2 r = p - uBoite.xy; vec2 dedans = step(vec2(0.), r) * step(r, uBoite.zw);
  float img = dedans.x * dedans.y * uImage;
  if (img > .5) {
    vec2 onde = (vec2(bruit(p * .09 + 3.), bruit(p * .09 + 31.)) - .5) * mouille;
    vec2 dec = pente * uRefr * .9 + onde * 2. + (vec2(bruit(p * .9), bruit(p * .9 + 9.)) - .5) * voile * uRefr * .55;
    vec2 v = (r + dec) / uBoite.zw; v = clamp(v, .002, .998);
    vec3 f = texture2D(uI, vec2(.5 + (v.x - .5) * uCadre.x, .5 + (.5 - v.y) * uCadre.y)).rgb;
    float froid = smoothstep(0., .25, uP) * (1. - smoothstep(-.05, .3, uF <= 0. ? -1. : age));
    float g = dot(f, vec3(.3, .59, .11));
    f = mix(f, mix(vec3(g), f, .52) * vec3(.97, 1., 1.02) * .95 + .025, froid);
    f = mix(f, f * f * (1.25 - .25 * f) * .92 + f * .08, mouille * .7);
    c = mix(f, glaceC, a); alpha = 1.;
  }
  /* bord du film d'eau : un liseré clair très fin, du côté de la lumière */
  float men = smoothstep(.045, .0, abs(age - .03)) * (uF > 0. ? 1. : 0.) * smoothstep(1.02, .9, uF);
  float vif = men * .16 * (.5 + .5 * dot(normalize(q + 1e-4), vec2(.62, .78)));
  c += vif * vec3(1.); alpha = clamp(alpha + vif, 0., 1.);
  gl_FragColor = vec4(min(c, vec3(alpha)), alpha);
}`;

const borner = (a, b = 0, c = 1) => Math.max(b, Math.min(c, a));
const doux = (a) => a * a * (3 - 2 * a);

export const effet = {
  id: "givre-hors-ligne",
  version: 1,
  nom: "Givre hors ligne",
  famille: "shader",
  resume: "Hors connexion, le givre gagne les bords du contenu ; il fond dès que le réseau revient.",
  role: "Dire d'un regard que le contenu est figé, sans bandeau ni message : il reste lisible au centre, et sa fonte annonce le retour du réseau.",
  usages: ["Document consulté hors connexion", "Carte dont les données ne sont plus à jour", "Aperçu en pause"],
  origine: "sHADEX",
  themes: ["sombre", "clair"],
  cibles: ["[data-fx-gel]", "[data-fx-image] (une image, réfractée)", "événement fx-connexion (detail.enligne)"],
  icone: '<path d="M12 2v20M3.3 7l17.4 10M20.7 7L3.3 17"/><path d="M9.5 3.8L12 6.3l2.5-2.5M9.5 20.2l2.5-2.5 2.5 2.5"/>',
  parametres: [
    { cle: "avancee", nom: "Avancée du givre", type: "plage", min: 0.25, max: 0.9, pas: 0.05, defaut: 0.55 },
    { cle: "opacite", nom: "Épaisseur", type: "plage", min: 0.4, max: 1, pas: 0.05, defaut: 0.9 },
    { cle: "refraction", nom: "Réfraction de l'image", type: "plage", min: 0, max: 14, pas: 1, defaut: 5, unite: "px" },
    { cle: "duree", nom: "Durée de la prise", type: "plage", min: 700, max: 3000, pas: 100, defaut: 1500, unite: "ms" },
  ],
  cout: { repos: "Aucun calcul, l'image du givre reste affichée.", actif: "Croissance calculée une fois (moins de 50 ms), puis une image de shader par image pendant la prise et la fonte.", gpu: "Faible : la surface de la carte, 700 px de large au plus." },
  mouvementReduit: "Le givre apparaît et disparaît d'un coup, sans croissance.",
  swift: { piste: "SwiftUI et Metal : NWPathMonitor donne l'état du réseau ; la croissance (tiges, branches à 60°, arrêt au contact) est calculée une fois dans un CGContext, un canal pour l'instant d'arrivée, un pour le relief ; un [[ stitchable ]] layerEffect lit cette image et compare l'instant à une progression animée.", fichier: "swiftui.swift" },
  textes: {
    en: { nom: "Offline frost", resume: "With no connection, frost creeps in from the edges of the content; it melts as soon as the network is back.", role: "Say at a glance that the content is frozen, with no banner or message: the centre stays readable, and the thaw announces the network is back.", usages: ["Document viewed offline", "Card whose data is out of date", "Paused preview"], cout: { repos: "No work, the frost image stays on screen.", actif: "Growth computed once (under 50 ms), then one shader frame per frame while freezing and thawing.", gpu: "Low: the card area, 700 px wide at most." }, mouvementReduit: "The frost appears and disappears at once, without growing.", parametres: { avancee: "Frost reach", opacite: "Thickness", refraction: "Image refraction", duree: "Freezing time" } },
    es: { nom: "Escarcha sin conexión", resume: "Sin conexión, la escarcha avanza desde los bordes del contenido; se funde en cuanto vuelve la red.", role: "Decir de un vistazo que el contenido está congelado, sin aviso ni mensaje: el centro sigue legible y el deshielo anuncia que la red ha vuelto.", usages: ["Documento consultado sin conexión", "Tarjeta con datos desactualizados", "Vista previa en pausa"], cout: { repos: "Sin cálculo, la imagen de la escarcha queda en pantalla.", actif: "Crecimiento calculado una vez (menos de 50 ms), luego una imagen de shader por fotograma al helar y al fundirse.", gpu: "Bajo: la superficie de la tarjeta, 700 px de ancho como máximo." }, mouvementReduit: "La escarcha aparece y desaparece de golpe, sin crecer.", parametres: { avancee: "Avance de la escarcha", opacite: "Espesor", refraction: "Refracción de la imagen", duree: "Duración de la helada" } },
    it: { nom: "Brina offline", resume: "Senza connessione la brina avanza dai bordi del contenuto; si scioglie appena torna la rete.", role: "Dire a colpo d'occhio che il contenuto è congelato, senza avvisi né messaggi: il centro resta leggibile e il disgelo annuncia il ritorno della rete.", usages: ["Documento consultato offline", "Scheda con dati non aggiornati", "Anteprima in pausa"], cout: { repos: "Nessun calcolo, l'immagine della brina resta visibile.", actif: "Crescita calcolata una volta (meno di 50 ms), poi un'immagine di shader per fotogramma durante gelo e disgelo.", gpu: "Basso: la superficie della scheda, larga al massimo 700 px." }, mouvementReduit: "La brina appare e scompare di colpo, senza crescere.", parametres: { avancee: "Avanzata della brina", opacite: "Spessore", refraction: "Rifrazione dell'immagine", duree: "Durata del gelo" } },
  },
  vue: {
    html: `<div class="gh-carte" data-fx-gel tabindex="0" role="button"><div class="gh-image"><img data-fx-image src="${new URL("../../labo/illustrations/interieur.jpg", import.meta.url)}" alt=""></div><div class="gh-pied"><span><i></i><i></i></span><b></b></div></div>`,
    css: `.vg-givre-hors-ligne{font-size:9.4px}.vg-givre-hors-ligne.grande{font-size:21px}
.vg-givre-hors-ligne .gh-carte{width:20.5em;height:15.2em;display:flex;flex-direction:column;border-radius:.9em;overflow:hidden;cursor:pointer;background:var(--surface-raised);box-shadow:0 0 0 1px var(--border),0 .9em 2.2em -.8em rgba(0,0,0,.55)}
[data-theme="light"] .vg-givre-hors-ligne .gh-carte{box-shadow:0 0 0 1px var(--border),0 .9em 2em -.9em rgba(80,55,15,.5)}
.vg-givre-hors-ligne .gh-image{flex:1;min-height:0}
.vg-givre-hors-ligne .gh-pied{flex:none;display:flex;align-items:center;height:3.6em;padding:0 1.5em}
.vg-givre-hors-ligne .gh-pied span{flex:1;display:flex;flex-direction:column;gap:.5em}
.vg-givre-hors-ligne .gh-pied i{width:44%;height:.46em;border-radius:1em;background:var(--text);opacity:.75}
.vg-givre-hors-ligne .gh-pied i+i{width:27%;height:.36em;background:var(--text-muted);opacity:.55}
.vg-givre-hors-ligne .gh-pied b{width:.75em;height:.75em;border-radius:50%;border:.14em solid var(--text-muted);box-sizing:border-box;transition:background-color .4s,border-color .4s}
.vg-givre-hors-ligne [data-fx-gel][data-fx-enligne] b{background:var(--success);border-color:var(--success)}`,
    repos: (racine) => racine.dispatchEvent(new CustomEvent("fx-givre-repos")),
    jouer: (racine) => racine.dispatchEvent(new CustomEvent("fx-givre-scenario")),
    force: { duree: 1300, refraction: 3, avancee: 0.45 },
  },

  monter(racine, reglages, ctx) {
    const liberer = injecter("fx-givre-hors-ligne-css", CSS);
    racine.classList.add("fx-givre");
    let r = { ...reglages };
    const carte = racine.querySelector("[data-fx-gel]");
    const photo = carte.querySelector("[data-fx-image]");
    const calque = document.createElement("canvas");
    calque.className = "fx-givre-calque";
    calque.setAttribute("aria-hidden", "true");
    carte.append(calque);

    let gel = null, u = null; // carte de croissance, uniformes de mise en page
    let p = 0, f = 0; // prise (0 à avancée), fonte (0 à 1)
    let image = 0, course = null, suite = 0;

    const mesurer = () => {
      const l = carte.offsetWidth, h = carte.offsetHeight;
      if (!l) return false;
      const k = Math.min(window.devicePixelRatio || 1, 2, 700 / l), L = Math.round(l * k), H = Math.round(h * k);
      if (!gel || calque.width !== L || calque.height !== H) {
        if (gel) oublier(gel);
        calque.width = L;
        calque.height = H;
        gel = pousser(L, H, k * borner((l / 430) * 0.74, 0.5, 1));
      }
      u = { uT: [l, h], uImage: 0, uBoite: [0, 0, 1, 1], uCadre: [1, 1] };
      if (photo?.complete && photo.naturalWidth) {
        const a = carte.getBoundingClientRect(), b = photo.getBoundingClientRect(), z = l / (a.width || 1);
        const bl = b.width * z, bh = b.height * z, ri = photo.naturalWidth / photo.naturalHeight, rb = bl / bh; // cadrage « cover »
        u = { ...u, uImage: 1, uI: photo, uBoite: [(b.left - a.left) * z, (b.top - a.top) * z, bl, bh], uCadre: ri > rb ? [rb / ri, 1] : [1, ri / rb] };
      } else photo?.addEventListener("load", refaire, { once: true, signal: ecoute.signal });
      return true;
    };
    const peindre = () => {
      if (!u) return;
      const debut = performance.now();
      if (p <= 0 || f >= 1) calque.getContext("2d").clearRect(0, 0, calque.width, calque.height);
      else dessiner(calque, FRAGMENT, { uI: gel, ...u, uG: gel, uP: p * 0.6, uF: f, uRefr: r.refraction, uOpac: r.opacite, uClair: ctx.theme() === "clair" ? 1 : 0 });
      ctx.compter(performance.now() - debut);
    };
    const refaire = () => { if (mesurer()) peindre(); };

    const arreter = () => { cancelAnimationFrame(image); image = 0; course = null; };
    const pas = (t) => {
      const a = borner((t - (course.t0 ??= t)) / course.ms);
      if (course.gele) p = course.de + (r.avancee - course.de) * (1 - (1 - a) ** 1.7); // la prise ralentit en avançant
      else f = course.de + (1 - course.de) * (0.3 * a + 0.7 * doux(a));
      if (a === 1 && !course.gele) { p = 0; f = 0; }
      peindre();
      if (a < 1) image = requestAnimationFrame(pas);
      else { image = 0; course = null; }
    };
    const connecter = (enligne) => {
      const avant = carte.hasAttribute("data-fx-enligne");
      carte.toggleAttribute("data-fx-enligne", enligne);
      if (enligne === avant && !course) return;
      arreter();
      if (ctx.mouvementReduit()) { p = enligne ? 0 : r.avancee; f = 0; peindre(); return; }
      if (enligne) { if (p > 0) course = { gele: false, de: f, ms: 1150 }; }
      else {
        // le froid reprend pendant la fonte : on repart d'une glace plus courte plutôt que de sauter
        if (f > 0) { p = Math.max(0, r.avancee * (1 - f * 1.6)); f = 0; }
        course = { gele: true, de: p, ms: Math.max(250, r.duree * (1 - p / r.avancee)) };
      }
      if (course) image = requestAnimationFrame(pas);
      else peindre();
    };

    const ecoute = new AbortController();
    const o = { signal: ecoute.signal };
    const basculer = () => { clearTimeout(suite); suite = 0; connecter(!carte.hasAttribute("data-fx-enligne")); };
    carte.addEventListener("click", basculer, o);
    carte.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); basculer(); } }, o);
    racine.addEventListener("fx-connexion", (e) => connecter(!!e.detail?.enligne), o);
    // le vrai réseau : l'effet s'en sert tout seul
    window.addEventListener("offline", () => connecter(false), o);
    window.addEventListener("online", () => connecter(true), o);
    racine.addEventListener("fx-givre-repos", () => { carte.removeAttribute("data-fx-enligne"); p = r.avancee; f = 0; refaire(); }, o);

    /** le réseau revient et tout fond ; il repart, le givre reprend */
    const scenario = () => {
      clearTimeout(suite);
      arreter();
      if (ctx.mouvementReduit()) { carte.removeAttribute("data-fx-enligne"); p = r.avancee; f = 0; peindre(); return; }
      if (p <= 0) { p = r.avancee; f = 0; }
      carte.removeAttribute("data-fx-enligne");
      connecter(true);
      suite = setTimeout(() => connecter(false), 1150 + 260);
    };
    racine.addEventListener("fx-givre-scenario", scenario, o);

    carte.toggleAttribute("data-fx-enligne", navigator.onLine !== false);
    const taille = new ResizeObserver(refaire);
    taille.observe(carte);
    const theme = new MutationObserver(peindre);
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

    return {
      regler(n) { r = { ...r, ...n }; if (!course && p > 0) p = r.avancee; peindre(); },
      rejouer: scenario,
      detruire() {
        clearTimeout(suite);
        arreter();
        ecoute.abort();
        taille.disconnect();
        theme.disconnect();
        if (gel) oublier(gel);
        if (photo) oublier(photo);
        gel = null;
        calque.remove();
        carte.removeAttribute("data-fx-enligne");
        racine.classList.remove("fx-givre");
        liberer();
      },
    };
  },
};

/**
 * Croissance dendritique : des tiges partent des bords, chacune émet des branches à 60°, qui en émettent d'autres.
 * Toutes avancent ensemble et s'arrêtent au contact d'un voisin, d'où les vides nets entre les fougères.
 * Rouge : instant d'arrivée (0 à 1), vert : relief. `u` : taille d'un pixel d'interface dans la carte.
 */
function pousser(L, H, u) {
  let graine = 20261231;
  const hasard = () => { graine = (graine * 1664525 + 1013904223) >>> 0; return graine / 4294967296; };
  const maille = 2.1 * u, gl = Math.ceil(L / maille) + 2, gh = Math.ceil(H / maille) + 2, pris = new Int32Array(gl * gh);
  const portee = Math.min(L, H) * 0.62;
  const pointes = [], NIVEAUX = [{ pas: 2.5, saut: 5, l: 1.3 }, { pas: 2, saut: 4, l: 0.85 }, { pas: 1.5, saut: 1e9, l: 0.55 }];
  let id = 0;
  const lancer = (x, y, a, n, retard, courbe, vif, vie, parent) => pointes.push({ x, y, a, n, retard, courbe, vif, vie, long: vie, parent, id: ++id, d: 0, prochain: NIVEAUX[n].saut * u * (0.6 + hasard() * 0.5), cote: hasard() < 0.5 ? 1 : -1, age: 0 });
  const tour = 2 * (L + H);
  for (let s = 0; s < tour; ) {
    const [x, y, a] = s < L ? [s, 0, Math.PI / 2] : s < L + H ? [L, s - L, Math.PI] : s < 2 * L + H ? [2 * L + H - s, H, -Math.PI / 2] : [0, tour - s, 0];
    const coin = Math.min(Math.hypot(Math.min(x, L - x), Math.min(y, H - y)) / (Math.min(L, H) * 0.42), 1); // 0 dans un angle
    lancer(x, y, a + (hasard() - 0.5) * 1.5, 0, hasard() * 26 + coin * 12, (hasard() - 0.5) * 0.02 / u, 0.55 + hasard() * 0.6 + (1 - coin) * 0.25, portee * (0.5 + hasard() * 0.8), 0);
    s += (12 + hasard() * 30) * u;
  }
  const DUREE = 210, instants = new Uint8Array(L * H).fill(255), relief = new Uint8Array(L * H);
  /** pose un segment : l'arrivée la plus tôt et le relief le plus haut l'emportent */
  const tracer = (x0, y0, x1, y1, t, w, haut) => {
    const R = w * 1.9 + 1, dx = x1 - x0, dy = y1 - y0, n = dx * dx + dy * dy || 1;
    const xa = Math.max(0, Math.floor(Math.min(x0, x1) - R)), xb = Math.min(L - 1, Math.ceil(Math.max(x0, x1) + R));
    const ya = Math.max(0, Math.floor(Math.min(y0, y1) - R)), yb = Math.min(H - 1, Math.ceil(Math.max(y0, y1) + R));
    for (let y = ya; y <= yb; y++) for (let x = xa; x <= xb; x++) {
      const px = x + 0.5 - x0, py = y + 0.5 - y0, k = borner((px * dx + py * dy) / n), ex = px - dx * k, ey = py - dy * k, d2 = ex * ex + ey * ey;
      if (d2 > R * R) continue;
      const i = y * L + x, v = haut * Math.exp(-d2 / (w * w * 0.62 + 0.12)) + haut * 0.24 * (1 - d2 / (R * R));
      if (t < instants[i]) instants[i] = t;
      if (v > relief[i]) relief[i] = v > 255 ? 255 : v;
    }
  };
  for (let t = 0; t < DUREE; t++) {
    const n0 = pointes.length;
    let vivantes = 0;
    for (let i = 0; i < n0; i++) {
      const p = pointes[i];
      if (p.vie <= 0) continue;
      vivantes++;
      if (p.retard > 0) { p.retard--; continue; }
      const nv = NIVEAUX[p.n], ds = nv.pas * u * p.vif;
      const x = p.x + Math.cos(p.a) * ds, y = p.y + Math.sin(p.a) * ds;
      if (x < 0 || y < 0 || x >= L || y >= H) { if (p.d > 0 || p.n) { p.vie = 0; continue; } }
      const c = (Math.floor(borner(y, 0, H - 1) / maille) + 1) * gl + Math.floor(borner(x, 0, L - 1) / maille) + 1, qui = pris[c];
      if (qui && qui !== p.id && !(p.age < 4)) { p.vie = 0; continue; }
      if (!qui) pris[c] = p.id;
      const fin = 0.5 + 0.5 * borner((p.vie / p.long) * 1.6); // la branche s'effile vers sa pointe
      tracer(p.x, p.y, x, y, Math.round((t / DUREE) * 235), nv.l * u * fin, [235, 200, 160][p.n] * (0.55 + 0.45 * fin));
      p.x = x; p.y = y; p.d += ds; p.age++; p.vie -= ds;
      p.a += p.courbe * ds + (hasard() - 0.5) * 0.05;
      if (p.n < 2 && p.d >= p.prochain) {
        p.prochain += nv.saut * u * (0.8 + hasard() * 0.4);
        for (const c2 of p.n === 0 ? [1, -1] : [p.cote]) lancer(p.x, p.y, p.a + c2 * (Math.PI / 3) * (0.94 + hasard() * 0.12), p.n + 1, p.n ? 1 : 2, p.courbe * 0.5, 0.75 + hasard() * 0.35, (p.n ? 15 : 62) * u * (0.5 + hasard()), p.id);
        p.cote = -p.cote;
      }
    }
    if (!vivantes) break;
  }
  const carte = document.createElement("canvas");
  carte.width = L;
  carte.height = H;
  const g = carte.getContext("2d", { willReadFrequently: true }), pixels = g.createImageData(L, H);
  for (let i = 0; i < instants.length; i++) { pixels.data[i * 4] = instants[i]; pixels.data[i * 4 + 1] = relief[i]; pixels.data[i * 4 + 3] = 255; }
  g.putImageData(pixels, 0, 0);
  return carte;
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
