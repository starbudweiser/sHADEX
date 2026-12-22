/**
 * pluie : une pluie fine tombe devant et derrière, et chaque goutte laisse un rond sur le sol mouillé.
 * Les traits prennent la lumière de ce qu'il y a derrière eux ; les reflets du sol tremblent sous les impacts.
 */
import { GLSL, monterPhoto, vuePhoto } from "../../labo/photo.js";

/* uM1 : r = endroits où l'on voit tomber la pluie, g = sols mouillés. uFond : la photo très floue, pour la lumière alentour */
const FRAGMENT = `${GLSL}
uniform sampler2D uFond;uniform float uI;uniform float uQ;uniform float uV;uniform float uH;
/* un rideau de pluie : n colonnes, vitesse v, traits de longueur L et d'épaisseur e. x = trait */
float rideau(vec2 q,float n,float v,float L,float e,float g){q.x+=q.y*uV;
 float X=q.x*n,col=floor(X),h=h21(vec2(col,g)),P=L*2.6,Y=(q.y+uT*v*(.88+.24*h))/P+h*17.,c=floor(Y),k=fract(Y)*P/L;
 if(k>1.||h21(vec2(col+g,c))>uQ)return 0.;
 float x=(fract(X)-.12-.76*h21(vec2(c,col+g*3.)))/n;
 return sin(3.1416*k)*(.5+.5*h21(vec2(c+g,col)))*exp(-x*x/(e*e));}
/* gouttes qui touchent l'eau : xy = pente des anneaux, z = éclaboussure */
vec3 impacts(vec2 w,float c,float fp,float d,float g){vec2 k=w/c,i=floor(k);vec3 o=vec3(0.);
 for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 j=i+vec2(float(x),float(y)),h=h22(j+g);
  float T=.75+.6*h.x,t=uT/T+h.y*7.,n=floor(t),a=fract(t)*T;if(h21(j+g+n*3.7)>uQ)continue;
  vec2 v=(k-j-.5-.38*(2.*h22(j+n*1.7+g)-1.))*c;float r=length(v)+1e-4,f=c*(.05+.62*pow(a,.75)),l=c*(.13+.05*a),z=(f-r)/l;
  float an=1.6*smoothstep(-.6,.1,z)*exp(-max(z,0.)*1.1)*sin(6.2832*z)*exp(-a*3.2)*smoothstep(0.,.05,a)*(1.-smoothstep(.6*T,T,a));
  o.xy+=v/r*an*(1.-smoothstep(.35,.9,fp/l*.5));
  /* couronne : quelques points clairs qui sautent, au centre */
  vec2 s=vec2(v.x*d,v.y*d*d/1.2)*uR.y/(1100.*U*uR.x/1024.);float sa=a*7.;
  if(sa<1.){float hh=(3.+9.*d)*sin(3.1416*sa);o.z+=(1.-sa)*(exp(-dot(s,s)*.35/(.4+d))+.8*exp(-pow(abs(s.x)-1.4-3.*sa*d,2.)*1.2-pow(s.y-hh,2.)*.22));}}
 return o;}
void main(){vec2 uv=gl_FragCoord.xy/uR;vec3 base=texture2D(uPhoto,uv).rgb;vec2 m=texture2D(uM1,uv).rg;
 if(uA<=0.||m.r+m.g<.004){gl_FragColor=vec4(base,1.);return;}
 float asp=uR.x/uR.y;vec2 q=uv*vec2(1.,1./asp);vec3 c=base;
 if(m.g>.004){
  float d=max(uH-uv.y,.012),z=1.2/d,fp=z*z/(1.2*uR.y);vec2 w=vec2((uv.x-.5)*asp/d,z);
  /* anneaux de près, de moyenne distance, puis simple frémissement au loin */
  vec3 a=impacts(w,.26,fp,d,0.)*smoothstep(.10,.22,d)+impacts(w+.37,.19,fp,d,31.)*smoothstep(.16,.3,d)+.8*impacts(w,.62,fp,d,57.)*smoothstep(.05,.10,d)*(1.-smoothstep(.2,.34,d));
  vec3 fr=bruit(vec2(uv.x*150.,uv.y*330.)+vec2(uT*2.1,-uT*5.)),fs=bruit(vec2(uv.x*90.,uv.y*210.)-vec2(uT*2.7,uT*3.3));
  vec2 s=a.xy*1.25+(fr.yz*.10+fs.yz*.10)*(.5+uQ)*(1.-.45*smoothstep(.1,.35,d));
  float f=uI*uA*m.g;
  vec2 dep=vec2(s.x,s.y*asp)*mix(1.6,5.2,smoothstep(.02,.4,d))*U*f;
  dep*=smoothstep(.02,.35,texture2D(uM1,uv+dep).g);
  c=lire(uv+dep);vec3 ci=texture2D(uFond,uv).rgb;
  float li=a.y+.4*a.x;
  c*=1.+clamp(li,-1.,1.)*.30*f;
  c+=(1.-c)*(ci*.9+.16)*smoothstep(.12,.7,li)*.55*f;
  c+=(1.-c)*(ci*.8+.30)*min(a.z,1.)*.75*f;
  /* au loin : des impacts trop petits pour avoir une forme */
  float gr=mix(2.,3.,smoothstep(.05,.2,d))*uR.x/900.;vec2 pt=floor(gl_FragCoord.xy/vec2(gr,gr*.8));
  float et=step(1.-.030*uQ,h21(pt+floor(uT*11.)*7.3))*(1.-smoothstep(.14,.30,d));
  c+=(1.-c)*(ci*.9+.18)*et*.42*f;
  c=mix(base,c,smoothstep(0.,.25,m.g));}
 if(m.r>.004){
  /* le vent pousse la pluie par nappes */
  float na=.72+.4*bruit(vec2(q.x*2.2-uT*.55,q.y*.8+uT*.5)).x;
  float p=.55*rideau(q,150.,1.05,.032,.75*U,3.)+.55*rideau(q+.31,96.,1.35,.050,.9*U,11.)+.60*rideau(q+.57,52.,1.75,.085,1.15*U,19.)+.42*rideau(q+.13,20.,2.4,.15,2.1*U,29.);
  vec3 ci=texture2D(uFond,uv).rgb;
  /* chaque goutte renvoie la lumière alentour : claire devant un mur sombre, à peine visible devant le ciel */
  vec3 lu=ci*1.3+vec3(.25,.27,.295);
  float al=min(1.,p*na*uI)*uA*m.r;
  c+=(lu-c)*al*(1.-.68*smoothstep(.28,.62,lum(ci)));
  /* voile d'air humide */
  c=mix(c,ci*.8+vec3(.09,.10,.115),.10*na*uI*uQ*uA*m.r);}
 gl_FragColor=vec4(clamp(c,0.,1.),1.);}
`;

export const scene = {"version":1,"zones":[
  {"type":"pluie","points":[[0,0],[1,0],[1,1],[0,1]]},
  {"type":"sol","points":[[0.5029,0.4547],[0.5186,0.4547],[0.5859,0.5047],[0.6348,0.5484],[0.6836,0.5891],[0.7812,0.6719],[0.8789,0.7625],[0.9766,0.8484],[1,0.8719],[1,1],[0,1],[0,0.8891],[0.0977,0.8031],[0.1953,0.7141],[0.293,0.625],[0.3906,0.5422],[0.4395,0.4969],[0.4785,0.4656]],"horizon":0.4437},
  {"type":"sol","points":[[0,0.7063],[0.0684,0.6781],[0.1758,0.6219],[0.2637,0.575],[0.3223,0.5437],[0.3955,0.5062],[0.415,0.5031],[0.3809,0.525],[0.293,0.5813],[0.1953,0.6609],[0.0977,0.7438],[0,0.8281]],"horizon":0.4437,"intensite":0.8},
  {"type":"sol","points":[[0.6055,0.5031],[0.6836,0.5469],[0.7617,0.5891],[0.8398,0.625],[0.9277,0.675],[1,0.7109],[1,0.8219],[0.9277,0.7625],[0.8301,0.6828],[0.7324,0.6047],[0.6445,0.5328]],"horizon":0.4437,"intensite":0.8}
]};

export const effet = {
  id: "pluie",
  version: 1,
  photo: true,
  nom: "Pluie fine",
  famille: "shader",
  resume: "Une pluie fine tombe sur plusieurs profondeurs et dessine des ronds sur le sol mouillé.",
  role: "Poser une ambiance de ville ou de voyage. Les façades et le mobilier restent en place.",
  usages: ["Image d'accueil", "Fond d'un écran calme", "Bannière de voyage"],
  origine: "sHADEX",
  themes: ["sombre", "clair"],
  cibles: ["[data-fx-photo]", "img"],
  zones: { requises: [["sol", "pluie"]], facultatives: ["cache"] },
  parametres: [
    { cle: "anime", nom: "Animer", type: "interrupteur", defaut: true },
    { cle: "intensite", nom: "Présence de la pluie", type: "plage", min: 0.3, max: 2, pas: 0.1, defaut: 1 },
    { cle: "densite", nom: "Quantité de gouttes", type: "plage", min: 0.1, max: 1, pas: 0.05, defaut: 0.55 },
    { cle: "vent", nom: "Vent", type: "plage", min: -1, max: 1, pas: 0.1, defaut: 0.3 },
    { cle: "vitesse", nom: "Vitesse", type: "plage", min: 0.5, max: 1.5, pas: 0.1, defaut: 1, unite: "×" },
  ],
  cout: {"repos": "Aucun calcul : la photo d'origine est affichée.", "actif": "30 images par seconde au plus, seulement quand l'image est visible.", "gpu": "Un shader sur 900 px de large au plus. Moyen pendant l'animation, nul ensuite."},
  mouvementReduit: "La photo reste fixe.",
  swift: { piste: "Metal : .layerEffect(ShaderLibrary.pluie(.image(masque), .image(photoFloue), .float(temps)), maxSampleOffset: CGSize(width: 8, height: 8)) sous TimelineView(.animation(minimumInterval: 1/30)), en pause hors écran.", fichier: "swiftui.swift" },
  icone: '<path d="M8 3l-1.5 5M13 3l-1.5 5M18 3l-1.5 5M10 10l-1.2 4M15.5 10l-1.2 4"/><ellipse cx="12" cy="19" rx="7.5" ry="2.3"/><path d="M10 19h4"/>',
  textes: {
    en: {"nom": "Light rain", "resume": "A light rain falls at several depths and draws rings on the wet ground.", "role": "Set a city or travel mood. Buildings and street furniture stay in place.", "usages": ["Welcome image", "Backdrop for a calm screen", "Travel banner"], "cout": {"repos": "No computation: the original photo is shown.", "actif": "30 frames per second at most, only while the image is visible.", "gpu": "One shader, 900 px wide at most. Moderate while animating, none afterwards."}, "mouvementReduit": "The photo stays still.", "parametres": {"anime": "Animate", "intensite": "Rain visibility", "densite": "Number of drops", "vent": "Wind", "vitesse": "Speed"}},
    es: {"nom": "Lluvia fina", "resume": "Una lluvia fina cae a varias profundidades y dibuja círculos en el suelo mojado.", "role": "Crear un ambiente de ciudad o de viaje. Las fachadas y el mobiliario quedan en su sitio.", "usages": ["Imagen de bienvenida", "Fondo de una pantalla tranquila", "Cabecera de viaje"], "cout": {"repos": "Ningún cálculo: se muestra la foto original.", "actif": "30 imágenes por segundo como máximo, solo mientras la imagen es visible.", "gpu": "Un shader de 900 px de ancho como máximo. Medio durante la animación, nulo después."}, "mouvementReduit": "La foto queda fija.", "parametres": {"anime": "Animar", "intensite": "Presencia de la lluvia", "densite": "Cantidad de gotas", "vent": "Viento", "vitesse": "Velocidad"}},
    it: {"nom": "Pioggia sottile", "resume": "Una pioggia sottile cade a varie profondità e disegna cerchi sul suolo bagnato.", "role": "Creare un'atmosfera di città o di viaggio. Le facciate e gli arredi restano al loro posto.", "usages": ["Immagine di apertura", "Sfondo di una schermata tranquilla", "Intestazione di viaggio"], "cout": {"repos": "Nessun calcolo: si vede la foto originale.", "actif": "Al massimo 30 immagini al secondo, solo quando l'immagine è visibile.", "gpu": "Uno shader largo al massimo 900 px. Medio durante l'animazione, nullo dopo."}, "mouvementReduit": "La foto resta ferma.", "parametres": {"anime": "Animare", "intensite": "Presenza della pioggia", "densite": "Quantità di gocce", "vent": "Vento", "vitesse": "Velocità"}},
  },
  vue: { ...vuePhoto("pluie", "rue-pluie.jpg"), force: { intensite: 1.3 } },
  exemples: [{ nom: "Rue mouillée au crépuscule", image: "rue-pluie.jpg", scene }],

  monter: (racine, reglages, ctx) =>
    monterPhoto(racine, reglages, ctx, {
      id: "pluie",
      fragment: FRAGMENT,
      besoins: effet.zones.requises,
      masques: [[{ types: ["pluie"], adouci: 0.006, bord: "centre" }, { types: ["sol"], adouci: 0.004 }]],
      fond: { mode: "moyenne", groupes: [["pluie", "sol"]], rayon: 0.03 },
      exemple: () => effet.exemples[0],
      uniformes: (r, sc) => {
        const sols = sc.zones.filter((z) => z.type === "sol");
        const haut = sols.length ? Math.min(...sols.flatMap((z) => z.points.map((p) => p[1]))) : 0.5;
        return { uI: r.intensite, uQ: r.densite ?? 0.55, uV: (r.vent ?? 0) * 0.28, uH: 1 - (sols.find((z) => z.horizon !== undefined)?.horizon ?? haut - 0.03) };
      },
    }),
};
