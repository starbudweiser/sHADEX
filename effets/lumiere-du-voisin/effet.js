/**
 * lumiere-du-voisin : la tuile active est une lampe. Un calque dessiné au shader éclaire le sol et les arêtes
 * des voisines tournées vers elle, avec une vraie occlusion : derrière chaque tuile, le sol reste dans l'ombre.
 * Quand la sélection change, la lampe voyage d'une tuile à l'autre. Une image par changement, rien au repos.
 */
import { dessiner } from "../../labo/gl.js";

const MAX = 16; // tuiles prises en compte par le shader (les plus proches de la lampe)
const CSS = `
.fx-voisin{--fx-voisin-lampe:color-mix(in srgb,var(--action) 78%,#ff8a2b)}
.fx-voisin [data-fx-voisins]{position:relative;isolation:isolate}
.fx-voisin [data-fx-tuile]{position:relative;cursor:pointer}
.fx-voisin [data-fx-tuile]::before{content:"";position:absolute;inset:0;z-index:0;border-radius:inherit;opacity:var(--fx-voisin-e,0);background:radial-gradient(ellipse 95% 110% at 50% 46%,color-mix(in srgb,var(--fx-voisin-lampe) 42%,#fff6e2),var(--fx-voisin-lampe) 100%)}
.fx-voisin [data-fx-tuile]>*{position:relative;z-index:1}
.fx-voisin [data-fx-tuile]:focus{outline:none}
.fx-voisin [data-fx-tuile]:focus-visible{outline:2px solid var(--text-strong);outline-offset:3px}
.fx-voisin-calque{position:absolute;pointer-events:none;z-index:2}
`;

const FRAGMENT = `
precision highp float;
uniform vec2 uR; uniform vec2 uT; uniform vec2 uMarge; uniform vec4 uB[${MAX}]; uniform float uE[${MAX}]; uniform float uN;
uniform vec4 uL; uniform float uRay; uniform float uPortee; uniform float uForce; uniform float uOmbre; uniform float uArete; uniform float uClair;
uniform vec3 uC;
float boite(vec2 p, vec4 b, float r){ vec2 q = abs(p - b.xy) - b.zw + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
/* distance à la tuile la plus proche ; la tuile allumée ne fait pas d'ombre */
float scene(vec2 p){
  float d = 1e4;
  for (int i = 0; i < ${MAX}; i++) { if (float(i) >= uN) break; d = min(d, boite(p, uB[i], uRay) + uE[i] * 1e3); }
  return d;
}
void main(){
  vec2 p = vec2(gl_FragCoord.x, uR.y - gl_FragCoord.y) * uT.x / uR.x;
  float dedans = 1e4, e = 0.; vec4 b = vec4(0.);
  for (int i = 0; i < ${MAX}; i++) { if (float(i) >= uN) break; float d = boite(p, uB[i], uRay); if (d < dedans) { dedans = d; b = uB[i]; e = uE[i]; } }
  /* la lampe a la taille d'une tuile : on vise son point le plus proche */
  vec2 q = uL.xy + clamp(p - uL.xy, -uL.zw * .8, uL.zw * .8);
  vec2 v = q - p; float dist = max(length(v), .001); vec2 dir = v / dist;
  float chute = 1. / (1. + pow(dist / (uPortee * .42), 2.)) * smoothstep(uPortee * 1.25, uPortee * .3, dist);
  float px = uT.x / uR.x;
  float tuile = smoothstep(px * .7, -px * .7, dedans);

  /* le sol : lumière rasante, coupée par les tuiles qui se trouvent sur le trajet */
  float vis = 1., t = 1.5, haut = dist * .62;
  for (int i = 0; i < 26; i++) {
    if (t > haut) break;
    float d = scene(p + dir * t);
    vis = min(vis, mix(clamp(.5 + d * 5. / (t + 4.), 0., 1.), 1., smoothstep(haut * .55, haut, t)));
    t += clamp(d * .7, 1.2, 9.);
  }
  vis = vis * vis * (3. - 2. * vis);
  float sol = chute * vis * uForce;
  float manque = chute * (1. - vis);
  /* contact : la lumière ne descend pas tout au fond de l'angle entre une tuile éteinte et le sol */
  sol *= mix(.6 + .4 * smoothstep(0., uArete * 3., dedans), 1., e);
  /* elle s'éteint avant le bord du calque : jamais de coupure nette */
  vec2 m = smoothstep(vec2(0.), uMarge, min(p, uT - p));
  sol *= m.x * m.y; manque *= m.x * m.y;

  /* la tuile : arête éclairée du bon côté, puis lumière qui frise la face */
  vec2 g = vec2(boite(p + vec2(.6, 0.), b, uRay) - boite(p - vec2(.6, 0.), b, uRay), boite(p + vec2(0., .6), b, uRay) - boite(p - vec2(0., .6), b, uRay));
  vec2 n = normalize(g + 1e-5);
  float face = max(dot(n, dir), 0.);
  float fil = smoothstep(uArete, uArete * .4, -dedans);
  /* les quatre bords s'additionnent : pas de pli en diagonale au milieu de la face */
  vec4 bord = vec4(p.x - b.x + b.z, b.x + b.z - p.x, p.y - b.y + b.w, b.y + b.w - p.y);
  vec4 vers = vec4(-dir.x, dir.x, -dir.y, dir.y);
  float voile = dot(exp(-bord / (b.w * .42)), max(vers, 0.));
  float haute = (fil * 1.3 * pow(face, .8) + voile * .2 + .03) * chute * uForce;
  float dos = dot(exp(-bord / (b.w * .3)), max(-vers, 0.)) * chute;
  /* pendant le trajet la lampe passe au-dessus des tuiles : plus de côté éclairé, plus d'arête */
  float cote = (1. - e) * smoothstep(b.w * .1, b.w * .55, dist);
  haute *= cote; dos *= cote;

  float lum = mix(sol * mix(.62, .66, uClair), haute, tuile);
  float noir = mix(manque * .75, dos * .42, tuile) * uOmbre;
  /* tramage : pas de paliers visibles dans les dégradés sombres */
  float tr = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) - .5;
  lum = clamp(lum + tr * 2.2 / 255. * smoothstep(.0, .02, lum), 0., 1.);
  /* le coeur est plus clair que la lueur : la teinte se sature en s'éloignant */
  vec3 vif = mix(vec3(1., .95, .84), uC, uClair * .8), doux = mix(vec3(1., .8, .5), uC, uClair * .9), loin = mix(vec3(1., .6, .27), uC, uClair * .6);
  vec3 c = mix(mix(loin, doux, smoothstep(.0, .5, lum)), vif, smoothstep(.5, .95, lum));
  noir = clamp(noir - tr * 2.2 / 255. * smoothstep(.0, .02, noir), 0., 1.);
  float a = lum + noir * (1. - lum);
  gl_FragColor = vec4(c * lum, a) + vec4(vec3(.24, .16, .07) * uClair * noir * (1. - lum), 0.);
}`;

const borner = (a, b = 0, c = 1) => Math.max(b, Math.min(c, a));

export const effet = {
  id: "lumiere-du-voisin",
  version: 1,
  nom: "Lumière du voisin",
  famille: "lumière",
  resume: "L'élément choisi éclaire ses voisins : leurs bords s'allument de son côté, le reste demeure dans l'ombre.",
  role: "Montrer la sélection sans cadre ni coche, et garder l'œil sur elle quand elle change de place : la lumière fait le trajet.",
  usages: ["Grille de projets ou de scènes", "Choix d'un modèle ou d'un thème", "Pavé de commandes"],
  origine: "sHADEX",
  themes: ["sombre", "clair"],
  cibles: ["[data-fx-voisins] (la grille)", "[data-fx-tuile] (16 au plus)"],
  icone: '<rect x="8.5" y="8.5" width="7" height="7" rx="1.5" fill="currentColor"/><path d="M8.5 4h7M8.5 20h7M4 8.5v7M20 8.5v7"/>',
  parametres: [
    { cle: "portee", nom: "Portée de la lumière", type: "plage", min: 60, max: 360, pas: 10, defaut: 200, unite: "px" },
    { cle: "force", nom: "Intensité", type: "plage", min: 0.3, max: 1, pas: 0.05, defaut: 0.85 },
    { cle: "ombre", nom: "Densité des ombres", type: "plage", min: 0, max: 1, pas: 0.05, defaut: 0.65 },
    { cle: "duree", nom: "Durée du trajet", type: "plage", min: 150, max: 700, pas: 10, defaut: 460, unite: "ms" },
  ],
  cout: { repos: "Aucun calcul.", actif: "Une image de shader par image d'écran pendant le trajet de la lumière.", gpu: "Faible : un calque de la taille de la grille, 700 px de large au plus." },
  mouvementReduit: "La lumière passe d'un coup sur la nouvelle tuile.",
  swift: { piste: "SwiftUI et Metal : un [[ stitchable ]] half4 appliqué par .colorEffect sur un Rectangle en .overlay de la grille ; il reçoit les cadres des tuiles (anchorPreference, puis .floatArray) et la position de la lampe, animée par une Animatable. Boîte arrondie par distance signée, ombre par marche de rayon à plat.", fichier: "swiftui.swift" },
  textes: {
    en: { nom: "Neighbour's light", resume: "The chosen item lights its neighbours: the edges facing it glow, the rest stays in shadow.", role: "Show the selection with no frame or tick, and keep the eye on it when it moves: the light makes the journey.", usages: ["Grid of projects or scenes", "Choosing a template or theme", "Command pad"], cout: { repos: "No work.", actif: "One shader frame per screen frame while the light travels.", gpu: "Low: one layer the size of the grid, 700 px wide at most." }, mouvementReduit: "The light jumps straight to the new tile.", parametres: { portee: "Light reach", force: "Intensity", ombre: "Shadow density", duree: "Travel time" } },
    es: { nom: "Luz del vecino", resume: "El elemento elegido ilumina a sus vecinos: se encienden los bordes que lo miran, el resto queda en sombra.", role: "Mostrar la selección sin marco ni casilla y no perderla de vista cuando cambia de sitio: la luz hace el trayecto.", usages: ["Cuadrícula de proyectos o escenas", "Elección de una plantilla o un tema", "Panel de mandos"], cout: { repos: "Sin cálculo.", actif: "Una imagen de shader por fotograma mientras viaja la luz.", gpu: "Bajo: una capa del tamaño de la cuadrícula, 700 px de ancho como máximo." }, mouvementReduit: "La luz pasa de golpe a la nueva casilla.", parametres: { portee: "Alcance de la luz", force: "Intensidad", ombre: "Densidad de las sombras", duree: "Duración del trayecto" } },
    it: { nom: "Luce del vicino", resume: "L'elemento scelto illumina i vicini: si accendono i bordi rivolti verso di lui, il resto resta in ombra.", role: "Mostrare la selezione senza cornice né spunta e non perderla di vista quando cambia posto: la luce fa il tragitto.", usages: ["Griglia di progetti o scene", "Scelta di un modello o di un tema", "Pulsantiera"], cout: { repos: "Nessun calcolo.", actif: "Un'immagine di shader per fotogramma mentre la luce viaggia.", gpu: "Basso: un livello grande quanto la griglia, largo al massimo 700 px." }, mouvementReduit: "La luce passa di colpo sulla nuova casella.", parametres: { portee: "Portata della luce", force: "Intensità", ombre: "Densità delle ombre", duree: "Durata del tragitto" } },
  },
  vue: {
    html: `<div class="lv-grille" data-fx-voisins role="radiogroup">${Array.from({ length: 9 }, (_, i) => `<button type="button" class="lv-tuile" data-fx-tuile role="radio" aria-checked="${i === 4}"><i style="width:${[46, 34, 52, 38, 48, 40, 54, 44, 36][i]}%"></i><i style="width:${[28, 24, 30, 26, 30, 22, 32, 26, 24][i]}%"></i></button>`).join("")}</div>`,
    css: `.vg-lumiere-du-voisin{font-size:10px}.vg-lumiere-du-voisin.grande{font-size:23px}
.vg-lumiere-du-voisin .lv-grille{display:grid;grid-template-columns:repeat(3,5.4em);grid-auto-rows:4.1em;gap:.95em}
.vg-lumiere-du-voisin .lv-tuile{display:flex;flex-direction:column;justify-content:flex-end;align-items:flex-start;gap:.36em;min-width:0;padding:0 0 .72em .72em;border:0;border-radius:.62em;font-size:inherit;background-color:var(--surface-raised);box-shadow:0 .16em 0 color-mix(in srgb,var(--surface-raised) 62%,#000)}
[data-theme="light"] .vg-lumiere-du-voisin .lv-tuile{box-shadow:0 .16em 0 color-mix(in srgb,var(--surface-raised) 80%,#4a3510)}
.vg-lumiere-du-voisin .lv-tuile i{height:.32em;border-radius:1em;background:color-mix(in srgb,var(--on-action) calc(var(--fx-voisin-e,0) * 100%),var(--text-muted));opacity:calc(.5 + .35 * var(--fx-voisin-e,0))}
.vg-lumiere-du-voisin .lv-tuile i+i{opacity:calc(.28 + .3 * var(--fx-voisin-e,0))}`,
    jouer: (racine) => racine.dispatchEvent(new CustomEvent("fx-voisin-scenario")),
    force: { portee: 90, duree: 420 },
  },

  monter(racine, reglages, ctx) {
    const liberer = injecter("fx-lumiere-du-voisin-css", CSS);
    racine.classList.add("fx-voisin");
    let r = { ...reglages };
    const grille = racine.querySelector("[data-fx-voisins]");
    const tuiles = Array.from(grille.querySelectorAll("[data-fx-tuile]"));
    const calque = document.createElement("canvas");
    calque.className = "fx-voisin-calque";
    calque.setAttribute("aria-hidden", "true");
    grille.append(calque);

    let boites = [], marge = [0, 0], rayon = 8, etage = 1;
    let ici = Math.max(0, tuiles.findIndex((t) => t.getAttribute("aria-checked") === "true"));
    const depart = ici;
    let lampe = null; // { x, y } en pixels de la grille
    let image = 0, trajet = null, suite = [];

    const mesurer = () => {
      if (!grille.offsetWidth) return false;
      boites = tuiles.map((t) => ({ x: t.offsetLeft + t.offsetWidth / 2, y: t.offsetTop + t.offsetHeight / 2, l: t.offsetWidth / 2, h: t.offsetHeight / 2 }));
      rayon = parseFloat(getComputedStyle(tuiles[0]).borderTopLeftRadius) || 0;
      etage = borner(boites[0].h * 0.07, 1.1, 4);
      // le calque déborde de la grille sans sortir du conteneur
      const g = grille.getBoundingClientRect(), c = racine.getBoundingClientRect(), k0 = grille.offsetWidth / (g.width || 1);
      marge = [g.left - c.left, g.top - c.top].map((v) => borner(v * k0 - 2, 6, r.portee * 0.8));
      const l = grille.offsetWidth + marge[0] * 2, h = grille.offsetHeight + marge[1] * 2;
      const k = Math.min(2, window.devicePixelRatio || 1, 700 / l);
      calque.width = Math.round(l * k);
      calque.height = Math.round(h * k);
      calque.style.cssText = `left:${-marge[0]}px;top:${-marge[1]}px;width:${l}px;height:${h}px`;
      return true;
    };
    /** part de lampe portée par chaque tuile : elle passe de l'une à l'autre pendant le trajet */
    const part = (b) => {
      const dx = Math.abs(lampe.x - b.x) / (b.l * 2.3), dy = Math.abs(lampe.y - b.y) / (b.h * 2.3);
      return Math.sin(borner(1 - Math.hypot(dx, dy)) * Math.PI / 2); // à mi-chemin, deux tuiles bien allumées plutôt que deux tuiles ternes
    };
    const peindre = () => {
      if (!lampe || !boites.length) return;
      const debut = performance.now();
      const parts = boites.map(part);
      tuiles.forEach((t, i) => t.style.setProperty("--fx-voisin-e", parts[i].toFixed(3)));
      const u = { uT: [grille.offsetWidth + marge[0] * 2, grille.offsetHeight + marge[1] * 2], uMarge: marge, uRay: rayon, uPortee: r.portee, uForce: r.force, uOmbre: r.ombre, uArete: etage, uClair: ctx.theme() === "clair" ? 1 : 0, uC: teinte(racine) };
      const proches = boites.map((b, i) => ({ b, e: parts[i], d: Math.hypot(b.x - lampe.x, b.y - lampe.y) })).sort((a, b) => a.d - b.d).slice(0, MAX);
      proches.forEach(({ b, e }, i) => { u[`uB[${i}]`] = [b.x + marge[0], b.y + marge[1], b.l, b.h]; u[`uE[${i}]`] = e; });
      u.uN = proches.length;
      u.uL = [lampe.x + marge[0], lampe.y + marge[1], proches[0].b.l, proches[0].b.h];
      dessiner(calque, FRAGMENT, u);
      ctx.compter(performance.now() - debut);
    };

    const arreter = () => { cancelAnimationFrame(image); image = 0; trajet = null; };
    const pas = (t) => {
      const a = borner((t - (trajet.t0 ??= t)) / r.duree);
      // départ franc, arrivée posée
      const e = a < 0.32 ? (a / 0.32) ** 2 * 0.3 : 1 - 0.7 * ((1 - a) / 0.68) ** 2.6;
      lampe = { x: trajet.x + (trajet.b.x - trajet.x) * e, y: trajet.y + (trajet.b.y - trajet.y) * e };
      peindre();
      if (a < 1) image = requestAnimationFrame(pas);
      else { image = 0; trajet = null; }
    };
    const choisir = (i, net = false) => {
      ici = i;
      tuiles.forEach((t, k) => { t.setAttribute("aria-checked", String(k === i)); t.tabIndex = k === i ? 0 : -1; });
      if (!boites.length) return;
      arreter();
      if (net || !lampe || ctx.mouvementReduit()) { lampe = { x: boites[i].x, y: boites[i].y }; peindre(); return; }
      trajet = { x: lampe.x, y: lampe.y, b: boites[i] };
      image = requestAnimationFrame(pas);
    };
    const taire = () => { suite.forEach(clearTimeout); suite = []; };

    const ecoute = new AbortController();
    const o = { signal: ecoute.signal };
    grille.addEventListener("click", (e) => {
      const i = tuiles.findIndex((t) => t.contains(e.target));
      if (i < 0) return;
      taire();
      choisir(i);
    }, o);
    grille.addEventListener("keydown", (e) => {
      const sens = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
      if (!sens || !boites.length) return;
      e.preventDefault();
      taire();
      // la voisine la plus proche dans la direction demandée
      const b = boites[ici];
      let mieux = -1, score = Infinity;
      boites.forEach((c, i) => {
        const dx = c.x - b.x, dy = c.y - b.y, long = dx * sens[0] + dy * sens[1];
        const s = long + 3 * Math.abs(dx * sens[1] + dy * sens[0]);
        if (long > 1 && s < score) { score = s; mieux = i; }
      });
      if (mieux >= 0) { choisir(mieux); tuiles[mieux].focus(); }
    }, o);

    /** la lampe visite trois voisines puis rentre à sa place */
    const scenario = () => {
      taire();
      choisir(depart, true);
      const n = Math.round(Math.sqrt(tuiles.length)) || 1;
      const etapes = [depart + 1, depart + 1 - n, depart - 1, depart].filter((i) => i >= 0 && i < tuiles.length);
      if (ctx.mouvementReduit()) return;
      etapes.forEach((i, k) => suite.push(setTimeout(() => choisir(i), 120 + k * (r.duree + 130))));
    };
    racine.addEventListener("fx-voisin-scenario", scenario, o);

    const refaire = () => { if (mesurer()) { if (!trajet) lampe = { x: boites[ici].x, y: boites[ici].y }; else trajet.b = boites[ici]; peindre(); } };
    const taille = new ResizeObserver(refaire);
    taille.observe(grille);
    const theme = new MutationObserver(peindre);
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    tuiles.forEach((t, k) => { t.tabIndex = k === ici ? 0 : -1; });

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
        tuiles.forEach((t, k) => { t.style.removeProperty("--fx-voisin-e"); t.removeAttribute("tabindex"); t.setAttribute("aria-checked", String(k === depart)); });
        racine.classList.remove("fx-voisin");
        liberer();
      },
    };
  },
};

/** couleur de la lampe, tirée de l'accent chaud du thème */
function teinte(racine) {
  const c = document.createElement("canvas").getContext("2d");
  c.fillStyle = getComputedStyle(racine).getPropertyValue("--action").trim() || "#fbbf24";
  const n = parseInt(c.fillStyle.slice(1, 7), 16);
  const a = [(n >> 16) & 255, (n >> 8) & 255, n & 255], b = [255, 138, 43];
  return a.map((v, i) => (v * 0.78 + b[i] * 0.22) / 255);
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
