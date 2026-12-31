/**
 * brouillon-au-crayon : ce qui n'est pas validé apparaît au crayon ; à la validation, un front passe de
 * gauche à droite. Devant lui, le trait tremblé se redresse jusqu'à épouser le bord définitif ; derrière
 * lui, l'élément propre apparaît. L'élément réel n'est jamais modifié, seulement masqué par le front.
 * Rôles des éléments : data-fx-trait="cadre" (contour), "aplat" (hachures), "action" (bouton), "photo".
 */
import { dessiner } from "../../labo/gl.js";

const CSS = `
.fx-brouillon [data-fx-brouillon]{position:relative}
.fx-brouillon-crayon{position:absolute;pointer-events:none;z-index:2}
`;

/* la photo au crayon : contours (Sobel) et hachures dont la densité suit la valeur */
const FRAGMENT = `
precision highp float;
uniform vec2 uR,uA;uniform sampler2D uT;uniform float uE,uI;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
vec2 cadre(vec2 uv){return (uv-.5)*uA+.5;}
float l(vec2 uv){return dot(texture2D(uT,cadre(uv)).rgb,vec3(.3,.59,.11));}
float doux(vec2 uv,vec2 d){return (l(uv)*2.+l(uv+d)+l(uv-d)+l(uv+vec2(d.x,-d.y))+l(uv-vec2(d.x,-d.y)))/6.;}
float hachure(vec2 px,float a,float pas,float larg){float c=cos(a),s=sin(a);vec2 q=vec2(px.x*c+px.y*s,-px.x*s+px.y*c);
  q.y+=(n(vec2(q.x*.035,floor(q.y/pas)))-.5)*2.4;float f=abs(fract(q.y/pas)-.5)*pas;
  float touche=smoothstep(.16,.5,n(vec2(q.x*.028+floor(q.y/pas)*7.3,floor(q.y/pas))));
  return (1.-smoothstep(larg*.35,larg,f))*touche;}
void main(){
  vec2 uv=gl_FragCoord.xy/uR,px=gl_FragCoord.xy/uE,d=vec2(1.5*uE)/uR;
  vec2 t=(vec2(n(px*.05),n(px*.05+31.))-.5)*3.2*uE/uR; // la main tremble un peu
  vec2 u=uv+t;
  float gx=doux(u+vec2(d.x,0.),d)-doux(u-vec2(d.x,0.),d),gy=doux(u+vec2(0.,d.y),d)-doux(u-vec2(0.,d.y),d);
  float bord=smoothstep(.035,.17,length(vec2(gx,gy)));
  float v=doux(uv,d*3.);v=mix(v,1.-v,uI);          // sur papier sombre, le crayon clair dessine les lumières
  float a=bord*.95;
  a=max(a,hachure(px,.82,4.6,1.15)*smoothstep(.70,.42,v)*.62);
  a=max(a,hachure(px+9.,.42,4.9,1.15)*smoothstep(.44,.22,v)*.66);
  a=max(a,hachure(px+3.,1.35,5.2,1.1)*smoothstep(.27,.10,v)*.6);
  a*=.62+.5*n(px*1.7);                              // grain du papier
  gl_FragColor=vec4(vec3(a),a);
}`;

const borner = (a, b = 0, c = 1) => Math.max(b, Math.min(c, a));
const lisser = (a) => a * a * (3 - 2 * a);
/** bruit doux à une dimension, reproductible */
const alea = (i) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const bruit = (x) => { const i = Math.floor(x), f = x - i; return alea(i) + (alea(i + 1) - alea(i)) * lisser(f) - 0.5; };
const BORD = 16; // place laissée autour pour les traits qui dépassent
const REPOS = 0.5;

export const effet = {
  id: "brouillon-au-crayon",
  version: 1,
  nom: "Brouillon au crayon",
  famille: "matière",
  labo: true,
  resume: "Ce qui n'est pas encore validé est dessiné au crayon ; à la validation, il passe au propre.",
  role: "Distinguer au premier regard une proposition d'un élément définitif, puis montrer que la validation l'a rendue réelle.",
  usages: ["Proposition d'une IA", "Brouillon à relire", "Aperçu avant création"],
  origine: "sHADEX",
  themes: ["sombre", "clair"],
  cibles: ["[data-fx-brouillon] (carte)", "[data-fx-trait=\"cadre|aplat|action|photo\"]", "[data-fx-valider] (bouton)"],
  icone: '<path d="M4 20l1.200-4.300L15.500 5.400l3.100 3.100L8.300 18.800z"/><path d="M13.500 7.400l3.100 3.100"/><path d="M12 20.500h9" stroke-dasharray="1.500 2"/>',
  parametres: [
    { cle: "duree", nom: "Durée du passage au propre", type: "plage", min: 0.5, max: 2.5, pas: 0.1, defaut: 1.3, unite: "s" },
    { cle: "tremble", nom: "Tremblement du trait", type: "plage", min: 0, max: 2, pas: 0.1, defaut: 1 },
    { cle: "hachures", nom: "Densité des hachures", type: "plage", min: 0, max: 1, pas: 0.05, defaut: 0.6 },
  ],
  cout: {
    repos: "Aucun calcul : le dessin est fait une fois.",
    actif: "Traits redessinés et masque déplacé à chaque image, pendant la validation seulement.",
    gpu: "Un shader pour la photo au montage, puis un calque et un masque. Faible.",
  },
  mouvementReduit: "La carte passe d'un coup du crayon au propre.",
  swift: {
    piste: "SwiftUI : un Canvas trace chaque Path avec un bruit ajouté aux points, amorti par la distance au front ; la vue définitive porte un .mask(LinearGradient) dont le front est animé. Photo : .layerEffect(ShaderLibrary.crayon(.boundingRect), maxSampleOffset: CGSize(width: 4, height: 4)).",
    fichier: "swiftui.swift",
  },
  textes: {
    en: {
      nom: "Pencil draft",
      resume: "Anything not yet approved is drawn in pencil; once approved, it turns into the finished thing.",
      role: "Tell a suggestion from a final item at first glance, then show that approving it made it real.",
      usages: ["AI suggestion", "Draft to review", "Preview before creation"],
      cout: { repos: "No work: the drawing is made once.", actif: "Strokes redrawn and mask moved each frame, during approval only.", gpu: "One shader for the photo on mount, then one layer and one mask. Low." },
      mouvementReduit: "The card switches from pencil to finished at once.",
      parametres: { duree: "Finishing time", tremble: "Shakiness of the line", hachures: "Hatching density" },
    },
    es: {
      nom: "Borrador a lápiz",
      resume: "Lo que aún no está aprobado se dibuja a lápiz; al aprobarlo, pasa a limpio.",
      role: "Distinguir a primera vista una propuesta de un elemento definitivo y mostrar que la aprobación la ha hecho real.",
      usages: ["Propuesta de una IA", "Borrador por revisar", "Vista previa antes de crear"],
      cout: { repos: "Sin cálculo: el dibujo se hace una vez.", actif: "Trazos redibujados y máscara desplazada en cada fotograma, solo durante la aprobación.", gpu: "Un shader para la foto al montar, después una capa y una máscara. Bajo." },
      mouvementReduit: "La tarjeta pasa de golpe del lápiz al resultado limpio.",
      parametres: { duree: "Tiempo de pasar a limpio", tremble: "Temblor del trazo", hachures: "Densidad del rayado" },
    },
    it: {
      nom: "Bozza a matita",
      resume: "Ciò che non è ancora approvato è disegnato a matita; quando lo approvi, passa in bella.",
      role: "Distinguere al primo sguardo una proposta da un elemento definitivo, poi mostrare che l'approvazione l'ha resa reale.",
      usages: ["Proposta di un'IA", "Bozza da rileggere", "Anteprima prima della creazione"],
      cout: { repos: "Nessun calcolo: il disegno è fatto una volta.", actif: "Tratti ridisegnati e maschera spostata a ogni fotogramma, solo durante l'approvazione.", gpu: "Uno shader per la foto al montaggio, poi un livello e una maschera. Basso." },
      mouvementReduit: "La scheda passa di colpo dalla matita alla versione finita.",
      parametres: { duree: "Durata del passaggio in bella", tremble: "Tremolio del tratto", hachures: "Densità del tratteggio" },
    },
  },
  vue: {
    html: `<div class="bc-carte" data-fx-brouillon><div class="bc-net" data-fx-net data-fx-trait="cadre"><img src="${new URL("../../labo/illustrations/objet.jpg", import.meta.url)}" alt="" data-fx-trait="photo"><div class="bc-bas"><span><i data-fx-trait="aplat"></i><i data-fx-trait="aplat"></i></span><button type="button" data-fx-trait="action" data-fx-valider aria-pressed="false" aria-label="Valider"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.500l4.500 4.500L19 7.500"/></svg></button></div></div></div>`,
    css: `
.vg-brouillon-au-crayon .bc-carte{width:206px}
.vg-brouillon-au-crayon .bc-net{border-radius:13px;overflow:hidden;background:var(--surface-raised);box-shadow:0 0 0 1px var(--border-strong)}
.vg-brouillon-au-crayon img{display:block;width:100%;height:96px;object-fit:cover}
.vg-brouillon-au-crayon .bc-bas{display:flex;align-items:center;justify-content:space-between;gap:16px;padding:12px 13px}
.vg-brouillon-au-crayon .bc-bas span{flex:1;display:flex;flex-direction:column;gap:8px}
.vg-brouillon-au-crayon .bc-bas i{display:block;height:9px;width:84%;border-radius:4.5px;background:var(--text-strong)}
.vg-brouillon-au-crayon .bc-bas i+i{height:7px;width:58%;border-radius:3.5px;background:var(--text-muted)}
.vg-brouillon-au-crayon button{flex:none;display:grid;place-items:center;width:52px;height:30px;padding:0;border:0;border-radius:9px;background:var(--action);color:var(--on-action);cursor:pointer}
.vg-brouillon-au-crayon button:focus-visible{outline:2px solid var(--action);outline-offset:3px}
.vg-brouillon-au-crayon svg{width:17px;height:17px;fill:none;stroke:currentColor;stroke-width:2.6;stroke-linecap:round;stroke-linejoin:round}
.vg-brouillon-au-crayon.grande .bc-carte{width:min(72%,436px)}
.vg-brouillon-au-crayon.grande .bc-net{border-radius:22px}
.vg-brouillon-au-crayon.grande img{height:212px}
.vg-brouillon-au-crayon.grande .bc-bas{gap:40px;padding:26px 28px}
.vg-brouillon-au-crayon.grande .bc-bas span{gap:15px}
.vg-brouillon-au-crayon.grande .bc-bas i{height:16px;border-radius:8px}.vg-brouillon-au-crayon.grande .bc-bas i+i{height:12px;border-radius:6px}
.vg-brouillon-au-crayon.grande button{width:104px;height:54px;border-radius:15px}
.vg-brouillon-au-crayon.grande svg{width:29px;height:29px}`,
    repos: (racine) => racine.dispatchEvent(new CustomEvent("fx-brouillon-repos")),
    jouer: (racine) => {
      racine.dispatchEvent(new CustomEvent("fx-brouillon-valider"));
      // vignette : la carte reprend sa pose, moitié crayon moitié propre, quand le curseur s'en va
      if (!racine.classList.contains("grande")) racine.addEventListener("pointerleave", () => racine.dispatchEvent(new CustomEvent("fx-brouillon-repos")), { once: true });
    },
  },

  monter(racine, reglages, ctx) {
    const liberer = injecter("fx-brouillon-au-crayon-css", CSS);
    racine.classList.add("fx-brouillon");
    let r = { ...reglages };
    const carte = racine.querySelector("[data-fx-brouillon]");
    const net = carte.querySelector("[data-fx-net]") ?? carte.firstElementChild;
    const bouton = carte.querySelector("[data-fx-valider]");
    const photo = carte.querySelector('img[data-fx-trait="photo"]');
    const masqueAvant = net.style.maskImage;
    const crayon = document.createElement("canvas"), croquis = document.createElement("canvas"), grain = document.createElement("canvas");
    crayon.className = "fx-brouillon-crayon";
    crayon.setAttribute("aria-hidden", "true");
    carte.append(crayon);
    grain.width = grain.height = 160;

    let p = 0, image = 0, depart = null, formes = [], W = 1, H = 1, e = 1, croquisPret = false;

    // le grain du papier mange le trait par petits manques
    const faireGrain = () => {
      const g = grain.getContext("2d"), im = g.createImageData(160, 160);
      for (let i = 0; i < 160 * 160; i++) im.data[i * 4 + 3] = alea(i * 1.37) ** 2.2 * 205;
      g.putImageData(im, 0, 0);
    };

    /** contour d'un rectangle arrondi : points réguliers et leur normale */
    const contour = (x, y, l, h, ra) => {
      const pts = [], pas = 4, R = Math.min(ra, l / 2, h / 2);
      const droite = (x0, y0, x1, y1, nx, ny) => { const n = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0) / pas)); for (let i = 0; i < n; i++) pts.push([x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, nx, ny]); };
      const arc = (cx, cy, a0) => { const n = Math.max(1, Math.round((R * Math.PI) / 2 / pas)); for (let i = 0; i < n; i++) { const a = a0 + (Math.PI / 2) * (i / n); pts.push([cx + R * Math.cos(a), cy + R * Math.sin(a), Math.cos(a), Math.sin(a)]); } };
      droite(x + R, y, x + l - R, y, 0, -1); arc(x + l - R, y + R, -Math.PI / 2);
      droite(x + l, y + R, x + l, y + h - R, 1, 0); arc(x + l - R, y + h - R, 0);
      droite(x + l - R, y + h, x + R, y + h, 0, 1); arc(x + R, y + h - R, Math.PI / 2);
      droite(x, y + h - R, x, y + R, -1, 0); arc(x + R, y + R, Math.PI);
      return pts;
    };

    const mesurer = () => {
      W = carte.clientWidth;
      H = carte.clientHeight;
      if (!W || !H) return;
      e = Math.min(devicePixelRatio || 1, 900 / (W + BORD * 2));
      crayon.width = Math.round((W + BORD * 2) * e);
      crayon.height = Math.round((H + BORD * 2) * e);
      Object.assign(crayon.style, { left: `${-BORD}px`, top: `${-BORD}px`, width: `${W + BORD * 2}px`, height: `${H + BORD * 2}px` });
      const b = carte.getBoundingClientRect(), z = b.width / carte.offsetWidth || 1;
      formes = Array.from(carte.querySelectorAll("[data-fx-trait]"), (el, i) => {
        const q = el.getBoundingClientRect(), s = getComputedStyle(el);
        const f = { role: el.dataset.fxTrait, x: (q.left - b.left) / z, y: (q.top - b.top) / z, l: q.width / z, h: q.height / z, graine: i * 57.3 + 4 };
        f.r = f.role === "photo" ? 0 : parseFloat(s.borderTopLeftRadius) || 0;
        f.pts = contour(f.x, f.y, f.l, f.h, f.r);
        return f;
      });
      // une photo à fleur de la carte n'a de trait propre que là où elle quitte le bord
      const c = formes.find((f) => f.role === "cadre");
      for (const f of formes) {
        if (f.role !== "photo" || !c) continue;
        const libres = f.pts.filter(([x, y]) => x > c.x + 3 && x < c.x + c.l - 3 && y > c.y + 3 && y < c.y + c.h - 3);
        if (libres.length < f.pts.length) { f.pts = libres; f.ouvert = true; }
      }
      dessinerPhoto();
    };
    const dessinerPhoto = () => {
      const f = formes.find((x) => x.role === "photo");
      croquisPret = false;
      if (!f || !photo?.complete || !photo.naturalWidth) return;
      croquis.width = Math.round(f.l * e);
      croquis.height = Math.round(f.h * e);
      // même cadrage que object-fit: cover
      const c = f.l / f.h, i = photo.naturalWidth / photo.naturalHeight;
      croquisPret = dessiner(croquis, FRAGMENT, { uT: photo, uA: c > i ? [1, i / c] : [c / i, 1], uE: e, uI: ctx.theme() === "clair" ? 0 : 1 });
      if (!croquisPret) return;
      const g = croquis.getContext("2d");
      g.globalCompositeOperation = "source-in";
      g.fillStyle = mine();
      g.fillRect(0, 0, croquis.width, croquis.height);
      g.globalCompositeOperation = "source-over";
    };
    const mine = () => (ctx.theme() === "clair" ? "#443c2c" : "#cfc7b6");

    // le front est légèrement penché, comme le passage d'une main
    const ANGLE = 101, D = [Math.sin((ANGLE * Math.PI) / 180), -Math.cos((ANGLE * Math.PI) / 180)];
    const FONDU = 26;
    const front = () => {
      const S = (W / 2) * D[0] + (H / 2) * D[1] + BORD + FONDU;
      return -S + 2 * S * p;
    };

    const peindre = () => {
      const g = crayon.getContext("2d"), s = front();
      g.setTransform(e, 0, 0, e, BORD * e, BORD * e);
      g.clearRect(-BORD, -BORD, W + BORD * 2, H + BORD * 2);
      const dist = (x, y) => (x - W / 2) * D[0] + (y - H / 2) * D[1] - s;
      net.style.maskImage = p >= 1 ? "" : `linear-gradient(${ANGLE}deg,#000 calc(50% + ${(s - FONDU / 2).toFixed(1)}px),transparent calc(50% + ${(s + FONDU / 2).toFixed(1)}px))`;
      if (p >= 1) return;
      const ton = mine(), ambre = ctx.theme() === "clair" ? "#a85f06" : "#e9ab2c";
      g.lineCap = g.lineJoin = "round";
      if (croquisPret) {
        const f = formes.find((x) => x.role === "photo");
        const c = formes.find((x) => x.role === "cadre") ?? f;
        g.save();
        g.beginPath();
        g.roundRect(c.x, c.y, c.l, c.h, c.r);
        g.clip();
        g.globalAlpha = 0.95;
        g.drawImage(croquis, f.x, f.y, f.l, f.h);
        g.restore();
      }
      for (const f of formes) {
        const petit = f.h < 20;
        // le tremblement s'amortit à l'approche du front : le trait rejoint le bord exact
        const ampl = r.tremble * (petit ? 0.75 : 1.7);
        g.strokeStyle = f.role === "action" ? ambre : ton;
        if (f.role === "aplat" || f.role === "action") {
          const pas = (f.role === "action" ? 5 : 4.2) / (0.35 + r.hachures);
          if (r.hachures > 0) {
            g.save();
            g.beginPath();
            g.roundRect(f.x + 0.5, f.y + 0.5, f.l - 1, f.h - 1, f.r);
            g.clip();
            g.globalAlpha = f.role === "action" ? 0.8 : 0.6;
            g.lineWidth = 1.05;
            for (let k = 0; k * pas < f.l + f.h; k++) {
              const x = f.x + k * pas + bruit(k * 3.1 + f.graine) * 2.2, d = bruit(k * 1.7 + f.graine) * 3;
              g.beginPath();
              g.moveTo(x, f.y - 1);
              g.quadraticCurveTo(x - f.h * 0.5 + d, f.y + f.h * 0.5, x - f.h * 0.95 + d, f.y + f.h + 1);
              g.stroke();
            }
            g.restore();
          }
        }
        for (let passe = 0; passe < 2; passe++) {
          const gr = f.graine + passe * 91.7;
          g.globalAlpha = passe ? 0.5 : 0.85;
          g.lineWidth = (f.role === "cadre" ? 1.5 : petit ? 1 : 1.25) * (passe ? 0.8 : 1);
          g.beginPath();
          const n = f.pts.length;
          // le deuxième passage ne referme pas tout à fait
          for (let i = 0; i < (f.ouvert ? n : n + (passe ? -2 : 3)); i++) {
            const [x, y, nx, ny] = f.pts[((i % n) + n) % n];
            const w = lisser(borner(dist(x, y) / 110));
            const v = (bruit(i * 0.075 + gr) * 2.6 + bruit(i * 0.31 + gr) * 0.8) * ampl * w + (passe ? 1.1 * w * r.tremble * (petit ? 0.4 : 1) : 0);
            if (i) g.lineTo(x + nx * v, y + ny * v); else g.moveTo(x + nx * v, y + ny * v);
          }
          g.stroke();
        }
        if (f.role === "cadre") {
          // traits de construction qui dépassent aux angles
          g.globalAlpha = 0.45;
          g.lineWidth = 0.9;
          const c = 11, t = 30;
          for (const [x, y, a, b2] of [[f.x, f.y, -1, -1], [f.x + f.l, f.y, 1, -1], [f.x + f.l, f.y + f.h, 1, 1], [f.x, f.y + f.h, -1, 1]]) {
            const w = lisser(borner(dist(x, y) / 90)) * Math.min(1, r.tremble);
            if (w < 0.05) continue;
            const j = bruit(x + y * 1.3) * 2;
            g.beginPath();
            g.moveTo(x - a * t * w, y + j * 0.4); g.lineTo(x + a * c * w, y + j * 0.4 + a * 0.6);
            g.moveTo(x + j * 0.4, y - b2 * t * w); g.lineTo(x + j * 0.4 - 0.5, y + b2 * c * w);
            g.stroke();
          }
        }
      }
      // grain du papier, puis effacement derrière le front
      g.globalAlpha = 1;
      g.globalCompositeOperation = "destination-out";
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.fillStyle = g.createPattern(grain, "repeat");
      g.fillRect(0, 0, crayon.width, crayon.height);
      g.setTransform(e, 0, 0, e, BORD * e, BORD * e);
      const a = s - FONDU / 2, b = s + FONDU / 2, cx = W / 2, cy = H / 2;
      const deg = g.createLinearGradient(cx + D[0] * a, cy + D[1] * a, cx + D[0] * b, cy + D[1] * b);
      deg.addColorStop(0, "#000");
      deg.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = deg;
      g.fillRect(-BORD, -BORD, W + BORD * 2, H + BORD * 2);
      g.globalCompositeOperation = "source-over";
    };

    const poser = (v) => { p = v; bouton?.setAttribute("aria-pressed", String(p >= 1)); peindre(); };
    const arreter = () => { cancelAnimationFrame(image); image = 0; depart = null; };
    /** va de la valeur `de` à `a` ; `attente` laisse voir le brouillon entier avant de le mettre au propre */
    const aller = (de, a, duree, attente = 0) => {
      arreter();
      if (ctx.mouvementReduit()) { poser(a); return; }
      poser(de);
      depart = { de, a, duree: duree * 1000, attente };
      image = requestAnimationFrame(pas);
    };
    function pas(t) {
      const debut = performance.now();
      const x = borner((t - (depart.t0 ??= t) - depart.attente) / depart.duree);
      const k = x < 0.5 ? 2 * x * x : 1 - (2 - 2 * x) ** 2 / 2;
      p = depart.de + (depart.a - depart.de) * k;
      peindre();
      if (x < 1) image = requestAnimationFrame(pas);
      else { image = 0; poser(depart.a); depart = null; }
      ctx.compter(performance.now() - debut);
    }

    const valider = () => aller(0, 1, r.duree, 380);
    const ecoute = new AbortController();
    const o = { signal: ecoute.signal };
    racine.addEventListener("fx-brouillon-repos", () => { arreter(); poser(REPOS); }, o);
    racine.addEventListener("fx-brouillon-valider", valider, o);
    // le bouton valide depuis l'état en cours ; un second clic revient au brouillon
    bouton?.addEventListener("click", () => ((depart ? depart.a : p) >= 1 ? aller(p, 0, r.duree * 0.6) : aller(p, 1, r.duree * Math.max(0.5, 1 - p))), o);
    photo?.addEventListener("load", () => { mesurer(); if (!image) peindre(); }, o);
    const themes = new MutationObserver(() => { dessinerPhoto(); if (!image) peindre(); });
    themes.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    const veille = new ResizeObserver(() => { if (carte.clientWidth !== W || carte.clientHeight !== H) { mesurer(); if (!image) peindre(); } });
    veille.observe(carte);
    faireGrain();
    mesurer();
    poser(0);

    return {
      regler(n) {
        r = { ...r, ...n };
        if (!image) peindre();
      },
      rejouer: valider,
      detruire() {
        arreter();
        ecoute.abort();
        themes.disconnect();
        veille.disconnect();
        crayon.remove();
        net.style.maskImage = masqueAvant;
        bouton?.setAttribute("aria-pressed", "false");
        racine.classList.remove("fx-brouillon");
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
