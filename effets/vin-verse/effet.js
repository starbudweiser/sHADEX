/**
 * vin-verse : un liquide figé en plein service se remet à couler. La matière avance le long du filet, la surface oscille,
 * des bulles naissent à l'impact. Le contour du filet, la bouteille et le verre restent ceux de la photo.
 */
import { GLSL, monterPhoto, vuePhoto } from "../../labo/photo.js";

/* uM2 : r = reflet fixe devant le filet (bord du verre), qui ne doit pas être emporté par le courant
   uM1 : r = filet, g = liquide et surface (sans le filet), b = volume seul (sans le filet)
   uFlot : rg = vitesse, b = avancement dans le filet, proximité de l'impact ailleurs. uFond : couleur moyenne du liquide. */
const FRAGMENT = `${GLSL}
uniform sampler2D uFlot;uniform sampler2D uFond;uniform float uI;uniform float uB;uniform vec2 uP;
vec2 sens(vec2 p){return (texture2D(uFlot,p).rg*255.-128.)/76.2;}
/* remonte (ou descend) le courant de L ; ralentit en douceur avant de sortir de la zone */
vec2 suivre(vec2 p,float L,vec3 s){float asp=uR.x/uR.y;for(int i=0;i<7;i++){vec2 e=sens(p)*vec2(1.,asp)*L*.1429;p-=e*smoothstep(.02,.4,dot(texture2D(uM1,p-e).rgb,s));}return p;}
/* la photo sans le reflet fixe : à cet endroit, la matière est prise juste à côté, le long du courant */
vec3 net(vec2 p){vec3 c=lire(p);float k=texture2D(uM2,p).r;if(k>.004){vec2 e=sens(p)*vec2(1.,uR.x/uR.y)*.019;c=mix(c,.5*(lire(p-e)+lire(p+e)),k);}return c;}
/* deux lectures décalées d'une demi-période se relaient : le courant avance sans jamais sauter.
   biais : 0 = la matière vient de l'amont, 1 = de l'aval. gain : contraste rendu au mélange. */
vec3 couler(vec2 p,vec3 s,float L,float T,float n,float biais,float gain){float ph=uT/T+n;
 float a=fract(ph),b=fract(ph+.5),w=1.-abs(2.*a-1.);
 float ha=(h21(vec2(floor(ph),1.7))-.5)*.5,hb=(h21(vec2(floor(ph+.5),8.3))-.5)*.5;
 vec3 F=texture2D(uFond,p).rgb;
 vec3 ca=net(suivre(p,L*(a-biais+ha),s)),cb=net(suivre(p,L*(b-biais+hb),s));
 return clamp(F+(ca*w+cb*(1.-w)-F)*mix(1.,1./sqrt(w*w+(1.-w)*(1.-w)),gain),0.,1.);}
float bulles(vec2 q,float ech,float monte,float dens){q*=ech;q.y-=uT*monte;vec2 i=floor(q);vec2 h=h22(i);
 float v=fract(uT*(.16+.12*h.x)+h.y),g=floor(uT*(.16+.12*h.x)+h.y);if(h21(i+g*3.1)>dens)return 0.;
 vec2 c=vec2(.5)+.28*(h22(i+g+4.)*2.-1.);float r=.09+.10*h21(i+g+9.);
 float d=length(q-i-c)/r;float e=sin(3.1416*v);
 return e*(exp(-d*d*1.6)*.55+.45*exp(-pow((d-1.)*2.6,2.)));}
void main(){vec2 uv=gl_FragCoord.xy/uR;vec3 base=texture2D(uPhoto,uv).rgb,m=texture2D(uM1,uv).rgb;float asp=uR.x/uR.y;
 if(uA<=0.||m.r+m.g<.004){gl_FragColor=vec4(base,1.);return;}
 vec2 q=uv*vec2(1.,1./asp);vec3 c=base;float pres=texture2D(uFlot,uv).b;
 if(m.g>.004){
  /* balancement lent de toute la masse, ondes qui partent de l'impact, agitation au point de chute */
  float bal=sin(uT*1.55+q.x*7.)*.75+sin(uT*2.3-q.x*12.+1.)*.4;
  vec2 r=(uv-uP)*vec2(1.,2.6/asp);float R=length(r);
  float onde=sin(R*150.-uT*7.5)*exp(-R*13.)*smoothstep(.0,.02,R);
  vec2 ag=vec2(bruit(q*46.+vec2(uT*1.3,-uT*.9)).x,bruit(q*40.+vec2(-uT*1.1,uT*1.5)+7.).x);
  vec2 n=vec2(bruit(q*13.+vec2(uT*.28,uT*.17)).x,bruit(q*15.-vec2(uT*.22,uT*.31)+3.).x);
  vec2 d=(vec2(n.x*1.8,bal*1.5+n.y*1.5+onde*1.7)+ag*2.*pres)*U*vec2(1.,asp)*uI*uA*m.g;
  d*=smoothstep(.02,.4,texture2D(uM1,uv+d).g);
  vec2 p=uv+d;c=lire(p);
  float mb=smoothstep(.1,.8,texture2D(uM1,p).b)*uA;
  if(mb>.004)c=mix(c,couler(p,vec3(0.,1.,0.),.020*uI,2.6,.35*bruit(q*9.).x,.5,.25),mb);
  c*=1.+(onde*.10+ag.x*.07*pres)*uI*uA*m.g;
  float b=bulles(q,88.,.55,.05+.5*pres)*(.25+.75*pres)+.55*bulles(q+3.3,120.,.8,.10)*m.b;
  vec3 F=texture2D(uFond,uv).rgb;c+=(1.-c)*(F*1.9+.10)*b*uB*uA*smoothstep(.3,1.,m.g);
  c=mix(base,c,smoothstep(0.,.25,m.g));}
 if(m.r>.004){
  float n=.5*bruit(vec2(q.x*34.,q.y*7.)).x;
  vec3 f=couler(uv,vec3(1.,0.,0.),.045,.31,n,1.-pres,.8);
  /* le reflet fixe reprend sa place : son éclat moyen, sans la matière photographiée dessous */
  float k=texture2D(uM2,uv).r;if(k>.004){vec3 e=vec3(0.);float t=0.;for(int i=-4;i<=4;i++){vec2 p=uv+vec2(float(i)*3.5*U,0.);float w=texture2D(uM1,p).r+.001;e+=w*(texture2D(uPhoto,p).rgb-net(p));t+=w;}f+=max(e/t,0.);}
  c=mix(c,f,smoothstep(0.,.6,m.r)*uA);}
 gl_FragColor=vec4(c,1.);}
`;

export const scene = {"version":1,"zones":[
  {"type":"filet","points":[[0.4854,0.1516],[0.4961,0.1516],[0.5078,0.1641],[0.5254,0.1953],[0.5361,0.2266],[0.5469,0.2547],[0.5566,0.2891],[0.5645,0.3203],[0.5693,0.3469],[0.5645,0.3719],[0.5762,0.3984],[0.583,0.4219],[0.585,0.4453],[0.5801,0.4766],[0.5879,0.5078],[0.5938,0.5391],[0.5938,0.5578],[0.5898,0.5781],[0.5928,0.5938],[0.5957,0.625],[0.5986,0.6641],[0.5986,0.6844],[0.5908,0.6906],[0.582,0.6891],[0.5723,0.6828],[0.5723,0.6734],[0.5781,0.6609],[0.5762,0.6375],[0.5742,0.6094],[0.5703,0.5781],[0.5674,0.5391],[0.5635,0.5078],[0.5576,0.4813],[0.5596,0.45],[0.5518,0.4188],[0.5439,0.3875],[0.5361,0.3563],[0.5283,0.3203],[0.5205,0.2812],[0.5156,0.2578],[0.501,0.2281],[0.4902,0.2062],[0.4854,0.1844]],"axe":[[0.4883,0.1719],[0.5,0.1828],[0.5127,0.2078],[0.5303,0.2547],[0.5439,0.3047],[0.5547,0.3563],[0.5645,0.4031],[0.5713,0.4531],[0.5752,0.5],[0.5801,0.5469],[0.582,0.5938],[0.5859,0.6406],[0.5869,0.6875]],"adouci":0.004},
  {"type":"reflet","points":[[0.5078,0.2547],[0.5527,0.2437],[0.5547,0.2609],[0.5117,0.2719]]},
  {"type":"surface","points":[[0.3672,0.6312],[0.3857,0.6203],[0.4199,0.6281],[0.4688,0.6281],[0.5469,0.625],[0.5859,0.6266],[0.6348,0.625],[0.6738,0.6375],[0.6797,0.6484],[0.6543,0.6734],[0.625,0.6875],[0.6006,0.7188],[0.5762,0.7141],[0.5371,0.7031],[0.4883,0.6906],[0.4395,0.6719],[0.3906,0.6594],[0.3691,0.65]],"adouci":0.008},
  {"type":"liquide","points":[[0.3672,0.6469],[0.3906,0.6562],[0.4395,0.6687],[0.4883,0.6875],[0.5371,0.7],[0.5762,0.7109],[0.6006,0.7156],[0.625,0.6844],[0.6543,0.6703],[0.6758,0.6531],[0.6738,0.6875],[0.665,0.7406],[0.6484,0.7937],[0.624,0.8469],[0.5859,0.8922],[0.5518,0.9187],[0.5078,0.9219],[0.4844,0.9125],[0.4453,0.8688],[0.4121,0.8234],[0.3887,0.7688],[0.373,0.7125]],"adouci":0.014}
]};

function boucle(racine, reglages, ctx) {
  const hote = racine.matches("[data-fx-photo]") ? racine : racine.querySelector("[data-fx-photo]");
  if (!hote) return { regler() {}, rejouer() {}, detruire() {} };
  const video = Object.assign(document.createElement("video"), { muted: true, loop: true, playsInline: true });
  video.setAttribute("aria-hidden", "true");
  video.style.cssText = "position:absolute;inset:0;width:100%;height:100%;object-fit:cover;border-radius:inherit";
  if (getComputedStyle(hote).position === "static") hote.style.position = "relative";
  hote.append(video);
  const vignette = racine.classList.contains("vg") && !racine.classList.contains("grande");
  let r = { ...reglages }, survol = false, visible = false, adresse = null, fini = false;
  const jouer = () => {
    video.playbackRate = Math.min(2, Math.max(0.5, r.vitesse ?? 1));
    const oui = r.anime !== false && visible && !document.hidden && !document.documentElement.hasAttribute("data-fx-pause") && !ctx.mouvementReduit() && !racine.closest("[data-fx-reduit]") && (!vignette || survol);
    if (oui) video.play().catch(() => {});
    else video.pause();
  };
  // chargée en mémoire : WebKit ne lit pas une vidéo servie par un schéma maison
  fetch(new URL("../../labo/illustrations/vin-boucle.mp4", import.meta.url)).then((x) => x.blob()).then((b) => {
    if (fini) return;
    video.src = adresse = URL.createObjectURL(new Blob([b], { type: "video/mp4" }));
    jouer();
  }).catch(() => video.remove()); // la photo reste affichée
  const entrer = () => { survol = true; jouer(); }, sortir = () => { survol = false; jouer(); };
  racine.addEventListener("pointerenter", entrer);
  racine.addEventListener("pointerleave", sortir);
  document.addEventListener("visibilitychange", jouer);
  const vue = new IntersectionObserver((l) => { visible = l.at(-1).isIntersecting; jouer(); });
  vue.observe(hote);
  const pause = new MutationObserver(jouer); // fenêtre inactive
  pause.observe(document.documentElement, { attributes: true, attributeFilter: ["data-fx-pause"] });
  return {
    regler(n) { r = { ...r, ...n }; jouer(); },
    rejouer() { video.currentTime = 0; jouer(); },
    etat: () => ({ actif: true, alertes: [] }),
    detruire() {
      fini = true;
      vue.disconnect(); pause.disconnect();
      racine.removeEventListener("pointerenter", entrer);
      racine.removeEventListener("pointerleave", sortir);
      document.removeEventListener("visibilitychange", jouer);
      video.remove();
      if (adresse) URL.revokeObjectURL(adresse);
    },
  };
}

export const effet = {
  id: "vin-verse",
  version: 1,
  photo: true,
  nom: "Vin versé",
  famille: "shader",
  resume: "Un liquide photographié en plein service se remet à couler, avec ses remous et ses bulles.",
  role: "Transformer une photo de service en plan vivant, comme un ralenti. La bouteille et le verre restent fixes.",
  usages: ["Bannière de restaurant ou de cave", "Photo de produit", "Écran d'accueil"],
  origine: "sHADEX",
  themes: ["sombre", "clair"],
  cibles: ["[data-fx-photo]", "img"],
  zones: { requises: [["filet"]], facultatives: ["liquide", "surface", "reflet", "cache"] },
  parametres: [
    { cle: "anime", nom: "Animer", type: "interrupteur", defaut: true },
    { cle: "vitesse", nom: "Vitesse de l'écoulement", type: "plage", min: 0.3, max: 1.6, pas: 0.1, defaut: 1, unite: "×" },
    { cle: "intensite", nom: "Remous dans le verre", type: "plage", min: 0.2, max: 1.8, pas: 0.1, defaut: 1 },
    { cle: "bulles", nom: "Bulles", type: "plage", min: 0, max: 1, pas: 0.05, defaut: 0.5 },
  ],
  cout: { repos: "Aucun calcul : la photo d'origine est affichée.", actif: "30 images par seconde au plus, seulement quand l'image est visible.", gpu: "Un shader sur 900 px de large au plus, limité aux zones de liquide. Moyen pendant l'animation, nul ensuite." },
  mouvementReduit: "La photo reste fixe.",
  swift: { piste: "Metal : .layerEffect avec deux textures calculées une fois (masque et sens d'écoulement). La couleur est lue en remontant le courant, à deux phases décalées qui se relaient.", fichier: "swiftui.swift" },
  icone: '<path d="M3 4l7 2.5"/><path d="M10 6.5c2.5 1 3 3.5 3 7.5"/><path d="M7 10c-.5 6 1.5 8.5 5 8.5s5.5-2.5 5-8.5"/><path d="M8 14.5c2.7-1 5.3 1 8 0"/><path d="M12 18.5V21M9.5 21h5"/>',
  textes: {
    en: { nom: "Poured wine", resume: "A liquid caught mid-pour starts flowing again, with its swirls and bubbles.", role: "Turn a serving photo into a living shot, like slow motion. The bottle and the glass stay still.", usages: ["Restaurant or cellar banner", "Product photo", "Welcome screen"], cout: { repos: "No computation: the original photo is shown.", actif: "30 frames per second at most, only while the image is visible.", gpu: "One shader, 900 px wide at most, limited to the liquid areas. Moderate while animating, none afterwards." }, mouvementReduit: "The photo stays still.", parametres: { anime: "Animate", vitesse: "Flow speed", intensite: "Swirl in the glass", bulles: "Bubbles" } },
    es: { nom: "Vino servido", resume: "Un líquido fotografiado al servirse vuelve a fluir, con sus remolinos y burbujas.", role: "Convertir una foto de servicio en un plano vivo, como a cámara lenta. La botella y la copa quedan quietas.", usages: ["Cabecera de restaurante o bodega", "Foto de producto", "Pantalla de inicio"], cout: { repos: "Ningún cálculo: se muestra la foto original.", actif: "30 imágenes por segundo como máximo, solo mientras la imagen es visible.", gpu: "Un shader de 900 px de ancho como máximo, limitado a las zonas de líquido. Medio durante la animación, nulo después." }, mouvementReduit: "La foto queda fija.", parametres: { anime: "Animar", vitesse: "Velocidad del chorro", intensite: "Remolinos en la copa", bulles: "Burbujas" } },
    it: { nom: "Vino versato", resume: "Un liquido fotografiato mentre viene versato torna a scorrere, con i suoi vortici e le sue bollicine.", role: "Trasformare una foto di servizio in un'inquadratura viva, come al rallentatore. La bottiglia e il calice restano fermi.", usages: ["Intestazione di ristorante o cantina", "Foto di prodotto", "Schermata iniziale"], cout: { repos: "Nessun calcolo: si vede la foto originale.", actif: "Al massimo 30 immagini al secondo, solo quando l'immagine è visibile.", gpu: "Uno shader largo al massimo 900 px, limitato alle zone di liquido. Medio durante l'animazione, nullo dopo." }, mouvementReduit: "La foto resta ferma.", parametres: { anime: "Animare", vitesse: "Velocità del getto", intensite: "Vortici nel calice", bulles: "Bollicine" } },
  },
  vue: { ...vuePhoto("vin-verse", "vin.jpg") },
  exemples: [{ nom: "Vin servi dans un verre", image: "vin.jpg", scene }],

  // sur la photo d'exemple, une boucle vidéo générée (verre plein, jet réel) ; le shader sert aux autres images
  monter: (racine, reglages, ctx) => (reglages.image ? effet.shader(racine, reglages, ctx) : boucle(racine, reglages, ctx)),

  shader: (racine, reglages, ctx) =>
    monterPhoto(racine, reglages, ctx, {
      id: "vin-verse",
      fragment: FRAGMENT,
      besoins: effet.zones.requises,
      masques: [[{ types: ["filet"], adouci: 0.004 }, { types: ["liquide", "surface"], adouci: 0.01, ensemble: true, sauf: ["filet"] }, { types: ["liquide"], adouci: 0.014, sauf: ["filet"] }],
        [{ types: ["reflet"], adouci: 0.004, bord: "dehors" }]],
      flot: true,
      fond: { mode: "moyenne", rayon: 0.02, groupes: [["liquide", "surface"], ["filet"]] },
      exemple: () => effet.exemples[0],
      uniformes: (r, sc) => {
        const [x, y] = sc.zones.find((z) => z.type === "filet").axe.at(-1);
        return { uI: r.intensite, uB: r.bulles, uP: [x, 1 - y] };
      },
    }),
};
