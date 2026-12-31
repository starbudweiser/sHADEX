/**
 * relief-des-priorites : la hauteur d'une tâche est sa priorité. Les blocs sont de vrais volumes (distance signée
 * d'une boîte arrondie), vus légèrement de biais et éclairés par une même lumière rasante : tranches, arêtes et
 * ombres portées sont exactes, l'ombre d'un bloc haut monte sur son voisin. Le contenu reste du DOM, posé dessus.
 */
import { dessiner } from "../../labo/gl.js";

const MAX = 8;
const KX = 0.3, KY = 0.72; // projection oblique : décalage à l'écran par pixel de hauteur
const CSS = `
.fx-hauteur [data-fx-taches]{position:relative}
.fx-hauteur-calque{position:absolute;pointer-events:none;z-index:0}
.fx-hauteur [data-fx-tache]{position:relative;z-index:1;cursor:pointer;touch-action:manipulation}
.fx-hauteur [data-fx-tache]>*{transform:translate(calc(var(--fx-hauteur,0px) * ${KX}),calc(var(--fx-hauteur,0px) * -${KY}))}
.fx-hauteur [data-fx-tache]::before{content:"";position:absolute;inset:0;transform:translate(calc(var(--fx-hauteur,0px) * ${KX}),calc(var(--fx-hauteur,0px) * -${KY}))}
.fx-hauteur [data-fx-tache]:focus{outline:none}
.fx-hauteur [data-fx-tache]:focus-visible::after{content:"";position:absolute;inset:0;border-radius:inherit;border:2px solid var(--text-strong);transform:translate(calc(var(--fx-hauteur,0px) * ${KX}),calc(var(--fx-hauteur,0px) * -${KY}))}
`;

const FRAGMENT = `
precision highp float;
uniform vec2 uR; uniform vec2 uT; uniform vec4 uB[${MAX}]; uniform float uZ[${MAX}]; uniform float uN; uniform float uRay; uniform float uTop;
uniform vec3 uBloc; uniform vec3 uVers; uniform float uOmbre; uniform float uClair; uniform float uArr;
float bloc(vec3 p, vec4 b, float h){
  float r = min(uArr, h * .5);
  vec2 q = abs(p.xy - b.xy) - b.zw + uRay;
  float d = length(max(q, 0.)) + min(max(q.x, q.y), 0.) - uRay;
  vec2 w = vec2(d, abs(p.z - h * .5) - h * .5) + r;
  return min(max(w.x, w.y), 0.) + length(max(w, 0.)) - r;
}
float scene(vec3 p){ float d = 1e4; for (int i = 0; i < ${MAX}; i++) { if (float(i) >= uN) break; d = min(d, bloc(p, uB[i], uZ[i])); } return d; }
float ombre(vec3 p){
  float v = 1., t = 1.2;
  for (int i = 0; i < 30; i++) {
    vec3 q = p + uVers * t; if (q.z > uTop + 1.) break;
    float d = scene(q); v = min(v, .5 + d / (1.6 + t * .24)); if (v < .01) break;
    t += clamp(d * .8, .9, 9.);
  }
  v = clamp(v, 0., 1.); return v * v * (3. - 2. * v);
}
vec4 voir(vec2 q){
  /* le regard descend du haut des blocs vers le sol */
  vec3 pas = vec3(${KX.toFixed(2)}, -${KY.toFixed(2)}, 1.); float norme = length(pas);
  float z = uTop + .5; bool touche = false; vec3 p;
  for (int i = 0; i < 26; i++) {
    p = vec3(q - pas.xy * z, z); float d = scene(p);
    if (d < .12) { touche = true; break; }
    z -= max(d / norme, .15); if (z <= 0.) break;
  }
  if (!touche) {
    p = vec3(q, 0.); float s = ombre(p + vec3(0., 0., .3)), d = scene(p);
    float ao = exp(-max(d, 0.) / (2.5 + uTop * .12)) * .26;
    float a = 1. - (1. - (1. - s) * uOmbre * mix(.62, .42, uClair)) * (1. - ao * uOmbre);
    return vec4(vec3(.16, .10, .03) * uClair * a, a);
  }
  vec2 e = vec2(.35, -.35);
  vec3 n = normalize(e.xyy * scene(p + e.xyy) + e.yyx * scene(p + e.yyx) + e.yxy * scene(p + e.yxy) + e.xxx * scene(p + e.xxx));
  float l = max(dot(n, uVers), 0.), s = ombre(p + n * .7);
  float ciel = .74 + .26 * n.z;                                          /* la pièce éclaire surtout ce qui regarde vers le haut */
  float pied = mix(.74, 1., smoothstep(0., uTop * .5, p.z + n.z * uTop));
  float ao = clamp(.62 + scene(p + n * 5.) * .076, 0., 1.);
  vec3 soleil = vec3(1., .955, .88), air = mix(vec3(.50, .495, .50), vec3(.66, .635, .61), uClair);
  float dir = mix(1., s, uOmbre * .86);
  vec3 c = uBloc * (air * ciel * pied * ao + soleil * l * dir * mix(1.0, .60, uClair));
  c += uBloc * vec3(.15, .115, .07) * (1. - n.z) * ao;                     /* le plateau renvoie un peu de lumière chaude */
  /* filet brillant sur l'arête tournée vers la lumière */
  float fil = pow(max(dot(n, normalize(uVers + vec3(-.3, .72, 1.) * .8)), 0.), 40.) * (1. - smoothstep(.92, .999, n.z));
  c += soleil * fil * dir * .16;
  return vec4(c, 1.);
}
void main(){
  float k = uT.x / uR.x; vec2 q = vec2(gl_FragCoord.x, uR.y - gl_FragCoord.y);
  vec4 c = .25 * (voir((q + vec2(.125, .375)) * k) + voir((q + vec2(-.375, .125)) * k) + voir((q + vec2(.375, -.125)) * k) + voir((q + vec2(-.125, -.375)) * k));
  float tr = (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) - .5) / 255.;
  gl_FragColor = clamp(vec4(c.rgb + tr * c.a, c.a), 0., 1.);
}`;

const borner = (a, b = 0, c = 1) => Math.max(b, Math.min(c, a));

export const effet = {
  id: "relief-des-priorites",
  version: 1,
  nom: "Relief des priorités",
  famille: "relief 3D",
  resume: "Ce qui compte dépasse : la hauteur de chaque tâche est sa priorité, sous une même lumière rasante.",
  role: "Lire les priorités d'une liste sans étiquette de couleur ni numéro : le regard va au plus haut, et son ombre le détache des autres.",
  usages: ["Liste de tâches", "File de tickets", "Réglages classés par importance"],
  origine: "sHADEX",
  themes: ["sombre", "clair"],
  cibles: ["[data-fx-taches]", "[data-fx-tache] data-fx-priorite=\"1 à 5\" (8 au plus)", "événement fx-priorite"],
  icone: '<path d="M2.5 20.5h7v-4h-7zM2.5 16.5l2-2h7M9.5 16.5l2-2v4l-2 2"/><path d="M13 20.5h6V7.5h-6zM13 7.5l2-2h6l-2 2M21 5.5v13l-2 2"/>',
  parametres: [
    { cle: "hauteur", nom: "Hauteur maximale", type: "plage", min: 12, max: 48, pas: 1, defaut: 34, unite: "px" },
    { cle: "rasance", nom: "Longueur des ombres", type: "plage", min: 0.6, max: 2.4, pas: 0.1, defaut: 1.4 },
    { cle: "ombre", nom: "Densité des ombres", type: "plage", min: 0.3, max: 1, pas: 0.05, defaut: 0.9 },
    { cle: "ressort", nom: "Souplesse du mouvement", type: "plage", min: 0, max: 1, pas: 0.05, defaut: 0.4 },
  ],
  cout: { repos: "Aucun calcul.", actif: "Une image de shader par image pendant qu'un bloc monte ou descend.", gpu: "Modéré : marche de rayon sur 8 boîtes au plus, 700 px de large au plus." },
  mouvementReduit: "Le bloc prend sa nouvelle hauteur d'un coup.",
  swift: { piste: "SwiftUI et Metal : un [[ stitchable ]] layerEffect ou un MTKView trace des boîtes arrondies en projection oblique avec ombre douce par marche de rayon ; hauteurs animées par .spring(response: 0.4, dampingFraction: 0.75) et passées en .floatArray. Contenu SwiftUI décalé de (0,30 h, -0,72 h). Molette : .onScrollGeometryChange ou NSEvent.scrollWheel.", fichier: "swiftui.swift" },
  textes: {
    en: { nom: "Priority relief", resume: "What matters stands out: each task's height is its priority, under one low, raking light.", role: "Read the priorities of a list with no colour tag or number: the eye goes to the tallest, and its shadow sets it apart.", usages: ["Task list", "Ticket queue", "Settings sorted by importance"], cout: { repos: "No work.", actif: "One shader frame per frame while a block rises or sinks.", gpu: "Moderate: ray marching over 8 boxes at most, 700 px wide at most." }, mouvementReduit: "The block takes its new height at once.", parametres: { hauteur: "Maximum height", rasance: "Shadow length", ombre: "Shadow density", ressort: "Springiness" } },
    es: { nom: "Relieve de prioridades", resume: "Lo importante sobresale: la altura de cada tarea es su prioridad, bajo una misma luz rasante.", role: "Leer las prioridades de una lista sin etiqueta de color ni número: la vista va a lo más alto y su sombra lo separa del resto.", usages: ["Lista de tareas", "Cola de incidencias", "Ajustes ordenados por importancia"], cout: { repos: "Sin cálculo.", actif: "Una imagen de shader por fotograma mientras un bloque sube o baja.", gpu: "Moderado: marcha de rayos sobre 8 cajas como máximo, 700 px de ancho como máximo." }, mouvementReduit: "El bloque toma su nueva altura de golpe.", parametres: { hauteur: "Altura máxima", rasance: "Longitud de las sombras", ombre: "Densidad de las sombras", ressort: "Elasticidad del movimiento" } },
    it: { nom: "Rilievo delle priorità", resume: "Ciò che conta sporge: l'altezza di ogni attività è la sua priorità, sotto un'unica luce radente.", role: "Leggere le priorità di un elenco senza etichette colorate né numeri: l'occhio va al più alto e la sua ombra lo stacca dagli altri.", usages: ["Elenco di attività", "Coda di ticket", "Impostazioni ordinate per importanza"], cout: { repos: "Nessun calcolo.", actif: "Un'immagine di shader per fotogramma mentre un blocco sale o scende.", gpu: "Moderato: ray marching su 8 scatole al massimo, larghezza massima 700 px." }, mouvementReduit: "Il blocco prende la nuova altezza di colpo.", parametres: { hauteur: "Altezza massima", rasance: "Lunghezza delle ombre", ombre: "Densità delle ombre", ressort: "Elasticità del movimento" } },
  },
  vue: {
    html: `<div class="rp-plateau"><div class="rp-liste" data-fx-taches>${[[5, 40], [1, 56], [3, 46], [4, 52], [2, 38]].map(([p, l]) => `<div class="rp-ligne" data-fx-tache data-fx-priorite="${p}" tabindex="0"><b></b><i style="width:${l}%"></i></div>`).join("")}</div></div>`,
    css: `.vg-relief-des-priorites{font-size:8.4px}.vg-relief-des-priorites.grande{font-size:19.5px}
.vg-relief-des-priorites .rp-plateau{padding:2em 2.4em 1.7em 1.8em;border-radius:1.1em;background:var(--control);box-shadow:0 0 0 1px var(--border),0 .9em 2em -.8em rgba(0,0,0,.5)}
[data-theme="light"] .vg-relief-des-priorites .rp-plateau{box-shadow:0 0 0 1px var(--border),0 .9em 2em -1em rgba(80,55,15,.5)}
.vg-relief-des-priorites .rp-liste{display:flex;flex-direction:column;gap:.8em;width:19.5em;--fx-hauteur-matiere:#64615e}
[data-theme="light"] .vg-relief-des-priorites .rp-liste{--fx-hauteur-matiere:#f6ecd8}
.vg-relief-des-priorites .rp-ligne{display:flex;align-items:center;gap:.9em;height:2.2em;padding:0 1em;border-radius:.5em}
.vg-relief-des-priorites .rp-ligne b{flex:none;box-sizing:border-box;width:.95em;height:.95em;border-radius:50%;border:.14em solid var(--text);opacity:.65}
.vg-relief-des-priorites .rp-ligne[data-fx-priorite="5"] b{border-color:var(--action);background:var(--action);opacity:1}
[data-theme="light"] .vg-relief-des-priorites .rp-ligne[data-fx-priorite="5"] b{border-color:var(--action-pressed);background:var(--action-pressed)}
.vg-relief-des-priorites .rp-ligne i{height:.4em;border-radius:1em;background:var(--text);opacity:.6}`,
    jouer: (racine) => racine.dispatchEvent(new CustomEvent("fx-hauteur-scenario")),
    force: { hauteur: 16 },
  },

  monter(racine, reglages, ctx) {
    const liberer = injecter("fx-relief-des-priorites-css", CSS);
    racine.classList.add("fx-hauteur");
    let r = { ...reglages };
    const liste = racine.querySelector("[data-fx-taches]");
    const taches = Array.from(liste.querySelectorAll("[data-fx-tache]")).slice(0, MAX);
    const depart = taches.map((t) => borner(Number(t.dataset.fxPriorite) || 1, 1, 5));
    const rang = [...depart];
    const h = rang.map((p) => fraction(p)), v = rang.map(() => 0); // hauteurs de 0 à 1, vitesses
    const calque = document.createElement("canvas");
    calque.className = "fx-hauteur-calque";
    calque.setAttribute("aria-hidden", "true");
    liste.prepend(calque);

    let u = null, marge = 0, image = 0, avant = 0, suite = [], cran = 0;
    /** l'écart entre deux rangs grandit vers le haut : le rang 5 se détache nettement */
    function fraction(p) { return [0.12, 0.27, 0.46, 0.7, 1][borner(Math.round(p), 1, 5) - 1]; }

    const mesurer = () => {
      const l = liste.offsetWidth, H = liste.offsetHeight;
      if (!l) return false;
      marge = Math.ceil(r.hauteur * Math.max(1, r.rasance) * 1.1 + 6);
      const w = l + marge * 2, k = Math.min(window.devicePixelRatio || 1, 2, 700 / w);
      calque.width = Math.round(w * k);
      calque.height = Math.round((H + marge * 2) * k);
      calque.style.cssText = `left:${-marge}px;top:${-marge}px;width:${w}px;height:${H + marge * 2}px`;
      const n = Math.hypot(0.55, 1) || 1;
      const vers = [-0.55 / n, -1 / n, 1 / r.rasance], norme = Math.hypot(...vers);
      u = { uT: [w, H + marge * 2], uN: taches.length, uRay: parseFloat(getComputedStyle(taches[0]).borderTopLeftRadius) || 0, uVers: vers.map((x) => x / norme) };
      taches.forEach((t, i) => { u[`uB[${i}]`] = [t.offsetLeft + t.offsetWidth / 2 + marge, t.offsetTop + t.offsetHeight / 2 + marge, t.offsetWidth / 2, t.offsetHeight / 2]; });
      return true;
    };
    const peindre = () => {
      if (!u) return;
      const debut = performance.now(), z = h.map((x) => Math.max(1, x * r.hauteur));
      taches.forEach((t, i) => t.style.setProperty("--fx-hauteur", `${z[i].toFixed(2)}px`));
      z.forEach((x, i) => { u[`uZ[${i}]`] = x; });
      dessiner(calque, FRAGMENT, { ...u, uTop: Math.max(...z), uBloc: couleur(getComputedStyle(liste).getPropertyValue("--fx-hauteur-matiere") || "#6b6865"), uOmbre: r.ombre, uClair: ctx.theme() === "clair" ? 1 : 0, uArr: borner(r.hauteur * 0.07, 0.8, 2.6) });
      ctx.compter(performance.now() - debut);
    };

    const arreter = () => { cancelAnimationFrame(image); image = 0; };
    const animer = () => {
      if (ctx.mouvementReduit()) { arreter(); rang.forEach((p, i) => { h[i] = fraction(p); v[i] = 0; }); peindre(); return; }
      if (!image) { avant = 0; image = requestAnimationFrame(pas); }
    };
    function pas(t) {
      const dt = avant ? borner((t - avant) / 1000, 0.004, 0.034) : 1 / 60;
      avant = t;
      let bouge = false;
      const raideur = 230, frein = 2 * Math.sqrt(raideur) * (1.05 - 0.55 * r.ressort);
      rang.forEach((p, i) => {
        const but = fraction(p);
        for (let n = 0; n < 3; n++) { v[i] += ((but - h[i]) * raideur - v[i] * frein) * dt / 3; h[i] += v[i] * dt / 3; }
        if (Math.abs(but - h[i]) > 0.0015 || Math.abs(v[i]) > 0.012) bouge = true;
        else { h[i] = but; v[i] = 0; }
      });
      peindre();
      image = bouge ? requestAnimationFrame(pas) : 0;
    }
    const decrire = (i) => {
      const t = taches[i];
      t.dataset.fxPriorite = String(rang[i]);
      t.setAttribute("aria-valuenow", String(rang[i]));
    };
    const regler = (i, p, parUtilisateur = false) => {
      const q = borner(p, 1, 5);
      if (q === rang[i]) return;
      rang[i] = q;
      decrire(i);
      if (parUtilisateur) racine.dispatchEvent(new CustomEvent("fx-priorite", { detail: { index: i, priorite: q }, bubbles: true }));
      animer();
    };
    const taire = () => { suite.forEach(clearTimeout); suite = []; };

    const ecoute = new AbortController();
    const o = { signal: ecoute.signal };
    taches.forEach((t, i) => {
      t.setAttribute("role", "spinbutton");
      t.setAttribute("aria-valuemin", "1");
      t.setAttribute("aria-valuemax", "5");
      decrire(i);
      // un clic monte d'un cran ; au plus haut, le bloc redescend au ras du plateau
      t.addEventListener("click", () => { taire(); regler(i, rang[i] >= 5 ? 1 : rang[i] + 1, true); }, o);
      t.addEventListener("keydown", (e) => {
        const d = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, "+": 1, "-": -1 }[e.key];
        if (!d) return;
        e.preventDefault();
        taire();
        regler(i, rang[i] + d, true);
      }, o);
      t.addEventListener("wheel", (e) => {
        // la molette règle la priorité ; en butée, la page défile normalement
        const d = e.deltaY < 0 ? 1 : -1;
        if ((d > 0 && rang[i] >= 5) || (d < 0 && rang[i] <= 1)) return;
        e.preventDefault();
        cran += Math.abs(e.deltaY);
        if (cran < 40) return;
        cran = 0;
        taire();
        regler(i, rang[i] + d, true);
      }, { ...o, passive: false });
    });

    /** une tâche modeste grimpe jusqu'en haut, celle du sommet s'efface, puis tout revient */
    const scenario = () => {
      taire();
      depart.forEach((p, i) => { rang[i] = p; decrire(i); });
      animer();
      if (ctx.mouvementReduit()) return;
      const basse = depart.indexOf(Math.min(...depart)), haute = depart.indexOf(Math.max(...depart));
      const plan = [[150, basse, 2], [330, basse, 3], [510, basse, 4], [690, basse, 5], [1050, haute, 2], [2000, haute, depart[haute]], [2150, basse, depart[basse]]];
      plan.forEach(([ms, i, p]) => suite.push(setTimeout(() => regler(i, p), ms)));
    };
    racine.addEventListener("fx-hauteur-scenario", scenario, o);

    const refaire = () => { if (mesurer()) peindre(); };
    const taille = new ResizeObserver(refaire);
    taille.observe(liste);
    const theme = new MutationObserver(peindre);
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

    return {
      regler(n) { r = { ...r, ...n }; refaire(); },
      rejouer: scenario,
      detruire() {
        taire();
        arreter();
        ecoute.abort();
        taille.disconnect();
        theme.disconnect();
        calque.remove();
        taches.forEach((t, i) => {
          t.style.removeProperty("--fx-hauteur");
          t.dataset.fxPriorite = String(depart[i]);
          for (const a of ["role", "aria-valuemin", "aria-valuemax", "aria-valuenow"]) t.removeAttribute(a);
        });
        racine.classList.remove("fx-hauteur");
        liberer();
      },
    };
  },
};

function couleur(css) {
  const c = document.createElement("canvas").getContext("2d");
  c.fillStyle = css.trim();
  const n = parseInt(c.fillStyle.slice(1, 7), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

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
