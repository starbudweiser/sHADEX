/**
 * contraste-local : sous chaque ligne de texte posée sur une photo, on mesure la luminance et l'on
 * assombrit seulement ce qui est trop clair, juste assez pour atteindre le contraste demandé (WCAG).
 * Le voile est une petite grille d'opacités, élargie puis adoucie, étirée sur la photo ; il suit
 * l'image quand elle change ou se déplace. Là où la photo est déjà sombre, il vaut zéro.
 */

const CSS = `
.fx-contraste [data-fx-photo]{position:relative;isolation:isolate;overflow:hidden;touch-action:pan-y}
.fx-contraste-image{position:absolute;left:0;top:0;z-index:-2;max-width:none;transform-origin:0 0;user-select:none;-webkit-user-drag:none;pointer-events:none}
.fx-contraste-voile{position:absolute;left:0;top:0;width:100%;height:100%;z-index:-1;pointer-events:none}
`;

const borner = (a, b = 0, c = 1) => Math.max(b, Math.min(c, a));
const lisser = (a) => a * a * (3 - 2 * a);
const lineaire = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const LIN = Float32Array.from({ length: 256 }, (_, i) => lineaire(i / 255));

export const effet = {
  id: "contraste-local",
  version: 1,
  nom: "Contraste local",
  famille: "lumière",
  resume: "Un texte posé sur une photo reste lisible : seul ce qui est trop clair derrière lui s'assombrit.",
  role: "Garder la photo intacte et le texte lisible, quelle que soit l'image fournie, au lieu de la couvrir d'un voile uniforme.",
  usages: ["Couverture d'article", "Carte de lieu", "Vignette de vidéo"],
  origine: "sHADEX",
  themes: ["sombre", "clair"],
  cibles: ["[data-fx-photo] (cadre qui contient une image)", "[data-fx-lisible] (textes)", "[data-fx-mesure] (facultatif)"],
  icone: '<rect x="3" y="4" width="18" height="16" rx="2.500"/><path d="M8 16.500 12 7.500l4 9M9.500 13.500h5"/>',
  parametres: [
    { cle: "contraste", nom: "Contraste visé", type: "plage", min: 3, max: 10, pas: 0.5, defaut: 5.5 },
    { cle: "douceur", nom: "Étendue du voile", type: "plage", min: 8, max: 90, pas: 2, defaut: 50, unite: "px" },
    { cle: "duree", nom: "Temps d'adaptation", type: "plage", min: 60, max: 600, pas: 20, defaut: 180, unite: "ms" },
  ],
  cout: {
    repos: "Aucun calcul.",
    actif: "Lecture de la photo réduite à une centaine de colonnes et une petite grille, à chaque image tant qu'elle bouge.",
    gpu: "Un calque étiré entre la photo et le texte. Très faible.",
  },
  mouvementReduit: "Le voile prend sa forme d'un coup.",
  swift: {
    piste: "SwiftUI : CGContext réduit de la photo, luminance par case sous les cadres de texte (GeometryReader), puis un Image(cgImage:) en niveaux d'alpha étiré avec .interpolation(.high) et .blendMode(.multiply) entre la photo et le texte. vImage fait la réduction et les flous.",
    fichier: "swiftui.swift",
  },
  textes: {
    en: {
      nom: "Local contrast",
      resume: "Text over a photo stays readable: only what is too bright behind it gets darker.",
      role: "Keep the photo intact and the text readable whatever image is supplied, instead of covering it with a uniform veil.",
      usages: ["Article cover", "Place card", "Video thumbnail"],
      cout: { repos: "No work.", actif: "The photo is read at about a hundred columns, plus a small grid, on each frame while it moves.", gpu: "One stretched layer between the photo and the text. Very low." },
      mouvementReduit: "The veil takes its shape at once.",
      parametres: { contraste: "Target contrast", douceur: "Veil spread", duree: "Adaptation time" },
    },
    es: {
      nom: "Contraste local",
      resume: "Un texto sobre una foto sigue siendo legible: solo se oscurece lo demasiado claro detrás de él.",
      role: "Conservar la foto intacta y el texto legible con cualquier imagen, en lugar de cubrirla con un velo uniforme.",
      usages: ["Portada de artículo", "Ficha de un lugar", "Miniatura de vídeo"],
      cout: { repos: "Sin cálculo.", actif: "Lectura de la foto reducida a un centenar de columnas y una pequeña cuadrícula, en cada fotograma mientras se mueve.", gpu: "Una capa estirada entre la foto y el texto. Muy bajo." },
      mouvementReduit: "El velo toma su forma de golpe.",
      parametres: { contraste: "Contraste buscado", douceur: "Extensión del velo", duree: "Tiempo de adaptación" },
    },
    it: {
      nom: "Contrasto locale",
      resume: "Un testo su una foto resta leggibile: si scurisce solo ciò che è troppo chiaro dietro di lui.",
      role: "Lasciare intatta la foto e leggibile il testo con qualsiasi immagine, invece di coprirla con un velo uniforme.",
      usages: ["Copertina di un articolo", "Scheda di un luogo", "Miniatura di un video"],
      cout: { repos: "Nessun calcolo.", actif: "Lettura della foto ridotta a un centinaio di colonne e una piccola griglia, a ogni fotogramma finché si muove.", gpu: "Un livello stirato tra la foto e il testo. Molto basso." },
      mouvementReduit: "Il velo prende forma di colpo.",
      parametres: { contraste: "Contrasto desiderato", douceur: "Estensione del velo", duree: "Tempo di adattamento" },
    },
  },
  vue: {
    force: { douceur: 28 },
    html: `<div class="cl-photo" data-fx-photo tabindex="0"><img src="${new URL("../../labo/illustrations/interieur.jpg", import.meta.url)}" alt=""><span class="cl-mesure"><i></i><b data-fx-mesure>5,5</b></span><div class="cl-textes"><h3 data-fx-lisible data-mot="titre"></h3><p data-fx-lisible data-mot="ligne"></p></div></div>`,
    css: `
.vg-contraste-local .cl-photo{width:234px;height:164px;border-radius:13px;box-shadow:0 0 0 1px var(--border);cursor:grab}
.vg-contraste-local .cl-photo:active{cursor:grabbing}
.vg-contraste-local .cl-photo:focus-visible{outline:2px solid var(--action);outline-offset:3px}
.vg-contraste-local .cl-textes{position:absolute;left:16px;right:16px;bottom:15px;text-align:left;color:#fff}
.vg-contraste-local h3{margin:0 0 3px;font-size:22px;line-height:1.15;font-weight:700;letter-spacing:-.01em;width:fit-content}
.vg-contraste-local p{margin:0;font-size:12px;white-space:nowrap;line-height:1.4;width:fit-content}
.vg-contraste-local .cl-mesure{position:absolute;right:10px;top:10px;display:flex;align-items:center;gap:5px;padding:3px 8px 3px 6px;border-radius:99px;background:rgba(20,18,14,.62);color:#fff;font-size:11.5px;line-height:1.35}
.vg-contraste-local .cl-mesure i{width:9px;height:9px;border-radius:50%;border:1.3px solid #fff;background:linear-gradient(90deg,#fff 50%,transparent 0)}
.vg-contraste-local .cl-mesure b{font-weight:600;min-width:1.6em;text-align:right;font-variant-numeric:tabular-nums}
.vg-contraste-local.grande .cl-photo{width:min(80%,500px);height:334px;border-radius:20px}
.vg-contraste-local.grande .cl-textes{left:32px;right:32px;bottom:30px}
.vg-contraste-local.grande h3{margin-bottom:6px;font-size:43px}
.vg-contraste-local.grande p{font-size:19px}
.vg-contraste-local.grande .cl-mesure{right:18px;top:18px;gap:8px;padding:5px 13px 5px 10px;font-size:16px}
.vg-contraste-local.grande .cl-mesure i{width:13px;height:13px;border-width:1.6px}`,
    mots: {
      fr: { titre: "Matin au salon", ligne: "Grande fenêtre, côté jardin" },
      en: { titre: "Morning light", ligne: "Large window onto the garden" },
      es: { titre: "Luz de la mañana", ligne: "Gran ventana que da al jardín" },
      it: { titre: "Luce del mattino", ligne: "Grande finestra sul giardino" },
    },
  },

  monter(racine, reglages, ctx) {
    const liberer = injecter("fx-contraste-local-css", CSS);
    racine.classList.add("fx-contraste");
    let r = { ...reglages };
    const cadre = racine.querySelector("[data-fx-photo]");
    const photo = cadre.querySelector("img");
    const mesure = racine.querySelector("[data-fx-mesure]");
    const mesureAvant = mesure?.textContent;
    const textes = Array.from(racine.querySelectorAll("[data-fx-lisible]"));
    const styleAvant = photo.getAttribute("style");
    photo.classList.add("fx-contraste-image");
    const voile = document.createElement("canvas"), petite = document.createElement("canvas");
    voile.className = "fx-contraste-voile";
    voile.setAttribute("aria-hidden", "true");
    photo.after(voile);

    let L = 1, H = 1, gl = 2, gh = 2, a = new Float32Array(4), but = new Float32Array(4), lum = new Float32Array(4);
    let poids = new Float32Array(4), dedans = [];
    let image = 0, precedent = 0, scene = null, prise = null, lache = 0;
    let vue = { x: 0, y: 0 }, force = 1;
    const GROS = 1.9; // la photo déborde du cadre : on peut la déplacer

    const borne = (p) => ({ x: borner(p.x), y: borner(p.y) });
    /** cadrage courant : portion de la photo visible, en pixels du cadre */
    const placer = () => {
      if (!photo.naturalWidth) return null;
      const e = Math.max(L / photo.naturalWidth, H / photo.naturalHeight) * GROS;
      const l = photo.naturalWidth * e, h = photo.naturalHeight * e;
      const x = (L - l) * vue.x, y = (H - h) * vue.y;
      photo.style.width = `${l}px`;
      photo.style.height = `${h}px`;
      photo.style.transform = `translate(${x.toFixed(2)}px,${y.toFixed(2)}px)`;
      return { x, y, l, h };
    };

    const mesurer = () => {
      L = cadre.clientWidth;
      H = cadre.clientHeight;
      if (!L || !H) return;
      gl = 100;
      gh = Math.max(8, Math.round((gl * H) / L));
      a = new Float32Array(gl * gh);
      but = new Float32Array(gl * gh);
      lum = new Float32Array(gl * gh);
      poids = new Float32Array(gl * gh);
      voile.width = petite.width = gl;
      voile.height = petite.height = gh;
      // lignes de texte réellement occupées, puis distance de chaque case à la plus proche
      const b = cadre.getBoundingClientRect(), z = b.width / cadre.offsetWidth || 1, boites = [];
      const plage = document.createRange();
      for (const t of textes) {
        plage.selectNodeContents(t);
        for (const q of plage.getClientRects()) boites.push({ x: (q.left - b.left) / z, y: (q.top - b.top) / z, l: q.width / z, h: q.height / z });
      }
      const pas = L / gl;
      dedans = [];
      for (let y = 0; y < gh; y++) for (let x = 0; x < gl; x++) {
        const px = (x + 0.5) * pas, py = (y + 0.5) * pas;
        let d = 1e9;
        for (const q of boites) {
          const dx = Math.max(q.x - px, 0, px - q.x - q.l), my = q.h * 0.16;
          d = Math.min(d, Math.hypot(dx, Math.max(q.y + my - py, 0, py - q.y - q.h + my)));
        }
        const i = y * gl + x;
        // décroissance en cloche : pas de contour, même sur un mur uni
        poids[i] = Math.exp(-((Math.max(0, d - 2) / (r.douceur * 0.62)) ** 2));
        if (d === 0) dedans.push(i);
      }
    };

    /** opacité nécessaire par case, élargie d'une case puis adoucie : jamais moins que le besoin sous les lettres */
    const calculer = () => {
      const p = placer();
      if (!p) return false;
      const d = petite.getContext("2d", { willReadFrequently: true }), k = gl / L;
      d.imageSmoothingQuality = "high";
      d.drawImage(photo, p.x * k, p.y * k, p.l * k, p.h * k);
      const px = d.getImageData(0, 0, gl, gh).data;
      const max = 1.05 / (r.contraste * 1.03) - 0.05;
      const besoin = new Float32Array(gl * gh);
      for (let i = 0; i < besoin.length; i++) {
        const l = (lum[i] = 0.2126 * LIN[px[i * 4]] + 0.7152 * LIN[px[i * 4 + 1]] + 0.0722 * LIN[px[i * 4 + 2]]);
        besoin[i] = l > max ? 1 - (max / l) ** (1 / 2.3) : 0;
      }
      const R = 3, large = new Float32Array(besoin.length);
      for (let y = 0; y < gh; y++) for (let x = 0; x < gl; x++) {
        let m = 0;
        for (let j = Math.max(0, y - R); j <= Math.min(gh - 1, y + R); j++) for (let i = Math.max(0, x - R); i <= Math.min(gl - 1, x + R); i++) m = Math.max(m, besoin[j * gl + i]);
        large[y * gl + x] = m;
      }
      for (let n = 0; n < 3; n++) flouter(large, R + 1);
      for (let i = 0; i < but.length; i++) but[i] = large[i] * poids[i];
      return true;
    };
    const flouter = (t, R) => {
      const s = Float32Array.from(t), n = 2 * R + 1;
      for (let y = 0; y < gh; y++) for (let x = 0; x < gl; x++) {
        let v = 0;
        for (let i = -R; i <= R; i++) v += t[y * gl + borner(x + i, 0, gl - 1)];
        s[y * gl + x] = v / n;
      }
      for (let y = 0; y < gh; y++) for (let x = 0; x < gl; x++) {
        let v = 0;
        for (let i = -R; i <= R; i++) v += s[borner(y + i, 0, gh - 1) * gl + x];
        t[y * gl + x] = v / n;
      }
    };

    const peindre = () => {
      const d = voile.getContext("2d"), im = d.createImageData(gl, gh);
      for (let i = 0; i < a.length; i++) {
        // teinte presque noire et chaude, comme une ombre de la pièce
        im.data[i * 4] = 12; im.data[i * 4 + 1] = 10; im.data[i * 4 + 2] = 8;
        im.data[i * 4 + 3] = a[i] * 255 + Math.random() - 0.5;
      }
      d.putImageData(im, 0, 0);
      if (!mesure || !dedans.length) return;
      // contraste obtenu sur les cases les plus claires sous le texte (les 5 % du haut)
      const v = dedans.map((i) => lum[i] * (1 - a[i]) ** 2.3 + 0.004 * a[i]).sort((x, y) => y - x);
      const c = 1.05 / (v[Math.floor(v.length * 0.05)] + 0.05);
      mesure.textContent = c.toLocaleString(document.documentElement.lang || "fr", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
    };

    const arreter = () => { cancelAnimationFrame(image); image = 0; scene = null; };
    const animer = () => { if (!image) { precedent = 0; image = requestAnimationFrame(pas); } };
    function pas(t) {
      const debut = performance.now();
      const dt = precedent ? Math.min(0.05, (t - precedent) / 1000) : 1 / 60;
      precedent = t;
      let encore = false;
      if (scene) {
        const x = (t - (scene.t0 ??= t)) / 1000;
        // sans voile, puis il se pose, puis la photo va et vient et il la suit
        force = x < 0.55 ? 0 : 1;
        const k = lisser(1 - Math.abs(borner((x - 1.15) / 1.75) * 2 - 1));
        vue = { x: REPOS.x + (LOIN.x - REPOS.x) * k, y: REPOS.y + (LOIN.y - REPOS.y) * k };
        if (x > 2.9) scene = null;
        encore = true;
      } else if (prise || lache > 0) { lache -= dt; encore = lache > 0 || !!prise?.bouge; if (prise) prise.bouge = false; }
      calculer();
      const f = 1 - Math.exp((-dt * 1000 * 2.2) / r.duree);
      let ecart = 0;
      for (let i = 0; i < a.length; i++) {
        const e = but[i] * force - a[i];
        a[i] += e * f;
        ecart = Math.max(ecart, Math.abs(e));
      }
      if (ecart > 0.004) encore = true;
      else for (let i = 0; i < a.length; i++) a[i] = but[i] * force;
      peindre();
      image = encore ? requestAnimationFrame(pas) : 0;
      ctx.compter(performance.now() - debut);
    }
    const poser = () => {
      force = 1;
      if (!calculer()) return;
      a.set(but);
      peindre();
    };

    // cadrages : la fenêtre, très claire, au repos ; la plante et le mur au bout du trajet
    const REPOS = { x: 0.1, y: 0 }, LOIN = { x: 0.62, y: 0.12 };
    vue = { ...REPOS };

    const ecoute = new AbortController();
    const o = { signal: ecoute.signal };
    const deplacer = (dx, dy) => {
      const e = Math.max(L / photo.naturalWidth, H / photo.naturalHeight) * GROS;
      vue = borne({ x: vue.x + dx / (L - photo.naturalWidth * e || -1), y: vue.y + dy / (H - photo.naturalHeight * e || -1) });
      force = 1;
      if (ctx.mouvementReduit()) poser(); else { lache = 0.05; animer(); }
    };
    cadre.addEventListener("pointerdown", (e) => {
      if (e.button) return;
      scene = null;
      prise = { x: e.clientX, y: e.clientY };
      cadre.setPointerCapture(e.pointerId);
    }, o);
    cadre.addEventListener("pointermove", (e) => {
      if (!prise) return;
      const z = cadre.getBoundingClientRect().width / cadre.offsetWidth || 1;
      deplacer((e.clientX - prise.x) / z, (e.clientY - prise.y) / z);
      prise = { x: e.clientX, y: e.clientY, bouge: true };
    }, o);
    for (const t of ["pointerup", "pointercancel"]) cadre.addEventListener(t, () => (prise = null), o);
    cadre.addEventListener("keydown", (e) => {
      const d = { ArrowLeft: [30, 0], ArrowRight: [-30, 0], ArrowUp: [0, 30], ArrowDown: [0, -30] }[e.key];
      if (!d) return;
      e.preventDefault();
      scene = null;
      deplacer(...d);
    }, o);
    photo.addEventListener("load", () => { mesurer(); poser(); }, o);
    const veille = new ResizeObserver(() => { if (cadre.clientWidth !== L || cadre.clientHeight !== H) { mesurer(); if (!image) poser(); } });
    veille.observe(cadre);
    mesurer();
    poser();
    document.fonts?.ready.then(() => { if (!ecoute.signal.aborted) { mesurer(); if (!image) poser(); } });

    return {
      regler(n) {
        r = { ...r, ...n };
        mesurer();
        if (!image) poser();
      },
      rejouer() {
        arreter();
        prise = null;
        if (ctx.mouvementReduit()) { vue = { ...REPOS }; poser(); return; }
        vue = { ...REPOS };
        a.fill(0);
        scene = {};
        animer();
      },
      detruire() {
        arreter();
        ecoute.abort();
        veille.disconnect();
        voile.remove();
        photo.classList.remove("fx-contraste-image");
        if (styleAvant === null) photo.removeAttribute("style"); else photo.setAttribute("style", styleAvant);
        if (mesure) mesure.textContent = mesureAvant;
        racine.classList.remove("fx-contraste");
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
