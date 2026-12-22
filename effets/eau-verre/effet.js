/**
 * eau-verre : l'eau d'un verre tremble à peine, ce qu'on voit au travers aussi, et les caustiques dansent sur la table.
 * Le verre et la table gardent les pixels de la photo : seule la lumière des caustiques se déplace, pas le bois.
 */
import { GLSL, monterPhoto, vuePhoto } from "../../labo/photo.js";

/* uM1 : r = volume d'eau, g = surface, b = caustiques. uM2 : r = accroche, 1 près d'un cache (limite nette d'ombre). uFond : la photo sans ses filets clairs. */
const FRAGMENT = `${GLSL}
uniform sampler2D uFond;uniform float uI;uniform float uK;
/* la lumière des caustiques seule : ce qui dépasse du fond, grain du bois exclu */
vec3 filets(vec2 p){vec3 e=max(texture2D(uPhoto,p).rgb-texture2D(uFond,p).rgb,0.);return e*max(0.,1.-.008/(lum(e)+1e-4))*texture2D(uM1,p).b;}
void main(){vec2 uv=gl_FragCoord.xy/uR;vec3 base=texture2D(uPhoto,uv).rgb,m=texture2D(uM1,uv).rgb;float asp=uR.x/uR.y;
 vec3 c=base;vec2 q=uv*vec2(1.,1./asp);
 if(uA>0.&&m.r+m.g>.004){
  /* petite houle : la même agite la surface et ce qu'on voit à travers */
  vec3 a=bruit(vec2(q.x*7.+uT*.30,q.y*3.6-uT*.55)),b=bruit(vec2(q.x*13.-uT*.42,q.y*7.+uT*.70)+9.);
  float fil=sin(uT*1.7+bruit(vec2(uT*.13,3.)).x*2.5);
  vec2 dv=vec2(a.x*5.6+b.x*2.2+fil*1.3,a.x*1.6+b.z*.5)*U;
  vec3 s=bruit(vec2(q.x*16.-uT*1.3,uT*.5)),s2=bruit(vec2(q.x*31.+uT*1.7,uT*.6+5.));
  vec2 ds=vec2(s2.x*2.5,(s.x*3.2+s2.x*1.4)*asp)*U;
  float f=uI*uA;vec2 d=(dv*m.r+ds*m.g)*f*vec2(1.,1.);
  vec2 mm=texture2D(uM1,uv+d).rg;d*=smoothstep(.0,.3,max(mm.r,mm.g));
  c=lire(uv+d);
  c*=1.+(s.y*.075*m.g+a.y*.02*m.r)*f;
  c=mix(base,c,smoothstep(0.,.2,max(m.r,m.g)));}
 if(uA>0.&&m.b>.004){
  /* deux ondes lentes tordent les filets ; leur éclat varie, comme quand l'eau bouge au-dessus */
  vec3 a=bruit(q*11.+vec2(uT*.42,-uT*.28)),b=bruit(q*24.+vec2(-uT*.62,uT*.50)+5.);
  float libre=1.-texture2D(uM2,uv).r; /* les filets restent accrochés à la limite d'ombre : elle ne bave pas */
  vec2 d=vec2(a.x+.5*b.x,(a.z*.45+.5*b.z*.4)*asp)*6.4*U*uK*uA*libre;
  vec3 f0=filets(uv),f1=filets(uv+d),f2=filets(uv+d*1.7+d.yx*vec2(.8,-.5));
  float ecl=1.+.62*libre*uK*uA*bruit(q*9.+vec2(-uT*.6,uT*.5)+20.).x;
  vec3 g=mix(f1,f2,.3*uK*uA/(1.+uK))*ecl;
  c+=(g-f0)*smoothstep(0.,.3,m.b);}
 gl_FragColor=vec4(clamp(c,0.,1.),1.);}
`;

export const scene = {"version":1,"zones":[
  {"type":"liquide","points":[[0.3652,0.3375],[0.4102,0.3391],[0.5078,0.3406],[0.6055,0.3375],[0.6543,0.3312],[0.6504,0.4062],[0.6436,0.5156],[0.6348,0.6562],[0.6279,0.7688],[0.5859,0.7859],[0.5078,0.7906],[0.4297,0.7844],[0.3867,0.7656],[0.3809,0.6562],[0.373,0.5156],[0.3672,0.4062]],"adouci":0.05},
  {"type":"surface","points":[[0.3555,0.3109],[0.3711,0.3047],[0.4102,0.2992],[0.5078,0.2961],[0.6055,0.2992],[0.6445,0.3047],[0.6641,0.3125],[0.6621,0.3219],[0.6055,0.3312],[0.5078,0.3344],[0.4102,0.3297],[0.3711,0.3227]],"adouci":0.004},
  {"type":"caustique","points":[[0.1172,0.875],[0.1504,0.8281],[0.2734,0.8],[0.332,0.8406],[0.373,0.8406],[0.3779,0.8609],[0.3867,0.8812],[0.4062,0.8969],[0.4082,0.9375],[0.3945,0.9656],[0.3516,1.0],[0.1328,1.0]],"adouci":0.026},
  {"type":"cache","points":[[0.0977,0.8766],[0.1465,0.8719],[0.166,0.875],[0.1953,0.8703],[0.293,0.8469],[0.3799,0.825],[0.3799,0.8484],[0.293,0.8703],[0.1953,0.8984],[0.1465,0.9109],[0.0977,0.9219]]}
]};

export const effet = {
  id: "eau-verre",
  version: 1,
  photo: true,
  nom: "Verre d'eau",
  famille: "shader",
  resume: "L'eau d'un verre tremble à peine, et ses reflets de lumière dansent sur la table.",
  role: "Rendre une photo de produit ou d'ambiance plus présente. Le verre et la table ne bougent pas.",
  usages: ["Photo de produit", "Écran de pause", "Illustration d'un article"],
  origine: "sHADEX",
  themes: ["sombre", "clair"],
  cibles: ["[data-fx-photo]", "img"],
  zones: { requises: [["liquide", "caustique"]], facultatives: ["surface", "cache"] },
  parametres: [
    { cle: "anime", nom: "Animer", type: "interrupteur", defaut: true },
    { cle: "intensite", nom: "Tremblement de l'eau", type: "plage", min: 0.3, max: 2, pas: 0.1, defaut: 1 },
    { cle: "caustiques", nom: "Danse des reflets", type: "plage", min: 0, max: 2, pas: 0.1, defaut: 1 },
    { cle: "vitesse", nom: "Vitesse", type: "plage", min: 0.3, max: 2, pas: 0.1, defaut: 1, unite: "×" },
  ],
  cout: { repos: "Aucun calcul : la photo d'origine est affichée.", actif: "30 images par seconde au plus, seulement quand l'image est visible.", gpu: "Un shader sur 900 px de large au plus. Faible pendant l'animation, nul ensuite." },
  mouvementReduit: "La photo reste fixe.",
  swift: { piste: "Metal : .layerEffect qui décale la lecture du calque dans le volume d'eau et sépare la lumière des caustiques du bois (photo moins son ouverture morphologique, calculée une fois avec Core Image).", fichier: "swiftui.swift" },
  icone: '<path d="M6 3h12l-1.5 14.5h-9z"/><path d="M6.7 9c1.8-1 3.5-1 5.3 0s3.5 1 5.3 0"/><path d="M3 21c2-1.2 4-1.2 6 0s4 1.2 6 0 4-1.2 6 0"/>',
  textes: {
    en: { nom: "Glass of water", resume: "The water in a glass barely trembles, and its light patterns dance on the table.", role: "Make a product or mood photo feel more present. The glass and the table do not move.", usages: ["Product photo", "Break screen", "Article illustration"], cout: { repos: "No computation: the original photo is shown.", actif: "30 frames per second at most, only while the image is visible.", gpu: "One shader, 900 px wide at most. Low while animating, none afterwards." }, mouvementReduit: "The photo stays still.", parametres: { anime: "Animate", intensite: "Water tremble", caustiques: "Dancing light", vitesse: "Speed" } },
    es: { nom: "Vaso de agua", resume: "El agua de un vaso tiembla apenas y sus reflejos de luz bailan sobre la mesa.", role: "Dar más presencia a una foto de producto o de ambiente. El vaso y la mesa no se mueven.", usages: ["Foto de producto", "Pantalla de pausa", "Ilustración de un artículo"], cout: { repos: "Ningún cálculo: se muestra la foto original.", actif: "30 imágenes por segundo como máximo, solo mientras la imagen es visible.", gpu: "Un shader de 900 px de ancho como máximo. Bajo durante la animación, nulo después." }, mouvementReduit: "La foto queda fija.", parametres: { anime: "Animar", intensite: "Temblor del agua", caustiques: "Baile de los reflejos", vitesse: "Velocidad" } },
    it: { nom: "Bicchiere d'acqua", resume: "L'acqua di un bicchiere trema appena e i suoi riflessi di luce danzano sul tavolo.", role: "Rendere più presente una foto di prodotto o d'ambiente. Il bicchiere e il tavolo non si muovono.", usages: ["Foto di prodotto", "Schermata di pausa", "Illustrazione di un articolo"], cout: { repos: "Nessun calcolo: si vede la foto originale.", actif: "Al massimo 30 immagini al secondo, solo quando l'immagine è visibile.", gpu: "Uno shader largo al massimo 900 px. Basso durante l'animazione, nullo dopo." }, mouvementReduit: "La foto resta ferma.", parametres: { anime: "Animare", intensite: "Tremolio dell'acqua", caustiques: "Danza dei riflessi", vitesse: "Velocità" } },
  },
  vue: { ...vuePhoto("eau-verre", "verre.jpg"), force: { intensite: 1.5, caustiques: 1.4 } },
  exemples: [{ nom: "Verre sur une table", image: "verre.jpg", scene }],

  monter: (racine, reglages, ctx) =>
    monterPhoto(racine, reglages, ctx, {
      id: "eau-verre",
      fragment: FRAGMENT,
      besoins: effet.zones.requises,
      masques: [[{ types: ["liquide"], adouci: 0.015 }, { types: ["surface"], adouci: 0.004 }, { types: ["caustique"], adouci: 0.012 }], [{ types: ["cache"], adouci: 0.028, bord: "dehors" }]],
      fond: { mode: "ouverture", types: ["caustique"], rayon: 0.007 },
      exemple: () => effet.exemples[0],
      uniformes: (r) => ({ uI: r.intensite, uK: r.caustiques }),
    }),
};
