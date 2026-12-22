/**
 * vin-verse : un liquide figé en plein service se remet à couler. La matière avance le long du filet, la surface oscille,
 * des bulles naissent à l'impact. Le filet et la surface sont détachés du décor (labo/matiere.js) : ils ondulent sur leurs
 * bords, tandis que la bouteille, le verre et ce qu'on voit au travers restent ceux de la photo.
 */
import { boucle } from "../../labo/boucle.js";
import { detacherLiquide, matiere, PORTEE_FILET } from "../../labo/matiere.js";
import { GLSL, monterPhoto, vuePhoto } from "../../labo/photo.js";

/* uM2 : r = reflet fixe devant le filet (bord du verre), qui ne doit pas être emporté par le courant
   uM1 : r = filet, g = liquide et surface, b = volume seul
   uFlot : rg = vitesse, b = avancement dans le filet, proximité de l'impact ailleurs. uFond : couleur moyenne du liquide.
   uSans, uDecor, uMat, uHaut, uAxe, uRives : voir detacherLiquide */
const FRAGMENT = `${GLSL}
const float PORTEE=${PORTEE_FILET};
uniform sampler2D uFlot;uniform sampler2D uFond;uniform float uI;uniform float uB;uniform vec2 uP;
uniform sampler2D uSans;uniform sampler2D uDecor;uniform sampler2D uMat;uniform sampler2D uHaut;uniform sampler2D uAxe;uniform sampler2D uRives;uniform float uElan;uniform float uFin;uniform float uRug;
vec2 sens(vec2 p){return (texture2D(uFlot,p).rg*255.-128.)/76.2;}
/* remonte (ou descend) le courant de L ; ralentit en douceur avant de sortir de la zone */
vec2 suivre(vec2 p,float L,vec3 s){float asp=uR.x/uR.y;for(int i=0;i<7;i++){vec2 e=sens(p)*vec2(1.,asp)*L*.1429;p-=e*smoothstep(.02,.4,dot(texture2D(uM1,p-e).rgb,s));}return p;}
/* la photo sans le reflet fixe : à cet endroit, la matière est prise juste à côté, le long du courant */
vec3 net(vec2 p){vec3 c=lire(p);float k=texture2D(uM2,p).r;if(k>.004){vec2 e=sens(p)*vec2(1.,uR.x/uR.y)*.019;c=mix(c,.5*(lire(p-e)+lire(p+e)),k);}return c;}
/* le liquide du récipient, là où le filet passe devant : la photo sans le filet */
vec3 dessous(vec2 p){return mix(lire(p),texture2D(uSans,p).rgb,texture2D(uMat,p).b);}
/* deux lectures décalées d'une demi-période se relaient : le courant avance sans jamais sauter.
   biais : 0 = la matière vient de l'amont, 1 = de l'aval. gain : contraste rendu au mélange. */
vec3 couler(vec2 p,vec3 s,float L,float T,float n,float biais,float gain){float ph=uT/T+n;
 float a=fract(ph),b=fract(ph+.5),w=1.-abs(2.*a-1.);
 float ha=(h21(vec2(floor(ph),1.7))-.5)*.5,hb=(h21(vec2(floor(ph+.5),8.3))-.5)*.5;
 vec3 F=texture2D(uFond,p).rgb;
 vec2 pa=suivre(p,L*(a-biais+ha),s),pb=suivre(p,L*(b-biais+hb),s);vec3 ca,cb;
 if(s.x>.5){ca=net(pa);cb=net(pb);}else{ca=dessous(pa);cb=dessous(pb);}
 return clamp(F+(ca*w+cb*(1.-w)-F)*mix(1.,1./sqrt(w*w+(1.-w)*(1.-w)),gain),0.,1.);}
float bulles(vec2 q,float ech,float monte,float dens){q*=ech;q.y-=uT*monte;vec2 i=floor(q);vec2 h=h22(i);
 float v=fract(uT*(.16+.12*h.x)+h.y),g=floor(uT*(.16+.12*h.x)+h.y);if(h21(i+g*3.1)>dens)return 0.;
 vec2 c=vec2(.5)+.28*(h22(i+g+4.)*2.-1.);float r=.09+.10*h21(i+g+9.);
 float d=length(q-i-c)/r;float e=sin(3.1416*v);
 return e*(exp(-d*d*1.6)*.55+.45*exp(-pow((d-1.)*2.6,2.)));}
void main(){vec2 uv=gl_FragCoord.xy/uR;vec3 base=texture2D(uPhoto,uv).rgb,m=texture2D(uM1,uv).rgb,M=texture2D(uMat,uv).rgb;float asp=uR.x/uR.y;
 /* le filet : son axe ondule, ses renflements descendent avec le courant ; il reste attaché au goulot et au point de chute */
 vec3 A=texture2D(uAxe,uv).rgb,V=texture2D(uRives,uv).rgb;float s=A.b,e=(V.r*2.-1.)*PORTEE,aj=0.;vec2 pj=uv;
 if(V.g>.01&&V.r<.99){
  float env=smoothstep(.08,.5,s)*(1.-smoothstep(.70,.93,s)),k=uFin*(s-uT*.145/uElan);
  float c=uRug*V.b*PORTEE*env*(.30*bruit(vec2(k*.42,2.5)).x+.12*bruit(vec2(k*1.1,7.5)).x);
  float w=mix(V.g,V.b*(1.+uRug*(.26*bruit(vec2(k*.75,13.5)).x+.12*bruit(vec2(k*1.7,19.5)).x)),env)*PORTEE,f=e-c;
  aj=1.-smoothstep(w-.9*U,w+.9*U,abs(f));
  vec2 n=normalize(A.rg*2.-1.);pj=uv+n*(f/w*.92*V.g*PORTEE-e)*vec2(1.,asp);}
 float haut=texture2D(uHaut,uv).r,mv=max(m.g,haut);
 if(uA<=0.||mv+aj+M.b<.004){gl_FragColor=vec4(base,1.);return;}
 vec2 q=uv*vec2(1.,1./asp);vec3 c=mix(base,texture2D(uSans,uv).rgb,M.b*step(.01,V.g));vec2 d=vec2(0.);float pres=texture2D(uFlot,uv).b;
 if(mv>.004){
  /* balancement lent de toute la masse, ondes qui partent de l'impact, agitation au point de chute */
  float bal=sin(uT*1.55+q.x*7.)*.75+sin(uT*2.3-q.x*12.+1.)*.4;
  vec2 r=(uv-uP)*vec2(1.,2.6/asp);float R=length(r);
  float onde=sin(R*150.-uT*7.5)*exp(-R*13.)*smoothstep(.0,.02,R)*(1.-.75*m.b);
  vec2 ag=vec2(bruit(q*46.+vec2(uT*1.3,-uT*.9)).x,bruit(q*40.+vec2(-uT*1.1,uT*1.5)+7.).x);
  vec2 n=vec2(bruit(q*13.+vec2(uT*.28,uT*.17)).x,bruit(q*15.-vec2(uT*.22,uT*.31)+3.).x);
  /* au bord haut de la surface, seule la hauteur change ; les éclats fixes du verre retiennent la matière */
  d=vec2(n.x*1.8+ag.x*2.*pres,bal*1.5+n.y*1.5+onde*1.7+ag.y*2.*pres)*vec2(m.g,mv)*(1.-.85*M.g)*U*vec2(1.,asp)*uI*uA;
  vec2 p=uv+d;vec3 lq=dessous(p);float al=texture2D(uMat,p).r;
  vec3 fd=texture2D(uDecor,p).rgb;
  float mb=smoothstep(.1,.8,texture2D(uM1,p).b)*(1.-M.g)*uA;
  if(mb>.004)lq=mix(lq,couler(p,vec3(0.,1.,0.),.020*uI,2.6,.35*bruit(q*9.).x,.5,.25),mb);
  lq*=1.+(onde*.10+ag.x*.07*pres)*uI*uA*m.g;
  float b=bulles(q,88.,.55,.05+.5*pres)*(.25+.75*pres)+.55*bulles(q+3.3,120.,.8,.10)*m.b;
  vec3 F=texture2D(uFond,uv).rgb;lq+=(1.-lq)*(F*1.9+.10)*b*uB*uA*smoothstep(.3,1.,m.g)*(1.-M.g);
  vec3 dc=texture2D(uDecor,uv).rgb;
  c=mix(c,clamp(lq-(1.-al)*fd,0.,1.)+(1.-al)*dc,smoothstep(0.,.25,mv));}
 if(aj>.004||s>.86||(s<.22&&V.g>.01)){
  float n=.5*bruit(vec2(q.x*34.,q.y*7.)).x;
  vec3 f=couler(pj,vec3(1.,0.,0.),.045,.31,n,1.-pres,.8);
  c=mix(c,f,aj);
  /* à la sortie du goulot, le filet lisse de la photo */
  c=mix(base,c,smoothstep(.05,.22,s));
  /* au pied du filet, la gerbe photographiée reste entière et suit la surface */
  c=mix(c,lire(uv+d),smoothstep(.86,.97,s)*(1.-smoothstep(1.,1.5,abs(e)/(V.g*PORTEE))));}
 /* le reflet fixe reprend sa place : son éclat moyen, sans la matière photographiée dessous */
 float k=texture2D(uM2,uv).r;if(k*m.r>.004){vec3 x=vec3(0.);float t=0.;for(int i=-4;i<=4;i++){vec2 p=uv+vec2(float(i)*3.5*U,0.);float w=texture2D(uM1,p).r+.001;x+=w*(texture2D(uPhoto,p).rgb-net(p));t+=w;}c+=max(x/t,-.12)*m.r;}
 gl_FragColor=vec4(clamp(mix(base,c,uA),0.,1.),1.);}
`;

export const scene = {"version":1,"zones":[
  {"type":"filet","points":[[0.4854,0.1516],[0.4961,0.1516],[0.5078,0.1641],[0.5254,0.1953],[0.5361,0.2266],[0.5469,0.2547],[0.5566,0.2891],[0.5645,0.3203],[0.5693,0.3469],[0.5645,0.3719],[0.5762,0.3984],[0.583,0.4219],[0.585,0.4453],[0.5801,0.4766],[0.5879,0.5078],[0.5938,0.5391],[0.5938,0.5578],[0.5898,0.5781],[0.5928,0.5938],[0.5957,0.625],[0.5986,0.6641],[0.5986,0.6844],[0.5908,0.6906],[0.582,0.6891],[0.5723,0.6828],[0.5723,0.6734],[0.5781,0.6609],[0.5762,0.6375],[0.5742,0.6094],[0.5703,0.5781],[0.5674,0.5391],[0.5635,0.5078],[0.5576,0.4813],[0.5596,0.45],[0.5518,0.4188],[0.5439,0.3875],[0.5361,0.3563],[0.5283,0.3203],[0.5205,0.2812],[0.5156,0.2578],[0.501,0.2281],[0.4902,0.2062],[0.4854,0.1844]],"axe":[[0.4883,0.1719],[0.5,0.1828],[0.5127,0.2078],[0.5303,0.2547],[0.5439,0.3047],[0.5547,0.3563],[0.5645,0.4031],[0.5713,0.4531],[0.5752,0.5],[0.5801,0.5469],[0.582,0.5938],[0.5859,0.6406],[0.5869,0.6875]],"adouci":0.004},
  {"type":"reflet","points":[[0.5078,0.2547],[0.5527,0.2437],[0.5547,0.2609],[0.5117,0.2719]]},
  {"type":"surface","points":[[0.3672,0.6312],[0.3857,0.6203],[0.4199,0.6281],[0.4688,0.6281],[0.5469,0.625],[0.5859,0.6266],[0.6348,0.625],[0.6738,0.6375],[0.6797,0.6484],[0.6543,0.6734],[0.625,0.6875],[0.6006,0.7188],[0.5762,0.7141],[0.5371,0.7031],[0.4883,0.6906],[0.4395,0.6719],[0.3906,0.6594],[0.3691,0.65]],"adouci":0.008},
  {"type":"liquide","points":[[0.3672,0.6469],[0.3906,0.6562],[0.4395,0.6687],[0.4883,0.6875],[0.5371,0.7],[0.5762,0.7109],[0.6006,0.7156],[0.625,0.6844],[0.6543,0.6703],[0.6758,0.6531],[0.6738,0.6875],[0.665,0.7406],[0.6484,0.7937],[0.624,0.8469],[0.5859,0.8922],[0.5518,0.9187],[0.5078,0.9219],[0.4844,0.9125],[0.4453,0.8688],[0.4121,0.8234],[0.3887,0.7688],[0.373,0.7125]],"adouci":0.014}
]};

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
  monter: (racine, reglages, ctx) => (reglages.image ? effet.shader(racine, reglages, ctx) : boucle("vin-boucle.mp4", racine, reglages, ctx)),

  shader: (racine, reglages, ctx) => {
    const m = matiere(racine, (px, sc, l, h) => {
      const { sans, decor, matte, haut, axe, rives, elan, finesse, rugueux } = detacherLiquide(px, sc, l, h);
      return { uSans: sans, uDecor: decor, uMat: matte, uHaut: haut, uAxe: axe, uRives: rives, uElan: elan, uFin: finesse, uRug: rugueux };
    });
    const instance = monterPhoto(racine, reglages, ctx, {
      id: "vin-verse",
      fragment: FRAGMENT,
      besoins: effet.zones.requises,
      masques: [[{ types: ["filet"], adouci: 0.004 }, { types: ["liquide", "surface"], adouci: 0.01, ensemble: true }, { types: ["liquide"], adouci: 0.014 }],
        [{ types: ["reflet"], adouci: 0.004, bord: "dehors" }]],
      flot: true,
      fond: { mode: "moyenne", rayon: 0.02, groupes: [["liquide", "surface"], ["filet"]] },
      exemple: () => effet.exemples[0],
      uniformes: (r, sc) => {
        const [x, y] = sc.zones.find((z) => z.type === "filet").axe.at(-1);
        return { uI: r.intensite, uB: r.bulles, uP: [x, 1 - y], ...m.textures(sc) };
      },
    });
    return { ...instance, detruire() { instance.detruire(); m.jeter(); } };
  },
};
