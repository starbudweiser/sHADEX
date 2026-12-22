/**
 * metal-brosse : image imprimée sur aluminium brossé, dont le reflet anisotrope, étiré en travers du fil, suit le curseur.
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
uniform float uF;uniform float uG;uniform float uN;uniform vec3 uC;
void main(){
 vec2 uv=gl_FragCoord.xy/uR;float a=uR.x/uR.y;
 vec2 p=(uv-.5)*vec2(a,1.);vec2 m=(uM-.5)*vec2(a,1.);
 float y=gl_FragCoord.y*350./uR.y;
 float fil=bruit(vec2(p.x*2.5,y*.9))*.5+bruit(vec2(p.x*9.+7.,y*.47))*.3+bruit(vec2(p.x*34.,y*1.7))*.2-.5;
 vec3 N=vec3(0.,0.,1.);
 vec3 T=normalize(vec3(1.,0.,fil*uN*.45));
 vec3 Lu=normalize(vec3(m-p,.55));vec3 H=normalize(Lu+vec3(0.,0.,1.));
 float th=dot(T,H),nh=max(dot(N,H),0.);
 float aniso=exp(-th*th/(uG*uG*.22))*pow(nh,7.);
 float large=exp(-th*th/(uG*uG*2.))*pow(nh,3.);
 /* lumière douce : gris .5 = image inchangée */
 vec3 col=vec3(.45)+(uC-.68)*.3+fil*uN*.3+.04*(uv.y-.5);
 col+=uF*(aniso*(.42+fil*uN*.5)*vec3(1.,.98,.95)+large*.1*uC);
 float bord=boite(p,vec2(a,1.)*.5,.075);
 col+=smoothstep(-.022,-.002,bord)*(dot(normalize(p+.0001),normalize(m-p+.0001))*.3+.08);
 col+=(h21(gl_FragCoord.xy)-.5)*.012;
 gl_FragColor=vec4(clamp(col,0.,1.),1.);
}`;

const REPOS = [0.34, 0.68];

const CSS = `
.fx-metal-brosse .fx-metal-brosse-toile{position:absolute;inset:0;width:100%;height:100%;display:block;border-radius:inherit;pointer-events:none;mix-blend-mode:hard-light}
`;

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);

export const effet = {
  id: "metal-brosse",
  version: 1,
  nom: "Aluminium brossé",
  famille: "matière",
  resume: "Une image sur aluminium brossé, dont le reflet étiré suit le curseur.",
  role: "Donner à une image mise en avant la matière d'un tirage sur métal. Le reflet s'étire en travers du brossage et se pose dès que la souris s'arrête.",
  usages: ["Carte de licence", "Jaquette mise en avant", "En-tête d'un réglage matériel"],
  origine: "sHADEX",
  themes: ["sombre", "clair"],
  cibles: ["[data-fx-carte]", "img"],
  icone: "<rect x=\"3\" y=\"5\" width=\"18\" height=\"14\" rx=\"2.5\"/><path d=\"M6 9h9M8 12h11M6 15h8\"/>",
  parametres: [
    {"cle": "force", "nom": "Force du reflet", "type": "plage", "min": 0.2, "max": 1.4, "pas": 0.05, "defaut": 0.8},
    {"cle": "rugosite", "nom": "Étalement du reflet", "type": "plage", "min": 0.08, "max": 0.5, "pas": 0.01, "defaut": 0.22},
    {"cle": "grain", "nom": "Profondeur du fil", "type": "plage", "min": 0, "max": 1, "pas": 0.05, "defaut": 0.5},
    {"cle": "teinte", "nom": "Teinte du métal", "type": "couleur", "defaut": "#aeb4bc"},
  ],
  cout: {
    repos: "Aucun calcul : l'image reste figée.",
    actif: "Une image WebGL par trame tant que le reflet rejoint le curseur.",
    gpu: "Un passage simple, trois lectures de bruit par pixel, puis un fondu avec l'image. Faible.",
  },
  mouvementReduit: "Le reflet reste fixe, en haut à gauche.",
  swift: {
    piste: "Metal : fonction de fragment appelée par .layerEffect sur l'image (ShaderLibrary.metalBrosse), position par .onContinuousHover, amortie par .spring.",
    fichier: "swiftui.swift",
  },
  textes: {"en": {"nom": "Brushed aluminium", "resume": "A picture on brushed aluminium, with a stretched highlight that follows the pointer.", "role": "Give a featured picture the feel of a print on metal. The highlight stretches across the grain and settles as soon as the mouse stops.", "usages": ["License card", "Featured cover art", "Hardware setting header"], "cout": {"repos": "No computation: the image stays still.", "actif": "One WebGL image per frame while the highlight catches up with the pointer.", "gpu": "A simple pass, three noise reads per pixel, then a blend with the picture. Low."}, "mouvementReduit": "The highlight stays fixed at the top left.", "parametres": {"force": "Highlight strength", "rugosite": "Highlight spread", "grain": "Grain depth", "teinte": "Metal tint"}}, "es": {"nom": "Aluminio cepillado", "resume": "Una imagen sobre aluminio cepillado, con un reflejo alargado que sigue al cursor.", "role": "Dar a una imagen destacada el tacto de una copia sobre metal. El reflejo se estira a través del cepillado y se asienta cuando el ratón se detiene.", "usages": ["Tarjeta de licencia", "Carátula destacada", "Cabecera de un ajuste de hardware"], "cout": {"repos": "Ningún cálculo: la imagen queda fija.", "actif": "Una imagen WebGL por fotograma mientras el reflejo alcanza al cursor.", "gpu": "Una pasada sencilla, tres lecturas de ruido por píxel y una fusión con la imagen. Bajo."}, "mouvementReduit": "El reflejo queda fijo arriba a la izquierda.", "parametres": {"force": "Intensidad del reflejo", "rugosite": "Extensión del reflejo", "grain": "Profundidad del cepillado", "teinte": "Tono del metal"}}, "it": {"nom": "Alluminio spazzolato", "resume": "Un'immagine su alluminio spazzolato, con un riflesso allungato che segue il cursore.", "role": "Dare a un'immagine in evidenza la materia di una stampa su metallo. Il riflesso si allunga di traverso alla spazzolatura e si posa quando il mouse si ferma.", "usages": ["Scheda di licenza", "Copertina in evidenza", "Intestazione di un'impostazione hardware"], "cout": {"repos": "Nessun calcolo: l'immagine resta ferma.", "actif": "Un'immagine WebGL per fotogramma mentre il riflesso raggiunge il cursore.", "gpu": "Un passaggio semplice, tre letture di rumore per pixel e una fusione con l'immagine. Basso."}, "mouvementReduit": "Il riflesso resta fisso in alto a sinistra.", "parametres": {"force": "Forza del riflesso", "rugosite": "Ampiezza del riflesso", "grain": "Profondità della spazzolatura", "teinte": "Tinta del metallo"}}},
  vue: {
    html: `<div class="vue-metal-brosse" data-fx-carte><img src="../labo/illustrations/montagne.jpg" alt=""></div>`,
    css: `.vg-metal-brosse .vue-metal-brosse{position:relative;isolation:isolate;overflow:hidden;width:78%;aspect-ratio:8/5;border-radius:14px;background:var(--surface-raised);box-shadow:0 0 0 1px var(--border),0 14px 30px rgba(0,0,0,.24)}
.vg-metal-brosse .vue-metal-brosse img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block}
.vg-metal-brosse.grande .vue-metal-brosse{width:min(74%,440px);border-radius:20px}`,
    force: {"force": 1.1},
    viser: [0.66, 0.3],
  },

  monter(racine, reglages, ctx) {
    const hote = racine.matches("[data-fx-carte]") ? racine : racine.querySelector("[data-fx-carte]");
    if (!hote) return { regler() {}, rejouer() {}, detruire() {} };
    const liberer = injecter("fx-metal-brosse-css", CSS);
    racine.classList.add("fx-metal-brosse");
    const poser = () => {
      const c = document.createElement("canvas");
      c.className = "fx-metal-brosse-toile";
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
      dessiner(toile, FRAGMENT, { uM: pos, uClair: ctx.theme() === "clair" ? 1 : 0, uF: r.force, uG: r.rugosite, uN: r.grain, uC: hex(r.teinte) });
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
        racine.classList.remove("fx-metal-brosse");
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
