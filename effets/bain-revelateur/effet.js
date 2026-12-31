/**
 * bain-revelateur : une image se charge comme un tirage dans son bain. Sur le papier crème, les ombres montent
 * d'abord, floues et brunes, puis les tons, puis les détails et la couleur ; les hautes lumières restent papier
 * jusqu'au bout. L'avancement réel du chargement règle la chimie, le bain n'ondule que pendant ce temps.
 */
import { dessiner, oublier } from "../../labo/gl.js";

const CSS = `
.fx-bain [data-fx-tirage]{position:relative}
.fx-bain [data-fx-tirage]>[data-fx-image]{visibility:hidden}
.fx-bain-calque{position:absolute;inset:0;width:100%;height:100%;border-radius:inherit;pointer-events:none}
.fx-bain [data-fx-tirage]:focus{outline:none}
.fx-bain [data-fx-tirage]:focus-visible{outline:2px solid var(--text-strong);outline-offset:4px}
`;

const FRAGMENT = `
precision highp float;
uniform vec2 uR; uniform vec2 uT; uniform sampler2D uI; uniform vec2 uCadre; uniform float uMarge;
uniform float uP; uniform float uOnde; uniform float uPhase; uniform float uNappes; uniform vec3 uPapier;
float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float bruit(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(h21(i), h21(i + vec2(1., 0.)), f.x), mix(h21(i + vec2(0., 1.)), h21(i + 1.), f.x), f.y); }
float fbm(vec2 p){ float s = 0., a = .5; for (int i = 0; i < 4; i++) { s += a * bruit(p); p = mat2(.8, .6, -.6, .8) * p * 2.03 + 7.1; a *= .5; } return s; }
vec3 lire(vec2 v){ v = clamp(v, 0., 1.); return texture2D(uI, vec2(.5 + (v.x - .5) * uCadre.x, .5 + (.5 - v.y) * uCadre.y)).rgb; }
/* surface du bain : trois houles longues qui se croisent, jamais de clapot */
float houle(vec2 p){ float t = uPhase;
  return sin(dot(p, vec2(.021, .013)) + t * 1.9 + 1.3 * sin(p.y * .011 + t * .6)) + .7 * sin(dot(p, vec2(-.014, .024)) - t * 1.5 + 1.1 * sin(p.x * .013 - t * .5)) + .45 * sin(dot(p, vec2(.034, -.019)) + t * 2.4); }
void main(){
  vec2 p = vec2(gl_FragCoord.x, uR.y - gl_FragCoord.y) * uT.x / uR.x, i0 = vec2(uMarge), it = uT - 2. * uMarge;
  float e = 420. / uT.x;                                                /* les houles gardent leur taille relative */
  vec2 g = vec2(houle((p + vec2(1.5, 0.)) * e) - houle((p - vec2(1.5, 0.)) * e), houle((p + vec2(0., 1.5)) * e) - houle((p - vec2(0., 1.5)) * e));
  vec2 dec = g * 13. / e * uOnde;                                       /* réfraction : un ou deux pixels au plus */

  float grain = bruit(p * 1.7) - .5, fibre = fbm(p * vec2(.09, .16)) - .5;
  vec3 papier = uPapier * (1. + grain * .022 + fibre * .05);

  /* avancement local : le révélateur n'agit pas partout à la même vitesse */
  float nappe = fbm((p + dec * 3.) * 3.1 / uT.x + 3.7) - .47;
  float centre = length((p - uT * .5) / uT);
  float q = clamp(uP + (nappe * 1.5 + (centre - .35) * .22) * uNappes * sin(3.14159 * clamp(uP, 0., 1.)), 0., 1.);

  vec2 v = (p + dec - i0) / it;
  float dehors = max(max(-v.x, v.x - 1.) * it.x, max(-v.y, v.y - 1.) * it.y);
  float cadre = smoothstep(.6, -.6, dehors);

  /* les détails viennent après les masses : l'image part floue */
  float flou = 11. * pow(1. - smoothstep(.12, .78, q), 1.4) * uT.x / 420.;
  vec3 net = lire(v), moy = vec3(0.); float w = 0.;
  float tour = h21(gl_FragCoord.xy + 3.) * 6.2832;                      /* le flou se résout en grain, comme une émulsion */
  for (int i = 0; i < 18; i++) { float f = float(i) + .5, r = sqrt(f / 18.), t = f * 2.39996 + tour; float k = 1. - .5 * r; moy += lire(v + vec2(cos(t), sin(t)) * r * flou / it) * k; w += k; }
  moy = mix(moy / w, net, smoothstep(.55, .85, q));
  float lum = dot(moy, vec3(.3, .59, .11));

  /* noirs d'abord : chaque ton a son heure */
  float prise = smoothstep(lum * .60, lum * .60 + .36, q * 1.02);
  prise *= mix(smoothstep(0., 16. * uT.x / 420., -dehors), 1., smoothstep(.12, .5, q)); /* la prise part du dedans, pas du bord */
  float ton = pow(lum, .82);
  vec3 brun = mix(vec3(.105, .072, .055), papier, smoothstep(.0, .92, ton));
  vec3 c = mix(papier, brun, prise);
  float couleur = smoothstep(.56 + .16 * lum, .84 + .16 * lum, q);
  c = mix(c, moy * mix(papier / max(papier.r, .01), vec3(1.), couleur), couleur);
  c = mix(papier, c, cadre);
  /* bord de l'image : léger dépôt de révélateur, comme sur un vrai tirage */
  c *= 1. - .05 * exp(-max(dehors, 0.) / (uMarge * .16 + .5)) * (1. - cadre) * smoothstep(.1, .6, uP);

  /* reflet de la lampe sur le bain : large, très doux, d'en haut à gauche */
  float pente = dot(g, normalize(vec2(-.6, -.8))) / e;
  float reflet = smoothstep(.02, .16, pente * e) * uOnde;
  float mouille = uOnde * .05;
  c = c * (1. - mouille) + vec3(1., .96, .88) * reflet * .085;
  c -= smoothstep(.02, .18, -pente * e) * uOnde * .035;
  /* chant de la feuille */
  vec2 b = min(p, uT - p); c += smoothstep(1.4, .2, min(p.x, p.y)) * .05 - smoothstep(1.6, .2, min(uT.x - p.x, uT.y - p.y)) * .08;
  c += (h21(gl_FragCoord.xy) - .5) / 255.;
  gl_FragColor = vec4(clamp(c, 0., 1.), 1.);
}`;

const borner = (a, b = 0, c = 1) => Math.max(b, Math.min(c, a));
const doux = (a) => a * a * (3 - 2 * a);
const illustration = (n) => new URL(`../../labo/illustrations/${n}.jpg`, import.meta.url);

export const effet = {
  id: "bain-revelateur",
  version: 1,
  nom: "Bain révélateur",
  famille: "transition",
  resume: "L'image se charge comme un tirage dans son bain : les ombres montent d'abord, puis les tons, puis les détails.",
  role: "Rendre l'attente d'une image agréable et honnête : l'avancement réel règle la chimie, on reconnaît la photo bien avant la fin.",
  usages: ["Photo qui se télécharge", "Rendu ou image générée en cours", "Galerie sur une connexion lente"],
  origine: "sHADEX",
  themes: ["sombre", "clair"],
  cibles: ["[data-fx-tirage]", "[data-fx-image] (une ou plusieurs)", "événement fx-avancement (detail.valeur de 0 à 1)"],
  icone: '<path d="M2.5 10h19l-2 10.5h-15z"/><rect x="7" y="3" width="10" height="7" rx=".8"/><path d="M8.5 8.5l2.5-3 2 2 1-1 1.5 2"/><path d="M6.5 15c1.8-1.2 3.6-1.2 5.5 0s3.7 1.2 5.5 0"/>',
  parametres: [
    { cle: "duree", nom: "Durée de la démonstration", type: "plage", min: 1200, max: 5000, pas: 100, defaut: 2500, unite: "ms" },
    { cle: "nappes", nom: "Irrégularité du bain", type: "plage", min: 0, max: 1, pas: 0.05, defaut: 0.6 },
    { cle: "onde", nom: "Ondulation", type: "plage", min: 0, max: 1, pas: 0.05, defaut: 0.5 },
    { cle: "papier", nom: "Papier", type: "couleur", defaut: "#efe3c9" },
  ],
  cout: { repos: "Aucun calcul une fois l'image révélée.", actif: "Une image de shader par image pendant le chargement.", gpu: "Faible : 19 lectures de texture par pixel, 700 px de large au plus." },
  mouvementReduit: "L'image apparaît en trois paliers, sans ondulation ni nappes mobiles.",
  swift: { piste: "SwiftUI et Metal : un [[ stitchable ]] layerEffect sur l'image, avec l'avancement d'URLSessionTask.progress lissé par une Animatable ; prise = smoothstep(luminance * 0.6, luminance * 0.6 + 0.36, avancement), flou qui décroît avec l'avancement, couleur mélangée en dernier.", fichier: "swiftui.swift" },
  textes: {
    en: { nom: "Developer bath", resume: "The image loads like a print in its bath: shadows come up first, then tones, then details.", role: "Make waiting for an image pleasant and honest: real progress drives the chemistry, and you recognise the photo well before the end.", usages: ["Photo being downloaded", "Render or generated image in progress", "Gallery on a slow connection"], cout: { repos: "No work once the image is developed.", actif: "One shader frame per frame while loading.", gpu: "Low: 19 texture reads per pixel, 700 px wide at most." }, mouvementReduit: "The image appears in three steps, with no ripple or moving patches.", parametres: { duree: "Demo duration", nappes: "Bath unevenness", onde: "Ripple", papier: "Paper" } },
    es: { nom: "Baño revelador", resume: "La imagen se carga como una copia en su baño: primero suben las sombras, luego los tonos, luego los detalles.", role: "Hacer agradable y honesta la espera de una imagen: el avance real regula la química, y la foto se reconoce mucho antes del final.", usages: ["Foto que se descarga", "Render o imagen generada en curso", "Galería con conexión lenta"], cout: { repos: "Sin cálculo una vez revelada la imagen.", actif: "Una imagen de shader por fotograma durante la carga.", gpu: "Bajo: 19 lecturas de textura por píxel, 700 px de ancho como máximo." }, mouvementReduit: "La imagen aparece en tres pasos, sin ondulación ni manchas móviles.", parametres: { duree: "Duración de la demostración", nappes: "Irregularidad del baño", onde: "Ondulación", papier: "Papel" } },
    it: { nom: "Bagno di sviluppo", resume: "L'immagine si carica come una stampa nel suo bagno: prima salgono le ombre, poi i toni, poi i dettagli.", role: "Rendere piacevole e onesta l'attesa di un'immagine: l'avanzamento reale regola la chimica, e la foto si riconosce molto prima della fine.", usages: ["Foto in download", "Render o immagine generata in corso", "Galleria con connessione lenta"], cout: { repos: "Nessun calcolo una volta sviluppata l'immagine.", actif: "Un'immagine di shader per fotogramma durante il caricamento.", gpu: "Basso: 19 letture di texture per pixel, larghezza massima 700 px." }, mouvementReduit: "L'immagine appare in tre passi, senza ondulazione né chiazze mobili.", parametres: { duree: "Durata della dimostrazione", nappes: "Irregolarità del bagno", onde: "Ondulazione", papier: "Carta" } },
  },
  vue: {
    html: `<div class="br-tirage" data-fx-tirage tabindex="0" role="button">${["foret", "objet"].map((n) => `<img data-fx-image src="${illustration(n)}" alt="">`).join("")}</div>`,
    css: `.vg-bain-revelateur{font-size:9.2px}.vg-bain-revelateur.grande{font-size:20px}
.vg-bain-revelateur .br-tirage{width:21.5em;height:14.6em;border-radius:.16em;cursor:pointer;background:#efe3c9;box-shadow:0 .06em .16em rgba(0,0,0,.35),0 1.1em 2.2em -.9em rgba(0,0,0,.6);--fx-marge:.75em}
[data-theme="light"] .vg-bain-revelateur .br-tirage{box-shadow:0 .05em .16em rgba(80,55,15,.4),0 1.1em 2em -1em rgba(80,55,15,.55)}
.vg-bain-revelateur .br-tirage img{position:absolute;left:0;top:0}`,
    repos: (racine) => racine.dispatchEvent(new CustomEvent("fx-bain-repos", { detail: 0.6 })),
    jouer: (racine) => racine.dispatchEvent(new CustomEvent("fx-bain-scenario")),
  },

  monter(racine, reglages, ctx) {
    const liberer = injecter("fx-bain-revelateur-css", CSS);
    racine.classList.add("fx-bain");
    let r = { ...reglages };
    const tirage = racine.querySelector("[data-fx-tirage]");
    const images = Array.from(tirage.querySelectorAll("[data-fx-image]"));
    const calque = document.createElement("canvas");
    calque.className = "fx-bain-calque";
    calque.setAttribute("aria-hidden", "true");
    tirage.append(calque);

    let ici = 0, p = 1, but = 1, onde = 0, phase = 0; // avancement montré, avancement réel, agitation du bain
    let marge = 0, image = 0, avant = 0, demo = null;

    const mesurer = () => {
      const l = tirage.offsetWidth, h = tirage.offsetHeight;
      if (!l) return false;
      const k = Math.min(window.devicePixelRatio || 1, 2, 700 / l);
      calque.width = Math.round(l * k);
      calque.height = Math.round(h * k);
      const m = document.createElement("i"); // la marge du papier peut être donnée en em
      m.style.cssText = "position:absolute;visibility:hidden;width:var(--fx-marge,0px)";
      tirage.append(m);
      marge = m.offsetWidth;
      m.remove();
      return true;
    };
    const peindre = () => {
      const img = images[ici];
      if (!calque.width || !tirage.offsetWidth || !img) return;
      if (!img.complete || !img.naturalWidth) { img.addEventListener("load", peindre, { once: true, signal: ecoute.signal }); return; }
      const debut = performance.now(), l = tirage.offsetWidth, h = tirage.offsetHeight;
      const ri = img.naturalWidth / img.naturalHeight, rb = (l - 2 * marge) / (h - 2 * marge); // cadrage « cover »
      const calme = ctx.mouvementReduit();
      dessiner(calque, FRAGMENT, { uT: [l, h], uI: img, uCadre: ri > rb ? [rb / ri, 1] : [1, ri / rb], uMarge: marge, uP: calme ? Math.round(p * 3) / 3 : p, uOnde: calme ? 0 : onde * r.onde, uPhase: phase, uNappes: calme ? 0 : r.nappes, uPapier: couleur(r.papier) });
      ctx.compter(performance.now() - debut);
    };

    const arreter = () => { cancelAnimationFrame(image); image = 0; };
    const animer = () => {
      if (ctx.mouvementReduit()) { arreter(); demo = null; p = but; onde = 0; peindre(); return; }
      if (!image) { avant = 0; image = requestAnimationFrame(pas); }
    };
    function pas(t) {
      const dt = avant ? borner((t - avant) / 1000, 0.004, 0.05) : 1 / 60;
      avant = t;
      if (demo) but = demo(t);
      p += (but - p) * (1 - Math.exp(-dt / 0.11)); // la chimie a de l'inertie : pas de saccade même si le réseau en a
      if (Math.abs(but - p) < 0.0015) p = but;
      const enCours = demo || p < but;
      const vise = enCours ? 1 : p >= 1 ? 0 : 0.7;
      onde += (vise - onde) * (1 - Math.exp(-dt / (vise > onde ? 0.25 : 0.4)));
      phase += dt * (enCours ? 1 : borner((onde - vise) * 2)); // l'eau se calme, puis s'immobilise
      const bouge = enCours || Math.abs(vise - onde) > 0.004;
      if (!bouge) onde = vise;
      peindre();
      image = bouge ? requestAnimationFrame(pas) : 0;
    }

    /** nouveau tirage : la feuille redevient blanche, puis suit un chargement simulé, irrégulier comme un vrai */
    const lancer = (suivante) => {
      arreter();
      demo = null;
      if (suivante) ici = (ici + 1) % images.length;
      if (ctx.mouvementReduit()) { but = 1; animer(); return; }
      p = 0; but = 0; onde = 1;
      let t0 = 0;
      demo = (t) => {
        const a = borner((t - (t0 ||= t)) / r.duree);
        if (a === 1) { demo = null; return 1; }
        return borner(a + 0.035 * Math.sin(a * 19) * (1 - a), but, 1);
      };
      animer();
    };
    const ecoute = new AbortController();
    const o = { signal: ecoute.signal };
    tirage.addEventListener("click", () => lancer(true), o);
    tirage.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); lancer(true); } }, o);
    // l'application fournit l'avancement réel ; un retour à zéro commence un nouveau tirage
    racine.addEventListener("fx-avancement", (e) => { const v = borner(Number(e.detail?.valeur) || 0); demo = null; if (v < but) p = v; but = v; animer(); }, o);
    racine.addEventListener("fx-bain-repos", (e) => { demo = null; p = but = e.detail; onde = 0.7; phase = 2.2; if (mesurer()) peindre(); }, o);
    const scenario = () => lancer(false);
    racine.addEventListener("fx-bain-scenario", scenario, o);

    const taille = new ResizeObserver(() => { if (mesurer()) peindre(); });
    taille.observe(tirage);

    return {
      regler(n) { r = { ...r, ...n }; peindre(); },
      rejouer: scenario,
      detruire() {
        arreter();
        demo = null;
        ecoute.abort();
        taille.disconnect();
        images.forEach(oublier);
        calque.remove();
        racine.classList.remove("fx-bain");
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
