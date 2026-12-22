/**
 * hologramme : film holographique irisé posé sur une carte illustrée, dont les couleurs glissent avec l'inclinaison.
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
uniform float uI;uniform float uB;uniform float uP;
vec3 spectre(float t){return .5+.5*cos(6.2832*(t+vec3(0.,.33,.67)));}
void main(){
 vec2 uv=gl_FragCoord.xy/uR;float a=uR.x/uR.y;float px=1./uR.y;
 vec2 p=(uv-.5)*vec2(a,1.);vec2 t=uM-.5;
 float onde=bruit(p*3.+t*.8)*.35;
 float phase=dot(p,normalize(vec2(.8,.6)))*uB+dot(t,vec2(1.3,.9))+onde;
 float lame=pow(.5+.5*sin(6.2832*(phase*.9+.15)),3.);
 float los=(abs(p.x)*1.45+abs(p.y))-.24;
 float an=min(abs(length(p)-.29),abs(length(p)-.325))-.004;
 float dedans=1.-smoothstep(-px,px,los);float traits=1.-smoothstep(-px,px,an);
 vec2 g=mat2(.707,-.707,.707,.707)*(p*26.);
 float maille=.5+.5*sin(g.x*3.1416)*sin(g.y*3.1416);
 /* fondu en mode écran : noir = image intacte */
 vec3 col=spectre(phase)*uI*(.08+.55*lame)*(.75+.25*maille);
 vec3 embleme=spectre(phase*1.8+.35+length(p)*1.2-dot(t,vec2(.8,1.1)));
 col+=embleme*(dedans*(.3+.25*maille)+traits*.55)*uI;
 vec2 cel=floor(gl_FragCoord.xy*130./uR.y);float s=h21(cel);
 float eclat=step(.965,s)*pow(.5+.5*cos(s*91.+dot(t,vec2(17.,13.))),12.);
 col+=eclat*uP*mix(spectre(s*7.),vec3(1.),.5);
 float bande=dot(p,normalize(vec2(.9,.45)))-dot(t,vec2(.9,.7));
 col+=exp(-bande*bande*38.)*.17;
 col+=(1.-smoothstep(0.,px*1.5,abs(boite(p,vec2(a,1.)*.5-.035,.04))))*.25;
 gl_FragColor=vec4(clamp(col,0.,1.),1.);
}`;

const REPOS = [0.32, 0.7];

const CSS = `
.fx-hologramme .fx-hologramme-toile{position:absolute;inset:0;width:100%;height:100%;display:block;border-radius:inherit;pointer-events:none;mix-blend-mode:screen}
`;

export const effet = {
  id: "hologramme",
  version: 1,
  nom: "Film holographique",
  famille: "lumière",
  resume: "Des irisations glissent sur la carte selon son inclinaison.",
  role: "Signaler une carte rare ou une édition spéciale. La carte penche vers le curseur et les couleurs changent comme sur un vrai film diffractant.",
  usages: ["Carte de collection rare", "Licence à vie", "Jaquette d'édition spéciale"],
  origine: "sHADEX",
  themes: ["sombre", "clair"],
  cibles: ["[data-fx-carte]", "img"],
  icone: "<rect x=\"5\" y=\"3\" width=\"14\" height=\"18\" rx=\"2.5\"/><path d=\"M5 14l14-8M5 19l14-8\"/>",
  parametres: [
    {"cle": "intensite", "nom": "Intensité des irisations", "type": "plage", "min": 0.2, "max": 1, "pas": 0.05, "defaut": 0.6},
    {"cle": "bandes", "nom": "Serrage des bandes", "type": "plage", "min": 0.5, "max": 3, "pas": 0.1, "defaut": 1.4},
    {"cle": "angle", "nom": "Inclinaison", "type": "plage", "min": 0, "max": 14, "pas": 0.5, "defaut": 8, "unite": "°"},
    {"cle": "paillettes", "nom": "Paillettes", "type": "plage", "min": 0, "max": 1, "pas": 0.05, "defaut": 0.4},
  ],
  cout: {
    repos: "Aucun calcul : l'image reste figée.",
    actif: "Une image WebGL et deux variables CSS par trame pendant que la carte s'incline.",
    gpu: "Un passage, un bruit et quelques cosinus par pixel, fondu en mode écran. Faible.",
  },
  mouvementReduit: "La carte reste à plat, avec une irisation fixe.",
  swift: {
    piste: "Metal : .colorEffect(ShaderLibrary.hologramme(.float2(taille), .float2(inclinaison))) sur la carte, avec .rotation3DEffect pour la pencher ; position par .onContinuousHover.",
    fichier: "swiftui.swift",
  },
  textes: {"en": {"nom": "Holographic film", "resume": "Iridescent colours glide across the card as it tilts.", "role": "Mark a rare card or a special edition. The card tilts toward the pointer and the colours shift like a real diffraction film.", "usages": ["Rare collectible card", "Lifetime license", "Special edition cover"], "cout": {"repos": "No computation: the image stays still.", "actif": "One WebGL image and two CSS variables per frame while the card tilts.", "gpu": "One pass, one noise read and a few cosines per pixel, screen blended. Low."}, "mouvementReduit": "The card stays flat, with fixed iridescence.", "parametres": {"intensite": "Iridescence strength", "bandes": "Band density", "angle": "Tilt", "paillettes": "Sparkles"}}, "es": {"nom": "Película holográfica", "resume": "Los tonos irisados se deslizan por la tarjeta según su inclinación.", "role": "Señalar una tarjeta rara o una edición especial. La tarjeta se inclina hacia el cursor y los colores cambian como en una película difractante.", "usages": ["Tarjeta de colección rara", "Licencia de por vida", "Carátula de edición especial"], "cout": {"repos": "Ningún cálculo: la imagen queda fija.", "actif": "Una imagen WebGL y dos variables CSS por fotograma mientras la tarjeta se inclina.", "gpu": "Una pasada, un ruido y unos pocos cosenos por píxel, en modo trama. Bajo."}, "mouvementReduit": "La tarjeta queda plana, con una irisación fija.", "parametres": {"intensite": "Intensidad del irisado", "bandes": "Densidad de bandas", "angle": "Inclinación", "paillettes": "Destellos"}}, "it": {"nom": "Pellicola olografica", "resume": "Le iridescenze scorrono sulla scheda secondo l'inclinazione.", "role": "Segnalare una scheda rara o un'edizione speciale. La scheda si inclina verso il cursore e i colori cambiano come su una vera pellicola diffrangente.", "usages": ["Scheda da collezione rara", "Licenza a vita", "Copertina di un'edizione speciale"], "cout": {"repos": "Nessun calcolo: l'immagine resta ferma.", "actif": "Un'immagine WebGL e due variabili CSS per fotogramma mentre la scheda si inclina.", "gpu": "Un passaggio, un rumore e pochi coseni per pixel, fusi in modalità schermo. Basso."}, "mouvementReduit": "La scheda resta piatta, con un'iridescenza fissa.", "parametres": {"intensite": "Intensità dell'iridescenza", "bandes": "Fittezza delle bande", "angle": "Inclinazione", "paillettes": "Scintillii"}}},
  vue: {
    html: `<div class="vue-hologramme" data-fx-carte><img src="../labo/illustrations/ville.jpg" alt=""></div>`,
    css: `.vg-hologramme .vue-hologramme{position:relative;isolation:isolate;overflow:hidden;width:40%;aspect-ratio:5/7;border-radius:14px;background:var(--surface-raised);box-shadow:0 0 0 1px var(--border),0 14px 30px rgba(0,0,0,.24)}
.vg-hologramme .vue-hologramme img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block}
.vg-hologramme.grande .vue-hologramme{width:min(40%,250px);border-radius:20px}
.vg-hologramme .vue-hologramme{transform:perspective(900px) rotateX(var(--fx-holo-rx,0deg)) rotateY(var(--fx-holo-ry,0deg))}`,
    force: {"intensite": 0.85},
    viser: [0.76, 0.3],
  },

  monter(racine, reglages, ctx) {
    const hote = racine.matches("[data-fx-carte]") ? racine : racine.querySelector("[data-fx-carte]");
    if (!hote) return { regler() {}, rejouer() {}, detruire() {} };
    const liberer = injecter("fx-hologramme-css", CSS);
    racine.classList.add("fx-hologramme");
    const poser = () => {
      const c = document.createElement("canvas");
      c.className = "fx-hologramme-toile";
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
    /* la carte ne penche que pendant le geste : au repos elle revient à plat */
    let actif = false;
    let pente = 0;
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
      const vise = fige || !(actif || demo) ? 0 : 1;
      pente += (vise - pente) * k;
      if (Math.abs(vise - pente) > 0.005) suite = true;
      else pente = vise;
      hote.style.setProperty("--fx-holo-ry", `${((pos[0] - 0.5) * r.angle * pente).toFixed(2)}deg`);
      hote.style.setProperty("--fx-holo-rx", `${((pos[1] - 0.5) * r.angle * pente).toFixed(2)}deg`);
      taille();
      dessiner(toile, FRAGMENT, { uM: pos, uClair: ctx.theme() === "clair" ? 1 : 0, uI: r.intensite, uB: r.bandes, uP: r.paillettes });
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
      actif = true;
      cible = [borne((ev.clientX - b.left) / b.width), borne(1 - (ev.clientY - b.top) / b.height)];
      lancer();
    };
    const onLeave = () => {
      demo = 0;
      actif = false;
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
        racine.classList.remove("fx-hologramme");
        hote.style.removeProperty("--fx-holo-rx");
        hote.style.removeProperty("--fx-holo-ry");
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
