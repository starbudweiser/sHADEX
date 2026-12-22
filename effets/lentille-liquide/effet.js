/**
 * lentille-liquide : goutte de verre liquide qui grossit et réfracte l'image, avec une légère dispersion sur son bord.
 * La réfraction rééchantillonne les pixels de l'image sous la seule goutte (labo/gl.js ne prend pas de texture) ;
 * le shader ajoute ensuite l'ombre, le liseré et les reflets du verre.
 * Dessiné seulement au montage, au réglage, au redimensionnement et pendant le mouvement du curseur
 * ou « Rejouer ». Rien ne tourne au repos.
 */
import { dessiner } from "../../labo/gl.js";

const FRAGMENT = `precision highp float;
uniform vec2 uR;uniform vec2 uM;uniform float uClair;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float bruit(vec2 p){vec2 i=floor(p),f=fract(p);vec2 u=f*f*(3.-2.*f);
 return mix(mix(h21(i),h21(i+vec2(1.,0.)),u.x),mix(h21(i+vec2(0.,1.)),h21(i+vec2(1.,1.)),u.x),u.y);}
float boite(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
uniform float uS;uniform vec2 uV;
void main(){
 vec2 uv=gl_FragCoord.xy/uR;float a=uR.x/uR.y;float px=1./uR.y;
 vec2 p=(uv-.5)*vec2(a,1.);vec2 m=(uM-.5)*vec2(a,1.);
 vec2 d=p-m;
 float v=min(length(uV),.35);vec2 axe=length(uV)>.0001?normalize(uV):vec2(1.,0.);
 vec2 q=vec2(dot(d,axe)/(1.+v),dot(d,vec2(-axe.y,axe.x))*(1.+v*.6));
 float r=length(q)/uS;
 float masque=1.-smoothstep(1.-px/uS,1.+px/uS,r);
 float ombre=.34*(1.-smoothstep(.75,1.35,length(d-vec2(.022,-.04))/uS))*(1.-masque);
 float caus=exp(-pow(length(d-vec2(.45,-.75)*uS*.95)/(uS*.34),2.))*(1.-masque)*.16;
 float rr=min(r,1.);
 float z=sqrt(max(0.,1.-rr*rr*.96));
 vec3 N=normalize(vec3(d/uS*.9,z+.12));
 float cote=.5+.5*dot(normalize(d+.0001),vec2(-.55,.83));
 float fres=pow(1.-clamp(N.z,0.,1.),2.6);
 float spec=pow(max(dot(N,normalize(vec3(-.45,.62,1.))),0.),90.);
 float eclat=fres*.28+spec*.75+pow(max(dot(N,normalize(vec3(.5,-.66,1.))),0.),40.)*.2;
 eclat+=(1.-smoothstep(0.,.045,abs(rr-.965)))*.22;
 eclat*=masque;
 float sombre=ombre+masque*.14*pow(rr,4.)*(1.-cote);
 vec3 col=mix(vec3(.62,.72,.95),vec3(1.),cote)*eclat+vec3(1.,.93,.8)*caus;
 float al=max(sombre,max(col.r,max(col.g,col.b)));
 gl_FragColor=vec4(min(col,vec3(1.)),min(al,1.));
}`;

const REPOS = [0.4, 0.56];

const CSS = `
.fx-lentille-liquide .fx-lentille-liquide-toile{position:absolute;inset:0;width:100%;height:100%;display:block;border-radius:inherit;pointer-events:none}
`;

/* recadrage « cover » de l'image dans un canvas à la taille de la toile, lu une fois par taille */
function lireImage(img, l, h) {
  const c = document.createElement("canvas");
  c.width = l;
  c.height = h;
  const x = c.getContext("2d", { willReadFrequently: true });
  const e = Math.max(l / img.naturalWidth, h / img.naturalHeight);
  x.drawImage(img, (l - img.naturalWidth * e) / 2, (h - img.naturalHeight * e) / 2, img.naturalWidth * e, img.naturalHeight * e);
  try {
    return x.getImageData(0, 0, l, h).data;
  } catch {
    return null;
  }
}

/* réfraction sous la goutte, unités : hauteur de la toile */
function refracter(toile, source, centre, v, r) {
  const l = toile.width, h = toile.height;
  const ctx2d = toile.getContext("2d");
  ctx2d.clearRect(0, 0, l, h);
  const R = r.rayon, F = r.refraction, D = r.dispersion * 0.17;
  const n = Math.min(Math.hypot(v[0], v[1]), 0.35);
  const lg = Math.hypot(v[0], v[1]);
  const ax = lg > 0.0001 ? v[0] / lg : 1, ay = lg > 0.0001 ? v[1] / lg : 0;
  const mx = centre[0] * l, my = (1 - centre[1]) * h;
  const rayon = R * h * (1 + n) + 2;
  const x0 = Math.max(0, Math.floor(mx - rayon)), x1 = Math.min(l, Math.ceil(mx + rayon));
  const y0 = Math.max(0, Math.floor(my - rayon)), y1 = Math.min(h, Math.ceil(my + rayon));
  if (x1 <= x0 || y1 <= y0) return;
  const sortie = ctx2d.createImageData(x1 - x0, y1 - y0);
  const d = sortie.data;
  const lire = (x, y, c) => {
    x = x < 0 ? 0 : x > l - 1.001 ? l - 1.001 : x;
    y = y < 0 ? 0 : y > h - 1.001 ? h - 1.001 : y;
    const xi = x | 0, yi = y | 0, fx = x - xi, fy = y - yi;
    const i = (yi * l + xi) * 4 + c, j = i + l * 4;
    return (source[i] * (1 - fx) + source[i + 4] * fx) * (1 - fy) + (source[j] * (1 - fx) + source[j + 4] * fx) * fy;
  };
  for (let y = y0, k = 0; y < y1; y++) {
    for (let x = x0; x < x1; x++, k += 4) {
      const dx = (x + 0.5 - mx) / h, dy = (my - y - 0.5) / h;
      const rr = Math.hypot((dx * ax + dy * ay) / (1 + n), (-dx * ay + dy * ax) * (1 + n * 0.6)) / R;
      const alpha = (1 - rr) * R * h + 0.5;
      if (alpha <= 0) continue;
      const courbe = Math.min(1, rr) ** 4;
      const dec = -F * 0.42 * (1 - courbe) - courbe * F * 0.5;
      for (let c = 0; c < 3; c++) {
        const s = 1 + dec + (c - 1) * courbe * D;
        d[k + c] = lire(mx + dx * s * h - 0.5, my - dy * s * h - 0.5, c);
      }
      d[k + 3] = 255 * Math.min(1, alpha);
    }
  }
  ctx2d.putImageData(sortie, x0, y0);
}

export const effet = {
  id: "lentille-liquide",
  version: 1,
  nom: "Loupe liquide",
  famille: "shader",
  resume: "Une goutte de verre grossit et réfracte l'image sous le curseur.",
  role: "Attirer l'œil sur un détail avec une matière liquide : la goutte suit la souris, s'étire un peu dans la course et reprend sa rondeur à l'arrêt.",
  usages: ["Loupe sur une image", "Sélecteur d'une galerie", "Présentation d'un détail"],
  origine: "sHADEX",
  themes: ["sombre", "clair"],
  cibles: ["[data-fx-carte]", "img"],
  icone: "<circle cx=\"10\" cy=\"10\" r=\"7\"/><path d=\"M15 15l5.5 5.5M7 8.5a3.5 3.5 0 0 1 3-2\"/>",
  parametres: [
    {"cle": "rayon", "nom": "Taille de la goutte", "type": "plage", "min": 0.12, "max": 0.36, "pas": 0.01, "defaut": 0.23},
    {"cle": "refraction", "nom": "Réfraction", "type": "plage", "min": 0.2, "max": 1, "pas": 0.02, "defaut": 0.6},
    {"cle": "dispersion", "nom": "Dispersion", "type": "plage", "min": 0, "max": 1, "pas": 0.05, "defaut": 0.35},
    {"cle": "etirement", "nom": "Étirement liquide", "type": "plage", "min": 0, "max": 1, "pas": 0.05, "defaut": 0.5},
  ],
  cout: {
    repos: "Aucun calcul : l'image reste figée.",
    actif: "Tant que la goutte se déplace : les pixels sous la goutte sont recalculés, plus une image WebGL.",
    gpu: "Rééchantillonnage sur le processeur, limité à la goutte, et un passage WebGL léger. Faible à moyen.",
  },
  mouvementReduit: "La goutte reste posée, sans suivre le curseur.",
  swift: {
    piste: "Metal : .layerEffect(ShaderLibrary.loupeLiquide(.float2(centre), .float(rayon)), maxSampleOffset: ...) sur l'image ; trois lectures de la couche pour la dispersion. Sur macOS 26, voir aussi .glassEffect().",
    fichier: "swiftui.swift",
  },
  textes: {"en": {"nom": "Liquid loupe", "resume": "A drop of glass magnifies and refracts the picture under the pointer.", "role": "Draw the eye to a detail with a liquid material: the drop follows the mouse, stretches a little on the way and turns round again when it stops.", "usages": ["Image loupe", "Gallery picker", "Showing off a detail"], "cout": {"repos": "No computation: the image stays still.", "actif": "While the drop moves: the pixels under it are recomputed, plus one WebGL image.", "gpu": "CPU resampling limited to the drop, and a light WebGL pass. Low to medium."}, "mouvementReduit": "The drop stays put and does not follow the pointer.", "parametres": {"rayon": "Drop size", "refraction": "Refraction", "dispersion": "Dispersion", "etirement": "Liquid stretch"}}, "es": {"nom": "Lupa líquida", "resume": "Una gota de vidrio amplía y refracta la imagen bajo el cursor.", "role": "Llevar la mirada a un detalle con una materia líquida: la gota sigue al ratón, se estira un poco al moverse y recupera su redondez al parar.", "usages": ["Lupa sobre una imagen", "Selector de galería", "Presentación de un detalle"], "cout": {"repos": "Ningún cálculo: la imagen queda fija.", "actif": "Mientras la gota se mueve: se recalculan los píxeles bajo ella, más una imagen WebGL.", "gpu": "Remuestreo en el procesador limitado a la gota y una pasada WebGL ligera. De bajo a medio."}, "mouvementReduit": "La gota queda quieta, sin seguir al cursor.", "parametres": {"rayon": "Tamaño de la gota", "refraction": "Refracción", "dispersion": "Dispersión", "etirement": "Estiramiento líquido"}}, "it": {"nom": "Lente liquida", "resume": "Una goccia di vetro ingrandisce e rifrange l'immagine sotto il cursore.", "role": "Attirare l'occhio su un dettaglio con una materia liquida: la goccia segue il mouse, si allunga un po' nella corsa e torna tonda quando si ferma.", "usages": ["Lente su un'immagine", "Selettore di una galleria", "Presentazione di un dettaglio"], "cout": {"repos": "Nessun calcolo: l'immagine resta ferma.", "actif": "Mentre la goccia si muove: si ricalcolano i pixel sotto di essa, più un'immagine WebGL.", "gpu": "Ricampionamento sul processore limitato alla goccia e un passaggio WebGL leggero. Da basso a medio."}, "mouvementReduit": "La goccia resta ferma e non segue il cursore.", "parametres": {"rayon": "Dimensione della goccia", "refraction": "Rifrazione", "dispersion": "Dispersione", "etirement": "Allungamento liquido"}}},
  vue: {
    html: `<div class="vue-lentille-liquide" data-fx-carte><img src="../labo/illustrations/interieur.jpg" alt=""></div>`,
    css: `.vg-lentille-liquide .vue-lentille-liquide{position:relative;isolation:isolate;overflow:hidden;width:80%;aspect-ratio:16/10;border-radius:14px;background:var(--surface-raised);box-shadow:0 0 0 1px var(--border),0 14px 30px rgba(0,0,0,.24)}
.vg-lentille-liquide .vue-lentille-liquide img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block}
.vg-lentille-liquide.grande .vue-lentille-liquide{width:min(82%,500px);border-radius:20px}`,
    force: {"rayon": 0.28},
    viser: [0.64, 0.45],
  },

  monter(racine, reglages, ctx) {
    const hote = racine.matches("[data-fx-carte]") ? racine : racine.querySelector("[data-fx-carte]");
    if (!hote) return { regler() {}, rejouer() {}, detruire() {} };
    const liberer = injecter("fx-lentille-liquide-css", CSS);
    racine.classList.add("fx-lentille-liquide");
    const poser = () => {
      const c = document.createElement("canvas");
      c.className = "fx-lentille-liquide-toile";
      c.setAttribute("aria-hidden", "true");
      hote.append(c);
      return c;
    };
    const fond = poser();
    const toile = poser();
    const img = hote.querySelector("img");
    let source = null;
    let lu = "";

    let r = { ...reglages };
    let pos = [...REPOS];
    let cible = [...REPOS];
    let frame = 0;
    let dernier = 0;
    let demo = 0;
    let vitesse = [0, 0];
    const calme = () => ctx.mouvementReduit() || Boolean(racine.closest("[data-fx-reduit]"));

    const taille = () => {
      const w = toile.clientWidth, h = toile.clientHeight;
      if (w < 2 || h < 2) return;
      const k = Math.min(window.devicePixelRatio || 1, 2, 700 / w);
      const l = Math.round(w * k), ht = Math.round(h * k);
      if (toile.width !== l || toile.height !== ht) { toile.width = l; toile.height = ht; }
    };
    const image = (t) => {
      frame = 0;
      const t0 = performance.now();
      const dt = dernier ? Math.min(50, Math.max(1, t - dernier)) : 16;
      dernier = t;
      let suite = false;
      if (demo) {
        const p = Math.min(1, (t0 - demo) / 2200);
        const a = p * p * (3 - 2 * p) * Math.PI * 2;
        const env = Math.sin(Math.PI * p);
        cible = [REPOS[0] + (0.5 - REPOS[0]) * env + 0.34 * Math.sin(a) * env, REPOS[1] + (0.5 - REPOS[1]) * env - 0.24 * Math.sin(a * 2) * env];
        if (p < 1) suite = true;
        else { demo = 0; cible = [...REPOS]; }
      }
      const fige = calme();
      if (fige) { demo = 0; cible = [...REPOS]; }
      const k = fige ? 1 : 1 - Math.exp(-dt / 110);
      const avant = pos;
      pos = [pos[0] + (cible[0] - pos[0]) * k, pos[1] + (cible[1] - pos[1]) * k];
      if (Math.abs(cible[0] - pos[0]) + Math.abs(cible[1] - pos[1]) > 0.002) suite = true;
      else pos = [...cible];
      const elan = fige ? [0, 0] : [((pos[0] - avant[0]) / dt) * 110, ((pos[1] - avant[1]) / dt) * 110];
      vitesse = [vitesse[0] + (elan[0] - vitesse[0]) * 0.3, vitesse[1] + (elan[1] - vitesse[1]) * 0.3];
      if (Math.abs(vitesse[0]) + Math.abs(vitesse[1]) > 0.004) suite = true;
      else vitesse = [0, 0];
      taille();
      const v = [vitesse[0] * r.etirement, vitesse[1] * r.etirement];
      const dim = `${toile.width}x${toile.height}`;
      if (dim !== lu && img?.complete && img.naturalWidth) {
        lu = dim;
        fond.width = toile.width;
        fond.height = toile.height;
        source = lireImage(img, toile.width, toile.height);
      }
      if (source && lu === dim) refracter(fond, source, pos, v, r);
      dessiner(toile, FRAGMENT, { uM: pos, uClair: ctx.theme() === "clair" ? 1 : 0, uS: r.rayon, uV: v });
      ctx.compter(performance.now() - t0);
      if (suite) lancer();
      else dernier = 0;
    };
    const lancer = () => {
      if (!frame) frame = requestAnimationFrame(image);
    };

    const onMove = (ev) => {
      if (calme()) return;
      const b = hote.getBoundingClientRect();
      if (!b.width || !b.height) return;
      const borne = (v) => Math.max(-0.1, Math.min(1.1, v));
      demo = 0;
      cible = [borne((ev.clientX - b.left) / b.width), borne(1 - (ev.clientY - b.top) / b.height)];
      lancer();
    };
    const onLeave = () => {
      demo = 0;
      cible = [...REPOS];
      lancer();
    };
    racine.addEventListener("pointermove", onMove, { passive: true });
    racine.addEventListener("pointerleave", onLeave);
    window.addEventListener("blur", onLeave);
    const forme = new ResizeObserver(lancer);
    forme.observe(toile);
    const theme = new MutationObserver(lancer);
    for (const n of [document.documentElement, document.body]) theme.observe(n, { attributes: true, attributeFilter: ["class", "data-theme", "data-fx-reduit"] });
    img?.addEventListener("load", lancer);
    taille();
    lancer();

    return {
      regler(n) {
        r = { ...r, ...n };
        lancer();
      },
      rejouer() {
        if (!calme()) demo = performance.now();
        lancer();
      },
      detruire() {
        cancelAnimationFrame(frame);
        frame = 0;
        forme.disconnect();
        theme.disconnect();
        racine.removeEventListener("pointermove", onMove);
        racine.removeEventListener("pointerleave", onLeave);
        window.removeEventListener("blur", onLeave);
        img?.removeEventListener("load", lancer);
        fond.remove();
        source = null;
        toile.remove();
        racine.classList.remove("fx-lentille-liquide");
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
