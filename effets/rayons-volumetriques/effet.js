/**
 * rayons-volumetriques : une source passe derrière un anneau ouvert posé sur une image ; de doux rayons filent par ses ouvertures.
 * Dessiné seulement au montage, au réglage, au redimensionnement et pendant le mouvement du curseur
 * ou « Rejouer ». Rien ne tourne au repos.
 */
import { dessiner } from "../../labo/gl.js";

const FRAGMENT = `precision highp float;
uniform vec2 uR;uniform vec2 uM;uniform float uClair;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float bruit(vec2 p){vec2 i=floor(p),f=fract(p);vec2 u=f*f*(3.-2.*f);
 return mix(mix(h21(i),h21(i+vec2(1.,0.)),u.x),mix(h21(i+vec2(0.,1.)),h21(i+vec2(1.,1.)),u.x),u.y);}
float boite(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
uniform float uI;uniform float uL;uniform float uH;uniform vec3 uC;
float forme(vec2 p){
 float r=length(p);float an=abs(r-.245)-.052;
 float g=atan(p.y,p.x)+.45;
 float s=(abs(fract(g*5./6.2832)-.5)-.075)*6.2832/5.*r;
 an=max(an,-s);
 return min(an,length(p)-.105);
}
float source(vec2 p,vec2 m){float d=length(p-m);return exp(-d*d/(uH*uH))+.25*exp(-d/(uH*2.2));}
void main(){
 vec2 uv=gl_FragCoord.xy/uR;float a=uR.x/uR.y;float px=1./uR.y;
 vec2 p=(uv-.5)*vec2(a,1.);vec2 m=(uM-.5)*vec2(a,1.);
 vec2 pas=(m-p)*uL/40.;
 vec2 q=p+pas*h21(gl_FragCoord.xy);
 float acc=0.,poids=1.;
 for(int i=0;i<40;i++){
  acc+=source(q,m)*smoothstep(-.006,.006,forme(q))*poids;
  q+=pas;poids*=.962;}
 acc/=18.;
 float d=forme(p);float dehors=smoothstep(-px,px,d);
 float e=(acc*.95+source(p,m)*.5*dehors)*uI;
 /* prémultiplié : l'alpha assombrit l'image, la couleur y ajoute la lumière */
 vec3 lum=vec3(1.)-exp(-uC*e*1.25);
 float voile=mix(.5,.26,uClair);
 vec4 air=vec4(lum,max(voile,max(lum.r,max(lum.g,lum.b))));
 vec2 g=vec2(forme(p+vec2(.003,0.))-forme(p-vec2(.003,0.)),forme(p+vec2(0.,.003))-forme(p-vec2(0.,.003)));
 g/=max(length(g),.0001);
 float face=max(dot(g,normalize(m-p+.0001)),0.);
 vec3 corps=vec3(.055,.058,.075)+uC*acc*.06*uI;
 corps+=uC*exp(d/.011)*face*uI*(.35+exp(-length(p-m)*2.2));
 gl_FragColor=mix(vec4(min(corps,vec3(1.)),1.),air,dehors);
}`;

const REPOS = [0.57, 0.64];

const CSS = `
.fx-rayons-volumetriques .fx-rayons-volumetriques-toile{position:absolute;inset:0;width:100%;height:100%;display:block;border-radius:inherit;pointer-events:none}
`;

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);

export const effet = {
  id: "rayons-volumetriques",
  version: 1,
  nom: "Rayons derrière la forme",
  famille: "lumière",
  resume: "Une lumière passe derrière une forme et filtre en rayons doux sur l'image.",
  role: "Donner de la profondeur à un moment fort : la source suit le curseur derrière la forme, les rayons tournent avec elle, puis tout se fige.",
  usages: ["Écran de réussite", "Ouverture d'une appli", "Mise en avant d'un nouveau contenu"],
  origine: "sHADEX",
  themes: ["sombre", "clair"],
  cibles: ["[data-fx-carte]", "img"],
  icone: "<circle cx=\"12\" cy=\"12\" r=\"4.5\"/><path d=\"M12 2.5v3M12 18.5v3M3.5 7l2.6 1.5M17.9 15.5l2.6 1.5M3.5 17l2.6-1.5M17.9 8.5L20.5 7\"/>",
  parametres: [
    {"cle": "intensite", "nom": "Intensité", "type": "plage", "min": 0.2, "max": 1.5, "pas": 0.05, "defaut": 0.85},
    {"cle": "longueur", "nom": "Longueur des rayons", "type": "plage", "min": 0.3, "max": 1, "pas": 0.02, "defaut": 0.82},
    {"cle": "halo", "nom": "Taille de la source", "type": "plage", "min": 0.05, "max": 0.3, "pas": 0.01, "defaut": 0.13},
    {"cle": "teinte", "nom": "Couleur de la lumière", "type": "couleur", "defaut": "#ffc982"},
  ],
  cout: {
    repos: "Aucun calcul : l'image reste figée.",
    actif: "Une image WebGL par trame pendant que la source se déplace.",
    gpu: "40 lectures le long de chaque rayon. Moyen pendant le mouvement, nul ensuite.",
  },
  mouvementReduit: "La source reste fixe, légèrement au-dessus de la forme.",
  swift: {
    piste: "Metal : fonction de fragment avec flou radial (40 pas vers la source), dessinée dans un MTKView transparent en pause, posé sur l'image et rafraîchi par setNeedsDisplay() pendant le geste.",
    fichier: "swiftui.swift",
  },
  textes: {"en": {"nom": "Rays behind the shape", "resume": "A light slides behind a shape and filters through in soft rays over the picture.", "role": "Add depth to a key moment: the source follows the pointer behind the shape, the rays turn with it, then everything holds still.", "usages": ["Success screen", "App opening", "Spotlight on new content"], "cout": {"repos": "No computation: the image stays still.", "actif": "One WebGL image per frame while the source moves.", "gpu": "40 reads along each ray. Medium while moving, none afterwards."}, "mouvementReduit": "The source stays fixed, slightly above the shape.", "parametres": {"intensite": "Intensity", "longueur": "Ray length", "halo": "Source size", "teinte": "Light colour"}}, "es": {"nom": "Rayos tras la forma", "resume": "Una luz pasa por detrás de una forma y se filtra en rayos suaves sobre la imagen.", "role": "Dar profundidad a un momento clave: la fuente sigue al cursor detrás de la forma, los rayos giran con ella y luego todo se detiene.", "usages": ["Pantalla de éxito", "Apertura de una app", "Destacar contenido nuevo"], "cout": {"repos": "Ningún cálculo: la imagen queda fija.", "actif": "Una imagen WebGL por fotograma mientras la fuente se mueve.", "gpu": "40 lecturas a lo largo de cada rayo. Medio en movimiento, nulo después."}, "mouvementReduit": "La fuente queda fija, algo por encima de la forma.", "parametres": {"intensite": "Intensidad", "longueur": "Longitud de los rayos", "halo": "Tamaño de la fuente", "teinte": "Color de la luz"}}, "it": {"nom": "Raggi dietro la forma", "resume": "Una luce passa dietro una forma e filtra in raggi morbidi sull'immagine.", "role": "Dare profondità a un momento forte: la sorgente segue il cursore dietro la forma, i raggi ruotano con lei, poi tutto si ferma.", "usages": ["Schermata di successo", "Apertura di un'app", "Risalto a un nuovo contenuto"], "cout": {"repos": "Nessun calcolo: l'immagine resta ferma.", "actif": "Un'immagine WebGL per fotogramma mentre la sorgente si muove.", "gpu": "40 letture lungo ogni raggio. Medio in movimento, nullo dopo."}, "mouvementReduit": "La sorgente resta fissa, poco sopra la forma.", "parametres": {"intensite": "Intensità", "longueur": "Lunghezza dei raggi", "halo": "Dimensione della sorgente", "teinte": "Colore della luce"}}},
  vue: {
    html: `<div class="vue-rayons-volumetriques" data-fx-carte><img src="../labo/illustrations/foret.jpg" alt=""></div>`,
    css: `.vg-rayons-volumetriques .vue-rayons-volumetriques{position:relative;isolation:isolate;overflow:hidden;width:80%;aspect-ratio:16/10;border-radius:14px;background:var(--surface-raised);box-shadow:0 0 0 1px var(--border),0 14px 30px rgba(0,0,0,.24)}
.vg-rayons-volumetriques .vue-rayons-volumetriques img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block}
.vg-rayons-volumetriques.grande .vue-rayons-volumetriques{width:min(82%,500px);border-radius:20px}`,
    force: {"intensite": 1.15},
    viser: [0.34, 0.6],
  },

  monter(racine, reglages, ctx) {
    const hote = racine.matches("[data-fx-carte]") ? racine : racine.querySelector("[data-fx-carte]");
    if (!hote) return { regler() {}, rejouer() {}, detruire() {} };
    const liberer = injecter("fx-rayons-volumetriques-css", CSS);
    racine.classList.add("fx-rayons-volumetriques");
    const poser = () => {
      const c = document.createElement("canvas");
      c.className = "fx-rayons-volumetriques-toile";
      c.setAttribute("aria-hidden", "true");
      hote.append(c);
      return c;
    };
    const toile = poser();

    let r = { ...reglages };
    let pos = [...REPOS];
    let cible = [...REPOS];
    let frame = 0;
    let dernier = 0;
    let demo = 0;
    const calme = () => ctx.mouvementReduit() || Boolean(racine.closest("[data-fx-reduit]"));

    const taille = () => {
      const w = toile.clientWidth, h = toile.clientHeight;
      if (w < 2 || h < 2) return;
      const k = Math.min(window.devicePixelRatio || 1, 2, 700 / w);
      const l = Math.round(w * k), ht = Math.round(h * k);
      if (toile.width !== l || toile.height !== ht) { toile.width = l; toile.height = ht; }
    };
    const image = (t) => {
      frame = 0;
      const t0 = performance.now();
      const dt = dernier ? Math.min(50, Math.max(1, t - dernier)) : 16;
      dernier = t;
      let suite = false;
      if (demo) {
        const p = Math.min(1, (t0 - demo) / 2200);
        const a = p * p * (3 - 2 * p) * Math.PI * 2;
        const env = Math.sin(Math.PI * p);
        cible = [REPOS[0] + (0.5 - REPOS[0]) * env + 0.34 * Math.sin(a) * env, REPOS[1] + (0.5 - REPOS[1]) * env - 0.24 * Math.sin(a * 2) * env];
        if (p < 1) suite = true;
        else { demo = 0; cible = [...REPOS]; }
      }
      const fige = calme();
      if (fige) { demo = 0; cible = [...REPOS]; }
      const k = fige ? 1 : 1 - Math.exp(-dt / 110);
      pos = [pos[0] + (cible[0] - pos[0]) * k, pos[1] + (cible[1] - pos[1]) * k];
      if (Math.abs(cible[0] - pos[0]) + Math.abs(cible[1] - pos[1]) > 0.002) suite = true;
      else pos = [...cible];
      taille();
      dessiner(toile, FRAGMENT, { uM: pos, uClair: ctx.theme() === "clair" ? 1 : 0, uI: r.intensite, uL: r.longueur, uH: r.halo, uC: hex(r.teinte) });
      ctx.compter(performance.now() - t0);
      if (suite) lancer();
      else dernier = 0;
    };
    const lancer = () => {
      if (!frame) frame = requestAnimationFrame(image);
    };

    const onMove = (ev) => {
      if (calme()) return;
      const b = hote.getBoundingClientRect();
      if (!b.width || !b.height) return;
      const borne = (v) => Math.max(-0.1, Math.min(1.1, v));
      demo = 0;
      cible = [borne((ev.clientX - b.left) / b.width), borne(1 - (ev.clientY - b.top) / b.height)];
      lancer();
    };
    const onLeave = () => {
      demo = 0;
      cible = [...REPOS];
      lancer();
    };
    racine.addEventListener("pointermove", onMove, { passive: true });
    racine.addEventListener("pointerleave", onLeave);
    window.addEventListener("blur", onLeave);
    const forme = new ResizeObserver(lancer);
    forme.observe(toile);
    const theme = new MutationObserver(lancer);
    for (const n of [document.documentElement, document.body]) theme.observe(n, { attributes: true, attributeFilter: ["class", "data-theme", "data-fx-reduit"] });
    taille();
    lancer();

    return {
      regler(n) {
        r = { ...r, ...n };
        lancer();
      },
      rejouer() {
        if (!calme()) demo = performance.now();
        lancer();
      },
      detruire() {
        cancelAnimationFrame(frame);
        frame = 0;
        forme.disconnect();
        theme.disconnect();
        racine.removeEventListener("pointermove", onMove);
        racine.removeEventListener("pointerleave", onLeave);
        window.removeEventListener("blur", onLeave);
        toile.remove();
        racine.classList.remove("fx-rayons-volumetriques");
        liberer();
      },
    };
  },
};

/** feuille de style partagée entre les instances, retirée avec la dernière */
function injecter(id, css) {
  let s = document.getElementById(id);
  if (!s) {
    s = document.createElement("style");
    s.id = id;
    s.textContent = css;
    document.head.appendChild(s);
  }
  s.dataset.n = String((Number(s.dataset.n) || 0) + 1);
  return () => {
    s.dataset.n = String(Number(s.dataset.n) - 1);
    if (Number(s.dataset.n) <= 0) s.remove();
  };
}
