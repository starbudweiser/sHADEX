/**
 * vapeur : des volutes montent d'une tasse ou d'un plat chaud, se tordent et se dissipent.
 * La photo n'est jamais déformée : la vapeur est posée devant, sauf derrière les zones « cache ».
 */
import { GLSL, monterPhoto, vuePhoto } from "../../labo/photo.js";

/* uM1 : r = surface chaude, g = objets devant la vapeur */
const FRAGMENT = `${GLSL}
uniform float uI;uniform float uD;uniform float uL;
/* une source chaude : centre (xy), demi-largeur, hauteur du panache ; en fraction de la largeur de l'image */
uniform vec4 uS0;uniform vec4 uS1;uniform vec4 uS2;uniform vec4 uS3;
float panache(vec2 q,vec4 s,float g){if(s.w<=0.)return 0.;
 vec2 p=(q-s.xy)/s.w;float y=p.y,l=s.z/s.w;
 if(y<-.3||y>1.2||abs(p.x)>l+.7)return 0.;
 float t=uT,z=max(y,0.);
 /* la colonne serpente, de plus en plus en montant */
 p.x-=z*z*(.20*sin(t*.37+g)+.12*sin(t*.61+g*2.))+uD*z*z*.5+.17*z*bruit(vec2(y*2.1-t*.55,g)).x;
 /* elle se resserre au-dessus de la source puis s'élargit */
 float w=l*mix(.95,.50,smoothstep(0.,.32,y))+.17*z,u=p.x/w;
 /* le tissu de vapeur : un bruit étiré vers le haut, replié deux fois sur lui-même */
 vec2 k=vec2(p.x*4.6,y*2.5-t*.62)+g;
 vec2 a=vec2(bruit(k*1.1).x,bruit(k*1.1+vec2(5.2,1.3)).x);
 vec2 k2=k+(.35+.9*z)*a;
 vec2 b=vec2(bruit(k2*2.1+vec2(1.7,-t*.33)).x,bruit(k2*2.1+vec2(8.3,-t*.27)).x);
 float n=bruit(k2*1.25+.62*b).x,n2=bruit(k2*2.6+.8*b+4.).x;
 float voile=smoothstep(-.45,.75,bruit(k2*.75+.35*b+9.).x);
 float fil=pow(1.-abs(n),3.6)*.62+pow(1.-abs(n2),5.)*.26;
 float d=voile*(.30+fil);
 return 1.15*d*exp(-u*u*1.9)*smoothstep(-.10,.10,y)*pow(max(0.,1.-smoothstep(.05,1.12,y)),1.25);}
void main(){vec2 uv=gl_FragCoord.xy/uR;vec3 base=texture2D(uPhoto,uv).rgb;
 float asp=uR.x/uR.y;vec2 q=uv*vec2(1.,1./asp);vec2 m=texture2D(uM1,uv).rg;
 float d=panache(q,uS0,0.)+panache(q,uS1,17.)+panache(q,uS2,31.)+panache(q,uS3,47.);
 /* au ras du liquide, un film qui glisse avant de monter */
 if(m.r>.004){vec2 k=q*vec2(16.,42.)+vec2(-uT*.35,uT*.25);d+=m.r*.30*smoothstep(-.3,.9,bruit(k+1.2*bruit(k*.6+uT*.2).yz*.4).x);}
 d*=uI*uA*(1.-m.g);
 if(d<.002){gl_FragColor=vec4(base,1.);return;}
 float a=1.-exp(-d*1.15);
 vec3 c=mix(base,vec3(.90,.92,.95)*uL,a*.80);
 c=max(c,base+(1.-base)*a*.10); /* la vapeur éclaire toujours un peu, même devant un fond clair */
 c+=(h21(gl_FragCoord.xy)-.5)/255.;
 gl_FragColor=vec4(clamp(c,0.,1.),1.);}
`;

const rapport = (racine) => { const i = racine.querySelector("img"); return i?.naturalHeight ? i.naturalWidth / i.naturalHeight : 1.6; };

export const scene = {"version":1,"zones":[
  {"type":"chaud","points":[[0.2881,0.5234],[0.3125,0.4844],[0.3516,0.4562],[0.4102,0.4375],[0.4883,0.4297],[0.5664,0.4328],[0.625,0.4453],[0.6738,0.4688],[0.708,0.5],[0.7197,0.5281],[0.6836,0.55],[0.6055,0.5656],[0.5078,0.575],[0.4102,0.5687],[0.3418,0.55]],"hauteur":0.5}
]};

export const effet = {
  id: "vapeur",
  version: 1,
  photo: true,
  nom: "Vapeur chaude",
  famille: "shader",
  resume: "De fines volutes montent d'une tasse ou d'un plat, se tordent et disparaissent.",
  role: "Rendre une boisson ou un plat appétissant. La photo elle-même ne bouge pas.",
  usages: ["Carte de restaurant", "Fiche produit", "Image d'accueil"],
  origine: "sHADEX",
  themes: ["sombre", "clair"],
  cibles: ["[data-fx-photo]", "img"],
  zones: { requises: [["chaud"]], facultatives: ["cache"] },
  parametres: [
    { cle: "anime", nom: "Animer", type: "interrupteur", defaut: true },
    { cle: "intensite", nom: "Quantité de vapeur", type: "plage", min: 0.3, max: 2, pas: 0.1, defaut: 1 },
    { cle: "vitesse", nom: "Vitesse", type: "plage", min: 0.3, max: 2, pas: 0.1, defaut: 1, unite: "×" },
    { cle: "air", nom: "Courant d'air", type: "plage", min: -1, max: 1, pas: 0.1, defaut: 0.2 },
  ],
  cout: {"repos": "Aucun calcul : la photo d'origine est affichée.", "actif": "30 images par seconde au plus, seulement quand l'image est visible.", "gpu": "Un shader sur 900 px de large au plus. Moyen pendant l'animation, nul ensuite."},
  mouvementReduit: "La photo reste fixe.",
  swift: { piste: "Metal : .colorEffect(ShaderLibrary.vapeur(.float4(source), .float(temps))) sur un calque transparent, sous TimelineView(.animation(minimumInterval: 1/30)), en pause hors écran.", fichier: "swiftui.swift" },
  icone: '<path d="M4 12h12v4a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4z"/><path d="M16 13.5h1.5a2 2 0 0 1 0 4H16"/><path d="M7.5 9c-1.2-1.5 1.2-2.5 0-4.5M12 9c-1.2-1.5 1.2-2.5 0-4.5"/>',
  textes: {
    en: {"nom": "Hot steam", "resume": "Fine wisps rise from a cup or a dish, twist and fade away.", "role": "Make a drink or a dish look inviting. The photo itself does not move.", "usages": ["Restaurant menu", "Product page", "Welcome image"], "cout": {"repos": "No computation: the original photo is shown.", "actif": "30 frames per second at most, only while the image is visible.", "gpu": "One shader, 900 px wide at most. Moderate while animating, none afterwards."}, "mouvementReduit": "The photo stays still.", "parametres": {"anime": "Animate", "intensite": "Amount of steam", "vitesse": "Speed", "air": "Draught"}},
    es: {"nom": "Vapor caliente", "resume": "Finas volutas suben de una taza o de un plato, se retuercen y se desvanecen.", "role": "Hacer apetecible una bebida o un plato. La foto en sí no se mueve.", "usages": ["Carta de restaurante", "Ficha de producto", "Imagen de bienvenida"], "cout": {"repos": "Ningún cálculo: se muestra la foto original.", "actif": "30 imágenes por segundo como máximo, solo mientras la imagen es visible.", "gpu": "Un shader de 900 px de ancho como máximo. Medio durante la animación, nulo después."}, "mouvementReduit": "La foto queda fija.", "parametres": {"anime": "Animar", "intensite": "Cantidad de vapor", "vitesse": "Velocidad", "air": "Corriente de aire"}},
    it: {"nom": "Vapore caldo", "resume": "Sottili volute salgono da una tazza o da un piatto, si attorcigliano e svaniscono.", "role": "Rendere invitante una bevanda o un piatto. La foto in sé non si muove.", "usages": ["Menù di ristorante", "Scheda prodotto", "Immagine di apertura"], "cout": {"repos": "Nessun calcolo: si vede la foto originale.", "actif": "Al massimo 30 immagini al secondo, solo quando l'immagine è visibile.", "gpu": "Uno shader largo al massimo 900 px. Medio durante l'animazione, nullo dopo."}, "mouvementReduit": "La foto resta ferma.", "parametres": {"anime": "Animare", "intensite": "Quantità di vapore", "vitesse": "Velocità", "air": "Corrente d'aria"}},
  },
  vue: { ...vuePhoto("vapeur", "tasse.jpg"), force: { intensite: 1.2 } },
  exemples: [{ nom: "Café chaud", image: "tasse.jpg", scene }],

  monter: (racine, reglages, ctx) =>
    monterPhoto(racine, reglages, ctx, {
      id: "vapeur",
      fragment: FRAGMENT,
      besoins: effet.zones.requises,
      montee: 2.5,
      masques: [[{ types: ["chaud"], adouci: 0.02 }, { types: ["cache"], adouci: 0.004, bord: "centre" }]],
      exemple: () => effet.exemples[0],
      uniformes: (r, sc) => {
        const asp = rapport(racine), u = { uI: r.intensite, uD: r.air ?? 0, uL: 0.92 };
        const chauds = sc.zones.filter((z) => z.type === "chaud").slice(0, 4);
        for (let k = 0; k < 4; k++) {
          const z = chauds[k];
          if (!z) { u[`uS${k}`] = [0, 0, 0, 0]; continue; }
          const x = z.points.map((p) => p[0]), y = z.points.map((p) => p[1]);
          const [x0, x1, y0, y1] = [Math.min(...x), Math.max(...x), Math.min(...y), Math.max(...y)];
          const monte = z.hauteur ?? Math.min(0.7, Math.max(0.2, (x1 - x0) * asp * 1.2));
          u[`uS${k}`] = [(x0 + x1) / 2, (1 - (y0 + y1) / 2) / asp, (x1 - x0) / 2, monte / asp];
        }
        return u;
      },
    }),
};
