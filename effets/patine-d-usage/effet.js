/**
 * patine-d-usage : chaque clic polit un peu le bouton, comme une touche de clavier qui se lustre.
 * La surface est calculée par un shader : grain mat au départ, puis une zone lisse et légèrement
 * creusée au centre, qui reflète la fenêtre (en haut à gauche). `data-fx-usage` porte le nombre
 * d'usages ; l'événement `fx-patine` (detail : { cible, usage }) permet de le conserver.
 */
import { dessiner } from "../../labo/gl.js";

const CSS = `
.fx-patine-usage [data-fx-usage]{position:relative;isolation:isolate}
.fx-patine-face{position:absolute;inset:0;width:100%;height:100%;border-radius:inherit;z-index:-1;pointer-events:none}
.fx-patine-usage [data-fx-usage]>:not(canvas){opacity:calc(.6 + .4 * var(--fx-patine-u,0));transition:opacity .3s ease}
`;

const FRAGMENT = `
precision highp float;
uniform vec2 uR,uL;uniform vec3 uB;uniform float uU,uE,uG,uS,uT,uK,uV;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
void main(){
  vec2 px=gl_FragCoord.xy/uE;            // pixels d'écran, pour un grain de taille constante
  vec2 p=(gl_FragCoord.xy*2.-uR)/uR.y;   // -1..1 en hauteur
  float a=uR.x/uR.y;
  // zone usée : ovale irrégulier, un peu plus bas que le centre, là où le doigt se pose
  vec2 q=(p-vec2(0.,-.06))/vec2(a*.96,1.);
  float bord=n(p*2.1+uS)*.2+n(p*6.+uS)*.03-.11;
  float rayon=mix(.12,1.12,uU);
  float w=(1.-smoothstep(rayon-.46,rayon+.18,length(q)+bord))*smoothstep(0.,.14,uU);
  // relief : grains sur le mat, cuvette douce sur le poli
  vec2 g=vec2(n(px*1.35+uS)-n(px*1.35+uS+vec2(.9,0.)),n(px*1.35+uS)-n(px*1.35+uS+vec2(0.,.9)));
  vec3 N=normalize(vec3(g*uG*(1.-w*.97)-q*w*.11,1.));
  vec3 L=normalize(vec3(-.5,.72,1.05));
  float dif=max(dot(N,L),0.)/L.z;
  vec3 c=uB*mix(.9+.1*dif+(dif-1.)*.55,uK+(dif-1.)*.7,w);
  // sans grain, la lumière n'est plus diffusée : le poli fonce un peu (uK)
  // reflet : fenêtre allongée, vue nette dans le poli, absente du mat
  vec2 f=p-vec2(-a*.30,.34)-uL*vec2(.42,.34)-N.xy*.5;
  f=mat2(.94,-.34,.34,.94)*f;
  vec2 d=smoothstep(vec2(.62,.27),vec2(.10,.0),abs(f));
  float ref=d.x*d.y;
  float voile=exp(-dot(f,f)*1.1)*uV;
  // rayures d'usage, à peine visibles, seulement dans le reflet
  float ray=n(vec2(dot(p,vec2(.8,.6))*3.,dot(p,vec2(-.6,.8))*64.)+uS);
  c+=vec3(1.,.965,.9)*w*(ref*(.94+.12*ray)+voile)*uT;
  gl_FragColor=vec4(c,1.);
}`;

const borner = (a) => Math.max(0, Math.min(1, a));

export const effet = {
  id: "patine-d-usage",
  version: 1,
  nom: "Patine d'usage",
  famille: "matière",
  labo: true,
  resume: "Les boutons souvent utilisés se polissent comme une touche usée ; les autres restent mats.",
  role: "Retrouver ses commandes habituelles d'un coup d'œil, sans déplacer un seul bouton ni ajouter de couleur.",
  usages: ["Barre d'outils", "Palette de commandes", "Pavé de raccourcis"],
  origine: "sHADEX",
  themes: ["sombre", "clair"],
  cibles: ["[data-fx-usage=\"0\"] (boutons, avec leur nombre d'usages)"],
  icone: '<rect x="3" y="4" width="18" height="16" rx="3.500"/><ellipse cx="12" cy="12.500" rx="5.500" ry="4.200"/><path d="M9 11.600c.6-.9 1.500-1.400 2.600-1.500"/>',
  parametres: [
    { cle: "vitesse", nom: "Clics pour un poli complet", type: "plage", min: 6, max: 120, pas: 2, defaut: 40 },
    { cle: "eclat", nom: "Éclat du poli", type: "plage", min: 0.3, max: 1.5, pas: 0.05, defaut: 1 },
    { cle: "grain", nom: "Grain du mat", type: "plage", min: 0, max: 1, pas: 0.05, defaut: 0.6 },
  ],
  cout: {
    repos: "Aucun calcul : les surfaces sont dessinées une fois.",
    actif: "Une image par bouton quand le curseur passe ou qu'un clic polit la surface.",
    gpu: "Un petit shader par bouton, au plus 6 par image. Faible.",
  },
  mouvementReduit: "Le poli change d'un coup au clic et le reflet reste fixe.",
  swift: {
    piste: "SwiftUI et Metal : un [[ stitchable ]] half4 appliqué au fond du bouton par .colorEffect(ShaderLibrary.patine(.boundingRect, .float(usure))), l'usure venant d'un compteur en AppStorage par commande ; .onContinuousHover fournit la position du reflet.",
    fichier: "swiftui.swift",
  },
  textes: {
    en: {
      nom: "Wear polish",
      resume: "Buttons you use often get polished, like a worn key; the others stay matte.",
      role: "Find your usual commands at a glance, without moving a single button or adding any colour.",
      usages: ["Toolbar", "Command palette", "Shortcut pad"],
      cout: { repos: "No work: the surfaces are drawn once.", actif: "One frame per button when the pointer passes or a click polishes the surface.", gpu: "One small shader per button, 6 per frame at most. Low." },
      mouvementReduit: "The polish changes at once on click and the reflection stays still.",
      parametres: { vitesse: "Clicks for a full polish", eclat: "Polish shine", grain: "Matte grain" },
    },
    es: {
      nom: "Pátina de uso",
      resume: "Los botones más usados se pulen como una tecla gastada; los demás siguen mates.",
      role: "Encontrar de un vistazo las órdenes habituales, sin mover ni un botón ni añadir color.",
      usages: ["Barra de herramientas", "Paleta de comandos", "Panel de atajos"],
      cout: { repos: "Sin cálculo: las superficies se dibujan una vez.", actif: "Una imagen por botón cuando pasa el cursor o un clic pule la superficie.", gpu: "Un pequeño shader por botón, 6 por fotograma como máximo. Bajo." },
      mouvementReduit: "El pulido cambia de golpe al hacer clic y el reflejo no se mueve.",
      parametres: { vitesse: "Clics para un pulido completo", eclat: "Brillo del pulido", grain: "Grano del mate" },
    },
    it: {
      nom: "Patina d'uso",
      resume: "I pulsanti più usati si lucidano come un tasto consumato; gli altri restano opachi.",
      role: "Ritrovare a colpo d'occhio i comandi abituali, senza spostare un solo pulsante né aggiungere colore.",
      usages: ["Barra degli strumenti", "Tavolozza dei comandi", "Tastierino di scorciatoie"],
      cout: { repos: "Nessun calcolo: le superfici sono disegnate una volta.", actif: "Un'immagine per pulsante quando passa il cursore o un clic lucida la superficie.", gpu: "Un piccolo shader per pulsante, al massimo 6 per fotogramma. Basso." },
      mouvementReduit: "La lucidatura cambia di colpo al clic e il riflesso resta fermo.",
      parametres: { vitesse: "Clic per una lucidatura completa", eclat: "Brillantezza", grain: "Grana dell'opaco" },
    },
  },
  vue: {
    html: `<div class="pu-pave">${[
      ["0", "M9 6 4.500 10.500 9 15M4.500 10.500H14a5 5 0 0 1 0 10h-3"],
      ["72", "M12 3.500v11M7.500 10l4.500 4.500 4.500-4.500M4.500 19.500h15"],
      ["0", "M7 7h13v13H7zM4 16V4h12"],
      ["26", "M10.500 4a6.500 6.500 0 1 0 0 13 6.500 6.500 0 0 0 0-13zM15.300 15.300 20.500 20.500"],
      ["0", "M4 20l1-4L16 5l3 3L8 19zM14 7l3 3"],
      ["12", "M12 20V7M6.500 12 12 6.500 17.500 12M5 3.500h14"],
    ].map(([n, d]) => `<button type="button" data-fx-usage="${n}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg></button>`).join("")}</div>`,
    css: `
.vg-patine-d-usage .pu-pave{display:grid;grid-template-columns:repeat(3,66px);gap:9px}
.vg-patine-d-usage button{height:62px;padding:0;border:0;border-radius:13px;background:var(--control);color:var(--text-strong);cursor:pointer;display:grid;place-items:center;box-shadow:0 0 0 1px rgba(0,0,0,.28),0 2px 0 1px rgba(0,0,0,.3),0 7px 12px rgba(0,0,0,.24);transition:transform .11s ease,box-shadow .11s ease}
.vg-patine-d-usage button::after{content:"";position:absolute;inset:0;border-radius:inherit;box-shadow:inset 1px 1px 0 rgba(255,255,255,.09),inset -1px -1px 0 rgba(0,0,0,.14);pointer-events:none}
.vg-patine-d-usage button:active,.vg-patine-d-usage button.fx-enfonce{transform:translateY(2px);box-shadow:0 0 0 1px rgba(0,0,0,.28),0 0 0 1px rgba(0,0,0,.3),0 2px 5px rgba(0,0,0,.24)}
.vg-patine-d-usage button:focus-visible{outline:2px solid var(--action);outline-offset:4px}
.vg-patine-d-usage svg{width:24px;height:24px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}
[data-theme="light"] .vg-patine-d-usage button{background:var(--control-strong);box-shadow:0 0 0 1px rgba(84,66,26,.3),0 2px 0 1px rgba(84,66,26,.34),0 7px 12px rgba(84,66,26,.2)}
[data-theme="light"] .vg-patine-d-usage button:active,[data-theme="light"] .vg-patine-d-usage button.fx-enfonce{box-shadow:0 0 0 1px rgba(84,66,26,.3),0 2px 5px rgba(84,66,26,.22)}
[data-theme="light"] .vg-patine-d-usage button::after{box-shadow:inset 1px 1px 0 rgba(255,255,255,.5),inset -1px -1px 0 rgba(84,66,26,.14)}
.vg-patine-d-usage.grande .pu-pave{grid-template-columns:repeat(3,136px);gap:18px}
.vg-patine-d-usage.grande button{height:122px;border-radius:24px}
.vg-patine-d-usage.grande svg{width:42px;height:42px;stroke-width:1.5}`,
  },

  monter(racine, reglages, ctx) {
    const liberer = injecter("fx-patine-d-usage-css", CSS);
    racine.classList.add("fx-patine-usage");
    let r = { ...reglages };
    const touches = Array.from(racine.querySelectorAll("[data-fx-usage]")).map((el, i) => {
      const face = document.createElement("canvas");
      face.className = "fx-patine-face";
      face.setAttribute("aria-hidden", "true");
      el.prepend(face);
      return { el, face, depart: el.dataset.fxUsage, usage: Number(el.dataset.fxUsage) || 0, vu: 0, graine: 3.7 + i * 11.3, sale: true, minuterie: 0 };
    });
    // au-delà d'un certain usage, chaque clic compte de moins en moins
    const usure = (n) => 1 - Math.exp((-2.4 * n) / r.vitesse);

    let image = 0, avant = 0, scene = null, lumiere = [0, 0], voulue = [0, 0], teintes = null;

    const lireTeinte = () => {
      teintes = touches.map(({ el }) => {
        const c = getComputedStyle(el).backgroundColor.match(/[\d.]+/g)?.map(Number) ?? [44, 44, 49];
        return c.slice(0, 3).map((v) => v / 255);
      });
      touches.forEach((t) => (t.sale = true));
    };
    const peindre = () => {
      if (!teintes) lireTeinte();
      const clair = ctx.theme() === "clair";
      touches.forEach((t, i) => {
        if (!t.sale) return;
        const { offsetWidth: l, offsetHeight: h } = t.el;
        if (!l) return;
        const e = Math.min(devicePixelRatio || 1, 700 / l);
        const L = Math.round(l * e), H = Math.round(h * e);
        if (t.face.width !== L || t.face.height !== H) { t.face.width = L; t.face.height = H; }
        dessiner(t.face, FRAGMENT, { uB: teintes[i], uU: t.vu, uE: e, uG: r.grain * (clair ? 0.34 : 0.85), uS: t.graine, uT: r.eclat * (clair ? 0.2 : 0.34), uL: lumiere, uK: clair ? 0.955 : 0.96, uV: clair ? 0.62 : 0.34 });
        t.el.style.setProperty("--fx-patine-u", borner(t.vu * 1.4).toFixed(3));
        t.sale = false;
      });
    };
    const animer = () => { if (!image) { avant = 0; image = requestAnimationFrame(pas); } };
    function pas(t) {
      const debut = performance.now();
      const dt = avant ? Math.min(0.05, (t - avant) / 1000) : 1 / 60;
      avant = t;
      let encore = false;
      if (scene) {
        scene.t0 ??= t;
        while (scene.i < scene.clics.length && t - scene.t0 >= scene.clics[scene.i].a) {
          const { touche, usage } = scene.clics[scene.i++];
          enfoncer(touche);
          touche.usage = usage;
        }
        if (scene.i >= scene.clics.length) scene = null;
        encore = true;
      }
      const f = 1 - Math.exp(-dt / 0.09);
      const [dx, dy] = [voulue[0] - lumiere[0], voulue[1] - lumiere[1]];
      const bouge = Math.abs(dx) + Math.abs(dy) > 0.002;
      if (bouge) { lumiere = [lumiere[0] + dx * f, lumiere[1] + dy * f]; encore = true; }
      for (const c of touches) {
        const u = usure(c.usage);
        if (Math.abs(u - c.vu) > 0.001) { c.vu += (u - c.vu) * f; if (Math.abs(u - c.vu) < 0.002) c.vu = u; c.sale = true; encore = true; }
        if (bouge && c.vu > 0) c.sale = true;
      }
      peindre();
      image = encore ? requestAnimationFrame(pas) : 0;
      ctx.compter(performance.now() - debut);
    }
    /** affiche tout de suite l'état voulu, sans animation */
    const poser = () => { touches.forEach((c) => { c.vu = usure(c.usage); c.sale = true; }); peindre(); };
    const enfoncer = (c) => {
      clearTimeout(c.minuterie);
      c.el.classList.add("fx-enfonce");
      c.minuterie = setTimeout(() => c.el.classList.remove("fx-enfonce"), 95);
    };
    const arreter = () => {
      cancelAnimationFrame(image);
      image = 0;
      scene = null;
      touches.forEach((c) => { clearTimeout(c.minuterie); c.el.classList.remove("fx-enfonce"); });
    };

    const ecoute = new AbortController();
    const o = { signal: ecoute.signal };
    racine.addEventListener("click", (e) => {
      const c = touches.find((x) => x.el.contains(e.target));
      if (!c) return;
      c.usage++;
      c.el.dataset.fxUsage = String(c.usage);
      racine.dispatchEvent(new CustomEvent("fx-patine-usage", { detail: { cible: c.el, usage: c.usage } }));
      if (ctx.mouvementReduit()) poser(); else animer();
    }, o);
    racine.addEventListener("pointermove", (e) => {
      if (ctx.mouvementReduit()) return;
      const b = racine.getBoundingClientRect();
      voulue = [((e.clientX - b.left) / b.width) * 2 - 1, 1 - ((e.clientY - b.top) / b.height) * 2];
      animer();
    }, o);
    racine.addEventListener("pointerleave", () => { voulue = [0, 0]; animer(); }, o);

    const themes = new MutationObserver(() => { lireTeinte(); peindre(); });
    themes.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    const taille = new ResizeObserver(() => { touches.forEach((c) => (c.sale = true)); if (!image) peindre(); });
    touches.forEach((c) => taille.observe(c.el));
    poser();

    return {
      regler(n) {
        r = { ...r, ...n };
        poser();
      },
      /* les boutons repartent mats, puis des clics répétés les polissent jusqu'à leur usage */
      rejouer() {
        arreter();
        touches.forEach((c) => (c.usage = Number(c.el.dataset.fxUsage) || 0));
        if (ctx.mouvementReduit()) { poser(); return; }
        const usees = touches.filter((c) => c.usage > 0).sort((a, b) => b.usage - a.usage);
        const max = usees[0]?.usage || 1, clics = [];
        usees.forEach((c, k) => {
          const n = Math.max(2, Math.round(9 * Math.sqrt(c.usage / max)));
          for (let i = 1; i <= n; i++) clics.push({ touche: c, usage: (c.usage * i) / n, a: 260 + ((i - 0.5 + k * 0.23) / n) * 1900 });
          c.usage = 0;
        });
        clics.sort((a, b) => a.a - b.a);
        touches.forEach((c) => { c.vu = usure(c.usage); c.sale = true; });
        scene = { clics, i: 0 };
        animer();
      },
      detruire() {
        arreter();
        ecoute.abort();
        themes.disconnect();
        taille.disconnect();
        for (const c of touches) {
          c.face.remove();
          c.el.dataset.fxUsage = c.depart;
          c.el.style.removeProperty("--fx-patine-u");
        }
        racine.classList.remove("fx-patine-usage");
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
