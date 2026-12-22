/**
 * vent-feuillage : le vent traverse une photo par rafales. Les feuilles frémissent, les hautes herbes plient et se relèvent.
 * Les plantes sont détachées du décor (labo/matiere.js) : le ciel, les collines, une maison vus entre les feuilles ne bougent
 * pas. Troncs et grosses branches (zones « cache ») restent fixes, et le mouvement s'éteint en douceur autour d'eux.
 */
import { boucle } from "../../labo/boucle.js";
import { detacherPlantes, empaqueter, GLSL_MATIERE, matiere } from "../../labo/matiere.js";
import { GLSL, monterPhoto, vuePhoto } from "../../labo/photo.js";

/* uM1 : r = feuilles, g = herbes ; les deux débordent un peu du contour et tiennent compte du pied des plantes */
const FRAGMENT = `${GLSL}${GLSL_MATIERE}
uniform float uI;uniform float uG;uniform float uH;
/* la rafale : un front large qui traverse l'image de gauche à droite, 0 = calme, 1 = plein vent */
float rafale(vec2 q){float a=bruit(vec2(q.x*1.5-uT*.42,q.y*2.4+uT*.04)).x,b=bruit(vec2(q.x*4.1-uT*.95+9.,q.y*5.5)).x;
 return mix(.45,smoothstep(-.5,.75,a+.45*b),uG);}
void main(){vec2 uv=gl_FragCoord.xy/uR;vec3 base=texture2D(uPhoto,uv).rgb;vec2 m=texture2D(uM1,uv).rg*vec2(1.-texture2D(uMat,uv).b,1.);
 if(uA<=0.||m.r+m.g<.004){gl_FragColor=vec4(base,1.);return;}
 float asp=uR.x/uR.y;vec2 q=uv*vec2(1.,1./asp);float r=rafale(q);vec2 d=vec2(0.);
 /* feuilles : la branche se balance, les rameaux suivent avec retard, chaque bouquet de feuilles tremble */
 if(m.r>.004){float p=bruit(q*3.1).x*3.;
  vec2 br=vec2(sin(uT*1.15+p),.7*sin(uT*1.45+p*1.7+1.))*(1.6+4.6*r)+vec2(3.2,-1.3)*r;
  vec3 a=bruit(q*13.+vec2(-uT*.75,uT*.35)),b=bruit(q*34.+vec2(-uT*1.6,-uT*.9)),e=bruit(q*82.+vec2(uT*2.3,-uT*2.6));
  d+=m.r*(br+(.5+r)*(vec2(a.x,a.y*.35)*3.4+vec2(b.x,b.z*.35)*2.4)+(.25+r)*vec2(e.x,e.y*.4)*1.2);}
 /* herbes : les tiges plient dans le sens du vent et se relèvent en oscillant ; celles du fond, plus petites, bougent moins */
 if(m.g>.004){float t=mix(1.15,.42,clamp(uv.y/max(uH,.05),0.,1.));
  float p=bruit(vec2(q.x*17.,q.y*4.5)/t).x*1.5+bruit(q*vec2(6.,3.)).x*2.2;
  float s=(1.+3.2*r)*sin(uT*2.3-q.x*11.+p)+(.3+.9*r)*sin(uT*4.9+p*1.9);
  float x=t*(10.*(r-.35)+1.6*s);d+=m.g*vec2(x,-.16*abs(x));}
 d*=U*uI*uA;
 /* la plante déplacée, posée sur le décor immobile ; entre les feuilles, la photo reste exacte */
 float a;vec3 c=detachee(1.-abs(1.-abs(uv-d*vec2(1.,asp))),a);
 /* les feuilles et les épis tournés par le vent accrochent la lumière */
 float l=lum(c)/max(a,.1);
 c*=1.+uI*uA*(m.g*(.30*(r-.45)*smoothstep(.12,.6,l)+.05*bruit(q*60.-vec2(uT*2.2,0.)).x)+m.r*(.12+.2*r)*bruit(q*46.+vec2(-uT*1.8,uT*1.3)).x*smoothstep(.05,.35,l)*(1.-smoothstep(.55,.8,l)));
 gl_FragColor=vec4(clamp(c+(1.-a)*decor(uv,base),0.,1.),1.);}
`;

/** Zones qui bougent, avec un bord très fondu. Si la zone a un pied, le mouvement naît là et grandit vers le haut. */
const souplesse = (zones, l, h, { peindre }) => {
  const total = new Float32Array(l * h);
  for (const z of zones) {
    const m = peindre([z], l, h, 0.022, "dehors");
    const haut = Math.min(...z.points.map((p) => p[1])), course = (z.pied ?? 0) - haut;
    for (let y = 0; y < h; y++) {
      const k = z.pied === undefined || course <= 0.01 ? 1 : Math.min(1, Math.max(0, (z.pied - y / h) / course)) ** 1.4;
      for (let x = 0; x < l; x++) total[y * l + x] = Math.max(total[y * l + x], m[y * l + x] * k);
    }
  }
  return total;
};

export const scene = {"version":1,"zones":[
  {"type":"feuillage","points":[[0,0],[0.6592,0],[0.6445,0.0781],[0.6133,0.1437],[0.6465,0.1406],[0.6934,0.1875],[0.6807,0.2344],[0.6514,0.2578],[0.6738,0.3172],[0.6914,0.3984],[0.6738,0.4094],[0.6445,0.4625],[0.6172,0.4656],[0.5908,0.4719],[0.5645,0.5078],[0.5352,0.5406],[0.4883,0.5719],[0.459,0.5625],[0.4297,0.5188],[0.4102,0.4766],[0.376,0.5188],[0.332,0.5094],[0.3047,0.4688],[0.2998,0.5719],[0.2695,0.5625],[0.2695,0.4688],[0.2002,0.4688],[0.1982,0.5703],[0.1904,0.5406],[0.1396,0.5078],[0.1465,0.45],[0.0586,0.4719],[0.0312,0.5078],[0,0.5031]]},
  {"type":"herbe","points":[[0,0.55],[0.0391,0.5312],[0.0977,0.5656],[0.1514,0.5312],[0.1953,0.5875],[0.293,0.5906],[0.3711,0.5594],[0.4297,0.5469],[0.4883,0.5719],[0.5469,0.5312],[0.6055,0.5156],[0.6641,0.5234],[0.7275,0.5094],[0.7715,0.5094],[0.8301,0.5156],[0.9082,0.5156],[0.9766,0.5125],[1,0.4969],[1,1],[0,1]]},
  {"type":"cache","points":[[0.2227,0],[0.2617,0],[0.2617,0.2344],[0.2598,0.3672],[0.2891,0.3203],[0.3223,0.25],[0.3369,0.2578],[0.3145,0.3203],[0.3906,0.2687],[0.4023,0.2781],[0.3418,0.3219],[0.3223,0.3563],[0.293,0.4],[0.2734,0.4656],[0.2676,0.5312],[0.2666,0.7109],[0.1953,0.7156],[0.2012,0.5156],[0.2021,0.3906],[0.1992,0.2656],[0.2207,0.2891],[0.2246,0.1562]]},
  {"type":"cache","points":[[0,0],[0.0508,0],[0.0215,0.0703],[0.0078,0.1484],[0.0078,0.2344],[0,0.25]]}
]};

export const effet = {
  id: "vent-feuillage",
  version: 1,
  photo: true,
  nom: "Vent dans les feuilles",
  famille: "shader",
  resume: "Le vent passe par rafales : les feuilles frémissent, les herbes plient puis se relèvent.",
  role: "Faire sentir l'air dans une photo de jardin ou de campagne. Les troncs restent fixes.",
  usages: ["Image d'accueil", "Bannière de jardin ou de campagne", "Écran de veille ou d'attente"],
  origine: "sHADEX",
  themes: ["sombre", "clair"],
  cibles: ["[data-fx-photo]", "img"],
  zones: { requises: [["feuillage", "herbe"]], facultatives: ["cache"] },
  parametres: [
    { cle: "anime", nom: "Animer", type: "interrupteur", defaut: true },
    { cle: "intensite", nom: "Force du vent", type: "plage", min: 0.3, max: 2, pas: 0.1, defaut: 1 },
    { cle: "vitesse", nom: "Vitesse", type: "plage", min: 0.3, max: 2, pas: 0.1, defaut: 1, unite: "×" },
    { cle: "rafales", nom: "Rafales", type: "plage", min: 0, max: 1, pas: 0.05, defaut: 0.8 },
  ],
  cout: {"repos": "Aucun calcul : la photo d'origine est affichée.", "actif": "30 images par seconde au plus, seulement quand l'image est visible.", "gpu": "Un shader sur 900 px de large au plus. Faible pendant l'animation, nul ensuite."},
  mouvementReduit: "La photo reste fixe.",
  swift: { piste: "Metal : .layerEffect(ShaderLibrary.vent(.image(masque), .float(temps)), maxSampleOffset: CGSize(width: 24, height: 12)) sous TimelineView(.animation(minimumInterval: 1/30)), en pause hors écran.", fichier: "swiftui.swift" },
  icone: '<path d="M5 20c0-8 5-14 14-15 0 8-4 13-11 13"/><path d="M5 20c2-5 5-8 9-10"/><path d="M14 20h4M16.5 16.5H21"/>',
  textes: {
    en: {"nom": "Wind in the leaves", "resume": "Wind comes in gusts: leaves quiver, grasses bend and rise again.", "role": "Bring air into a garden or countryside photo. Trunks stay still.", "usages": ["Welcome image", "Garden or countryside banner", "Idle or waiting screen"], "cout": {"repos": "No computation: the original photo is shown.", "actif": "30 frames per second at most, only while the image is visible.", "gpu": "One shader, 900 px wide at most. Low while animating, none afterwards."}, "mouvementReduit": "The photo stays still.", "parametres": {"anime": "Animate", "intensite": "Wind strength", "vitesse": "Speed", "rafales": "Gusts"}},
    es: {"nom": "Viento en las hojas", "resume": "El viento pasa a ráfagas: las hojas tiemblan, las hierbas se doblan y se levantan.", "role": "Hacer sentir el aire en una foto de jardín o de campo. Los troncos quedan fijos.", "usages": ["Imagen de bienvenida", "Cabecera de jardín o de campo", "Pantalla de reposo o de espera"], "cout": {"repos": "Ningún cálculo: se muestra la foto original.", "actif": "30 imágenes por segundo como máximo, solo mientras la imagen es visible.", "gpu": "Un shader de 900 px de ancho como máximo. Bajo durante la animación, nulo después."}, "mouvementReduit": "La foto queda fija.", "parametres": {"anime": "Animar", "intensite": "Fuerza del viento", "vitesse": "Velocidad", "rafales": "Ráfagas"}},
    it: {"nom": "Vento tra le foglie", "resume": "Il vento passa a raffiche: le foglie fremono, le erbe si piegano e si rialzano.", "role": "Far sentire l'aria in una foto di giardino o di campagna. I tronchi restano fermi.", "usages": ["Immagine di apertura", "Intestazione di giardino o di campagna", "Schermata di riposo o di attesa"], "cout": {"repos": "Nessun calcolo: si vede la foto originale.", "actif": "Al massimo 30 immagini al secondo, solo quando l'immagine è visibile.", "gpu": "Uno shader largo al massimo 900 px. Basso durante l'animazione, nullo dopo."}, "mouvementReduit": "La foto resta ferma.", "parametres": {"anime": "Animare", "intensite": "Forza del vento", "vitesse": "Velocità", "rafales": "Raffiche"}},
  },
  vue: { ...vuePhoto("vent-feuillage", "prairie.jpg"), force: { intensite: 1.3 } },
  exemples: [{ nom: "Chêne et hautes herbes", image: "prairie.jpg", scene }],

  // sur la photo d'exemple, une boucle vidéo (le shader tordrait le décor entre les feuilles) ; ailleurs, le shader
  monter: (racine, reglages, ctx) => (reglages.image ? effet.shader(racine, reglages, ctx) : boucle("vent-boucle.mp4", racine, reglages, ctx)),

  shader: (racine, reglages, ctx) => {
    const m = matiere(racine, (px, sc, l, h) => {
      const { a, g, frein, decor } = detacherPlantes(px, sc, l, h);
      return { uMat: empaqueter([a, g, frein], l, h), uDecor: empaqueter(decor, l, h) };
    });
    const instance = monterPhoto(racine, reglages, ctx, {
      id: "vent-feuillage",
      fragment: FRAGMENT,
      besoins: effet.zones.requises,
      masques: [[{ types: ["feuillage"], calcul: souplesse, adouciCache: 0.03 }, { types: ["herbe"], calcul: souplesse, adouciCache: 0.03 }]],
      exemple: () => effet.exemples[0],
      uniformes: (r, sc) => {
        const herbes = sc.zones.filter((z) => z.type === "herbe"), y = herbes.flatMap((z) => z.points.map((p) => p[1]));
        // un champ s'éloigne vers l'horizon : ses herbes rapetissent. Des tiges qui ont un pied sont toutes proches
        const loin = y.length && herbes.some((z) => z.pied === undefined);
        return { uI: r.intensite, uG: r.rafales ?? 0.8, uH: loin ? 1 - Math.min(...y) : 9, ...m.textures(sc) };
      },
    });
    return { ...instance, detruire() { instance.detruire(); m.jeter(); } };
  },
};
