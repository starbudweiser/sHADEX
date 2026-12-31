/**
 * tombee-du-jour : le passage du clair au sombre comme une fin de journée. Un soleil descend : la lumière dore, les
 * ombres s'allongent vers la droite, la nuit arrive par le côté opposé. Le sol et les cartes sont dessinés par un
 * shader sous la page ; le contenu suit par deux variables, --fx-nuit et --fx-or, posées sur chaque bloc.
 */
import { dessiner } from "../../labo/gl.js";

const MAX = 8;
const CSS = `
.fx-soir [data-fx-page]{position:relative;isolation:isolate}
.fx-soir [data-fx-page]>*{position:relative;z-index:1}
.fx-soir [data-fx-page]>.fx-soir-calque{position:absolute;inset:0;z-index:0;width:100%;height:100%;border-radius:inherit;pointer-events:none}
.fx-soir [data-fx-bascule]{cursor:pointer}
.fx-soir [data-fx-bascule]:focus{outline:none}
.fx-soir [data-fx-bascule]:focus-visible{outline:2px solid var(--action);outline-offset:3px}
`;

const FRAGMENT = `
precision highp float;
uniform vec2 uR; uniform vec2 uT; uniform vec4 uB[${MAX}]; uniform float uN; uniform float uRay; uniform float uH;
uniform float uS; uniform float uOmbre; uniform float uAube;
uniform vec3 uJS; uniform vec3 uJC; uniform vec3 uNS; uniform vec3 uNC; uniform vec3 uOr;
float boite(vec2 p, vec4 b){ vec2 q = abs(p - b.xy) - b.zw + uRay; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - uRay; }
float scene(vec2 p){ float d = 1e4; for (int i = 0; i < ${MAX}; i++) { if (float(i) >= uN) break; d = min(d, boite(p, uB[i])); } return d; }
void main(){
  vec2 p = vec2(gl_FragCoord.x, uR.y - gl_FragCoord.y) * uT.x / uR.x;
  float px = uT.x / uR.x;
  /* l'ombre de la nuit vient de la droite, à l'opposé du soleil */
  float s = clamp(uS + (p.x / uT.x - .5) * .26 * sin(3.14159 * clamp(uS, 0., 1.)), 0., 1.);

  float el = radians(mix(56., 3.2, smoothstep(0., .62, s)));
  float bas = smoothstep(.02, .5, s);
  vec2 vers = -normalize(mix(vec2(.5, 1.), vec2(1., .22), bas));        /* vers le soleil, à plat */
  float feu = 1. - smoothstep(.60, .84, s);
  vec3 dore = mix(mix(uOr, vec3(1., .86, .68), .5), mix(vec3(1., .60, .38), vec3(1., .64, .56), uAube), smoothstep(.42, .82, s));
  vec3 soleil = mix(vec3(1., .985, .955), dore, smoothstep(.08, .46, s));
  vec3 ciel = mix(vec3(.47, .475, .48), mix(vec3(.50, .43, .405), vec3(.49, .42, .435), uAube), smoothstep(.05, .5, s));

  float d = scene(p), carte = smoothstep(px * .6, -px * .6, d);
  vec4 b = uB[0]; float m = 1e4;
  for (int i = 0; i < ${MAX}; i++) { if (float(i) >= uN) break; float e = boite(p, uB[i]); if (e < m) { m = e; b = uB[i]; } }

  /* ombre portée : longueur = hauteur / tan(élévation), pénombre qui s'ouvre avec la distance */
  float pente = tan(el), loin = min(uH / pente, uT.x * .62), vis = 1., t = .8;
  for (int i = 0; i < 52; i++) {
    if (t > loin) break;
    float e = scene(p + vers * t);
    vis = min(vis, mix(clamp(.5 + e / (1.4 + .15 * t), 0., 1.), 1., smoothstep(loin * .72, loin, t)));
    t += clamp(e * .7, 1. + t * .035, 9.);
  }
  vis = vis * vis * (3. - 2. * vis);
  vis = mix(vis, 1., carte);
  float contact = mix(1. - .22 * exp(-max(d, 0.) / (uH * .45)), 1., carte);

  vec3 matiere = mix(uJS, uJC, carte);
  /* nappe de lumière rasante : plus vive du côté du soleil, quand il est bas */
  float rase = smoothstep(.12, .5, s) * feu;
  float nappe = 1. + rase * (.16 * exp(-p.x / (uT.x * .36)) - .16 * p.x / uT.x);
  float direct = mix(.55, .56, bas) * feu * nappe;
  vec3 c = matiere * (ciel + soleil * direct * mix(1., vis, uOmbre)) * contact;

  /* arêtes : le bord tourné vers le soleil s'allume, d'autant plus qu'il est bas */
  vec2 g = vec2(boite(p + vec2(.6, 0.), b) - boite(p - vec2(.6, 0.), b), boite(p + vec2(0., .6), b) - boite(p - vec2(0., .6), b));
  vec2 n = normalize(g + 1e-5);
  float bord = smoothstep(max(1.3, uH * .18), 0., -d) * carte;
  c += bord * max(dot(n, vers), 0.) * soleil * feu * mix(.10, .62, rase);
  c *= 1. - bord * max(-dot(n, vers), 0.) * mix(.05, .22, rase) * feu;

  /* la nuit : ses propres couleurs, un filet de lumière neutre sur le haut des cartes */
  float nuit = smoothstep(.56, .97, s);
  vec3 cn = mix(uNS * (1. - .34 * exp(-max(d, 0.) / (uH * .9))), uNC, carte);
  cn += bord * max(-n.y, 0.) * .075;
  c = mix(c, cn, nuit);
  c += (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) - .5) / 255.;
  gl_FragColor = vec4(clamp(c, 0., 1.), 1.);
}`;

const borner = (a, b = 0, c = 1) => Math.max(b, Math.min(c, a));
const doux = (a) => a * a * (3 - 2 * a);
const palier = (a, b, x) => doux(borner((x - a) / (b - a)));

export const effet = {
  id: "tombee-du-jour",
  version: 1,
  nom: "Tombée du jour",
  famille: "lumière",
  resume: "Le thème clair passe au sombre comme une fin de journée : la lumière dore, les ombres s'allongent, la nuit s'installe.",
  role: "Changer de thème sans éclair blanc ni coupure : l'œil s'habitue pendant que la lumière baisse, et le retour est une aube.",
  usages: ["Bascule du thème clair ou sombre", "Mode nuit d'une liseuse", "Fin d'une session de travail"],
  origine: "sHADEX",
  themes: ["sombre", "clair"],
  cibles: ["[data-fx-page]", "[data-fx-relief] (les cartes, 8 au plus)", "[data-fx-bascule]", "événement fx-nuit (detail.nuit)"],
  icone: '<path d="M3 17h18"/><path d="M6.5 17a5.5 5.5 0 0 1 11 0"/><path d="M12 4v3.5M4.8 8.3l2.2 2.2M19.2 8.3L17 10.5"/><path d="M8 20.5h13"/>',
  parametres: [
    { cle: "duree", nom: "Durée", type: "plage", min: 600, max: 2600, pas: 100, defaut: 1600, unite: "ms" },
    { cle: "hauteur", nom: "Épaisseur des cartes", type: "plage", min: 4, max: 24, pas: 1, defaut: 14, unite: "px" },
    { cle: "ombre", nom: "Densité des ombres", type: "plage", min: 0.3, max: 1, pas: 0.05, defaut: 0.85 },
    { cle: "or", nom: "Couleur du couchant", type: "couleur", defaut: "#ffbf6e" },
  ],
  cout: { repos: "Aucun calcul.", actif: "Une image de shader et deux variables par bloc à chaque image, pendant la transition seulement.", gpu: "Faible : la surface de la page, 700 px de large au plus." },
  mouvementReduit: "La page change de thème d'un coup, sans course du soleil.",
  swift: { piste: "SwiftUI et Metal : une valeur 0 à 1 animée par withAnimation(.easeInOut(duration: 1.6)) alimente un [[ stitchable ]] colorEffect sur le fond (élévation, longueur d'ombre = hauteur / tan(élévation)) ; preferredColorScheme bascule au passage de 0,75, quand la page est déjà sombre.", fichier: "swiftui.swift" },
  textes: {
    en: { nom: "Nightfall", resume: "The light theme turns dark like the end of a day: the light goes gold, shadows stretch, night settles in.", role: "Switch themes with no white flash or hard cut: the eye adapts while the light goes down, and the way back is a dawn.", usages: ["Light or dark theme switch", "Night mode in a reader", "End of a work session"], cout: { repos: "No work.", actif: "One shader frame and two variables per block each frame, during the transition only.", gpu: "Low: the page area, 700 px wide at most." }, mouvementReduit: "The page changes theme at once, with no sun movement.", parametres: { duree: "Duration", hauteur: "Card thickness", ombre: "Shadow density", or: "Sunset colour" } },
    es: { nom: "Caída de la tarde", resume: "El tema claro pasa a oscuro como al final del día: la luz se dora, las sombras se alargan, llega la noche.", role: "Cambiar de tema sin destello blanco ni corte: el ojo se acostumbra mientras baja la luz, y el regreso es un amanecer.", usages: ["Cambio de tema claro u oscuro", "Modo noche de un lector", "Fin de una sesión de trabajo"], cout: { repos: "Sin cálculo.", actif: "Una imagen de shader y dos variables por bloque en cada fotograma, solo durante la transición.", gpu: "Bajo: la superficie de la página, 700 px de ancho como máximo." }, mouvementReduit: "La página cambia de tema de golpe, sin recorrido del sol.", parametres: { duree: "Duración", hauteur: "Grosor de las tarjetas", ombre: "Densidad de las sombras", or: "Color del ocaso" } },
    it: { nom: "Calar della sera", resume: "Il tema chiaro passa allo scuro come a fine giornata: la luce si indora, le ombre si allungano, arriva la notte.", role: "Cambiare tema senza lampo bianco né stacco: l'occhio si abitua mentre la luce cala, e il ritorno è un'alba.", usages: ["Passaggio tra tema chiaro e scuro", "Modalità notte di un lettore", "Fine di una sessione di lavoro"], cout: { repos: "Nessun calcolo.", actif: "Un'immagine di shader e due variabili per blocco a ogni fotogramma, solo durante la transizione.", gpu: "Basso: la superficie della pagina, larga al massimo 700 px." }, mouvementReduit: "La pagina cambia tema di colpo, senza il percorso del sole.", parametres: { duree: "Durata", hauteur: "Spessore delle schede", ombre: "Densità delle ombre", or: "Colore del tramonto" } },
  },
  vue: {
    html: `<div class="tj-page" data-fx-page><div class="tj-tete" data-fx-suit><b></b><i></i><button type="button" class="tj-bascule" data-fx-bascule role="switch" aria-checked="false"><span></span></button></div>${[["interieur", 72, 48], ["objet", 58, 66], ["foret", 80, 40]].map(([c, a, d]) => `<div class="tj-carte" data-fx-relief data-fx-suit><em><img src="${new URL(`../../labo/illustrations/${c}.jpg`, import.meta.url)}" alt=""></em><i style="width:${a}%"></i><i style="width:${d}%"></i></div>`).join("")}</div>`,
    css: `.vg-tombee-du-jour{font-size:9px}.vg-tombee-du-jour.grande{font-size:20px}
.vg-tombee-du-jour .tj-page{--fx-jour-sol:#e9dfca;--fx-jour-carte:#fbf5e8;--fx-nuit-sol:#1b1b1f;--fx-nuit-carte:#2b2b31;display:grid;grid-template-columns:repeat(3,5.6em);grid-template-rows:1.7em 7.4em;gap:1.3em 1.5em;padding:1.3em 1.7em 1.9em;border-radius:1em;background:#8b7a5c;box-shadow:0 0 0 1px rgba(128,116,92,.35),0 1em 2.4em -.9em rgba(0,0,0,.55)}
[data-theme="light"] .vg-tombee-du-jour .tj-page{box-shadow:0 0 0 1px rgba(110,84,40,.28),0 1em 2em -1em rgba(80,55,15,.55)}
.vg-tombee-du-jour .tj-page i,.vg-tombee-du-jour .tj-page b{display:block;border-radius:1em;background:color-mix(in srgb,#8f897d calc(var(--fx-nuit,0) * 100%),#6d6350)}
.vg-tombee-du-jour .tj-tete{grid-column:1/4;display:flex;align-items:center;gap:.7em}
.vg-tombee-du-jour .tj-tete b{width:5.6em;height:.62em;background:color-mix(in srgb,#e4dccb calc(var(--fx-nuit,0) * 100%),#3b3325)}
.vg-tombee-du-jour .tj-tete i{width:3em;height:.42em;opacity:.55}
.vg-tombee-du-jour .tj-carte{display:flex;flex-direction:column;gap:.5em;padding:.6em;border-radius:.7em}
.vg-tombee-du-jour .tj-carte em{position:relative;flex:1;min-height:0;border-radius:.35em;overflow:hidden;isolation:isolate}
.vg-tombee-du-jour .tj-carte em::after{content:"";position:absolute;inset:0;mix-blend-mode:multiply;background:color-mix(in srgb,#68616a calc(var(--fx-nuit,0) * 100%),color-mix(in srgb,#ffb876 calc(var(--fx-or,0) * 90%),#fff))}
.vg-tombee-du-jour .tj-carte i{height:.36em;opacity:.7}.vg-tombee-du-jour .tj-carte i+i{height:.3em;opacity:.4;margin-bottom:.2em}
.vg-tombee-du-jour .tj-bascule{position:relative;margin-left:auto;width:3.1em;height:1.6em;padding:0;border:0;border-radius:1em;font-size:inherit;background:color-mix(in srgb,#111114 calc(var(--fx-nuit,0) * 100%),color-mix(in srgb,#b9783c calc(var(--fx-or,0) * 62%),#cbbd9e));box-shadow:inset 0 .08em .18em rgba(0,0,0,.28)}
.vg-tombee-du-jour .tj-bascule span{position:absolute;left:.2em;top:.2em;width:1.2em;height:1.2em;border-radius:50%;overflow:hidden;transform:translateX(calc(var(--fx-course,0) * 1.5em));background:color-mix(in srgb,#efe6d2 calc(var(--fx-nuit,0) * 100%),color-mix(in srgb,#ff9a3c calc(var(--fx-or,0) * 100%),#ffc53d));box-shadow:0 0 calc(var(--fx-or,0) * .8em) calc(var(--fx-or,0) * .15em) rgba(255,160,70,.8)}
.vg-tombee-du-jour .tj-bascule span::after{content:"";position:absolute;width:1.05em;height:1.05em;border-radius:50%;left:.42em;top:-.18em;background:#111114;transform:translate(calc((1 - var(--fx-nuit,0)) * 1.2em),calc((1 - var(--fx-nuit,0)) * -1.2em))}`,
    repos: (racine) => racine.dispatchEvent(new CustomEvent("fx-soir-repos", { detail: 0.47 })),
    jouer: (racine) => racine.dispatchEvent(new CustomEvent("fx-soir-scenario")),
    force: { hauteur: 7 },
  },

  monter(racine, reglages, ctx) {
    const liberer = injecter("fx-tombee-du-jour-css", CSS);
    racine.classList.add("fx-soir");
    let r = { ...reglages };
    const page = racine.querySelector("[data-fx-page]");
    const bascule = page.querySelector("[data-fx-bascule]");
    const cartes = Array.from(page.querySelectorAll("[data-fx-relief]")).slice(0, MAX);
    const suiveurs = Array.from(page.querySelectorAll("[data-fx-suit]"));
    const calque = document.createElement("canvas");
    calque.className = "fx-soir-calque";
    calque.setAttribute("aria-hidden", "true");
    page.prepend(calque);

    let s = 0, aube = 0, accueil = null; // 0 : plein jour, 1 : nuit
    let image = 0, course = null, suite = [], u = null;

    const mesurer = () => {
      const l = page.offsetWidth, h = page.offsetHeight;
      if (!l) return false;
      const k = Math.min(window.devicePixelRatio || 1, 2, 700 / l), st = getComputedStyle(page);
      calque.width = Math.round(l * k);
      calque.height = Math.round(h * k);
      const lire = (n, d) => couleur(st.getPropertyValue(n) || d);
      u = { uT: [l, h], uN: cartes.length, uRay: cartes[0] ? parseFloat(getComputedStyle(cartes[0]).borderTopLeftRadius) || 0 : 0,
        uJS: lire("--fx-jour-sol", "#e9dfca"), uJC: lire("--fx-jour-carte", "#fbf5e8"), uNS: lire("--fx-nuit-sol", "#1b1b1f"), uNC: lire("--fx-nuit-carte", "#2b2b31") };
      cartes.forEach((c, i) => { u[`uB[${i}]`] = [c.offsetLeft + c.offsetWidth / 2, c.offsetTop + c.offsetHeight / 2, c.offsetWidth / 2, c.offsetHeight / 2]; });
      return true;
    };
    const peindre = () => {
      if (!u) return;
      const debut = performance.now(), l = page.offsetWidth;
      dessiner(calque, FRAGMENT, { ...u, uS: s, uAube: aube, uH: r.hauteur, uOmbre: r.ombre, uOr: couleur(r.or) });
      // le contenu suit la lumière qu'il reçoit là où il se trouve
      const local = (x) => borner(s + (x / l - 0.5) * 0.26 * Math.sin(Math.PI * s));
      const poser = (el, x) => {
        const q = local(x);
        el.style.setProperty("--fx-nuit", palier(0.56, 0.97, q).toFixed(3));
        el.style.setProperty("--fx-or", (palier(0.1, 0.46, q) * (1 - palier(0.6, 0.86, q))).toFixed(3));
      };
      suiveurs.forEach((el) => poser(el, el.offsetLeft + el.offsetWidth / 2));
      if (bascule) { poser(bascule, l * 0.86); bascule.style.setProperty("--fx-course", palier(0.12, 0.9, s).toFixed(3)); }
      ctx.compter(performance.now() - debut);
    };

    const arreter = () => { cancelAnimationFrame(image); image = 0; course = null; };
    const taire = () => { suite.forEach(clearTimeout); suite = []; };
    const pas = (t) => {
      const a = borner((t - (course.t0 ??= t)) / course.ms), e = 0.35 * a + 0.65 * doux(a);
      // l'heure dorée dure un peu plus longtemps que le reste
      const v = course.plein ? e + 0.06 * Math.sin(2 * Math.PI * e) : e;
      s = course.de + (course.a - course.de) * v;
      peindre();
      if (a < 1) image = requestAnimationFrame(pas);
      else { image = 0; course = null; }
    };
    const aller = (vers, ms) => {
      arreter();
      if (bascule) bascule.setAttribute("aria-checked", String(vers > 0.5));
      if (ctx.mouvementReduit()) { s = vers; peindre(); return; }
      aube = vers < s ? 1 : 0;
      course = { de: s, a: vers, ms: ms ?? Math.max(300, r.duree * Math.abs(vers - s)), plein: Math.abs(vers - s) > 0.9 };
      image = requestAnimationFrame(pas);
    };
    const basculer = () => {
      taire();
      const nuit = (course ? course.a : s) < 0.5;
      aller(nuit ? 1 : 0);
      racine.dispatchEvent(new CustomEvent("fx-nuit", { detail: { nuit }, bubbles: true }));
    };

    const ecoute = new AbortController();
    const o = { signal: ecoute.signal };
    bascule?.addEventListener("click", basculer, o);
    racine.addEventListener("fx-soir-repos", (e) => { accueil = e.detail; s = accueil; aube = 0; if (mesurer()) peindre(); }, o);

    /** le jour revient, puis le soir tombe ; l'aube ramène la page à l'heure dorée */
    const scenario = () => {
      taire();
      if (ctx.mouvementReduit()) { aller(1); return; }
      const lever = Math.max(150, 420 * s);
      aller(0, lever);
      suite = [setTimeout(() => aller(1, r.duree), lever + 120)];
      if (accueil !== null) suite.push(setTimeout(() => { aller(accueil, r.duree * 0.55); suite = []; }, lever + 120 + r.duree + 380));
    };
    racine.addEventListener("fx-soir-scenario", scenario, o);

    const taille = new ResizeObserver(() => { if (mesurer()) peindre(); });
    taille.observe(page);

    return {
      regler(n) { r = { ...r, ...n }; peindre(); },
      rejouer: scenario,
      detruire() {
        taire();
        arreter();
        ecoute.abort();
        taille.disconnect();
        calque.remove();
        for (const el of [...suiveurs, bascule]) for (const k of ["--fx-nuit", "--fx-or", "--fx-course"]) el?.style.removeProperty(k);
        bascule?.setAttribute("aria-checked", "false");
        racine.classList.remove("fx-soir");
        liberer();
      },
    };
  },
};

function couleur(css) {
  const c = document.createElement("canvas").getContext("2d");
  c.fillStyle = css.trim();
  const n = parseInt(c.fillStyle.slice(1, 7), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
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
