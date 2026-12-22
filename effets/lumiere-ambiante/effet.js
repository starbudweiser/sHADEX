/**
 * lumiere-ambiante : la lumière d'une photo respire. De jour, des nuages passent, des ombres de feuillage glissent et un peu
 * de poussière flotte ; le soir, les lampes vacillent. Rien ne se déplace, sauf les feuillages déclarés dans la scène.
 */
import { GLSL, monterPhoto, vuePhoto } from "../../labo/photo.js";

/* uM1 : r = fenêtre, g = endroits où tombe la lumière, b = feuillage. uM2 : r = source de flamme, g = halo, b = halo lointain */
const FRAGMENT = `${GLSL}
uniform float uI;uniform float uO;uniform float uD;uniform float uJ;uniform float uF;
/* ombre de feuillage : des feuilles ovales, floues, groupées en rameaux. Le vent les balance ensemble, chacune frémit un peu. */
float rameau(vec2 q,float ech,float flou){vec2 p=q*ech,i=floor(p);float o=1.;
 for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 k=i+vec2(float(x),float(y)),h=h22(k);
  float ph=h.x*6.28,a=ph+.28*sin(uT*(1.1+.7*h.y)+ph);vec2 e=p-k-.5-.42*(h*2.-1.)-.09*vec2(sin(uT*1.3+ph),cos(uT*.9+ph));
  e=mat2(cos(a),sin(a),-sin(a),cos(a))*e/vec2(.62,.27+.12*h.y);
  o*=1.-(.55+.35*h.y)*(1.-smoothstep(1.-flou,1.+flou,length(e)));}
 return 1.-o;}
float feuilles(vec2 q){float v=.65+.35*sin(uT*.31);
 vec2 s=vec2(sin(uT*.85)+.45*sin(uT*1.6+1.),.5*sin(uT*1.1+2.))*.013*v;q=mat2(.86,.51,-.51,.86)*q;
 float touffe=smoothstep(-.35,.45,bruit(q*3.3+s*2.+vec2(uT*.02,8.)).x);
 return touffe*(.62*rameau(q+s,12.,.75)+.5*rameau(q+s*1.7+3.7,19.,.6));}
float poussiere(vec2 q,float ech,float z){q=q*ech+vec2(uT*.035+.25*sin(uT*.11+z),uT*.028)*z;vec2 i=floor(q),h=h22(i+z*13.);
 if(h.x>.22)return 0.;vec2 c=.5+.3*vec2(sin(uT*.23+h.y*40.),cos(uT*.19+h.x*60.));
 float r=(.7+.7*h.y)*U*ech;float d=length(q-i-c)/r;
 return exp(-d*d)*(.35+.65*smoothstep(-.2,1.,sin(uT*.5*(.6+h.y)+h.x*50.)));}
void main(){vec2 uv=gl_FragCoord.xy/uR;vec3 base=texture2D(uPhoto,uv).rgb;
 if(uA<=0.){gl_FragColor=vec4(base,1.);return;}
 float asp=uR.x/uR.y;vec2 q=uv*vec2(1.,1./asp);vec3 m=texture2D(uM1,uv).rgb,l=texture2D(uM2,uv).rgb;vec3 c=base;
 if(m.b>.004){vec3 a=bruit(q*22.+vec2(uT*.8,uT*.45)),b=bruit(q*55.+vec2(-uT*1.1,uT*1.2));float vent=.65+.35*sin(uT*.42+q.x*5.);
  vec2 d=vec2(a.x*4.2+b.x*1.8,(a.y*.6+b.x*1.2)*asp)*vent*U*uI*uA*m.b;d*=smoothstep(0.,.3,texture2D(uM1,uv+d).b);c=mix(base,lire(uv+d),smoothstep(0.,.25,m.b));}
 vec3 lin=c*c*(.3+.7*c); /* proche de la lumière linéaire */
 vec3 g=vec3(1.);
 /* nuages : une seule respiration pour toute la pièce, un peu en retard loin de la fenêtre */
 float t=uT-uv.x*.9;float nu=bruit(vec2(t*.34,2.)).x+.45*bruit(vec2(t*.8,6.)).x;
 float jour=uI*uA*uJ;
 g*=1.+nu*jour*(.36+.10*m.r)*mix(vec3(1.05,1.,.9),vec3(1.),m.r*.5);
 g*=1.-(feuilles(q)-.22)*m.g*.62*uO*uA*uJ*(1.+.7*nu);
 /* lampes : filament ou flamme, irrégulier mais sans à-coup */
 float fl=.55*bruit(vec2(uT*1.7,11.)).x+.3*bruit(vec2(uT*4.1,17.)).x+.35*bruit(vec2(uT*.5,23.)).x;
 float f=uF*uI*uA*fl;
 g*=1.+f*(vec3(.18)*l.r+vec3(.30,.25,.17)*l.g+vec3(.15,.12,.07)*l.b+vec3(.035,.028,.018));
 lin*=max(g,0.);
 /* retour en gamma par la dérivée : aucun écart de teinte quand g vaut 1 */
 vec3 o=c;for(int i=0;i<3;i++){o=max(o,1e-3);o-=(o*o*(.3+.7*o)-lin)/(o*(.6+2.1*o));}
 o=mix(c,o,step(1.5e-3,c));
 /* hautes lumières : elles saturent en douceur */
 o=mix(o,c+(o-c)*(1.-c),smoothstep(.75,1.,c));
 float p=poussiere(q,26.,1.)+.7*poussiere(q+2.7,38.,1.6)+.5*poussiere(q+5.1,17.,.7);
 o+=(1.-o)*vec3(1.,.95,.85)*p*.19*smoothstep(-.15,.7,bruit(q*2.6+vec2(uT*.02,4.)).x)*uD*uA*uJ*m.g*(1.-smoothstep(.35,.8,lum(base)))*(1.+nu);
 o+=(h21(gl_FragCoord.xy)-.5)/255.; /* évite les paliers dans les dégradés */
 gl_FragColor=vec4(clamp(o,0.,1.),1.);}
`;

export const scene = {"version":1,"zones":[
  {"type":"fenetre","points":[[0.1074,0.0],[0.3574,0.0],[0.3574,0.4969],[0.1074,0.4969]],"adouci":0.03},
  {"type":"lumiere","points":[[0.3906,0.0938],[0.5469,0.0312],[0.8008,0.0938],[1.0,0.3438],[1.0,1.0],[0.2539,1.0],[0.2002,0.7812],[0.293,0.625],[0.3906,0.5312]],"adouci":0.12},
  {"type":"feuillage","points":[[0.1094,0.0],[0.1465,0.0],[0.1465,0.0938],[0.1094,0.0891]]},
  {"type":"feuillage","points":[[0.1104,0.1031],[0.1465,0.1062],[0.1475,0.2922],[0.1104,0.2906]]},
  {"type":"feuillage","points":[[0.1865,0.0],[0.2705,0.0],[0.2705,0.1078],[0.1865,0.1]]},
  {"type":"feuillage","points":[[0.1875,0.1109],[0.2705,0.1172],[0.2715,0.2938],[0.1875,0.2922]]},
  {"type":"feuillage","points":[[0.1875,0.3047],[0.2705,0.3063],[0.2715,0.3937],[0.1875,0.4062]]},
  {"type":"feuillage","points":[[0.2783,0.0],[0.3418,0.0],[0.3418,0.1156],[0.2783,0.1109]]},
  {"type":"feuillage","points":[[0.2783,0.1203],[0.3418,0.125],[0.3418,0.2969],[0.2783,0.2953]]},
  {"type":"feuillage","points":[[0.2783,0.3078],[0.3418,0.3094],[0.3418,0.3594],[0.3027,0.3641],[0.2822,0.3812],[0.2783,0.3844]]}
]};
const soir = {"version":1,"zones":[
  {"type":"flamme","points":[[0.5254,0.0437],[0.5198,0.0713],[0.5051,0.0883],[0.487,0.0883],[0.4724,0.0713],[0.4668,0.0438],[0.4724,0.0162],[0.487,0.0],[0.5051,0.0],[0.5198,0.0162]]},
  {"type":"flamme","points":[[0.7285,0.0312],[0.7233,0.057],[0.7096,0.0729],[0.6927,0.0729],[0.6791,0.057],[0.6738,0.0313],[0.6791,0.0055],[0.6927,0.0],[0.7096,0.0],[0.7233,0.0055]],"intensite":0.7},
  {"type":"fenetre","points":[[0.7959,0.0],[1.0,0.0],[1.0,0.4688],[0.8691,0.4688],[0.8105,0.2969]],"adouci":0.05,"intensite":0.6}
]};

export const effet = {
  id: "lumiere-ambiante",
  version: 1,
  photo: true,
  nom: "Lumière ambiante",
  famille: "lumière",
  resume: "La lumière d'une photo respire : nuages qui passent, ombres de feuillage, poussière, ou lampes qui vacillent.",
  role: "Installer une atmosphère sans attirer l'œil. Les meubles et les objets restent en place.",
  usages: ["Image d'accueil", "Fond d'un écran calme", "Photo d'intérieur ou de lieu"],
  origine: "sHADEX",
  themes: ["sombre", "clair"],
  cibles: ["[data-fx-photo]", "img"],
  zones: { requises: [["fenetre", "lumiere", "flamme"]], facultatives: ["feuillage", "cache"] },
  parametres: [
    { cle: "anime", nom: "Animer", type: "interrupteur", defaut: true },
    { cle: "intensite", nom: "Variation de la lumière", type: "plage", min: 0.3, max: 2, pas: 0.1, defaut: 1 },
    { cle: "vitesse", nom: "Vitesse", type: "plage", min: 0.3, max: 2, pas: 0.1, defaut: 1, unite: "×" },
    { cle: "ombres", nom: "Ombres et poussière", type: "plage", min: 0, max: 2, pas: 0.1, defaut: 1 },
    { cle: "soir", nom: "Exemple du soir (lampes)", type: "interrupteur", defaut: false },
  ],
  cout: { repos: "Aucun calcul : la photo d'origine est affichée.", actif: "30 images par seconde au plus, seulement quand l'image est visible.", gpu: "Un shader sur 900 px de large au plus. Faible pendant l'animation, nul ensuite." },
  mouvementReduit: "La photo reste fixe.",
  swift: { piste: "Metal : .colorEffect pour l'exposition, les ombres et les halos, sous TimelineView(.animation(minimumInterval: 1/30)) en pause hors écran. .layerEffect seulement si la scène contient du feuillage.", fichier: "swiftui.swift" },
  icone: '<rect x="3" y="3" width="9" height="12" rx="1"/><path d="M7.5 3v12M3 9h9"/><path d="M15 8l6 3M15 12.5l5 4.5M12 18l3 3"/>',
  textes: {
    en: { nom: "Ambient light", resume: "The light in a photo breathes: passing clouds, leaf shadows, dust, or flickering lamps.", role: "Set a mood without drawing the eye. Furniture and objects stay in place.", usages: ["Welcome image", "Backdrop for a calm screen", "Interior or venue photo"], cout: { repos: "No computation: the original photo is shown.", actif: "30 frames per second at most, only while the image is visible.", gpu: "One shader, 900 px wide at most. Low while animating, none afterwards." }, mouvementReduit: "The photo stays still.", parametres: { anime: "Animate", intensite: "Light variation", vitesse: "Speed", ombres: "Shadows and dust", soir: "Evening example (lamps)" } },
    es: { nom: "Luz ambiental", resume: "La luz de una foto respira: nubes que pasan, sombras de hojas, polvo o lámparas que titilan.", role: "Crear una atmósfera sin llamar la atención. Los muebles y los objetos quedan en su sitio.", usages: ["Imagen de bienvenida", "Fondo de una pantalla tranquila", "Foto de interior o de un lugar"], cout: { repos: "Ningún cálculo: se muestra la foto original.", actif: "30 imágenes por segundo como máximo, solo mientras la imagen es visible.", gpu: "Un shader de 900 px de ancho como máximo. Bajo durante la animación, nulo después." }, mouvementReduit: "La foto queda fija.", parametres: { anime: "Animar", intensite: "Variación de la luz", vitesse: "Velocidad", ombres: "Sombras y polvo", soir: "Ejemplo de noche (lámparas)" } },
    it: { nom: "Luce ambientale", resume: "La luce di una foto respira: nuvole che passano, ombre di foglie, polvere o lampade che tremolano.", role: "Creare un'atmosfera senza attirare lo sguardo. I mobili e gli oggetti restano al loro posto.", usages: ["Immagine di apertura", "Sfondo di una schermata tranquilla", "Foto di interni o di un locale"], cout: { repos: "Nessun calcolo: si vede la foto originale.", actif: "Al massimo 30 immagini al secondo, solo quando l'immagine è visibile.", gpu: "Uno shader largo al massimo 900 px. Basso durante l'animazione, nullo dopo." }, mouvementReduit: "La foto resta ferma.", parametres: { anime: "Animare", intensite: "Variazione della luce", vitesse: "Velocità", ombres: "Ombre e polvere", soir: "Esempio serale (lampade)" } },
  },
  vue: { ...vuePhoto("lumiere-ambiante", "interieur.jpg"), force: { intensite: 1.4 } },
  exemples: [
    { nom: "Salon en plein jour", image: "interieur.jpg", scene },
    { nom: "Bar le soir", image: "vin.jpg", scene: soir },
  ],

  monter: (racine, reglages, ctx) =>
    monterPhoto(racine, reglages, ctx, {
      id: "lumiere-ambiante",
      fragment: FRAGMENT,
      besoins: effet.zones.requises,
      masques: [
        [{ types: ["fenetre"], adouci: 0.03, bord: "centre" }, { types: ["lumiere"], adouci: 0.12, bord: "centre" }, { types: ["feuillage"], adouci: 0.004 }],
        [{ types: ["flamme"], adouci: 0.012, bord: "centre" }, { types: ["flamme"], adouci: 0.05, bord: "dehors" }, { types: ["flamme"], adouci: 0.16, bord: "dehors" }],
      ],
      choix: ["soir"],
      exemple: (r) => effet.exemples[r.soir ? 1 : 0],
      uniformes: (r, sc) => {
        const a = (t) => (sc.zones.some((z) => z.type === t) ? 1 : 0);
        return { uI: r.intensite, uO: r.ombres, uD: r.ombres, uJ: Math.max(a("lumiere"), a("fenetre") * (a("flamme") ? 0.25 : 1)), uF: a("flamme") };
      },
    }),
};
