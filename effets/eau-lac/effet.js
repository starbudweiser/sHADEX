/**
 * eau-lac : l'eau calme d'une photo se met à vivre. Rides en perspective, reflet qui ondule, éclats discrets.
 * Tout ce qui n'est pas dans une zone « eau » de la scène garde exactement les pixels de la photo.
 */
import { GLSL, monterPhoto, vuePhoto } from "../../labo/photo.js";

/* uM1 : r = eau (nulle au bord), g = éloignement de la berge */
const FRAGMENT = `${GLSL}
uniform float uI;uniform float uE;uniform float uH;
/* ronds dans l'eau : centre sur le plan d'eau (xy), âge en secondes (z, négatif = aucun), genre (w : 1 poisson, 0 insecte) */
uniform vec4 uG0;uniform vec4 uG1;uniform vec4 uG2;uniform vec4 uG3;uniform vec4 uG4;uniform vec4 uG5;uniform vec4 uG6;uniform vec4 uG7;uniform vec4 uG8;uniform vec4 uG9;
/* train d'anneaux derrière un front qui ralentit : pente radiale, amortie dans le temps et avec la distance */
vec2 rond(vec4 g,vec2 w,float fp){if(g.z<0.)return vec2(0.);
 /* au loin, l'onde est un peu agrandie : à l'échelle exacte, l'écran ne pourrait plus la dessiner */
 float ech=clamp(5.5*g.y*g.y/(1.2*uR.y)/.17,1.,2.4);fp/=ech;
 vec2 v=(w-g.xy)/ech;float r=length(v)+1e-4,a=g.z,front=mix(.05+.20*pow(a,.72),.04+.23*pow(a,.75),g.w);
 if(r>front+.05)return vec2(0.);
 float l=mix(.125,.17+.012*a,g.w),x=(front-r)/l;
 float env=smoothstep(-.1,.45,x)*exp(-max(x-.4,0.)*mix(1.1,.62,g.w))*smoothstep(0.,.04,r);
 float vie=mix(1.9*(1.-smoothstep(.7,1.5,a)),3.3*exp(-a*.34)*(1.-smoothstep(3.2,4.8,a)),g.w)*smoothstep(0.,.12,a);
 /* anneaux plus serrés qu'un pixel : ils s'effacent au lieu de créneler */
 vec2 n=v/r;float serre=(abs(n.y)*fp+abs(n.x)*sqrt(fp/uR.y))/l;
 return n*sin(6.2832*x)*env*vie*(1.-smoothstep(.22,.5,serre));}
/* pente de la surface au point w du plan d'eau ; fp = taille d'un pixel sur ce plan. Les vagues plus fines qu'un pixel
   s'effacent (au loin, il ne reste que les longues) : pas de grouillement près de la berge. */
vec2 pente(vec2 w,float fp){vec2 s=vec2(0.);float l=.14;
 for(int k=0;k<8;k++){float fk=float(k);
  float vis=smoothstep(2.5,6.,l/fp)*pow(min(1.,1.3/l),.45)*(.55+.45*smoothstep(.1,.5,l));
  if(vis>.01){float a=.5*sin(fk*2.4);mat2 m=mat2(cos(a),sin(a),-sin(a),cos(a));
   vec2 q=m*w*vec2(.5,1.)/l+vec2(fk*17.3,fk*-9.1);float c=.58*uT/sqrt(l);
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
 float fp=z*z/(1.2*uR.y);
 vec2 g=rond(uG0,w,fp)+rond(uG1,w,fp)+rond(uG2,w,fp)+rond(uG3,w,fp)+rond(uG4,w,fp)+rond(uG5,w,fp)+rond(uG6,w,fp)+rond(uG7,w,fp)+rond(uG8,w,fp)+rond(uG9,w,fp);
 s+=g/uI; /* les ronds ne dépendent pas de la force des rides */
 float force=uI*uA*m.r*mix(.35,1.,m.g);
 vec2 dep=vec2(s.x*.45,s.y*asp)*3.6*U*force;
 /* le reflet ne va jamais chercher la berge */
 dep*=smoothstep(.02,.35,texture2D(uM1,uv+dep).r);
 vec3 c=lire(uv+dep);
 /* une ride penchée renvoie un ciel plus haut ou plus bas : c'est ce qui la dessine sur l'eau unie */
 c*=1.+clamp(s.y+.35*s.x,-2.6,2.6)*.062*force;
 float ecl=smoothstep(1.5,3.4,s.y+.5*s.x)*smoothstep(.22,.62,lum(c));
 c+=(1.-c)*c*ecl*uE*.55*uA*m.r*m.g;
 /* fin liseré : le flanc de l'anneau tourné vers le ciel */
 c+=(1.-c)*vec3(.80,.84,.88)*smoothstep(.45,2.1,g.y+.5*abs(g.x))*.26*uA*m.r;
 gl_FragColor=vec4(mix(base,c,smoothstep(0.,.25,m.r)),1.);}
`;

/* ---------- poissons et insectes ---------- */

const hasard = (a, b, c) => { const v = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return v - Math.floor(v); };
const dedans = (pts, x, y) => {
  let d = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) if (pts[i][1] > y !== pts[j][1] > y && x < ((pts[j][0] - pts[i][0]) * (y - pts[i][1])) / (pts[j][1] - pts[i][1]) + pts[i][0]) d = !d;
  return d;
};
const rapport = (racine) => { const i = racine.querySelector("img"); return i?.naturalHeight ? i.naturalWidth / i.naturalHeight : 1.6; };

/**
 * Ronds en cours à l'instant t. Tout se déduit de t : rien à mémoriser, et deux affichages donnent la même image.
 * 4 poissons possibles (cycle de 8 s) et 2 insectes (cycle de 6,5 s, 3 touches chacun) ; `force` règle leur probabilité.
 */
function gobages(sc, horizon, force, t, asp) {
  const eaux = sc.zones.filter((z) => z.type === "eau"), caches = sc.zones.filter((z) => z.type === "cache");
  const libre = (x, y) => [[0, 0], [-0.05, 0], [0.05, 0], [0, -0.02], [0, 0.012]].every(([a, b]) => {
    const X = x + a, Y = y + b;
    return (X < 0 || X > 1 || Y > 1 || eaux.some((z) => dedans(z.points, X, Y))) && !caches.some((z) => dedans(z.points, X, Y));
  });
  const [y0, y1] = [Math.min, Math.max].map((f) => f(...eaux.flatMap((z) => z.points.map((p) => p[1]))));
  const plan = (x, y) => [((x - 0.5) * asp) / (y - horizon), 1.2 / (y - horizon)];
  // un endroit au hasard dans l'eau, ni collé à la berge ni si loin que le rond ne se verrait pas
  const lieu = (k, n) => {
    for (let i = 0; i < 14; i++) {
      const x = 0.05 + 0.9 * hasard(k, n, i + 1), y = y0 + (y1 - y0) * (0.42 + 0.52 * hasard(k, n, i + 31));
      if (y > horizon + 0.02 && libre(x, y)) return [x, y];
    }
    return null;
  };
  const ronds = [];
  for (let k = 0; k < 4; k++) {
    const T = t / 8 + k * 0.27 + 0.13, n = Math.floor(T), age = (T - n) * 8 - 2 * hasard(k, n, 70);
    const p = age > 0 && age < 4.8 && hasard(k, n, 90) < force * 0.8 && lieu(k, n);
    ronds.push(p ? [...plan(...p), age, 1] : [0, 0, -1, 1]);
  }
  for (let k = 4; k < 6; k++) {
    const T = t / 6.5 + k * 0.43, n = Math.floor(T), debut = (T - n) * 6.5 - 1.5 * hasard(k, n, 70);
    const p = debut > 0 && hasard(k, n, 90) < force * 1.1 && lieu(k, n);
    const seul = hasard(k, n, 50) < 0.3, sens = hasard(k, n, 51) < 0.5 ? -1 : 1;
    for (let i = 0; i < 3; i++) {
      const age = debut - i * (0.5 + 0.25 * hasard(k, n, 52 + i));
      const q = p && age > 0 && age < 1.5 && !(seul && i) && [p[0] + sens * i * 0.045, p[1] + i * 0.012 * (hasard(k, n, 60) - 0.5)];
      ronds.push(q && libre(...q) ? [...plan(...q), age, 0] : [0, 0, -1, 0]);
    }
  }
  return Object.fromEntries(ronds.map((g, i) => [`uG${i}`, g]));
}

export const scene = {"version":1,"zones":[
  {"type":"eau","points":[[0.0,0.7406],[0.0195,0.7328],[0.0391,0.7266],[0.0586,0.7242],[0.0781,0.7234],[0.0947,0.7227],[0.1074,0.7211],[0.1348,0.7203],[0.1465,0.7156],[0.1611,0.7117],[0.1738,0.7102],[0.1875,0.7086],[0.1914,0.6953],[0.2051,0.6914],[0.2168,0.6875],[0.2295,0.6844],[0.2559,0.6844],[0.293,0.682],[0.3369,0.6789],[0.3906,0.6797],[0.3955,0.6836],[0.4199,0.6852],[0.4346,0.6883],[0.4492,0.6852],[0.4883,0.6852],[0.5078,0.6859],[0.5469,0.6836],[0.5859,0.6852],[0.6006,0.6875],[0.625,0.6883],[0.6738,0.6891],[0.7031,0.6906],[0.7344,0.6922],[0.7393,0.6953],[0.7764,0.6969],[0.7891,0.6984],[0.8105,0.6984],[0.8252,0.7023],[0.8398,0.7047],[0.8643,0.7063],[0.8887,0.707],[0.8965,0.7109],[0.9082,0.7125],[0.9131,0.7195],[0.9375,0.7211],[0.9492,0.7266],[0.9619,0.732],[0.9766,0.7391],[1.0,0.7453],[1.0,1.0],[0.0,1.0]],"horizon":0.64}
]};

export const effet = {
  id: "eau-lac",
  version: 1,
  photo: true,
  nom: "Lac vivant",
  famille: "shader",
  resume: "L'eau d'une photo ondule lentement, avec des rides plus fines au loin et, de temps en temps, le rond d'un poisson ou d'un insecte.",
  role: "Donner un peu de vie à une grande image d'accueil. La berge et le décor restent parfaitement fixes.",
  usages: ["Image d'accueil", "Bannière de projet", "Écran de veille ou d'attente"],
  origine: "sHADEX",
  themes: ["sombre", "clair"],
  cibles: ["[data-fx-photo]", "img"],
  zones: { requises: [["eau"]], facultatives: ["cache"] },
  parametres: [
    { cle: "anime", nom: "Animer", type: "interrupteur", defaut: true },
    { cle: "intensite", nom: "Force des rides", type: "plage", min: 0.3, max: 2, pas: 0.1, defaut: 1 },
    { cle: "gobages", nom: "Poissons et insectes", type: "plage", min: 0, max: 1, pas: 0.05, defaut: 0.35 },
    { cle: "vitesse", nom: "Vitesse", type: "plage", min: 0.3, max: 2, pas: 0.1, defaut: 1, unite: "×" },
    { cle: "eclats", nom: "Éclats de lumière", type: "plage", min: 0, max: 1, pas: 0.05, defaut: 0.5 },
  ],
  cout: { repos: "Aucun calcul : la photo d'origine est affichée.", actif: "30 images par seconde au plus, seulement quand l'image est visible.", gpu: "Un shader sur 900 px de large au plus. Moyen pendant l'animation, nul ensuite." },
  mouvementReduit: "La photo reste fixe.",
  swift: { piste: "Metal : .layerEffect(ShaderLibrary.eau(.image(masque), .float(temps))) sous TimelineView(.animation(minimumInterval: 1/30)), en pause hors écran. Le masque se dessine une fois avec Canvas depuis la scène.", fichier: "swiftui.swift" },
  icone: '<path d="M3 11l5-6 4 5 3-3 6 4"/><path d="M3 15c1.5-1.2 3-1.2 4.5 0s3 1.2 4.5 0 3-1.2 4.5 0 3 1.2 4.5 0"/><path d="M6 19.5c1.3-1 2.7-1 4 0s2.7 1 4 0 2.7-1 4 0"/>',
  textes: {
    en: { nom: "Living lake", resume: "Water in a photo ripples slowly, with finer waves in the distance and, now and then, the ring of a fish or an insect.", role: "Bring a large welcome image to life. The shore and the scenery stay perfectly still.", usages: ["Welcome image", "Project banner", "Idle or waiting screen"], cout: { repos: "No computation: the original photo is shown.", actif: "30 frames per second at most, only while the image is visible.", gpu: "One shader, 900 px wide at most. Moderate while animating, none afterwards." }, mouvementReduit: "The photo stays still.", parametres: { anime: "Animate", intensite: "Ripple strength", gobages: "Fish and insects", vitesse: "Speed", eclats: "Glints" } },
    es: { nom: "Lago vivo", resume: "El agua de una foto ondula despacio, con ondas más finas a lo lejos y, de vez en cuando, el círculo de un pez o de un insecto.", role: "Dar vida a una gran imagen de bienvenida. La orilla y el paisaje quedan totalmente quietos.", usages: ["Imagen de bienvenida", "Cabecera de proyecto", "Pantalla de reposo o de espera"], cout: { repos: "Ningún cálculo: se muestra la foto original.", actif: "30 imágenes por segundo como máximo, solo mientras la imagen es visible.", gpu: "Un shader de 900 px de ancho como máximo. Medio durante la animación, nulo después." }, mouvementReduit: "La foto queda fija.", parametres: { anime: "Animar", intensite: "Fuerza de las ondas", gobages: "Peces e insectos", vitesse: "Velocidad", eclats: "Destellos" } },
    it: { nom: "Lago vivo", resume: "L'acqua di una foto si increspa lentamente, con onde più fini in lontananza e, ogni tanto, il cerchio di un pesce o di un insetto.", role: "Dare vita a una grande immagine di apertura. La riva e il paesaggio restano perfettamente fermi.", usages: ["Immagine di apertura", "Intestazione di progetto", "Schermata di riposo o di attesa"], cout: { repos: "Nessun calcolo: si vede la foto originale.", actif: "Al massimo 30 immagini al secondo, solo quando l'immagine è visibile.", gpu: "Uno shader largo al massimo 900 px. Medio durante l'animazione, nullo dopo." }, mouvementReduit: "La foto resta ferma.", parametres: { anime: "Animare", intensite: "Forza delle increspature", gobages: "Pesci e insetti", vitesse: "Velocità", eclats: "Riflessi" } },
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
      uniformes: (r, sc, temps) => {
        const eau = sc.zones.filter((z) => z.type === "eau");
        const haut = Math.min(...eau.flatMap((z) => z.points.map((p) => p[1])));
        const horizon = eau.find((z) => z.horizon !== undefined)?.horizon ?? haut - 0.03;
        return { uI: r.intensite, uE: r.eclats, uH: 1 - horizon, ...gobages(sc, horizon, r.gobages ?? 0, temps, rapport(racine)) };
      },
    }),
};
