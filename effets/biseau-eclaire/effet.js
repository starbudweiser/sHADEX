/**
 * biseau-eclaire : médaillon en relief frappé dans une image par carte de normales, éclairé par le curseur avec ombres portées.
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
uniform float uP;uniform float uL;uniform float uO;uniform vec3 uC;
float relief(vec2 p){
 float r=length(p);
 float jonc=clamp(1.-abs(r-.36)/.045,0.,1.);
 float h=sqrt(jonc*(2.-jonc))*.035;
 float g=atan(p.y,p.x);
 float ray=.19+.065*pow(abs(cos(g*4.)),2.5);
 h+=clamp((ray-r)/.075,0.,1.)*.04;
 h+=sqrt(max(0.,1.-r*r/.0056))*.035;
 float perle=length(vec2((fract(g*24./6.2832)-.5)*r*.2618,r-.285));
 h+=sqrt(max(0.,1.-perle*perle/.00025))*.012;
 return h*uP;
}
void main(){
 vec2 uv=gl_FragCoord.xy/uR;float a=uR.x/uR.y;float e=1.5/uR.y;
 vec2 p=(uv-.5)*vec2(a,1.);vec2 m=(uM-.5)*vec2(a,1.);
 float h=relief(p);
 vec3 N=normalize(vec3(relief(p-vec2(e,0.))-relief(p+vec2(e,0.)),relief(p-vec2(0.,e))-relief(p+vec2(0.,e)),2.*e));
 vec3 lv=vec3(m,uL)-vec3(p,h);vec3 Lu=normalize(lv);
 float ombre=0.;
 for(int i=1;i<=14;i++){float k=float(i)/14.*.2;
  vec3 q=vec3(p,h)+Lu*k/max(length(Lu.xy),.2);
  ombre=max(ombre,clamp((relief(q.xy)-q.z)*90.,0.,1.)*(1.-float(i)/18.));}
 float som=1.-ombre*uO;
 float att=1./(1.+dot(lv.xy,lv.xy)*1.3);
 vec3 H=normalize(Lu+vec3(0.,0.,1.));
 float spec=pow(max(dot(N,H),0.),48.)*som*smoothstep(.001,.006,h);
 /* écart à une surface plate : gris .5 = image inchangée */
 float ecart=(dot(N,Lu)*som-Lu.z)*.55;
 vec3 col=vec3(.5+ecart)+(att-.55)*.34*uC+(uC-.8)*.12+spec*.4*uC;
 col+=smoothstep(.001,.008,h)*.05;
 col+=(h21(gl_FragCoord.xy)-.5)*.012;
 gl_FragColor=vec4(clamp(col,0.,1.),1.);
}`;

const REPOS = [0.18, 0.84];

const CSS = `
.fx-biseau-eclaire .fx-biseau-eclaire-toile{position:absolute;inset:0;width:100%;height:100%;display:block;border-radius:inherit;pointer-events:none;mix-blend-mode:hard-light}
`;

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);

export const effet = {
  id: "biseau-eclaire",
  version: 1,
  nom: "Relief gravé",
  famille: "matière",
  resume: "Le curseur devient une lampe rasante sur un médaillon frappé dans l'image.",
  role: "Faire sentir le volume d'un sceau posé sur une image, sans 3D : la lumière suit la souris, les biseaux s'allument et les ombres tournent.",
  usages: ["Emblème d'un écran d'accueil", "Récompense obtenue", "Sceau d'authenticité"],
  origine: "sHADEX",
  themes: ["sombre", "clair"],
  cibles: ["[data-fx-carte]", "img"],
  icone: "<circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"M12 7l5 5-5 5-5-5z\"/>",
  parametres: [
    {"cle": "profondeur", "nom": "Profondeur du relief", "type": "plage", "min": 0.3, "max": 2, "pas": 0.05, "defaut": 1},
    {"cle": "lumiere", "nom": "Hauteur de la lampe", "type": "plage", "min": 0.15, "max": 0.9, "pas": 0.01, "defaut": 0.38},
    {"cle": "ombre", "nom": "Ombres portées", "type": "plage", "min": 0, "max": 1, "pas": 0.05, "defaut": 0.65},
    {"cle": "teinte", "nom": "Teinte de la lumière", "type": "couleur", "defaut": "#ffe8c8"},
  ],
  cout: {
    repos: "Aucun calcul : l'image reste figée.",
    actif: "Une image WebGL par trame tant que la lumière se déplace.",
    gpu: "Normales calculées au vol et 14 pas d'ombre par pixel. Moyen pendant le geste, nul ensuite.",
  },
  mouvementReduit: "La lumière reste fixe, en haut à gauche.",
  swift: {
    piste: "Metal : fonction de fragment avec la hauteur calculée par distance signée, appelée par .layerEffect sur l'image ; position de la lampe par .onContinuousHover.",
    fichier: "swiftui.swift",
  },
  textes: {"en": {"nom": "Carved relief", "resume": "The pointer becomes a raking lamp over a medallion struck into the picture.", "role": "Make a seal on a picture feel solid without 3D: the light follows the mouse, bevels catch it and shadows turn.", "usages": ["Welcome screen emblem", "Earned reward", "Authenticity seal"], "cout": {"repos": "No computation: the image stays still.", "actif": "One WebGL image per frame while the light moves.", "gpu": "Normals computed on the fly and 14 shadow steps per pixel. Medium during the gesture, none afterwards."}, "mouvementReduit": "The light stays fixed at the top left.", "parametres": {"profondeur": "Relief depth", "lumiere": "Lamp height", "ombre": "Cast shadows", "teinte": "Light tint"}}, "es": {"nom": "Relieve grabado", "resume": "El cursor se convierte en una lámpara rasante sobre un medallón acuñado en la imagen.", "role": "Dar volumen a un sello sobre una imagen sin 3D: la luz sigue al ratón, los biseles se encienden y las sombras giran.", "usages": ["Emblema de la pantalla de inicio", "Recompensa obtenida", "Sello de autenticidad"], "cout": {"repos": "Ningún cálculo: la imagen queda fija.", "actif": "Una imagen WebGL por fotograma mientras la luz se mueve.", "gpu": "Normales calculadas al vuelo y 14 pasos de sombra por píxel. Medio durante el gesto, nulo después."}, "mouvementReduit": "La luz queda fija arriba a la izquierda.", "parametres": {"profondeur": "Profundidad del relieve", "lumiere": "Altura de la lámpara", "ombre": "Sombras proyectadas", "teinte": "Tono de la luz"}}, "it": {"nom": "Rilievo inciso", "resume": "Il cursore diventa una lampada radente su un medaglione coniato nell'immagine.", "role": "Far sentire il volume di un sigillo su un'immagine senza 3D: la luce segue il mouse, i bisellati si accendono e le ombre ruotano.", "usages": ["Emblema della schermata iniziale", "Premio ottenuto", "Sigillo di autenticità"], "cout": {"repos": "Nessun calcolo: l'immagine resta ferma.", "actif": "Un'immagine WebGL per fotogramma mentre la luce si muove.", "gpu": "Normali calcolate al volo e 14 passi d'ombra per pixel. Medio durante il gesto, nullo dopo."}, "mouvementReduit": "La luce resta fissa in alto a sinistra.", "parametres": {"profondeur": "Profondità del rilievo", "lumiere": "Altezza della lampada", "ombre": "Ombre portate", "teinte": "Tinta della luce"}}},
  vue: {
    html: `<div class="vue-biseau-eclaire" data-fx-carte><img src="../labo/illustrations/abstrait.jpg" alt=""></div>`,
    css: `.vg-biseau-eclaire .vue-biseau-eclaire{position:relative;isolation:isolate;overflow:hidden;width:58%;aspect-ratio:1/1;border-radius:14px;background:var(--surface-raised);box-shadow:0 0 0 1px var(--border),0 14px 30px rgba(0,0,0,.24)}
.vg-biseau-eclaire .vue-biseau-eclaire img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block}
.vg-biseau-eclaire.grande .vue-biseau-eclaire{width:min(54%,330px);border-radius:20px}`,
    force: {"profondeur": 1.3},
    viser: [0.86, 0.72],
  },

  monter(racine, reglages, ctx) {
    const hote = racine.matches("[data-fx-carte]") ? racine : racine.querySelector("[data-fx-carte]");
    if (!hote) return { regler() {}, rejouer() {}, detruire() {} };
    const liberer = injecter("fx-biseau-eclaire-css", CSS);
    racine.classList.add("fx-biseau-eclaire");
    const poser = () => {
      const c = document.createElement("canvas");
      c.className = "fx-biseau-eclaire-toile";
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
      dessiner(toile, FRAGMENT, { uM: pos, uClair: ctx.theme() === "clair" ? 1 : 0, uP: r.profondeur, uL: r.lumiere, uO: r.ombre, uC: hex(r.teinte) });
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
        racine.classList.remove("fx-biseau-eclaire");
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
