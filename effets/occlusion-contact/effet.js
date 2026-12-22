/**
 * occlusion-contact : La bille suit le curseur ; l'ombre se creuse là où elle approche du sol et des autres objets.
 * Shader dessiné par labo/gl.js dans un canvas 2D transparent posé sur l'image, seulement quand quelque chose change.
 */
import { dessiner } from "../../labo/gl.js";

const FRAGMENT = `precision highp float;
uniform vec2 uR;uniform vec2 uM;uniform float uT;uniform float uA;uniform float uB;uniform float uC;uniform vec3 uK;
vec3 gam(vec3 c){return pow(max(c,0.),vec3(.4545));}

float boite(vec3 p,vec3 b,float r){vec3 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r;}
float cyl(vec3 p,float h,float ra,float r){vec2 d=vec2(length(p.xz)-ra+r,abs(p.y)-h+r);return min(max(d.x,d.y),0.)+length(max(d,0.))-r;}

const float R=.27;
vec3 S;
vec3 bille(){
 vec2 s=vec2((uM.x-.5)*2.6,(.5-uM.y)*2.);
 for(int i=0;i<3;i++){
  vec2 a=s-vec2(.34,-.14);vec2 e=abs(a)-vec2(.29);float d=length(max(e,0.))+min(max(e.x,e.y),0.);
  if(d<R+.035){vec2 g=(e.x>0.||e.y>0.)?normalize(max(e,0.)):(e.x>e.y?vec2(1,0):vec2(0,1));s+=g*sign(a+1e-4)*(R+.035-d);}
  vec2 b=s-vec2(-.64,-.2);float l=length(b);if(l<R+.2)s=vec2(-.64,-.2)+b/max(l,1e-3)*(R+.2);
 }
 return vec3(s.x,R+uC,s.y);}
vec2 map(vec3 p){
 vec2 r=vec2(p.y,0.);
 float d=length(p-S)-R; if(d<r.x)r=vec2(d,1.);
 d=boite(p-vec3(.34,.29,-.14),vec3(.29),.04); if(d<r.x)r=vec2(d,2.);
 d=cyl(p-vec3(-.64,.18,-.2),.18,.2,.03); if(d<r.x)r=vec2(d,3.);
 return r;}

vec3 normale(vec3 p){vec2 e=vec2(.0015,-.0015);return normalize(e.xyy*map(p+e.xyy).x+e.yyx*map(p+e.yyx).x+e.yxy*map(p+e.yxy).x+e.xxx*map(p+e.xxx).x);}
vec2 lancer(vec3 ro,vec3 rd){float t=2.;float m=-1.;for(int i=0;i<90;i++){vec2 h=map(ro+rd*t);if(h.x<.0006*t){m=h.y;break;}t+=h.x*.9;if(t>9.)break;}return vec2(t,m);}

float ao(vec3 p,vec3 n){float o=0.,s=1.,som=0.;for(int i=0;i<8;i++){float h=uB*(float(i)+.6)/8.;o+=max(h-map(p+n*h).x,0.)/h*s;som+=s;s*=.82;}return clamp(1.-uA*o/som*1.25,0.,1.);}
float ombre(vec3 ro,vec3 rd){float res=1.,t=.02;for(int i=0;i<40;i++){float h=map(ro+rd*t).x;res=min(res,2.6*h/t);t+=clamp(h,.025,.2);if(h<.0004||t>3.)break;}return smoothstep(0.,1.,res);}
void main(){
 S=bille();

 vec2 uv=(gl_FragCoord.xy-.5*uR)/uR.y;
 vec3 ro=vec3(0.,4.3,1.75),ta=vec3(0.,0.,0.);vec3 f=normalize(ta-ro),d=normalize(cross(f,vec3(0,1,0))),h=cross(d,f);
 vec3 rd=normalize(f*2.6+uv.x*d+uv.y*h);
 vec2 r=lancer(ro,rd);

 if(r.y<-.5){gl_FragColor=vec4(0.);return;}
 vec3 p=ro+rd*r.x,n=normale(p);vec3 l=normalize(vec3(-.45,1.,.4));
 float occ=ao(p,n),sh=ombre(p+n*.004,l);
 if(r.y<.5){float a=clamp((1.-occ)*.9+(1.-sh)*.42,0.,.92);gl_FragColor=vec4(vec3(.008,.01,.02)*a,a);return;}
 vec3 alb=uK*uK;
 if(r.y>1.5)alb=vec3(.55,.53,.49);
 if(r.y>2.5)alb=vec3(.07,.13,.25);
 vec3 col=alb*(vec3(.46,.50,.60)*(.65+.35*n.y)*occ+vec3(.85,.80,.72)*max(dot(n,l),0.)*sh*.75*mix(1.,occ,.5));
 col+=alb*.2*max(-n.y,0.)*occ+vec3(.12)*pow(max(dot(n,normalize(l-rd)),0.),40.)*sh;
 gl_FragColor=vec4(gam(col),1.);}
`;

const CSS = `
.vg-occlusion-contact [data-fx-carte]{width:232px;height:164px;max-width:100%;border-radius:12px;overflow:hidden;position:relative;background:var(--surface,#1c1c20);box-shadow:0 0 0 1px var(--border,#303035),0 10px 26px rgba(0,0,0,.22)}
.vg-occlusion-contact.grande [data-fx-carte]{width:560px;height:390px;border-radius:16px}
.vg-occlusion-contact [data-fx-carte] img,.vg-occlusion-contact canvas{position:absolute;inset:0;width:100%;height:100%;max-width:none;object-fit:cover}
`;

const REPOS = [0.4, 0.34];
const DEPART = [0.58, 0.38];

export const effet = {
  id: "occlusion-contact",
  version: 1,
  nom: "Ombre de contact",
  famille: "lumière",
  resume: "La bille suit le curseur ; l'ombre se creuse là où elle approche du sol et des autres objets.",
  role: "Faire sentir la proximité et le poids, comme un objet qu'on pose. Utile pour illustrer un dépôt ou un rangement.",
  usages: ["Illustration d'un dépôt", "Visuel de rangement", "État vide illustré"],
  origine: "sHADEX",
  themes: ["sombre", "clair"],
  cibles: ["[data-fx-carte]"],
  icone: "<circle cx=\"8\" cy=\"13\" r=\"5\"/><rect x=\"14\" y=\"9\" width=\"6\" height=\"9\" rx=\"1.5\"/><path d=\"M3 21h18\"/>",
  parametres: [
    { cle: "occlusion", nom: "Force de l'occlusion", type: "plage", min: 0.3, max: 1.8, pas: 0.05, defaut: 1.1 },
    { cle: "portee", nom: "Portée de l'ombre", type: "plage", min: 0.1, max: 0.6, pas: 0.02, defaut: 0.32 },
    { cle: "altitude", nom: "Altitude de la bille", type: "plage", min: 0, max: 0.4, pas: 0.01, defaut: 0 },
    { cle: "teinte", nom: "Couleur de la bille", type: "couleur", defaut: "#d9774a" },
  ],
  cout: {
    repos: "Rien : aucune boucle, une image fixe.",
    actif: "Une image par rafraîchissement tant que la scène rejoint le curseur, puis arrêt.",
    gpu: "Lancer de rayons et huit échantillons d'occlusion par pixel, pendant le mouvement seulement.",
  },
  mouvementReduit: "La scène reste immobile, sans suivre le curseur.",
  swift: { piste: "SceneKit ou RealityKit avec occlusion ambiante à l'écran, ou Metal : occlusion échantillonnée le long de la normale d'une SDF, posée sur l'Image. La bille suit le curseur avec .spring.", fichier: "swiftui.swift" },
  textes: {
    en: {"nom": "Contact shadow", "resume": "The ball follows the cursor; shading deepens as it nears the floor and the other objects.", "role": "Convey proximity and weight, like setting an object down. Useful to illustrate dropping or tidying.", "usages": ["Drop illustration", "Tidying visual", "Illustrated empty state"], "cout": {"repos": "Nothing: no loop, one still image.", "actif": "One image per frame while catching up with the cursor, then it stops.", "gpu": "One draw per frame during motion only."}, "mouvementReduit": "The scene stays still.", "parametres": {"occlusion": "Occlusion strength", "portee": "Shadow reach", "altitude": "Ball altitude", "teinte": "Ball colour"}},
    es: {"nom": "Sombra de contacto", "resume": "La bola sigue al cursor; la sombra se intensifica al acercarse al suelo y a los otros objetos.", "role": "Transmitir cercanía y peso, como al posar un objeto. Útil para ilustrar un depósito o un orden.", "usages": ["Ilustración de depósito", "Imagen de orden", "Estado vacío ilustrado"], "cout": {"repos": "Nada: sin bucle, una imagen fija.", "actif": "Una imagen por fotograma hasta alcanzar el cursor, luego se detiene.", "gpu": "Un dibujo por fotograma solo durante el movimiento."}, "mouvementReduit": "La escena permanece fija.", "parametres": {"occlusion": "Fuerza de la oclusión", "portee": "Alcance de la sombra", "altitude": "Altura de la bola", "teinte": "Color de la bola"}},
    it: {"nom": "Ombra di contatto", "resume": "La sfera segue il cursore; l'ombra si intensifica avvicinandosi al suolo e agli altri oggetti.", "role": "Far percepire vicinanza e peso, come posare un oggetto. Utile per illustrare un deposito o un riordino.", "usages": ["Illustrazione di un deposito", "Immagine di riordino", "Stato vuoto illustrato"], "cout": {"repos": "Nulla: nessun ciclo, un'immagine fissa.", "actif": "Un'immagine per fotogramma finché raggiunge il cursore, poi si ferma.", "gpu": "Un disegno per fotogramma solo durante il movimento."}, "mouvementReduit": "La scena resta ferma.", "parametres": {"occlusion": "Forza dell'occlusione", "portee": "Portata dell'ombra", "altitude": "Altezza della sfera", "teinte": "Colore della sfera"}},
  },
  vue: {
    html: '<div data-fx-carte><img src="../labo/illustrations/abstrait.jpg" alt="" draggable="false"></div>',
    css: CSS,
    viser: [0.58, 0.77],
  },

  monter(racine, reglages, ctx) {
    const liberer = injecter("fx-occlusion-contact-css", CSS);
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
        uA: Number(r.occlusion),
        uB: Number(r.portee),
        uC: Number(r.altitude),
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
