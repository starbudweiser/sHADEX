/**
 * eau-lac : l'eau calme d'une photo se met à vivre. Rides en perspective, reflet qui ondule, éclats discrets.
 * Tout ce qui n'est pas dans une zone « eau » de la scène garde exactement les pixels de la photo.
 */
import { GLSL, monterPhoto, vuePhoto } from "../../labo/photo.js";

/* uM1 : r = eau (nulle au bord), g = éloignement de la berge */
const FRAGMENT = `${GLSL}
uniform float uI;uniform float uE;uniform float uH;
/* pente de la surface au point w du plan d'eau ; fp = taille d'un pixel sur ce plan. Les vagues plus fines qu'un pixel
   s'effacent (au loin, il ne reste que les longues) : pas de grouillement près de la berge. */
vec2 pente(vec2 w,float fp){vec2 s=vec2(0.);float l=.14;
 for(int k=0;k<8;k++){float fk=float(k);
  float vis=smoothstep(2.5,6.,l/fp)*pow(min(1.,1.3/l),.45)*(.55+.45*smoothstep(.1,.5,l));
  if(vis>.01){float a=.5*sin(fk*2.4);mat2 m=mat2(cos(a),sin(a),-sin(a),cos(a));
   vec2 q=m*w*vec2(.5,1.)/l+vec2(fk*17.3,fk*-9.1);float c=.36*uT/sqrt(l);
   vec3 b=bruit(q+vec2(.35*sin(fk*5.),mod(fk,2.)<.5?1.:-.8)*c);s+=vis*(b.yz*m);}
  l*=1.9;}
 return s;}
void main(){vec2 uv=gl_FragCoord.xy/uR;vec3 base=texture2D(uPhoto,uv).rgb;vec2 m=texture2D(uM1,uv).rg;
 if(m.r<.004||uA<=0.){gl_FragColor=vec4(base,1.);return;}
 float asp=uR.x/uR.y,d=max(uH-uv.y,.02);
 float z=1.2/d;vec2 w=vec2((uv.x-.5)*asp/d,z);
 vec2 s=pente(w,z*z/(1.2*uR.y));
 /* zones de calme et de risée, très larges et lentes */
 float risee=.72+.38*bruit(vec2(w.x*.22+uT*.035,w.y*.12-uT*.05)).x;
 s*=risee;
 float force=uI*uA*m.r*mix(.3,1.,m.g);
 vec2 dep=vec2(s.x*.45,s.y*asp)*1.25*U*force;
 /* le reflet ne va jamais chercher la berge */
 dep*=smoothstep(.02,.35,texture2D(uM1,uv+dep).r);
 vec3 c=lire(uv+dep);
 c*=1.+clamp(s.y,-3.,3.)*.016*force;
 float ecl=smoothstep(2.3,4.6,s.y+.5*s.x)*smoothstep(.22,.62,lum(c));
 c+=(1.-c)*c*ecl*uE*.55*uA*m.r*m.g;
 gl_FragColor=vec4(mix(base,c,smoothstep(0.,.25,m.r)),1.);}
`;

export const scene = {"version":1,"zones":[
  {"type":"eau","points":[[0.0,0.7406],[0.0195,0.7328],[0.0391,0.7266],[0.0586,0.7242],[0.0781,0.7234],[0.0947,0.7227],[0.1074,0.7211],[0.1348,0.7203],[0.1465,0.7156],[0.1611,0.7117],[0.1738,0.7102],[0.1875,0.7086],[0.1914,0.6953],[0.2051,0.6914],[0.2168,0.6875],[0.2295,0.6844],[0.2559,0.6844],[0.293,0.682],[0.3369,0.6789],[0.3906,0.6797],[0.3955,0.6836],[0.4199,0.6852],[0.4346,0.6883],[0.4492,0.6852],[0.4883,0.6852],[0.5078,0.6859],[0.5469,0.6836],[0.5859,0.6852],[0.6006,0.6875],[0.625,0.6883],[0.6738,0.6891],[0.7031,0.6906],[0.7344,0.6922],[0.7393,0.6953],[0.7764,0.6969],[0.7891,0.6984],[0.8105,0.6984],[0.8252,0.7023],[0.8398,0.7047],[0.8643,0.7063],[0.8887,0.707],[0.8965,0.7109],[0.9082,0.7125],[0.9131,0.7195],[0.9375,0.7211],[0.9492,0.7266],[0.9619,0.732],[0.9766,0.7391],[1.0,0.7453],[1.0,1.0],[0.0,1.0]],"horizon":0.64}
]};

export const effet = {
  id: "eau-lac",
  version: 1,
  photo: true,
  nom: "Lac vivant",
  famille: "shader",
  resume: "L'eau d'une photo ondule lentement, avec des rides plus fines au loin et quelques éclats de lumière.",
  role: "Donner un peu de vie à une grande image d'accueil. La berge et le décor restent parfaitement fixes.",
  usages: ["Image d'accueil", "Bannière de projet", "Écran de veille ou d'attente"],
  origine: "sHADEX",
  themes: ["sombre", "clair"],
  cibles: ["[data-fx-photo]", "img"],
  zones: { requises: [["eau"]], facultatives: ["cache"] },
  parametres: [
    { cle: "anime", nom: "Animer", type: "interrupteur", defaut: true },
    { cle: "intensite", nom: "Force des rides", type: "plage", min: 0.3, max: 2, pas: 0.1, defaut: 1 },
    { cle: "vitesse", nom: "Vitesse", type: "plage", min: 0.3, max: 2, pas: 0.1, defaut: 1, unite: "×" },
    { cle: "eclats", nom: "Éclats de lumière", type: "plage", min: 0, max: 1, pas: 0.05, defaut: 0.5 },
  ],
  cout: { repos: "Aucun calcul : la photo d'origine est affichée.", actif: "30 images par seconde au plus, seulement quand l'image est visible.", gpu: "Un shader sur 900 px de large au plus. Moyen pendant l'animation, nul ensuite." },
  mouvementReduit: "La photo reste fixe.",
  swift: { piste: "Metal : .layerEffect(ShaderLibrary.eau(.image(masque), .float(temps))) sous TimelineView(.animation(minimumInterval: 1/30)), en pause hors écran. Le masque se dessine une fois avec Canvas depuis la scène.", fichier: "swiftui.swift" },
  icone: '<path d="M3 11l5-6 4 5 3-3 6 4"/><path d="M3 15c1.5-1.2 3-1.2 4.5 0s3 1.2 4.5 0 3-1.2 4.5 0 3 1.2 4.5 0"/><path d="M6 19.5c1.3-1 2.7-1 4 0s2.7 1 4 0 2.7-1 4 0"/>',
  textes: {
    en: { nom: "Living lake", resume: "Water in a photo ripples slowly, with finer waves in the distance and a few glints of light.", role: "Bring a large welcome image to life. The shore and the scenery stay perfectly still.", usages: ["Welcome image", "Project banner", "Idle or waiting screen"], cout: { repos: "No computation: the original photo is shown.", actif: "30 frames per second at most, only while the image is visible.", gpu: "One shader, 900 px wide at most. Moderate while animating, none afterwards." }, mouvementReduit: "The photo stays still.", parametres: { anime: "Animate", intensite: "Ripple strength", vitesse: "Speed", eclats: "Glints" } },
    es: { nom: "Lago vivo", resume: "El agua de una foto ondula despacio, con ondas más finas a lo lejos y algunos destellos.", role: "Dar vida a una gran imagen de bienvenida. La orilla y el paisaje quedan totalmente quietos.", usages: ["Imagen de bienvenida", "Cabecera de proyecto", "Pantalla de reposo o de espera"], cout: { repos: "Ningún cálculo: se muestra la foto original.", actif: "30 imágenes por segundo como máximo, solo mientras la imagen es visible.", gpu: "Un shader de 900 px de ancho como máximo. Medio durante la animación, nulo después." }, mouvementReduit: "La foto queda fija.", parametres: { anime: "Animar", intensite: "Fuerza de las ondas", vitesse: "Velocidad", eclats: "Destellos" } },
    it: { nom: "Lago vivo", resume: "L'acqua di una foto si increspa lentamente, con onde più fini in lontananza e qualche riflesso di luce.", role: "Dare vita a una grande immagine di apertura. La riva e il paesaggio restano perfettamente fermi.", usages: ["Immagine di apertura", "Intestazione di progetto", "Schermata di riposo o di attesa"], cout: { repos: "Nessun calcolo: si vede la foto originale.", actif: "Al massimo 30 immagini al secondo, solo quando l'immagine è visibile.", gpu: "Uno shader largo al massimo 900 px. Medio durante l'animazione, nullo dopo." }, mouvementReduit: "La foto resta ferma.", parametres: { anime: "Animare", intensite: "Forza delle increspature", vitesse: "Velocità", eclats: "Riflessi" } },
  },
  vue: { ...vuePhoto("eau-lac", "montagne.jpg"), force: { intensite: 1.3 } },
  exemples: [{ nom: "Lac de montagne", image: "montagne.jpg", scene }],

  monter: (racine, reglages, ctx) =>
    monterPhoto(racine, reglages, ctx, {
      id: "eau-lac",
      fragment: FRAGMENT,
      besoins: effet.zones.requises,
      masques: [[{ types: ["eau"], adouci: 0.003 }, { types: ["eau"], adouci: 0.07 }]],
      exemple: () => effet.exemples[0],
      uniformes: (r, sc) => {
        const eau = sc.zones.filter((z) => z.type === "eau");
        const haut = Math.min(...eau.flatMap((z) => z.points.map((p) => p[1])));
        return { uI: r.intensite, uE: r.eclats, uH: 1 - (eau.find((z) => z.horizon !== undefined)?.horizon ?? haut - 0.03) };
      },
    }),
};
