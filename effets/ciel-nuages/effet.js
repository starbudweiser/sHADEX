/**
 * ciel-nuages : les nuages d'une photo dérivent lentement, plus vite au-dessus de nos têtes qu'à l'horizon.
 * Les reliefs ne bougent jamais ; seules les ombres des nuages passent dessus, si la scène déclare des zones « plan ».
 */
import { GLSL, monterPhoto, vuePhoto } from "../../labo/photo.js";

/* uM1 : r = ciel, g = reliefs qui reçoivent les ombres. uFond : le ciel prolongé derrière les reliefs */
const FRAGMENT = `${GLSL}
uniform sampler2D uFond;uniform float uI;uniform float uO;uniform float uH;uniform float uS;
/* le ciel au point p : la photo, prolongée derrière les reliefs et en miroir hors du cadre */
vec3 ciel(vec2 p){p=1.-abs(1.-abs(p));float m=smoothstep(.55,.98,texture2D(uM1,p).r);
 vec3 c=lire(p);return m>.99?c:mix(texture2D(uFond,p).rgb,c,m);}
void main(){vec2 uv=gl_FragCoord.xy/uR;vec3 base=texture2D(uPhoto,uv).rgb;vec2 m=texture2D(uM1,uv).rg;
 if(uA<=0.||m.r+m.g<.004){gl_FragColor=vec4(base,1.);return;}
 float asp=uR.x/uR.y;vec2 q=uv*vec2(1.,1./asp);vec3 c=base;
 if(m.r>.004){
  /* perspective : au ras de l'horizon les nuages sont loin, ils avancent à peine */
  float h=clamp((uv.y-uH)/max(.05,1.-uH),0.,1.),v=mix(.16,1.,pow(h,.8));
  vec2 dir=vec2(uS,.10)*v*.085*uI*uA;
  /* deux lectures décalées d'un demi-cycle : chacune glisse, puis s'efface avant de revenir en arrière. Le relais ne se fait
     pas partout au même moment, il suit de petites masses : on voit des nuages qui se forment et se défont. */
  float ph=uT/15.+.55*bruit(q*2.3+4.).x,a=fract(ph),b=fract(ph+.5);
  float w=1.-abs(2.*a-1.);
  /* bourgeonnement : les bords gonflent et se creusent lentement */
  vec2 g=(bruit(q*9.+vec2(-uS*uT*.05,uT*.03)).yz*.5+bruit(q*21.+vec2(3.,-uT*.07)).yz*.22)*.0042*v*uI*uA*vec2(1.,asp);
  vec3 A=ciel(uv-dir*(a-.5)+g),B=ciel(uv-dir*(b-.5)+g);
  /* un nuage tient jusqu'au bout, puis s'évapore par ses parties les plus minces : pas de double image laiteuse */
  float na=min(A.r,A.g)/max(A.b,.05),nb=min(B.r,B.g)/max(B.b,.05),lib=1.-abs(2.*w-1.);
  w=smoothstep(.26,.74,w+lib*(.42*clamp(1.6*(na-nb),-1.,1.)+.16*bruit(q*17.+vec2(-uS*uT*.03,0.)).x));
  c=mix(base,mix(B,A,w),smoothstep(0.,.8,m.r));}
 if(m.g>.004&&uO>0.){
  /* ombres des nuages sur les reliefs, dans le même sens que le vent */
  float d=max(uH-uv.y,.0)+.09;vec2 s=vec2((uv.x-.5)*asp/d,1.2/d);
  float o=bruit(s*vec2(.42,.30)+vec2(-uS*uT*.13,2.)).x+.4*bruit(s*vec2(1.1,.8)+vec2(-uS*uT*.15,7.)).x;
  c*=1.+m.g*uO*uA*(.10-.42*smoothstep(-.25,.55,o))*vec3(1.,.97,.90);}
 gl_FragColor=vec4(c,1.);}
`;

export const scene = {"version":1,"zones":[
  {"type":"ciel","points":[[0,0],[0,0.8187],[0.0127,0.813],[0.0156,0.8088],[0.0342,0.8023],[0.0381,0.7983],[0.0498,0.8002],[0.0527,0.8037],[0.0557,0.8027],[0.0596,0.8066],[0.0654,0.8074],[0.0869,0.8223],[0.0928,0.8199],[0.1064,0.8257],[0.1182,0.823],[0.124,0.8287],[0.1309,0.8296],[0.1426,0.8285],[0.1504,0.8231],[0.1592,0.8238],[0.1621,0.8204],[0.1709,0.8242],[0.1777,0.8204],[0.1895,0.8271],[0.1982,0.8276],[0.2002,0.8303],[0.207,0.8259],[0.2246,0.8256],[0.2285,0.8217],[0.2344,0.8206],[0.2393,0.8166],[0.2422,0.8176],[0.2549,0.8089],[0.2588,0.8113],[0.2637,0.8103],[0.2656,0.8131],[0.2725,0.8086],[0.2803,0.8071],[0.2939,0.808],[0.3105,0.7977],[0.3301,0.8083],[0.3525,0.8071],[0.3584,0.8131],[0.3594,0.8117],[0.3652,0.8177],[0.3672,0.8166],[0.373,0.8211],[0.375,0.8199],[0.3867,0.8257],[0.4121,0.8259],[0.4229,0.8334],[0.4463,0.8407],[0.4795,0.8306],[0.4922,0.8361],[0.498,0.835],[0.5049,0.829],[0.5059,0.8304],[0.5107,0.8264],[0.5166,0.8253],[0.5391,0.8102],[0.5586,0.8144],[0.5811,0.8025],[0.5918,0.8083],[0.6143,0.8148],[0.6211,0.8075],[0.6299,0.8098],[0.6348,0.8086],[0.6357,0.8055],[0.6572,0.8073],[0.668,0.8097],[0.6729,0.8132],[0.6885,0.8129],[0.6924,0.8163],[0.6973,0.8167],[0.7051,0.8236],[0.7119,0.8226],[0.7158,0.8182],[0.7197,0.8185],[0.7295,0.8271],[0.7451,0.8315],[0.7695,0.8209],[0.7812,0.825],[0.8096,0.8166],[0.8184,0.8177],[0.8232,0.8134],[0.8311,0.8115],[0.833,0.8079],[0.8369,0.8101],[0.8398,0.8063],[0.8447,0.8051],[0.8457,0.8017],[0.8564,0.8038],[0.8623,0.8009],[0.8691,0.8023],[0.8799,0.7983],[0.8916,0.7986],[0.8955,0.795],[0.9023,0.7943],[0.9131,0.7884],[0.9199,0.7907],[0.9268,0.7884],[0.9287,0.7913],[0.9395,0.7917],[0.9482,0.7969],[0.9639,0.7905],[0.9697,0.7945],[0.9766,0.7937],[0.9902,0.799],[0.9971,0.7977],[1,0.7997],[1,0]],"horizon":0.875},
  {"type":"plan","points":[[0,0.625],[1,0.625],[1,1],[0,1]],"distance":0.6}
]};

export const effet = {
  id: "ciel-nuages",
  version: 1,
  photo: true,
  nom: "Nuages qui passent",
  famille: "shader",
  resume: "Les nuages d'une photo dérivent et se transforment lentement. Leurs ombres glissent sur les reliefs.",
  role: "Donner de l'air à une grande photo de paysage. L'horizon et les reliefs restent en place.",
  usages: ["Image d'accueil", "Bannière de voyage", "Écran de veille ou d'attente"],
  origine: "sHADEX",
  themes: ["sombre", "clair"],
  cibles: ["[data-fx-photo]", "img"],
  zones: { requises: [["ciel"]], facultatives: ["plan", "cache"] },
  parametres: [
    { cle: "anime", nom: "Animer", type: "interrupteur", defaut: true },
    { cle: "intensite", nom: "Ampleur de la dérive", type: "plage", min: 0.3, max: 2, pas: 0.1, defaut: 1 },
    { cle: "vitesse", nom: "Vitesse", type: "plage", min: 0.3, max: 2, pas: 0.1, defaut: 1, unite: "×" },
    { cle: "ombres", nom: "Ombres au sol", type: "plage", min: 0, max: 1, pas: 0.05, defaut: 0.6 },
    { cle: "gauche", nom: "Vent vers la gauche", type: "interrupteur", defaut: false },
  ],
  cout: {"repos": "Aucun calcul : la photo d'origine est affichée.", "actif": "30 images par seconde au plus, seulement quand l'image est visible.", "gpu": "Un shader sur 900 px de large au plus. Faible pendant l'animation, nul ensuite."},
  mouvementReduit: "La photo reste fixe.",
  swift: { piste: "Metal : .layerEffect(ShaderLibrary.nuages(.image(masque), .image(cielProlonge), .float(temps))) sous TimelineView(.animation(minimumInterval: 1/30)), en pause hors écran. Le ciel prolongé derrière les reliefs se calcule une seule fois.", fichier: "swiftui.swift" },
  icone: '<path d="M7 14.5h9.5a3.5 3.5 0 0 0 .4-7A5 5 0 0 0 7.4 8.6 3 3 0 0 0 7 14.5z"/><path d="M3 18.5h9M15 18.5h6"/>',
  textes: {
    en: {"nom": "Passing clouds", "resume": "The clouds in a photo drift and slowly change shape. Their shadows slide over the hills.", "role": "Open up a large landscape photo. The horizon and the hills stay in place.", "usages": ["Welcome image", "Travel banner", "Idle or waiting screen"], "cout": {"repos": "No computation: the original photo is shown.", "actif": "30 frames per second at most, only while the image is visible.", "gpu": "One shader, 900 px wide at most. Low while animating, none afterwards."}, "mouvementReduit": "The photo stays still.", "parametres": {"anime": "Animate", "intensite": "Drift amount", "vitesse": "Speed", "ombres": "Shadows on the ground", "gauche": "Wind to the left"}},
    es: {"nom": "Nubes que pasan", "resume": "Las nubes de una foto se desplazan y cambian de forma despacio. Sus sombras recorren las colinas.", "role": "Dar aire a una gran foto de paisaje. El horizonte y las colinas quedan en su sitio.", "usages": ["Imagen de bienvenida", "Cabecera de viaje", "Pantalla de reposo o de espera"], "cout": {"repos": "Ningún cálculo: se muestra la foto original.", "actif": "30 imágenes por segundo como máximo, solo mientras la imagen es visible.", "gpu": "Un shader de 900 px de ancho como máximo. Bajo durante la animación, nulo después."}, "mouvementReduit": "La foto queda fija.", "parametres": {"anime": "Animar", "intensite": "Amplitud de la deriva", "vitesse": "Velocidad", "ombres": "Sombras en el suelo", "gauche": "Viento hacia la izquierda"}},
    it: {"nom": "Nuvole che passano", "resume": "Le nuvole di una foto si spostano e cambiano forma lentamente. Le loro ombre scorrono sulle colline.", "role": "Dare respiro a una grande foto di paesaggio. L'orizzonte e le colline restano al loro posto.", "usages": ["Immagine di apertura", "Intestazione di viaggio", "Schermata di riposo o di attesa"], "cout": {"repos": "Nessun calcolo: si vede la foto originale.", "actif": "Al massimo 30 immagini al secondo, solo quando l'immagine è visibile.", "gpu": "Uno shader largo al massimo 900 px. Basso durante l'animazione, nullo dopo."}, "mouvementReduit": "La foto resta ferma.", "parametres": {"anime": "Animare", "intensite": "Ampiezza della deriva", "vitesse": "Velocità", "ombres": "Ombre a terra", "gauche": "Vento verso sinistra"}},
  },
  vue: { ...vuePhoto("ciel-nuages", "ciel.jpg"), force: { intensite: 1.3 } },
  exemples: [{ nom: "Nuages sur les collines", image: "ciel.jpg", scene }],

  monter: (racine, reglages, ctx) =>
    monterPhoto(racine, reglages, ctx, {
      id: "ciel-nuages",
      fragment: FRAGMENT,
      besoins: effet.zones.requises,
      masques: [[{ types: ["ciel"], adouci: 0.003 }, { types: ["plan"], adouci: 0.004, sauf: ["ciel"], ensemble: true }]],
      fond: { mode: "prolonge", types: ["ciel"] },
      exemple: () => effet.exemples[0],
      uniformes: (r, sc) => {
        const ciel = sc.zones.filter((z) => z.type === "ciel");
        const horizon = ciel.find((z) => z.horizon !== undefined)?.horizon ?? Math.max(...ciel.flatMap((z) => z.points.map((p) => p[1])));
        return { uI: r.intensite, uO: r.ombres ?? 0, uH: 1 - horizon, uS: r.gauche ? -1 : 1 };
      },
    }),
};
