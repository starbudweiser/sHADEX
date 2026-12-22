/**
 * ombres-douces : La lumière suit le curseur et les ombres s'allongent sur l'image, nettes au pied et floues au loin.
 * Shader dessiné par labo/gl.js dans un canvas 2D transparent posé sur l'image, seulement quand quelque chose change.
 */
import { dessiner } from "../../labo/gl.js";

const FRAGMENT = `precision highp float;
uniform vec2 uR;uniform vec2 uM;uniform float uT;uniform float uA;uniform float uB;uniform float uC;uniform vec3 uK;
vec3 gam(vec3 c){return pow(max(c,0.),vec3(.4545));}

float boite(vec3 p,vec3 b,float r){vec3 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r;}
float cyl(vec3 p,float h,float ra,float r){vec2 d=vec2(length(p.xz)-ra+r,abs(p.y)-h+r);return min(max(d.x,d.y),0.)+length(max(d,0.))-r;}

vec2 map(vec3 p){
 vec2 r=vec2(p.y,0.);
 float d=length(p-vec3(-.55,.31,.08))-.31; if(d<r.x)r=vec2(d,1.);
 vec3 q=p-vec3(.12,.34,-.22);q.xz=mat2(.87,.5,-.5,.87)*q.xz; d=boite(q,vec3(.23,.34,.23),.045); if(d<r.x)r=vec2(d,2.);
 d=cyl(p-vec3(.64,.15,.22),.15,.21,.035); if(d<r.x)r=vec2(d,3.);
 return r;}

vec3 normale(vec3 p){vec2 e=vec2(.0015,-.0015);return normalize(e.xyy*map(p+e.xyy).x+e.yyx*map(p+e.yyx).x+e.yxy*map(p+e.yxy).x+e.xxx*map(p+e.xxx).x);}
vec2 lancer(vec3 ro,vec3 rd){float t=2.;float m=-1.;for(int i=0;i<90;i++){vec2 h=map(ro+rd*t);if(h.x<.0006*t){m=h.y;break;}t+=h.x*.9;if(t>9.)break;}return vec2(t,m);}

float ombre(vec3 ro,vec3 rd,float tmax,float k){float res=1.,t=.015;for(int i=0;i<64;i++){float h=map(ro+rd*t).x;res=min(res,k*h/t);t+=clamp(h,.012,.14);if(h<.0004||t>tmax)break;}res=clamp(res,0.,1.);return res*res*(3.-2.*res);}
float ao(vec3 p,vec3 n){float o=0.,s=1.;for(int i=0;i<5;i++){float h=.02+.06*float(i);o+=(h-map(p+n*h).x)*s;s*=.75;}return clamp(1.-1.9*o,0.,1.);}
void main(){

 vec2 uv=(gl_FragCoord.xy-.5*uR)/uR.y;
 vec3 ro=vec3(0.,4.3,1.75),ta=vec3(0.,0.,0.);vec3 f=normalize(ta-ro),d=normalize(cross(f,vec3(0,1,0))),h=cross(d,f);
 vec3 rd=normalize(f*2.6+uv.x*d+uv.y*h);
 vec2 r=lancer(ro,rd);

 vec3 lp=vec3((uM.x-.5)*4.4,uB,(.5-uM.y)*3.2);
 if(r.y<-.5){gl_FragColor=vec4(0.);return;}
 vec3 p=ro+rd*r.x,n=normale(p);vec3 l=lp-p;float dl=length(l);l/=dl;
 float sh=ombre(p+n*.004,l,dl,1./uA),occ=ao(p,n);
 if(r.y<.5){
  float a=clamp(uC*((1.-sh)*.82+(1.-occ)*.85),0.,.92);
  vec3 e=uK*sh*.16*exp(-1.1*dot(p.xz-lp.xz*.45,p.xz-lp.xz*.45));
  gl_FragColor=vec4(vec3(.008,.01,.025)*a+e,max(a,max(e.r,max(e.g,e.b))));return;
 }
 vec3 alb=vec3(.60,.57,.52);
 if(r.y>1.5)alb=vec3(.07,.12,.24);
 if(r.y>2.5)alb=vec3(.50,.17,.07);
 vec3 amb=vec3(.24,.26,.32)*(.7+.3*n.y)*occ;
 vec3 col=alb*(amb+uK*max(dot(n,l),0.)*sh*9./(4.+dl*dl))+alb*.14*max(-n.y,0.)*occ;
 col+=uK*pow(max(dot(n,normalize(l-rd)),0.),60.)*sh*.22;
 gl_FragColor=vec4(gam(col),1.);}
`;

const CSS = `
.vg-ombres-douces [data-fx-carte]{width:232px;height:164px;max-width:100%;border-radius:12px;overflow:hidden;position:relative;background:var(--surface,#1c1c20);box-shadow:0 0 0 1px var(--border,#303035),0 10px 26px rgba(0,0,0,.22)}
.vg-ombres-douces.grande [data-fx-carte]{width:560px;height:390px;border-radius:16px}
.vg-ombres-douces [data-fx-carte] img,.vg-ombres-douces canvas{position:absolute;inset:0;width:100%;height:100%;max-width:none;object-fit:cover}
`;

const REPOS = [0.2, 0.78];
const DEPART = [0.8, 0.78];

export const effet = {
  id: "ombres-douces",
  version: 1,
  nom: "Ombres douces",
  famille: "lumière",
  resume: "La lumière suit le curseur et les ombres s'allongent sur l'image, nettes au pied et floues au loin.",
  role: "Donner du volume à des objets posés sur une image et montrer d'où vient la lumière. Pour un visuel d'accueil, pas pour une liste.",
  usages: ["Visuel d'accueil", "État vide illustré", "Présentation d'un produit"],
  origine: "sHADEX",
  themes: ["sombre", "clair"],
  cibles: ["[data-fx-carte]"],
  icone: "<circle cx=\"7\" cy=\"6\" r=\"2.5\"/><rect x=\"11\" y=\"10\" width=\"7\" height=\"7\" rx=\"1.5\"/><path d=\"M4 20h16\"/>",
  parametres: [
    { cle: "penombre", nom: "Taille de la source", type: "plage", min: 0.02, max: 0.3, pas: 0.01, defaut: 0.11 },
    { cle: "hauteur", nom: "Hauteur de la lumière", type: "plage", min: 1.4, max: 4, pas: 0.1, defaut: 2.1 },
    { cle: "intensite", nom: "Intensité de l'ombre", type: "plage", min: 0.3, max: 1, pas: 0.05, defaut: 0.9 },
    { cle: "teinte", nom: "Couleur de la lumière", type: "couleur", defaut: "#ffe2b8" },
  ],
  cout: {
    repos: "Rien : aucune boucle, une image fixe.",
    actif: "Une image par rafraîchissement tant que la scène rejoint le curseur, puis arrêt.",
    gpu: "Un lancer de rayons et un rayon d'ombre par pixel, pendant le mouvement seulement.",
  },
  mouvementReduit: "La scène reste immobile, sans suivre le curseur.",
  swift: { piste: "SwiftUI et Metal : .colorEffect par-dessus une Image, avec un fragment qui marche dans une SDF, pénombre estimée par min(k*h/t). La lumière suit .onContinuousHover ; reduceMotion la fige.", fichier: "swiftui.swift" },
  textes: {
    en: {"nom": "Soft shadows", "resume": "The light follows the cursor; shadows stretch across the picture, crisp at the base and soft further away.", "role": "Give volume to objects placed on a picture and show where light comes from. For a welcome visual, not a list.", "usages": ["Welcome visual", "Illustrated empty state", "Product showcase"], "cout": {"repos": "Nothing: no loop, one still image.", "actif": "One image per frame while catching up with the cursor, then it stops.", "gpu": "One draw per frame during motion only."}, "mouvementReduit": "The scene stays still.", "parametres": {"penombre": "Source size", "hauteur": "Light height", "intensite": "Shadow strength", "teinte": "Light colour"}},
    es: {"nom": "Sombras suaves", "resume": "La luz sigue al cursor y las sombras se alargan sobre la imagen, nítidas en la base y difusas a lo lejos.", "role": "Dar volumen a objetos sobre una imagen y mostrar de dónde viene la luz. Para una bienvenida, no para una lista.", "usages": ["Imagen de bienvenida", "Estado vacío ilustrado", "Presentación de producto"], "cout": {"repos": "Nada: sin bucle, una imagen fija.", "actif": "Una imagen por fotograma hasta alcanzar el cursor, luego se detiene.", "gpu": "Un dibujo por fotograma solo durante el movimiento."}, "mouvementReduit": "La escena permanece fija.", "parametres": {"penombre": "Tamaño de la fuente", "hauteur": "Altura de la luz", "intensite": "Fuerza de la sombra", "teinte": "Color de la luz"}},
    it: {"nom": "Ombre morbide", "resume": "La luce segue il cursore e le ombre si allungano sull'immagine, nette alla base e sfumate lontano.", "role": "Dare volume a oggetti posati su un'immagine e mostrare da dove arriva la luce. Per un benvenuto, non per un elenco.", "usages": ["Immagine di benvenuto", "Stato vuoto illustrato", "Presentazione di un prodotto"], "cout": {"repos": "Nulla: nessun ciclo, un'immagine fissa.", "actif": "Un'immagine per fotogramma finché raggiunge il cursore, poi si ferma.", "gpu": "Un disegno per fotogramma solo durante il movimento."}, "mouvementReduit": "La scena resta ferma.", "parametres": {"penombre": "Dimensione della sorgente", "hauteur": "Altezza della luce", "intensite": "Intensità dell'ombra", "teinte": "Colore della luce"}},
  },
  vue: {
    html: '<div data-fx-carte><img src="../labo/illustrations/abstrait.jpg" alt="" draggable="false"></div>',
    css: CSS,
    viser: [0.8, 0.53],
  },

  monter(racine, reglages, ctx) {
    const liberer = injecter("fx-ombres-douces-css", CSS);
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
        uA: Number(r.penombre),
        uB: Number(r.hauteur),
        uC: Number(r.intensite),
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
