/**
 * sphere-chrome : Une bille polie, posée devant l'image, reflète un studio photo et glisse doucement vers le curseur.
 * Shader dessiné par labo/gl.js dans un canvas 2D transparent posé sur l'image, seulement quand quelque chose change.
 */
import { dessiner } from "../../labo/gl.js";

const FRAGMENT = `precision highp float;
uniform vec2 uR;uniform vec2 uM;uniform float uT;uniform float uA;uniform float uB;uniform float uC;uniform vec3 uK;
vec3 gam(vec3 c){return pow(max(c,0.),vec3(.4545));}

float panneau(vec3 d,vec3 c,vec2 t,float f){vec3 x=normalize(cross(vec3(0,1,0),c)),y=cross(c,x);if(dot(d,c)<0.)return 0.;vec2 q=vec2(dot(d,x),dot(d,y))/dot(d,c);vec2 e=abs(q)-t+.06;float s=length(max(e,0.))+min(max(e.x,e.y),0.)-.06;return 1.-smoothstep(-f,f,s);}
vec3 studio(vec3 d,float f){
 float a=(uM.x-.5)*uB*1.8,b=(uM.y-.5)*uB*.5;
 d.xz=mat2(cos(a),sin(a),-sin(a),cos(a))*d.xz;d.yz=mat2(cos(b),sin(b),-sin(b),cos(b))*d.yz;
 vec3 ciel=mix(vec3(.10,.12,.17),vec3(.012,.015,.025),smoothstep(0.,.9,d.y));
 vec3 sol=mix(vec3(.15,.12,.10),vec3(.012),smoothstep(0.,.8,-d.y));
 vec3 c=mix(sol,ciel,smoothstep(-f*2.-.01,f*2.+.01,d.y));
 c+=vec3(2.6,2.5,2.35)*panneau(d,normalize(vec3(-.75,.55,.5)),vec2(.32,.42),f)*(.75+.25*d.y);
 c+=vec3(.75,.85,1.05)*panneau(d,normalize(vec3(.95,.12,.15)),vec2(.09,.7),f);
 c+=vec3(1.1)*panneau(d,normalize(vec3(.1,.95,-.2)),vec2(.6,.22),f+.03);
 c+=vec3(.6,.42,.28)*panneau(d,normalize(vec3(-.6,.05,-.8)),vec2(.2,.5),f+.05);
 c+=vec3(.35)*panneau(d,normalize(vec3(.35,.25,.9)),vec2(.05,.3),f);
 return c;}
void main(){
 vec2 uv=(gl_FragCoord.xy-.5*uR)/uR.y;
 float R=uC;vec2 c=vec2((uM.x-.5)*.6,(uM.y-.5)*.2);
 vec2 q=(uv-c-vec2((.5-uM.x)*.12,-R*.9))/vec2(R*1.15,R*.42);
 float a=.5*exp(-1.6*dot(q,q))+.2*exp(-.5*dot(q,q));
 vec4 o=vec4(vec3(0.),a);
 vec2 s=(uv-c)/R;float l=length(s);float px=1.5/(uR.y*R);
 if(l<1.+px){
  vec2 m=s/max(l,1.)*.9995;vec3 n=vec3(m,sqrt(max(1.-dot(m,m),0.)));
  vec3 rf=reflect(vec3(0,0,-1),n);float fr=pow(1.-n.z,5.);
  vec3 metal=studio(rf,uA)*mix(uK*.88,vec3(1.),fr);
  metal*=1.-.4*smoothstep(-.6,-1.,n.y);
  metal=gam(metal/(1.+metal*.18)*1.1);
  float k=1.-smoothstep(1.-px,1.+px,l);
  o=vec4(metal,1.)*k+o*(1.-k);
 }
 gl_FragColor=o;}
`;

const CSS = `
.vg-sphere-chrome [data-fx-carte]{width:232px;height:164px;max-width:100%;border-radius:12px;overflow:hidden;position:relative;background:var(--surface,#1c1c20);box-shadow:0 0 0 1px var(--border,#303035),0 10px 26px rgba(0,0,0,.22)}
.vg-sphere-chrome.grande [data-fx-carte]{width:560px;height:390px;border-radius:16px}
.vg-sphere-chrome [data-fx-carte] img,.vg-sphere-chrome canvas{position:absolute;inset:0;width:100%;height:100%;max-width:none;object-fit:cover}
`;

const REPOS = [0.34, 0.62];
const DEPART = [0.66, 0.62];

export const effet = {
  id: "sphere-chrome",
  version: 1,
  nom: "Bille chromée",
  famille: "shader",
  resume: "Une bille polie, posée devant l'image, reflète un studio photo et glisse doucement vers le curseur.",
  role: "Offrir un objet précieux et vivant à regarder : écran d'accueil, À propos, licence. Un seul par fenêtre.",
  usages: ["Écran d'accueil", "Fenêtre À propos", "Badge de licence"],
  origine: "sHADEX",
  themes: ["sombre", "clair"],
  cibles: ["[data-fx-carte]"],
  icone: "<circle cx=\"12\" cy=\"11\" r=\"8\"/><path d=\"M8.5 9a4 4 0 0 1 3-2.5\"/><path d=\"M7 21h10\"/>",
  parametres: [
    { cle: "poli", nom: "Adoucissement des reflets", type: "plage", min: 0.01, max: 0.25, pas: 0.01, defaut: 0.035 },
    { cle: "rotation", nom: "Rotation du studio", type: "plage", min: 0, max: 2, pas: 0.05, defaut: 1 },
    { cle: "taille", nom: "Taille de la bille", type: "plage", min: 0.2, max: 0.38, pas: 0.01, defaut: 0.28 },
    { cle: "teinte", nom: "Teinte du métal", type: "couleur", defaut: "#f1f3f6" },
  ],
  cout: {
    repos: "Rien : aucune boucle, une image fixe.",
    actif: "Une image par rafraîchissement tant que la scène rejoint le curseur, puis arrêt.",
    gpu: "Une intersection et un environnement procédural par pixel. Faible.",
  },
  mouvementReduit: "La scène reste immobile, sans suivre le curseur.",
  swift: { piste: "Metal via .colorEffect sur une couche posée au-dessus de l'Image : intersection rayon et sphère, environnement procédural lu sur la direction réfléchie. Position animée par .spring, figée si reduceMotion.", fichier: "swiftui.swift" },
  textes: {
    en: {"nom": "Chrome ball", "resume": "A polished ball in front of the picture reflects a photo studio and drifts gently toward the cursor.", "role": "A precious, lively object for a welcome, About or licence screen. One per window.", "usages": ["Welcome screen", "About window", "Licence badge"], "cout": {"repos": "Nothing: no loop, one still image.", "actif": "One image per frame while catching up with the cursor, then it stops.", "gpu": "One draw per frame during motion only."}, "mouvementReduit": "The scene stays still.", "parametres": {"poli": "Reflection softness", "rotation": "Studio rotation", "taille": "Ball size", "teinte": "Metal tint"}},
    es: {"nom": "Bola cromada", "resume": "Una bola pulida ante la imagen refleja un estudio fotográfico y se desliza hacia el cursor.", "role": "Un objeto valioso y vivo para la bienvenida, Acerca de o la licencia. Uno por ventana.", "usages": ["Pantalla de bienvenida", "Ventana Acerca de", "Insignia de licencia"], "cout": {"repos": "Nada: sin bucle, una imagen fija.", "actif": "Una imagen por fotograma hasta alcanzar el cursor, luego se detiene.", "gpu": "Un dibujo por fotograma solo durante el movimiento."}, "mouvementReduit": "La escena permanece fija.", "parametres": {"poli": "Suavidad de los reflejos", "rotation": "Giro del estudio", "taille": "Tamaño de la bola", "teinte": "Tono del metal"}},
    it: {"nom": "Sfera cromata", "resume": "Una sfera lucida davanti all'immagine riflette uno studio fotografico e scivola verso il cursore.", "role": "Un oggetto prezioso e vivo per benvenuto, Informazioni o licenza. Uno per finestra.", "usages": ["Schermata di benvenuto", "Finestra Informazioni", "Distintivo di licenza"], "cout": {"repos": "Nulla: nessun ciclo, un'immagine fissa.", "actif": "Un'immagine per fotogramma finché raggiunge il cursore, poi si ferma.", "gpu": "Un disegno per fotogramma solo durante il movimento."}, "mouvementReduit": "La scena resta ferma.", "parametres": {"poli": "Morbidezza dei riflessi", "rotation": "Rotazione dello studio", "taille": "Dimensione della sfera", "teinte": "Tinta del metallo"}},
  },
  vue: {
    html: '<div data-fx-carte><img src="../labo/illustrations/ville.jpg" alt="" draggable="false"></div>',
    css: CSS,
    viser: [0.66, 0.63],
  },

  monter(racine, reglages, ctx) {
    const liberer = injecter("fx-sphere-chrome-css", CSS);
    const carte = racine.querySelector("[data-fx-carte]") || racine;
    const toile = document.createElement("canvas");
    carte.appendChild(toile);
    let r = { ...reglages };
    let frame = 0;
    let avant = 0;
    const pos = [...REPOS];
    let but = [...REPOS];
    const reduit = () => ctx.mouvementReduit() || !!racine.closest("[data-fx-reduit]");

    const rendre = () => {
      const l = carte.clientWidth;
      const h = carte.clientHeight;
      if (!l || !h) return;
      const large = Math.min(700, Math.round(l * Math.min(window.devicePixelRatio || 1, 2)));
      const haut = Math.round((large * h) / l);
      if (toile.width !== large || toile.height !== haut) {
        toile.width = large;
        toile.height = haut;
      }
      const t0 = performance.now();
      dessiner(toile, FRAGMENT, {
        uM: pos,
        uT: ctx.theme() === "clair" ? 1 : 0,
        uA: Number(r.poli),
        uB: Number(r.rotation),
        uC: Number(r.taille),
        uK: rvb(r.teinte),
      });
      ctx.compter(performance.now() - t0);
    };

    // amortissement exponentiel vers le but ; la boucle s'arrête à l'arrivée
    const pas = (t) => {
      const dt = avant ? Math.min(t - avant, 50) : 16;
      avant = t;
      const k = reduit() ? 1 : 1 - Math.exp(-dt / 140);
      pos[0] += (but[0] - pos[0]) * k;
      pos[1] += (but[1] - pos[1]) * k;
      const fini = Math.abs(but[0] - pos[0]) < 0.002 && Math.abs(but[1] - pos[1]) < 0.002;
      if (fini) [pos[0], pos[1]] = but;
      rendre();
      frame = fini ? 0 : requestAnimationFrame(pas);
      if (fini) avant = 0;
    };
    const demander = () => {
      if (!frame) frame = requestAnimationFrame(pas);
    };

    const onMove = (e) => {
      if (reduit()) return;
      const b = carte.getBoundingClientRect();
      if (!b.width || !b.height) return;
      const x = (e.clientX - b.left) / b.width;
      const y = 1 - (e.clientY - b.top) / b.height;
      but = [Math.min(1, Math.max(0, x)), Math.min(1, Math.max(0, y))];
      demander();
    };
    const onLeave = () => {
      but = [...REPOS];
      demander();
    };
    racine.addEventListener("pointermove", onMove, { passive: true });
    racine.addEventListener("pointerleave", onLeave);

    const taille = new ResizeObserver(demander);
    taille.observe(carte);
    const theme = new MutationObserver(demander);
    theme.observe(document.documentElement, { attributes: true });
    rendre();

    return {
      regler(n) {
        r = { ...r, ...n };
        demander();
      },
      rejouer() {
        but = [...REPOS];
        if (!reduit()) [pos[0], pos[1]] = DEPART;
        demander();
      },
      detruire() {
        cancelAnimationFrame(frame);
        taille.disconnect();
        theme.disconnect();
        racine.removeEventListener("pointermove", onMove);
        racine.removeEventListener("pointerleave", onLeave);
        toile.remove();
        liberer();
      },
    };
  },
};

function rvb(hex) {
  const n = parseInt(String(hex).replace("#", ""), 16) || 0;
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
