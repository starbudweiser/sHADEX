/**
 * enveloppe-a-contre-jour : le curseur est une lampe placée derrière un dossier fermé. Autour d'elle le papier devient
 * translucide et chaud ; les documents, lus dans le DOM, apparaissent en silhouettes. La lumière est absorbée couche
 * par couche (loi de Beer-Lambert, le bleu d'abord) : rabats et feuilles superposés s'assombrissent et rougissent.
 */
import { dessiner, oublier } from "../../labo/gl.js";

const CSS = `
.fx-jour [data-fx-pochette]{position:relative}
.fx-jour [data-fx-document]{visibility:hidden}
.fx-jour [data-fx-pochette]:focus{outline:none}
.fx-jour [data-fx-pochette]:focus-visible{outline:2px solid var(--text-strong);outline-offset:4px}
.fx-jour-calque{position:absolute;inset:0;width:100%;height:100%;border-radius:inherit;pointer-events:none}
`;

const FRAGMENT = `
precision highp float;
uniform vec2 uR; uniform sampler2D uD; uniform vec3 uL; uniform float uHalo; uniform float uFlou; uniform float uFinesse;
uniform float uAmbiante; uniform vec3 uPapier; uniform float uPx; uniform float uClair;
float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float bruit(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(h21(i), h21(i + vec2(1., 0.)), f.x), mix(h21(i + vec2(0., 1.)), h21(i + 1.), f.x), f.y); }
float fbm(vec2 p){ float s = 0., a = .5; for (int i = 0; i < 4; i++) { s += a * bruit(p); p = mat2(.8, .6, -.6, .8) * p * 2.03 + 7.1; a *= .5; } return s; }
/* fibres : lignes de niveau d'un bruit étiré, fines et rares */
float fibre(vec2 p, float a, float g){ p = mat2(cos(a), sin(a), -sin(a), cos(a)) * p; p += .035 * vec2(bruit(p * 7. + g), bruit(p * 7. - g));
  float n = bruit(vec2(p.x * 11., p.y * 88.) + g); return smoothstep(.07, .0, abs(n - .5)) * smoothstep(.6, .85, bruit(p * vec2(9., 40.) + g * 3.)); }
void main(){
  float A = uR.x / uR.y;
  vec2 p = vec2(gl_FragCoord.x, uR.y - gl_FragCoord.y) / uR.y; /* hauteur = 1 */
  vec2 L = vec2(uL.x * A, uL.y);
  float px = 1. / uR.y;

  /* rabats d'enveloppe : celui du haut recouvre celui du bas, qui recouvre les côtés */
  float ax = sqrt(pow(p.x - A * .5, 2.) + .0016) - .04, pente = 1. / (A * .5);
  float n1 = inversesqrt(1. + pow(pente * .60, 2.)), n2 = inversesqrt(1. + pow(pente * .56, 2.));
  float dHaut = (.60 * (1. - ax * pente) + .012 - p.y) * n1;            /* > 0 : sous le rabat du haut */
  float dBas = (p.y - (1. - .56 * (1. - ax * pente))) * n2;              /* > 0 : dans le rabat du bas */
  float haut = smoothstep(-px, px, dHaut), bas = smoothstep(-px, px, dBas);

  /* matière du papier */
  float nappe = fbm(p * 5.) - .5, grain = bruit(p * 190.) - .5;
  float fib = fibre(p, .5, 1.7) + fibre(p, -.8, 9.2) + fibre(p, 1.9, 4.4);

  /* couches de papier traversées */
  float couche = 1.55 + .75 * haut + .6 * bas;
  couche += .5 * smoothstep(.05 + px, .05 - px, dBas) * bas;          /* bande collée le long du rabat */
  couche += nappe * .42 + grain * .1 + fib * .16;

  /* documents : flous parce qu'ils ne touchent pas le papier, et décalés par la lampe (ombre projetée) */
  vec3 d = vec3(0.); float total = 0.;
  for (int i = 0; i < 16; i++) {
    float f = float(i) + .5, r = sqrt(f / 16.), t = f * 2.39996;
    vec2 o = vec2(cos(t), sin(t)) * r * uFlou * px * uPx; float w = 1. - .55 * r;
    vec2 a = L + (p + o - L) * .985, b = L + (p + o * 1.7 - L) * .955;
    vec3 s1 = texture2D(uD, vec2(a.x / A, 1. - a.y)).rgb, s2 = texture2D(uD, vec2(b.x / A, 1. - b.y)).rgb;
    d += vec3(s1.r, s1.g, s2.b) * w; total += w;
  }
  d /= total;
  couche += d.r * 1.5 + d.g * 2.3 + d.b * 3.4;

  /* lampe derrière : coeur, puis diffusion large dans l'épaisseur du papier */
  float dist = length(p - L);
  float feu = uL.z * (1.35 / (1. + pow(dist / (uHalo * .42), 2.)) + .35 * exp(-dist * dist / (uHalo * uHalo * .06))) * smoothstep(uHalo * 1.35, uHalo * .35, dist);
  vec3 passe = exp(-couche * vec3(.30, .47, .82) * mix(1.5, .75, uFinesse));
  vec3 lumiere = vec3(1.0, .79, .52) * feu * passe * mix(3.1, 2.7, uClair);

  /* lumière de la pièce, en haut à gauche */
  float piece = .93 + .13 * dot(vec2(.5 * A, .5) - p, vec2(.35, .75)) + nappe * .07 + grain * .035 - fib * .025;
  /* ombre du rabat du haut sur le dessous, et chant du papier éclairé ou non selon l'orientation */
  float ombre = exp(min(dHaut, 0.) * 34.) * (1. - haut) * .30 + exp(min(dHaut, 0.) * 150.) * (1. - haut) * .22;
  float chantH = smoothstep(2.2 * px, 0., abs(dHaut - 1.4 * px)) * .10;
  float chantB = smoothstep(2. * px, 0., abs(dBas - 1.2 * px)) * (p.x < A * .5 ? .13 : .05) * (1. - haut);
  float creuxB = exp(min(dBas, 0.) * 90.) * (1. - bas) * (1. - haut) * (p.x < A * .5 ? .05 : .15);
  piece = piece * (1. - ombre) * (1. - creuxB) + chantH + chantB;
  vec2 bord = min(p, vec2(A, 1.) - p); float rive = min(bord.x, bord.y);
  piece += smoothstep(3. * px, 0., min(p.x, p.y)) * .10 - smoothstep(4. * px, 0., min(A - p.x, 1. - p.y)) * .12;

  vec3 c = uPapier * piece * uAmbiante * (1. - mix(.18, .3, uClair) * uL.z);
  c += lumiere * mix(vec3(1.), uPapier, .35);
  c = mix(c, .72 + .28 * (1. - exp((.72 - c) / .28)), step(.72, c));       /* le coeur sature en douceur */
  c.b = mix(c.b, .76, smoothstep(.8, .99, c.g) * .75); c.g -= .04 * smoothstep(.8, 1., c.g); /* vers un blanc chaud, pas un jaune citron */
  c += (h21(gl_FragCoord.xy) - .5) / 255.;
  gl_FragColor = vec4(clamp(c, 0., 1.), 1.);
}`;

const borner = (a, b = 0, c = 1) => Math.max(b, Math.min(c, a));
const doux = (a) => a * a * (3 - 2 * a);
const photo = new URL("../../labo/illustrations/montagne.jpg", import.meta.url);

export const effet = {
  id: "enveloppe-a-contre-jour",
  version: 1,
  nom: "Enveloppe à contre-jour",
  famille: "lumière",
  labo: true,
  resume: "Le curseur éclaire un dossier fermé par derrière : on devine son contenu à travers le papier.",
  role: "Savoir ce que contient un dossier sans l'ouvrir ni afficher de bulle d'aperçu, et reconnaître le bon du premier coup d'œil.",
  usages: ["Dossier ou projet fermé", "Pièces jointes d'un message", "Archive avant ouverture"],
  origine: "sHADEX",
  themes: ["sombre", "clair"],
  cibles: ["[data-fx-pochette]", "[data-fx-document] (images et lignes lues comme silhouettes)"],
  icone: '<rect x="3" y="6" width="18" height="13" rx="1.5"/><path d="M3.5 7l8.5 6.5L20.5 7"/><path d="M12 1v2.5M6 2l1 2M18 2l-1 2"/>',
  parametres: [
    { cle: "halo", nom: "Taille du halo", type: "plage", min: 0.4, max: 1.3, pas: 0.05, defaut: 0.7 },
    { cle: "finesse", nom: "Finesse du papier", type: "plage", min: 0, max: 1, pas: 0.05, defaut: 0.65 },
    { cle: "flou", nom: "Flou des documents", type: "plage", min: 0.5, max: 8, pas: 0.5, defaut: 2.5, unite: "px" },
    { cle: "suivi", nom: "Retard de la lampe", type: "plage", min: 0, max: 0.3, pas: 0.01, defaut: 0.08, unite: "s" },
  ],
  cout: { repos: "Aucun calcul.", actif: "Une image de shader par image d'écran tant que la lampe bouge.", gpu: "Faible : 16 lectures de texture par pixel, sur la surface de la pochette." },
  mouvementReduit: "La lampe se place sous le curseur sans glisser, et reste fixe sinon.",
  swift: { piste: "SwiftUI et Metal : les documents sont rendus par ImageRenderer dans une image de densité (feuille, encre, photo), passée à un [[ stitchable ]] colorEffect posé sur la pochette avec .image(densite) et .float2(curseur) venant de .onContinuousHover ; transmission exp(-couches * k) par canal.", fichier: "swiftui.swift" },
  textes: {
    en: { nom: "Backlit envelope", resume: "The cursor lights a closed folder from behind: its contents show faintly through the paper.", role: "Know what a folder holds without opening it or showing a preview bubble, and spot the right one at a glance.", usages: ["Closed folder or project", "Message attachments", "Archive before opening"], cout: { repos: "No work.", actif: "One shader frame per screen frame while the lamp moves.", gpu: "Low: 16 texture reads per pixel, over the pouch area." }, mouvementReduit: "The lamp sits under the cursor without gliding, and stays still otherwise.", parametres: { halo: "Halo size", finesse: "Paper thinness", flou: "Document blur", suivi: "Lamp lag" } },
    es: { nom: "Sobre a contraluz", resume: "El cursor ilumina por detrás una carpeta cerrada: su contenido se adivina a través del papel.", role: "Saber qué contiene una carpeta sin abrirla ni mostrar una vista previa, y reconocer la buena de un vistazo.", usages: ["Carpeta o proyecto cerrado", "Adjuntos de un mensaje", "Archivo antes de abrirlo"], cout: { repos: "Sin cálculo.", actif: "Una imagen de shader por fotograma mientras se mueve la lámpara.", gpu: "Bajo: 16 lecturas de textura por píxel, en la superficie del sobre." }, mouvementReduit: "La lámpara se coloca bajo el cursor sin deslizarse y, si no, queda fija.", parametres: { halo: "Tamaño del halo", finesse: "Finura del papel", flou: "Desenfoque de los documentos", suivi: "Retraso de la lámpara" } },
    it: { nom: "Busta in controluce", resume: "Il cursore illumina da dietro una cartella chiusa: il contenuto si intuisce attraverso la carta.", role: "Sapere cosa contiene una cartella senza aprirla né mostrare un'anteprima, e riconoscere quella giusta a colpo d'occhio.", usages: ["Cartella o progetto chiuso", "Allegati di un messaggio", "Archivio prima dell'apertura"], cout: { repos: "Nessun calcolo.", actif: "Un'immagine di shader per fotogramma finché la lampada si muove.", gpu: "Basso: 16 letture di texture per pixel, sulla superficie della busta." }, mouvementReduit: "La lampada va sotto il cursore senza scivolare, altrimenti resta ferma.", parametres: { halo: "Grandezza dell'alone", finesse: "Sottigliezza della carta", flou: "Sfocatura dei documenti", suivi: "Ritardo della lampada" } },
  },
  vue: {
    html: `<div class="ec-pochette" data-fx-pochette tabindex="0" role="img"><div class="ec-lettre" data-fx-document>${[34, 0, 88, 94, 80, 91, 62, 0, 86, 90, 48].map((l) => `<i style="width:${l}%"></i>`).join("")}</div><div class="ec-photo" data-fx-document><img src="${photo}" alt=""></div></div>`,
    css: `.vg-enveloppe-a-contre-jour{font-size:9.2px}.vg-enveloppe-a-contre-jour.grande{font-size:20px}
.vg-enveloppe-a-contre-jour .ec-pochette{width:22.5em;height:14.6em;border-radius:.45em;background:color-mix(in srgb,var(--text) 45%,#4a3a20);box-shadow:0 .08em .2em rgba(0,0,0,.4),0 1em 2.2em -.8em rgba(0,0,0,.6)}
[data-theme="light"] .vg-enveloppe-a-contre-jour .ec-pochette{box-shadow:0 .06em .2em rgba(80,55,15,.35),0 1em 2em -.9em rgba(80,55,15,.5)}
.vg-enveloppe-a-contre-jour .ec-lettre{position:absolute;left:1.5em;top:1.2em;width:12.4em;height:12em;padding:1.1em 1.2em;box-sizing:border-box;display:flex;flex-direction:column;justify-content:space-between;transform:rotate(-2.5deg)}
.vg-enveloppe-a-contre-jour .ec-lettre i{height:.38em}
.vg-enveloppe-a-contre-jour .ec-photo{position:absolute;left:11.8em;top:2.2em;width:9em;height:6.6em;padding:.45em;box-sizing:border-box;transform:rotate(6deg)}`,
    repos: (racine) => racine.dispatchEvent(new CustomEvent("fx-jour-repos", { detail: { x: 0.6, y: 0.56 } })),
    jouer: (racine) => racine.dispatchEvent(new CustomEvent("fx-jour-scenario")),
    force: { flou: 1.5, finesse: 0.75 },
  },

  monter(racine, reglages, ctx) {
    const liberer = injecter("fx-enveloppe-a-contre-jour-css", CSS);
    racine.classList.add("fx-jour");
    let r = { ...reglages };
    const pochette = racine.querySelector("[data-fx-pochette]");
    const calque = document.createElement("canvas");
    calque.className = "fx-jour-calque";
    calque.setAttribute("aria-hidden", "true");
    pochette.append(calque);

    let densite = null; // rouge : feuilles, vert : encre, bleu : image
    let l = { x: 0.5, y: 0.5, z: 0 }, but = { x: 0.5, y: 0.5, z: 0 }, accueil = null, scene = null, image = 0, avant = 0;

    /** dessine les documents cachés du DOM comme des épaisseurs à traverser */
    const composer = () => {
      const L = pochette.offsetWidth, H = pochette.offsetHeight;
      if (!L) return false;
      if (densite) oublier(densite);
      densite = document.createElement("canvas");
      const k = Math.min(3, 720 / L);
      densite.width = Math.round(L * k);
      densite.height = Math.round(H * k);
      const g = densite.getContext("2d", { willReadFrequently: true });
      g.fillStyle = "#000";
      g.fillRect(0, 0, densite.width, densite.height);
      g.globalCompositeOperation = "lighter"; // les épaisseurs s'ajoutent
      for (const doc of pochette.querySelectorAll("[data-fx-document]")) {
        const w = doc.offsetWidth, h = doc.offsetHeight, t = getComputedStyle(doc).transform;
        const m = t && t !== "none" ? new DOMMatrix(t) : new DOMMatrix();
        g.save();
        g.setTransform(k, 0, 0, k, (doc.offsetLeft + w / 2) * k, (doc.offsetTop + h / 2) * k);
        g.transform(m.a, m.b, m.c, m.d, m.e, m.f);
        g.translate(-w / 2, -h / 2);
        g.fillStyle = "rgb(115,0,0)";
        g.fillRect(0, 0, w, h);
        for (const e of doc.querySelectorAll("*")) {
          if (e.offsetWidth < 1 || e.offsetHeight < 1) continue;
          const [x, y, a, b] = [e.offsetLeft, e.offsetTop, e.offsetWidth, e.offsetHeight];
          if (e instanceof HTMLImageElement) {
            if (!e.complete || !e.naturalWidth) { e.addEventListener("load", refaire, { once: true, signal: ecoute.signal }); continue; }
            g.drawImage(negatif(e, a, b), x, y, a, b);
          } else if (!e.children.length) { g.fillStyle = "rgb(0,150,0)"; g.fillRect(x, y, a, b); }
        }
        g.restore();
      }
      const kc = Math.min(window.devicePixelRatio || 1, 2, 700 / L);
      calque.width = Math.round(L * kc);
      calque.height = Math.round(H * kc);
      return true;
    };
    const peindre = () => {
      if (!densite) return;
      const debut = performance.now(), clair = ctx.theme() === "clair";
      dessiner(calque, FRAGMENT, {
        uD: densite, uL: [l.x, l.y, l.z], uHalo: r.halo, uFlou: r.flou, uFinesse: r.finesse, uPx: calque.height / pochette.offsetHeight,
        uAmbiante: clair ? 0.98 : 0.4, uClair: clair ? 1 : 0, uPapier: clair ? [0.9, 0.775, 0.625] : [0.95, 0.8, 0.655],
      });
      ctx.compter(performance.now() - debut);
    };
    const refaire = () => { if (composer()) peindre(); };

    const arreter = () => { cancelAnimationFrame(image); image = 0; };
    const animer = () => {
      if (ctx.mouvementReduit()) { arreter(); scene = null; l = { ...but }; peindre(); return; }
      if (!image) { avant = 0; image = requestAnimationFrame(pas); }
    };
    function pas(t) {
      const dt = avant ? borner((t - avant) / 1000, 0.004, 0.05) : 1 / 60;
      avant = t;
      if (scene) scene(t);
      const q = r.suivi ? 1 - Math.exp(-dt / r.suivi) : 1, qz = 1 - Math.exp(-dt / (but.z > l.z ? 0.09 : 0.14));
      l = { x: l.x + (but.x - l.x) * q, y: l.y + (but.y - l.y) * q, z: l.z + (but.z - l.z) * qz };
      const bouge = scene || Math.hypot(but.x - l.x, but.y - l.y) > 0.0008 || Math.abs(but.z - l.z) > 0.004;
      if (!bouge) l = { ...but };
      peindre();
      image = bouge ? requestAnimationFrame(pas) : 0;
    }

    const ecoute = new AbortController();
    const o = { signal: ecoute.signal };
    pochette.addEventListener("pointermove", (e) => {
      if (scene) return; // la démonstration n'est interrompue que par un clic
      const b = pochette.getBoundingClientRect();
      const x = (e.clientX - b.left) / b.width, y = (e.clientY - b.top) / b.height;
      if (l.z < 0.05) { l.x = x; l.y = y; } // la lampe s'allume sous le curseur, elle n'arrive pas de loin
      but = { x, y, z: 1 };
      animer();
    }, o);
    const partir = () => { if (scene) return; but = accueil ? { ...accueil, z: 1 } : { ...but, z: 0 }; animer(); };
    pochette.addEventListener("pointerleave", partir, o);
    pochette.addEventListener("pointerdown", () => { scene = null; }, o);
    pochette.addEventListener("focus", () => { if (pochette.matches(":focus-visible")) { scene = null; but = { x: 0.5, y: 0.5, z: 1 }; animer(); } }, o);
    pochette.addEventListener("blur", partir, o);
    pochette.addEventListener("keydown", (e) => {
      const s = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
      if (!s) return;
      e.preventDefault();
      scene = null;
      but = { x: borner(but.x + s[0] * 0.09), y: borner(but.y + s[1] * 0.14), z: 1 };
      animer();
    }, o);
    racine.addEventListener("fx-jour-repos", (e) => { accueil = e.detail; but = { ...accueil, z: 1 }; l = { ...but }; peindre(); }, o);

    /** la lampe s'éteint, rentre par la gauche et parcourt la pochette avant de revenir à sa place */
    const scenario = () => {
      arreter();
      scene = null;
      const fin = accueil ?? { x: 0.6, y: 0.56 };
      if (ctx.mouvementReduit()) { but = { ...fin, z: 1 }; animer(); return; }
      let t0 = 0;
      scene = (t) => {
        const ms = t - (t0 ||= t);
        if (ms < 300) { but = { ...but, z: 0 }; return; }
        if (l.z < 0.12 && but.z === 0) l = { x: 0.08, y: 0.4, z: 0 };
        const q = borner((ms - 300) / 1900), e = doux(q);
        // aller vers la droite en ondulant, puis retour court vers la position d'accueil
        const x = e < 0.72 ? 0.08 + 0.8 * doux(e / 0.72) : 0.88 + (fin.x - 0.88) * doux((e - 0.72) / 0.28);
        const y = e < 0.72 ? 0.42 + 0.2 * Math.sin(e / 0.72 * Math.PI * 1.5) : 0.22 + (fin.y - 0.22) * doux((e - 0.72) / 0.28);
        but = { x, y, z: 1 };
        if (q === 1) { but = { ...fin, z: 1 }; scene = null; }
      };
      animer();
    };
    racine.addEventListener("fx-jour-scenario", scenario, o);

    const taille = new ResizeObserver(refaire);
    taille.observe(pochette);
    const theme = new MutationObserver(peindre);
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

    return {
      regler(n) { r = { ...r, ...n }; peindre(); },
      rejouer: scenario,
      detruire() {
        arreter();
        scene = null;
        ecoute.abort();
        taille.disconnect();
        theme.disconnect();
        if (densite) oublier(densite);
        densite = null;
        calque.remove();
        racine.classList.remove("fx-jour");
        liberer();
      },
    };
  },
};

/** une photo vue par transparence : ses zones sombres arrêtent la lumière (canal bleu) */
function negatif(img, l, h) {
  const c = document.createElement("canvas");
  c.width = 260;
  c.height = Math.round((260 * h) / l);
  const g = c.getContext("2d", { willReadFrequently: true });
  const k = Math.max(c.width / img.naturalWidth, c.height / img.naturalHeight), w = img.naturalWidth * k, v = img.naturalHeight * k;
  g.drawImage(img, (c.width - w) / 2, (c.height - v) / 2, w, v);
  const d = g.getImageData(0, 0, c.width, c.height);
  for (let i = 0; i < d.data.length; i += 4) {
    const y = (d.data[i] * 0.3 + d.data[i + 1] * 0.59 + d.data[i + 2] * 0.11) / 255;
    d.data[i] = d.data[i + 1] = 0;
    d.data[i + 2] = Math.round(235 * (1 - y) ** 1.3 * 0.75 + 12);
  }
  g.putImageData(d, 0, 0);
  return c;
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
