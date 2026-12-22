/**
 * flamme-bougie : la flamme d'une bougie ondule autour de sa mèche, et la pièce s'éclaire et s'assombrit avec elle.
 * La lumière suit la flamme : plus haute, elle éclaire plus ; penchée, elle éclaire davantage de ce côté.
 */
import { GLSL, monterPhoto, vuePhoto } from "../../labo/photo.js";

/* uM1 : r = surfaces éclairées de près, g = objets qui ne doivent pas se déformer */
const FRAGMENT = `${GLSL}
uniform float uI;uniform float uF;uniform sampler2D uFond;
/* une flamme : mèche (xy) et pointe (zw) */
uniform vec4 uB0;uniform vec4 uB1;uniform vec4 uB2;uniform vec4 uB3;
/* vie d'une flamme au cours du temps : x = penchée, y = étirée, z = éclat. Calme par moments, agitée par bouffées. */
vec3 vie(float g){float ag=smoothstep(-.35,.6,bruit(vec2(uT*.33,g)).x);
 float x=(.35+ag)*(.75*bruit(vec2(uT*.9,g+3.)).x+.45*bruit(vec2(uT*2.6,g+5.)).x);
 float y=.55*bruit(vec2(uT*1.4,g+7.)).x+(.25+.6*ag)*bruit(vec2(uT*4.6,g+9.)).x;
 float z=.55*y+.45*bruit(vec2(uT*1.1,g+11.)).x+.35*ag*bruit(vec2(uT*7.,g+13.)).x;return vec3(x,y,z);}
void flamme(vec2 q,vec4 f,float g,inout vec2 dep,inout vec3 gain,inout float som){
 vec2 a=f.zw-f.xy;float L=length(a);if(L<.004)return;a/=L;vec2 n=vec2(a.y,-a.x),r=q-f.xy;
 float s=dot(r,a)/L,x=dot(r,n)/L;vec3 v=vie(g);
 /* la mèche tient la base ; la pointe se penche, ondule et s'étire. Le voisinage suit en s'amortissant : aucun bord visible. */
 float fen=exp(-x*x*9.)*smoothstep(.02,.3,s)*(1.-smoothstep(1.25,1.9,s)),k=clamp(s,0.,1.4);
 float onde=k*k*(.17*v.x+.05*sin(5.2*s-uT*7.5+g)*(.5+abs(v.y)));
 float et=.20*v.y;
 dep-=fen*uI*(n*onde+a*(s-s/(1.+et))-n*x*.22*v.y*k)*L;
 /* lumière : forte tout près, puis en carré de la distance. Quand la flamme penche, ce côté s'éclaire davantage. */
 vec2 c=r-a*L*.5;float d=length(c);
 float pr=exp(-d*d/(L*L*1.6)),lo=1./(1.+d*d/(L*L*5.));
 float cote=clamp(dot(c,n)/(d+L*.5),-1.,1.)*v.x*.5;
 gain+=(v.z+cote)*(vec3(.16,.13,.08)*pr+vec3(.37,.32,.23)*lo);som+=v.z+cote;}
void main(){vec2 uv=gl_FragCoord.xy/uR;vec3 base=texture2D(uPhoto,uv).rgb;
 if(uA<=0.){gl_FragColor=vec4(base,1.);return;}
 float asp=uR.x/uR.y;vec2 q=uv*vec2(1.,1./asp),dep=vec2(0.);vec3 g=vec3(0.);float som=0.;
 flamme(q,uB0,0.,dep,g,som);flamme(q,uB1,21.,dep,g,som);flamme(q,uB2,43.,dep,g,som);flamme(q,uB3,67.,dep,g,som);
 vec2 m=texture2D(uM1,uv).rg;
 dep*=uA*(1.-m.g);
 /* seule la flamme bouge : on retire sa lumière propre (photo moins fond sans flamme) et on la repose déplacée ;
    le mur, la cire et la mèche gardent les pixels de la photo */
 vec3 c=base;
 if(dot(dep,dep)>1e-9){vec2 v=uv+dep*vec2(1.,asp);
  c=clamp(base-max(base-texture2D(uFond,uv).rgb,0.)+max(lire(v)-texture2D(uFond,v).rgb,0.),0.,1.);}
 g=1.+(g+m.r*som*vec3(.17,.145,.10))*uF*uA;
 vec3 lin=c*c*(.3+.7*c)*max(g,0.),o=c;
 for(int i=0;i<3;i++){o=max(o,1e-3);o-=(o*o*(.3+.7*o)-lin)/(o*(.6+2.1*o));}
 o=mix(c,o,step(1.5e-3,c));o=mix(o,c+(o-c)*(1.-c),smoothstep(.75,1.,c));
 o+=(h21(gl_FragCoord.xy)-.5)/255.;
 gl_FragColor=vec4(clamp(o,0.,1.),1.);}
`;

const rapport = (racine) => { const i = racine.querySelector("img"); return i?.naturalHeight ? i.naturalWidth / i.naturalHeight : 1.6; };
/** mèche et pointe : l'axe de la zone, sinon le bas et le haut du contour */
const axe = (z) => {
  if (z.axe?.length >= 2) return [z.axe[0], z.axe.at(-1)];
  const y = z.points.map((p) => p[1]), h = Math.min(...y), b = Math.max(...y);
  const milieu = (v) => { const x = z.points.filter((p) => Math.abs(p[1] - v) < (b - h) * 0.15).map((p) => p[0]); return (Math.min(...x) + Math.max(...x)) / 2; };
  return [[milieu(b), b], [milieu(h), h]];
};

export const scene = {"version":1,"zones":[
  {"type":"flamme","points":[[0.499,0.1688],[0.5039,0.2031],[0.5078,0.2578],[0.5098,0.3203],[0.5078,0.3672],[0.5049,0.3891],[0.4941,0.3891],[0.4902,0.3672],[0.4893,0.3203],[0.4922,0.2578],[0.4951,0.2031]],"axe":[[0.499,0.3844],[0.499,0.175]]},
  {"type":"lumiere","points":[[0,0.5078],[0.2441,0.5078],[0.4102,0.5781],[0.4102,0.8438],[0.5957,0.8516],[0.5957,0.625],[0.6641,0.4531],[0.9375,0.4531],[0.957,0.6875],[1,0.6875],[1,1],[0,1]],"adouci":0.06}
]};

export const effet = {
  id: "flamme-bougie",
  version: 1,
  photo: true,
  nom: "Flamme de bougie",
  famille: "lumière",
  resume: "La flamme se penche, s'étire et se calme ; sa lumière chaude vacille sur ce qui l'entoure.",
  role: "Installer une ambiance intime. Les objets restent en place, seule la lumière les fait vivre.",
  usages: ["Image d'accueil", "Invitation", "Fond d'un écran calme"],
  origine: "sHADEX",
  themes: ["sombre", "clair"],
  cibles: ["[data-fx-photo]", "img"],
  zones: { requises: [["flamme"]], facultatives: ["lumiere", "cache"] },
  parametres: [
    { cle: "anime", nom: "Animer", type: "interrupteur", defaut: true },
    { cle: "intensite", nom: "Mouvement de la flamme", type: "plage", min: 0.3, max: 2, pas: 0.1, defaut: 1 },
    { cle: "lueur", nom: "Vacillement de la lumière", type: "plage", min: 0, max: 2, pas: 0.1, defaut: 1 },
    { cle: "vitesse", nom: "Vitesse", type: "plage", min: 0.3, max: 2, pas: 0.1, defaut: 1, unite: "×" },
  ],
  cout: {"repos": "Aucun calcul : la photo d'origine est affichée.", "actif": "30 images par seconde au plus, seulement quand l'image est visible.", "gpu": "Un shader sur 900 px de large au plus. Faible pendant l'animation, nul ensuite."},
  mouvementReduit: "La photo reste fixe.",
  swift: { piste: "Metal : .layerEffect(ShaderLibrary.bougie(.float4(meche_pointe), .float(temps)), maxSampleOffset: CGSize(width: 30, height: 30)) sous TimelineView(.animation(minimumInterval: 1/30)), en pause hors écran.", fichier: "swiftui.swift" },
  icone: '<path d="M12 3c2.5 2.8 3 4.3 3 5.7a3 3 0 0 1-6 0C9 7.3 9.5 5.8 12 3z"/><path d="M9 14.5h6V21H9zM12 11.7v2.8"/>',
  textes: {
    en: {"nom": "Candle flame", "resume": "The flame leans, stretches and settles; its warm light flickers on everything around it.", "role": "Set an intimate mood. Objects stay in place, only the light brings them to life.", "usages": ["Welcome image", "Invitation", "Backdrop for a calm screen"], "cout": {"repos": "No computation: the original photo is shown.", "actif": "30 frames per second at most, only while the image is visible.", "gpu": "One shader, 900 px wide at most. Low while animating, none afterwards."}, "mouvementReduit": "The photo stays still.", "parametres": {"anime": "Animate", "intensite": "Flame movement", "lueur": "Light flicker", "vitesse": "Speed"}},
    es: {"nom": "Llama de vela", "resume": "La llama se inclina, se estira y se calma; su luz cálida parpadea sobre lo que la rodea.", "role": "Crear un ambiente íntimo. Los objetos quedan en su sitio, solo la luz les da vida.", "usages": ["Imagen de bienvenida", "Invitación", "Fondo de una pantalla tranquila"], "cout": {"repos": "Ningún cálculo: se muestra la foto original.", "actif": "30 imágenes por segundo como máximo, solo mientras la imagen es visible.", "gpu": "Un shader de 900 px de ancho como máximo. Bajo durante la animación, nulo después."}, "mouvementReduit": "La foto queda fija.", "parametres": {"anime": "Animar", "intensite": "Movimiento de la llama", "lueur": "Parpadeo de la luz", "vitesse": "Velocidad"}},
    it: {"nom": "Fiamma di candela", "resume": "La fiamma si piega, si allunga e si calma; la sua luce calda tremola su ciò che la circonda.", "role": "Creare un'atmosfera intima. Gli oggetti restano al loro posto, solo la luce li fa vivere.", "usages": ["Immagine di apertura", "Invito", "Sfondo di una schermata tranquilla"], "cout": {"repos": "Nessun calcolo: si vede la foto originale.", "actif": "Al massimo 30 immagini al secondo, solo quando l'immagine è visibile.", "gpu": "Uno shader largo al massimo 900 px. Basso durante l'animazione, nullo dopo."}, "mouvementReduit": "La foto resta ferma.", "parametres": {"anime": "Animare", "intensite": "Movimento della fiamma", "lueur": "Tremolio della luce", "vitesse": "Velocità"}},
  },
  vue: { ...vuePhoto("flamme-bougie", "bougie.jpg"), force: { intensite: 1.2, lueur: 1.2 } },
  exemples: [{ nom: "Bougie et vieux livre", image: "bougie.jpg", scene }],

  monter: (racine, reglages, ctx) =>
    monterPhoto(racine, reglages, ctx, {
      id: "flamme-bougie",
      fragment: FRAGMENT,
      besoins: effet.zones.requises,
      masques: [[{ types: ["lumiere"], adouci: 0.08, bord: "centre" }, { types: ["cache"], adouci: 0.006, bord: "dehors" }]],
      fond: { mode: "ouverture", types: ["flamme"], rayon: 0.018 },
      exemple: () => effet.exemples[0],
      uniformes: (r, sc) => {
        const asp = rapport(racine), u = { uI: r.intensite, uF: r.lueur ?? 1 };
        const flammes = sc.zones.filter((z) => z.type === "flamme").slice(0, 4);
        for (let k = 0; k < 4; k++) u[`uB${k}`] = flammes[k] ? axe(flammes[k]).flatMap((p) => [p[0], (1 - p[1]) / asp]) : [0, 0, 0, 0];
        return u;
      },
    }),
};
