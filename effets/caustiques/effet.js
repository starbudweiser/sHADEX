/**
 * caustiques : Un galet de verre grossit l'image et dessine dessous des filets de lumière qui suivent le curseur.
 * Shader dessiné par labo/gl.js dans un canvas 2D transparent posé sur l'image, seulement quand quelque chose change.
 */
import { dessiner } from "../../labo/gl.js";

const FRAGMENT = `precision highp float;
uniform vec2 uR;uniform vec2 uM;uniform float uT;uniform float uA;uniform float uB;uniform float uC;uniform vec3 uK;
vec3 gam(vec3 c){return pow(max(c,0.),vec3(.4545));}

vec3 onde(vec2 q,vec2 k,float ph,float a,vec3 H){float c=a*cos(dot(q,k)+ph);return H-c*vec3(k.x*k.x,k.y*k.y,k.x*k.y);}
vec2 pente(vec2 q){vec2 g=vec2(0.);
 g-=.0042*sin(dot(q,vec2(17.,9.))+1.)*vec2(17.,9.);g-=.0036*sin(dot(q,vec2(-11.,21.))+2.3)*vec2(-11.,21.);
 g-=.0030*sin(dot(q,vec2(25.,-13.))+4.1)*vec2(25.,-13.);g-=.0022*sin(dot(q,vec2(7.,-31.))+.4)*vec2(7.,-31.);return g;}
float foyer(vec2 x,float D){
 vec2 q=x;for(int i=0;i<3;i++){q=mix(q,x-D*.55*pente(q),.6);}
 vec3 H=vec3(0.);
 H=onde(q,vec2(17.,9.),1.,.0042,H);H=onde(q,vec2(-11.,21.),2.3,.0036,H);H=onde(q,vec2(25.,-13.),4.1,.0030,H);H=onde(q,vec2(7.,-31.),.4,.0022,H);
 float det=(1.+D*H.x)*(1.+D*H.y)-D*D*H.z*H.z;
 return min(.55/(abs(det)+.3),2.2);}
void main(){
 vec2 p=(gl_FragCoord.xy-.5*uR)/uR.y;
 float R=.27;vec2 c=vec2(0.,.01);
 vec2 l=uM-.5;vec2 dec=-l*vec2(.95,.72);
 vec2 q=(p-c)/R;float r=length(q);float px=1.5/(uR.y*R);
 vec2 x=p-c-dec;float rc=length(x)/R;float dans=1.-smoothstep(.86,1.16,rc);
 float D=uA*.8;
 vec3 f=vec3(foyer(x,D*(1.-uB)),foyer(x,D),foyer(x,D*(1.+uB)));
 float anneau=exp(-pow((rc-.82)*9.,2.))*(.35+.65*smoothstep(-.6,.9,dot(normalize(x+1e-4),normalize(dec+1e-4))));
 vec3 lum=clamp(((f*f*.34+.02)*dans*(1.+exp(-rc*rc*7.))+anneau*.55)*uC*uK,0.,1.)*smoothstep(.98,1.02,r);
 float ombre=.46*dans*smoothstep(.98,1.02,r);
 float m=max(lum.r,max(lum.g,lum.b));
 vec4 o=vec4(lum,m+ombre*(1.-m));
 if(r<1.+px){
  float z=sqrt(max(1.-r*r,0.));vec3 n=normalize(vec3(q*.9+pente(p-c)*.22*uA*R*3.,z+.25));
  float fr=pow(1.-z,3.);
  vec3 L=normalize(vec3(l*2.2,.75));vec3 hv=normalize(L+vec3(0,0,1));
  float spec=pow(max(dot(n,hv),0.),140.)*.95+pow(max(dot(n,normalize(vec3(-l*1.6,.8))),0.),30.)*.06;
  float arc=.3*smoothstep(.55,1.,r)*pow(max(dot(normalize(q+1e-4),normalize(dec+1e-4)),0.),3.);
  float fil=clamp(foyer(p-c,D*.6)-.5,0.,1.)*.08*uC;
  vec3 e=clamp(vec3(spec)+uK*(arc+fil)+vec3(.55,.62,.72)*fr*.45,0.,1.);
  float me=max(e.r,max(e.g,e.b));float bord=.45*smoothstep(.8,1.,r)*(1.-smoothstep(0.,.6,dot(normalize(q+1e-4),normalize(dec+1e-4))));
  vec4 v=vec4(e,me+bord*(1.-me));
  o=mix(o,v,1.-smoothstep(1.-px,1.+px,r));
 }
 gl_FragColor=o;}
`;

const CSS = `
.vg-caustiques [data-fx-carte]{width:232px;height:164px;max-width:100%;border-radius:12px;overflow:hidden;position:relative;background:var(--surface,#1c1c20);box-shadow:0 0 0 1px var(--border,#303035),0 10px 26px rgba(0,0,0,.22)}
.vg-caustiques.grande [data-fx-carte]{width:560px;height:390px;border-radius:16px}
.vg-caustiques [data-fx-carte] img,.vg-caustiques canvas{position:absolute;inset:0;width:100%;height:100%;max-width:none;object-fit:cover}
.vg-caustiques [data-fx-carte] img[data-fx-lentille]{clip-path:circle(38.9px at 50% 49%);transform-origin:50% 49%;transform:scale(1.14);filter:brightness(1.06) saturate(1.08)}
.vg-caustiques.grande [data-fx-carte] img[data-fx-lentille]{clip-path:circle(92.4px at 50% 49%)}
`;

const REPOS = [0.24, 0.78];
const DEPART = [0.76, 0.78];

export const effet = {
  id: "caustiques",
  version: 1,
  nom: "Caustiques sous verre",
  famille: "shader",
  resume: "Un galet de verre grossit l'image et dessine dessous des filets de lumière qui suivent le curseur.",
  role: "Évoquer la matière et la transparence sur une image, derrière peu de contenu. Pour un en-tête calme ou un visuel d'accueil.",
  usages: ["En-tête calme", "Visuel d'accueil", "Carte mise en avant"],
  origine: "sHADEX",
  themes: ["sombre", "clair"],
  cibles: ["[data-fx-carte]"],
  icone: "<circle cx=\"10\" cy=\"10\" r=\"7\"/><path d=\"M12 20c3-3 5 1 8-4M15 21c2-1 4 0 6-2\"/>",
  parametres: [
    { cle: "relief", nom: "Relief du verre", type: "plage", min: 0.3, max: 1.6, pas: 0.05, defaut: 1 },
    { cle: "dispersion", nom: "Dispersion des couleurs", type: "plage", min: 0, max: 0.2, pas: 0.01, defaut: 0.07 },
    { cle: "eclat", nom: "Éclat", type: "plage", min: 0.3, max: 1.6, pas: 0.05, defaut: 1 },
    { cle: "teinte", nom: "Teinte de la lumière", type: "couleur", defaut: "#fff1d6" },
  ],
  cout: {
    repos: "Rien : aucune boucle, une image fixe.",
    actif: "Une image par rafraîchissement tant que la scène rejoint le curseur, puis arrêt.",
    gpu: "Quelques cosinus par pixel et par couleur. Faible.",
  },
  mouvementReduit: "La scène reste immobile, sans suivre le curseur.",
  swift: { piste: "Metal : .layerEffect sur l'Image pour la réfraction, hauteur du verre analytique, caustiques données par l'inverse du jacobien, trois longueurs d'onde pour la dispersion.", fichier: "swiftui.swift" },
  textes: {
    en: {"nom": "Glass caustics", "resume": "A glass pebble magnifies the picture and casts threads of light that follow the cursor.", "role": "Suggest material and transparency over a picture, behind little content. For a calm header or welcome visual.", "usages": ["Calm header", "Welcome visual", "Featured card"], "cout": {"repos": "Nothing: no loop, one still image.", "actif": "One image per frame while catching up with the cursor, then it stops.", "gpu": "One draw per frame during motion only."}, "mouvementReduit": "The scene stays still.", "parametres": {"relief": "Glass relief", "dispersion": "Colour dispersion", "eclat": "Brightness", "teinte": "Light tint"}},
    es: {"nom": "Cáusticas bajo el cristal", "resume": "Un guijarro de cristal amplía la imagen y proyecta hilos de luz que siguen al cursor.", "role": "Evocar materia y transparencia sobre una imagen, detrás de poco contenido. Para una cabecera tranquila o una bienvenida.", "usages": ["Cabecera tranquila", "Imagen de bienvenida", "Tarjeta destacada"], "cout": {"repos": "Nada: sin bucle, una imagen fija.", "actif": "Una imagen por fotograma hasta alcanzar el cursor, luego se detiene.", "gpu": "Un dibujo por fotograma solo durante el movimiento."}, "mouvementReduit": "La escena permanece fija.", "parametres": {"relief": "Relieve del cristal", "dispersion": "Dispersión de colores", "eclat": "Brillo", "teinte": "Tono de la luz"}},
    it: {"nom": "Caustiche sotto vetro", "resume": "Un sasso di vetro ingrandisce l'immagine e proietta filamenti di luce che seguono il cursore.", "role": "Evocare materia e trasparenza su un'immagine, dietro pochi contenuti. Per un'intestazione calma o un benvenuto.", "usages": ["Intestazione calma", "Immagine di benvenuto", "Scheda in evidenza"], "cout": {"repos": "Nulla: nessun ciclo, un'immagine fissa.", "actif": "Un'immagine per fotogramma finché raggiunge il cursore, poi si ferma.", "gpu": "Un disegno per fotogramma solo durante il movimento."}, "mouvementReduit": "La scena resta ferma.", "parametres": {"relief": "Rilievo del vetro", "dispersion": "Dispersione dei colori", "eclat": "Luminosità", "teinte": "Tinta della luce"}},
  },
  vue: {
    html: '<div data-fx-carte><img src="../labo/illustrations/foret.jpg" alt="" draggable="false"><img data-fx-lentille src="../labo/illustrations/foret.jpg" alt="" draggable="false"></div>',
    css: CSS,
    viser: [0.76, 0.53],
  },

  monter(racine, reglages, ctx) {
    const liberer = injecter("fx-caustiques-css", CSS);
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
        uA: Number(r.relief),
        uB: Number(r.dispersion),
        uC: Number(r.eclat),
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
