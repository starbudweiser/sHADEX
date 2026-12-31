/**
 * buee-de-discretion : les valeurs sensibles sont derrière une vitre embuée ; le curseur essuie, puis la
 * buée se reforme par les bords. Au repos la toile est opaque : elle ne contient qu'une version du
 * texte réduite à quelques dizaines de cases, donc illisible, même en agrandissant une capture.
 * La trace essuyée vit dans une petite grille calculée ici ; le shader en tire buée, gouttes et bords mouillés.
 */
import { dessiner, oublier } from "../../labo/gl.js";

const CSS = `
.fx-buee [data-fx-buee]{position:relative;isolation:isolate}
.fx-buee-vitre{position:absolute;inset:0;width:100%;height:100%;border-radius:inherit;pointer-events:none;z-index:2}
.fx-buee [data-fx-buee]:focus-visible{outline:2px solid var(--action);outline-offset:3px}
`;

const FRAGMENT = `
precision highp float;
uniform vec2 uR;uniform sampler2D uT,uM;uniform float uE,uC,uF;uniform vec3 uN;uniform vec4 uA,uB;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec2 h2(vec2 p){return vec2(h(p),h(p+17.3));}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
// gouttes : une par case au plus ; renvoie (pente x, pente y, présence)
vec3 gouttes(vec2 px,float cote,float part){
  vec2 c=floor(px/cote),f=fract(px/cote);vec3 r=vec3(0.);
  vec2 o=h2(c);if(h(c+3.7)<part){float R=.10+.20*h(c+9.1);vec2 d=(f-.36-.28*o)/vec2(R,R*1.12);float l=length(d);
    float m=1.-smoothstep(.78,1.,l);r=vec3(d*m,m);}
  return r;
}
void main(){
  vec2 px=vec2(gl_FragCoord.x,uR.y-gl_FragCoord.y)/uE,uv=gl_FragCoord.xy/uR;
  float bruit=n(px*.09)*.6+n(px*.33)*.3+n(px*.9)*.1;
  float m=texture2D(uM,uv).r;
  // bord irrégulier : la buée tient par petites nappes
  float s=m+(bruit-.5)*.42*smoothstep(.02,.3,m);
  float net=smoothstep(.40,.56,s);
  float mouille=smoothstep(.16,.42,s)*(1.-smoothstep(.46,.72,s));
  // pente du bord essuyé, pour l'éclairer d'un côté
  vec2 e=vec2(2.2*uE)/uR;
  vec2 g=vec2(texture2D(uM,uv+vec2(e.x,0.)).r-texture2D(uM,uv-vec2(e.x,0.)).r,texture2D(uM,uv+vec2(0.,e.y)).r-texture2D(uM,uv-vec2(0.,e.y)).r);
  // buée : contenu très flou, voile laiteux inégal, piqué de microgouttes
  vec3 fond=texture2D(uT,uv).rgb;
  float nappe=.86+.26*(n(px*.012+4.)*.7+n(px*.035)*.3)+.10*uv.y;
  vec3 c=mix(fond,uN,clamp(uF*nappe,0.,1.));
  c+=(h(floor(px*1.8))-.5)*.016;
  vec2 L=vec2(-.62,-.78); // lumière en haut à gauche (y vers le bas)
  // condensation très fine, puis quelques vraies gouttes, claires comme de petites loupes
  vec3 p1=gouttes(px,4.6,.6);
  c+=dot(p1.xy,L)*mix(.017,.022,uC);
  vec3 p2=gouttes(px+31.,13.,.2),p3=gouttes(px+77.,31.,.2*(1.-net));
  for(int i=0;i<2;i++){vec3 q=i==0?p2:p3;float f=i==0?.45:1.,l=length(q.xy);
    vec3 eau=mix(fond,uN,.55)*mix(.86,.93,uC)+vec3(.13)*smoothstep(.35,.95,-dot(q.xy,L))*mix(1.,.55,uC)-vec3(.05)*smoothstep(.3,.95,dot(q.xy,L));
    eau+=vec3(.42)*(1.-smoothstep(.12,.26,length(q.xy-vec2(-.36,-.42))))*step(.5,q.z);
    c=mix(c,eau,q.z*f);
  }
  // bord mouillé : l'eau repoussée s'y accumule, reflet vers la lumière, ombre à l'opposé
  float cote=dot(vec2(g.x,-g.y),vec2(.62,.78));
  c+=mouille*(cote*mix(.34,.26,uC)+mix(.035,-.05,uC));
  float a=1.-net;
  // la vitre essuyée garde un film très mince et quelques perles
  vec3 perles=gouttes(px+140.,15.,.12)*net*(1.-smoothstep(.75,1.,s));
  float film=net*.035;
  vec3 k=c*a;
  k+=vec3(film)*(1.-uC);a=max(a,film*uC*.5);
  k+=vec3(max(0.,dot(perles.xy,L))*.35)*perles.z;a+=perles.z*.16*(1.-a);
  // deux filets : une goutte lourde en tête, bombée, qui éclaire en bas à droite comme une loupe
  for(int i=0;i<2;i++){vec4 G=i==0?uA:uB;if(G.w<.01)continue;
    vec2 d=(px-G.xy)/vec2(G.z,G.z*1.28);d.y+=.10*d.x*d.x;float l=length(d),b=1.-smoothstep(.86,1.,l);
    float relief=dot(d,L);
    vec3 eau=mix(fond,uN,.30)*(1.-.28*uC)+vec3(.30)*smoothstep(.45,.9,-relief)*(1.-uC*.4)-.16*smoothstep(.2,.9,relief)+vec3(.75)*(1.-smoothstep(.10,.24,length(d-vec2(-.34,-.40))));
    float al=b*G.w;k=mix(k,eau,al);a=mix(a,1.,al);
  }
  gl_FragColor=vec4(clamp(k,0.,1.),clamp(a,0.,1.));
}`;

const borner = (a, b = 0, c = 1) => Math.max(b, Math.min(c, a));
const lisser = (a) => a * a * (3 - 2 * a);

export const effet = {
  id: "buee-de-discretion",
  version: 1,
  nom: "Buée de discrétion",
  famille: "flou",
  resume: "Les montants sont derrière une vitre embuée : on l'essuie du curseur pour lire, puis elle se reforme.",
  role: "Garder un écran discret en public ou en partage, et lire quand même la valeur voulue d'un geste, sans bouton à chercher.",
  usages: ["Solde d'un compte", "Salaire ou devis", "Clé ou identifiant affiché"],
  origine: "sHADEX",
  themes: ["sombre", "clair"],
  cibles: ["[data-fx-buee] (zone sensible)"],
  icone: '<rect x="3" y="4" width="18" height="16" rx="2.500"/><path d="M6.500 8.500h9M6.500 12h4"/><path d="M15.500 11.500c1.500 1.800 2.200 2.800 2.200 3.800a2.200 2.200 0 0 1-4.400 0c0-1 .7-2 2.200-3.800z"/>',
  parametres: [
    { cle: "buee", nom: "Épaisseur de la buée", type: "plage", min: 0.4, max: 1, pas: 0.05, defaut: 0.7 },
    { cle: "largeur", nom: "Largeur essuyée", type: "plage", min: 12, max: 60, pas: 1, defaut: 37, unite: "px" },
    { cle: "retour", nom: "Retour de la buée", type: "plage", min: 0.6, max: 5, pas: 0.1, defaut: 1.8, unite: "s" },
    { cle: "filets", nom: "Filets d'eau", type: "interrupteur", defaut: true },
  ],
  cout: {
    repos: "Aucun calcul : la vitre est dessinée une fois.",
    actif: "Une petite grille et une image de shader pendant l'essuyage et le retour de la buée.",
    gpu: "Un shader sur la zone couverte. Faible.",
  },
  mouvementReduit: "La zone survolée se dégage d'un coup et se couvre d'un coup, sans filet d'eau.",
  swift: {
    piste: "SwiftUI et Metal : .layerEffect(ShaderLibrary.buee(.image(trace), .boundingRect), maxSampleOffset: CGSize(width: 24, height: 24)) sur la valeur, la trace essuyée étant une petite texture mise à jour par onContinuousHover ; ajouter .privacySensitive() pour les captures.",
    fichier: "swiftui.swift",
  },
  textes: {
    en: {
      nom: "Privacy mist",
      resume: "Amounts sit behind misted glass: wipe it with the pointer to read, then it mists over again.",
      role: "Keep a screen discreet in public or while sharing, and still read the value you want with one gesture, with no button to look for.",
      usages: ["Account balance", "Salary or quote", "Displayed key or ID"],
      cout: { repos: "No work: the glass is drawn once.", actif: "A small grid and one shader frame while wiping and while the mist returns.", gpu: "One shader over the covered area. Low." },
      mouvementReduit: "The hovered area clears at once and mists over at once, with no running drops.",
      parametres: { buee: "Mist thickness", largeur: "Wipe width", retour: "Mist return time", filets: "Running drops" },
    },
    es: {
      nom: "Vaho discreto",
      resume: "Los importes están tras un cristal empañado: se limpia con el cursor para leer y se vuelve a empañar.",
      role: "Mantener una pantalla discreta en público o al compartirla, y leer el valor que interesa con un gesto, sin buscar un botón.",
      usages: ["Saldo de una cuenta", "Sueldo o presupuesto", "Clave o identificador visible"],
      cout: { repos: "Sin cálculo: el cristal se dibuja una vez.", actif: "Una pequeña cuadrícula y una imagen de shader mientras se limpia y vuelve el vaho.", gpu: "Un shader sobre la zona cubierta. Bajo." },
      mouvementReduit: "La zona señalada se despeja de golpe y se cubre de golpe, sin gotas que resbalan.",
      parametres: { buee: "Espesor del vaho", largeur: "Ancho limpiado", retour: "Regreso del vaho", filets: "Gotas que resbalan" },
    },
    it: {
      nom: "Vetro appannato",
      resume: "Gli importi sono dietro un vetro appannato: lo pulisci con il cursore per leggere, poi si riappanna.",
      role: "Tenere uno schermo discreto in pubblico o in condivisione e leggere comunque il valore voluto con un gesto, senza cercare un pulsante.",
      usages: ["Saldo di un conto", "Stipendio o preventivo", "Chiave o identificativo visibile"],
      cout: { repos: "Nessun calcolo: il vetro è disegnato una volta.", actif: "Una piccola griglia e un'immagine di shader mentre si pulisce e il vapore ritorna.", gpu: "Uno shader sull'area coperta. Basso." },
      mouvementReduit: "L'area indicata si libera di colpo e si copre di colpo, senza gocce che scendono.",
      parametres: { buee: "Spessore dell'appannamento", largeur: "Larghezza pulita", retour: "Ritorno dell'appannamento", filets: "Gocce che scendono" },
    },
  },
  vue: {
    html: `<div class="bd-carte"><span class="bd-nom" data-mot="nom"></span><div class="bd-zone" data-fx-buee tabindex="0"><b data-mot="montant"></b><p><span data-mot="l1"></span><em data-mot="m1"></em></p><p><span data-mot="l2"></span><em data-mot="m2"></em></p></div></div>`,
    css: `
.vg-buee-de-discretion .bd-carte{width:226px;padding:12px 10px 10px;border-radius:15px;background:var(--surface);box-shadow:0 0 0 1px var(--border)}
.vg-buee-de-discretion .bd-nom{display:block;margin:0 6px 8px;font-size:12px;font-weight:600;color:var(--text-muted);text-align:left}
.vg-buee-de-discretion .bd-zone{padding:14px 14px 12px;border-radius:9px;background-color:var(--surface-raised);box-shadow:0 0 0 1px var(--border);text-align:left;cursor:default}
.vg-buee-de-discretion b{display:block;margin-bottom:9px;font-size:27px;line-height:1.15;font-weight:650;letter-spacing:-.01em;color:var(--text-strong);font-variant-numeric:tabular-nums}
.vg-buee-de-discretion p{display:flex;justify-content:space-between;margin:0;font-size:12.5px;line-height:1.7;color:var(--text)}
.vg-buee-de-discretion em{font-style:normal;font-variant-numeric:tabular-nums}
.vg-buee-de-discretion.grande .bd-carte{width:min(74%,452px);padding:22px 18px 18px;border-radius:24px}
.vg-buee-de-discretion.grande .bd-nom{margin:0 10px 14px;font-size:17px}
.vg-buee-de-discretion.grande .bd-zone{padding:28px 28px 24px;border-radius:14px}
.vg-buee-de-discretion.grande b{margin-bottom:18px;font-size:52px}
.vg-buee-de-discretion.grande p{font-size:19px;line-height:1.85}`,
    mots: {
      fr: { nom: "Compte courant", montant: "4 286,50 €", l1: "Loyer", m1: "−820,00 €", l2: "Salaire", m2: "+2 340,00 €" },
      en: { nom: "Current account", montant: "€4,286.50", l1: "Rent", m1: "−€820.00", l2: "Salary", m2: "+€2,340.00" },
      es: { nom: "Cuenta corriente", montant: "4286,50 €", l1: "Alquiler", m1: "−820,00 €", l2: "Nómina", m2: "+2340,00 €" },
      it: { nom: "Conto corrente", montant: "4.286,50 €", l1: "Affitto", m1: "−820,00 €", l2: "Stipendio", m2: "+2.340,00 €" },
    },
    force: { largeur: 20 },
  },

  monter(racine, reglages, ctx) {
    const liberer = injecter("fx-buee-de-discretion-css", CSS);
    racine.classList.add("fx-buee");
    let r = { ...reglages };
    const zone = racine.querySelector("[data-fx-buee]");
    const vitre = document.createElement("canvas");
    vitre.className = "fx-buee-vitre";
    vitre.setAttribute("aria-hidden", "true");
    zone.append(vitre);

    const flou = document.createElement("canvas"), masque = document.createElement("canvas");
    let gl = 2, gh = 2, essuye = new Float32Array(4), tampon = new Float32Array(4);
    let filets = [], image = 0, precedent = 0, scene = null, dedans = null, attente = 0, dernierFilet = 0;
    let L = 1, H = 1, echelle = 1, couvre = false;

    /** copie du contenu, ramenée à très peu de pixels : c'est elle qu'on devine à travers la buée */
    const lireContenu = () => {
      L = zone.clientWidth;
      H = zone.clientHeight;
      if (!L || !H) return false;
      const net = document.createElement("canvas");
      net.width = L;
      net.height = H;
      const d = net.getContext("2d");
      d.fillStyle = getComputedStyle(zone).backgroundColor;
      d.fillRect(0, 0, L, H);
      const b = zone.getBoundingClientRect(), z = b.width / zone.offsetWidth || 1;
      const w = document.createTreeWalker(zone, NodeFilter.SHOW_TEXT), plage = document.createRange();
      while (w.nextNode()) {
        const t = w.currentNode;
        if (!t.data.trim()) continue;
        plage.selectNodeContents(t);
        const q = plage.getBoundingClientRect(), s = getComputedStyle(t.parentElement);
        d.font = `${s.fontWeight} ${s.fontSize} ${s.fontFamily}`;
        d.fillStyle = s.color;
        d.textBaseline = "middle";
        d.fillText(t.data.trim(), (q.left - b.left) / z, (q.top + q.height / 2 - b.top) / z, q.width / z);
      }
      // réduction par moitiés, pour une moyenne propre, jusqu'à une case d'environ 0,4 fois la plus grande lettre
      const cote = parseFloat(getComputedStyle(zone.querySelector("b") ?? zone).fontSize) * 0.42;
      let src = net, l = L, h = H;
      while (l > (L / cote) * 2) {
        const c = document.createElement("canvas");
        c.width = Math.max(4, Math.round((l /= 2)));
        c.height = Math.max(3, Math.round((h /= 2)));
        c.getContext("2d").drawImage(src, 0, 0, c.width, c.height);
        src = c;
      }
      oublier(flou);
      flou.width = Math.max(6, Math.round(L / cote));
      flou.height = Math.max(4, Math.round(H / cote));
      const f = flou.getContext("2d");
      f.drawImage(src, 0, 0, flou.width, flou.height);
      // adoucit les cases, sinon elles se devinent
      f.globalAlpha = 0.5;
      f.drawImage(flou, 1, 0);
      f.drawImage(flou, -1, 0);
      f.globalAlpha = 1;
      return true;
    };
    const mesurer = () => {
      if (!lireContenu()) return;
      echelle = Math.min(devicePixelRatio || 1, 900 / L);
      vitre.width = Math.round(L * echelle);
      vitre.height = Math.round(H * echelle);
      gl = Math.max(16, Math.round(L / 2.5));
      gh = Math.max(12, Math.round(H / 2.5));
      essuye = new Float32Array(gl * gh);
      tampon = new Float32Array(gl * gh);
      oublier(masque);
      masque.width = gl;
      masque.height = gh;
      peindre();
    };

    const peindre = () => {
      const m = masque.getContext("2d"), im = m.createImageData(gl, gh), d = im.data;
      for (let i = 0; i < essuye.length; i++) { d[i * 4] = Math.min(1, essuye[i]) * 255; d[i * 4 + 3] = 255; }
      m.putImageData(im, 0, 0);
      oublier(masque);
      const clair = ctx.theme() === "clair", tete = (f) => (f ? [f.x, f.y, f.r, f.o] : [0, 0, 1, 0]);
      const ok = dessiner(vitre, FRAGMENT, {
        uT: flou, uM: masque, uE: echelle, uC: clair ? 1 : 0, uF: r.buee * (clair ? 0.86 : 0.8),
        uN: clair ? [0.885, 0.862, 0.803] : [0.375, 0.37, 0.36], uA: tete(filets[0]), uB: tete(filets[1]),
      });
      if (!ok) vitre.getContext("2d").drawImage(flou, 0, 0, vitre.width, vitre.height);
    };

    /** essuie un trait de a à b (en px), rayon R ; la buée est repoussée en une fois, à bord doux */
    const essuyer = (a, b, R, force = 1.3) => {
      const kx = gl / L, ky = gh / H, dx = b.x - a.x, dy = b.y - a.y, l2 = dx * dx + dy * dy || 1;
      const x0 = Math.max(0, Math.floor((Math.min(a.x, b.x) - R * 1.3) * kx)), x1 = Math.min(gl - 1, Math.ceil((Math.max(a.x, b.x) + R * 1.3) * kx));
      const y0 = Math.max(0, Math.floor((Math.min(a.y, b.y) - R * 1.3) * ky)), y1 = Math.min(gh - 1, Math.ceil((Math.max(a.y, b.y) + R * 1.3) * ky));
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const px = (x + 0.5) / kx, py = (y + 0.5) / ky;
        const t = borner(((px - a.x) * dx + (py - a.y) * dy) / l2);
        const q = Math.hypot(px - a.x - t * dx, py - a.y - t * dy) / R;
        const v = force * (1 - lisser(borner((q - 0.62) / 0.62)));
        const i = y * gl + x;
        if (v > essuye[i]) essuye[i] = v;
      }
    };
    /** un filet part du bas de la trace et descend par à-coups */
    const couler = (x, y) => {
      if (!r.filets || filets.length >= 2) return;
      const taille = borner(H / 60, 2, 3.6);
      filets.push({ x, y, r: taille, o: 0, v: 0, x0: x, y0: y, fin: Math.min(H - 8, y + H * (0.22 + Math.random() * 0.2)), t: Math.random() * 6 });
    };

    const arreter = () => { cancelAnimationFrame(image); image = 0; scene = null; clearTimeout(attente); };
    const animer = () => { if (!image) { precedent = 0; image = requestAnimationFrame(pas); } };
    function pas(t) {
      const debut = performance.now();
      const dt = precedent ? Math.min(0.04, (t - precedent) / 1000) : 1 / 60;
      precedent = t;
      let encore = false;
      if (scene) {
        const x = (t - (scene.t0 ??= t)) / 1000;
        // un seul geste de la main, en léger arc, de gauche à droite sur le montant
        const k = lisser(borner((x - 0.12) / 0.7));
        const p = { x: L * (0.05 + 0.74 * k), y: scene.y - Math.sin(k * Math.PI) * H * 0.035 + H * 0.02 * k };
        if (scene.p && k < 1) essuyer(scene.p, p, r.largeur);
        scene.p = p;
        if (x > 0.5 && !scene.f1) { scene.f1 = 1; couler(L * 0.27, scene.y + r.largeur * 0.8); }
        if (x > 0.85 && !scene.f2) { scene.f2 = 1; couler(L * 0.61, scene.y + r.largeur * 0.78); }
        couvre = x > 1.35;
        if (x > 1.4) scene = null;
        encore = true;
      }
      for (const f of filets) {
        f.t += dt;
        // la goutte hésite, puis glisse : l'adhérence varie le long de la vitre
        const v = f.y < f.fin ? H * (0.10 + 0.42 * Math.max(0, Math.sin(f.t * 5.2) * 0.6 + 0.4)) : 0;
        f.v += (v - f.v) * (1 - Math.exp(-dt / 0.07));
        const avant = { x: f.x, y: f.y };
        f.y += f.v * dt;
        f.x = f.x0 + Math.sin((f.y - f.y0) * 0.09 + f.x0) * 1.3;
        f.o = f.y < f.fin ? Math.min(1, f.o + dt / 0.15) : f.o - dt / (r.retour * 0.35);
        if (f.v > 1) essuyer(avant, f, f.r * 0.95, 0.95);
        encore = true;
      }
      filets = filets.filter((f) => f.o > 0 || f.y < f.fin);
      if (couvre) {
        // la buée revient par les bords : plus une case a de voisines embuées, plus vite elle se couvre
        let reste = 0;
        const pasBuee = dt / r.retour;
        for (let y = 0; y < gh; y++) for (let x = 0; x < gl; x++) {
          const i = y * gl + x, v = essuye[i];
          if (v <= 0) { tampon[i] = 0; continue; }
          const g = essuye[x > 1 ? i - 2 : i], dr = essuye[x < gl - 2 ? i + 2 : i], h = essuye[y > 1 ? i - 2 * gl : i], b = essuye[y < gh - 2 ? i + 2 * gl : i];
          const m = Math.min(1.3, (g + dr + h + b) / 4);
          const w = v + (m - v) * 0.12 - pasBuee * (0.55 + 2.1 * (1.3 - m));
          tampon[i] = w > 0.01 ? w : 0;
          reste += tampon[i];
        }
        [essuye, tampon] = [tampon, essuye];
        if (reste > 0) encore = true; else couvre = false;
      }
      peindre();
      image = encore ? requestAnimationFrame(pas) : 0;
      ctx.compter(performance.now() - debut);
    }
    /** la buée revient dès que le curseur part, ou s'il ne bouge plus */
    const recouvrir = (delai) => {
      clearTimeout(attente);
      attente = setTimeout(() => {
        if (ctx.mouvementReduit()) { essuye.fill(0); peindre(); return; }
        couvre = true;
        animer();
      }, delai);
    };

    const ecoute = new AbortController();
    const o = { signal: ecoute.signal };
    zone.addEventListener("pointermove", (e) => {
      const b = zone.getBoundingClientRect(), z = b.width / zone.offsetWidth || 1;
      const p = { x: (e.clientX - b.left) / z, y: (e.clientY - b.top) / z };
      if (scene) scene = null;
      couvre = false;
      const avant = dedans ?? p;
      essuyer(avant, p, r.largeur);
      dedans = p;
      if (ctx.mouvementReduit()) { peindre(); recouvrir(2500); return; }
      if (e.timeStamp - dernierFilet > 700 && Math.hypot(p.x - avant.x, p.y - avant.y) > 1.5) {
        if (dernierFilet) couler(p.x, p.y + r.largeur * 0.8);
        dernierFilet = e.timeStamp;
      }
      animer();
      recouvrir(2500);
    }, o);
    zone.addEventListener("pointerleave", () => { dedans = null; dernierFilet = 0; recouvrir(250); }, o);
    zone.addEventListener("keydown", (e) => {
      if (e.key !== "Enter" && e.key !== " ") return;
      e.preventDefault();
      rejouer();
    }, o);

    const themes = new MutationObserver(() => { lireContenu(); if (!image) peindre(); });
    themes.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    // une valeur qui change est relue, sinon la buée laisserait deviner l'ancienne
    const valeurs = new MutationObserver(() => { lireContenu(); if (!image) peindre(); });
    valeurs.observe(zone, { characterData: true, childList: true, subtree: true });
    const veille = new ResizeObserver(() => { if (zone.clientWidth !== L || zone.clientHeight !== H) mesurer(); });
    veille.observe(zone);
    mesurer();
    document.fonts?.ready.then(() => { if (!ecoute.signal.aborted && !image) mesurer(); });

    function rejouer() {
      arreter();
      filets = [];
      couvre = false;
      essuye.fill(0);
      const m = zone.querySelector("b") ?? zone.firstElementChild;
      const y = m ? m.offsetTop + m.offsetHeight / 2 : H * 0.35;
      if (ctx.mouvementReduit()) {
        // sans mouvement : le montant se lit, puis se couvre
        essuyer({ x: L * 0.05, y }, { x: L * 0.79, y }, r.largeur);
        peindre();
        recouvrir(2500);
        return;
      }
      scene = { y };
      animer();
    }

    return {
      regler(n) {
        r = { ...r, ...n };
        if (!image) peindre();
      },
      rejouer,
      detruire() {
        arreter();
        ecoute.abort();
        themes.disconnect();
        valeurs.disconnect();
        veille.disconnect();
        oublier(flou);
        oublier(masque);
        vitre.remove();
        racine.classList.remove("fx-buee");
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
