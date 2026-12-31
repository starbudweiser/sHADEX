/**
 * ombre-de-l-echeance : chaque jalon est debout sur un sol mat, sous son propre soleil. Échéance lointaine : soleil
 * haut, ombre courte, lumière neutre. Elle approche : le soleil descend et tourne, l'ombre s'allonge, la lumière dore.
 * Dépassée : la nuit, et un liseré de braise. L'ombre est la projection exacte de la carte sur le sol.
 */
import { dessiner } from "../../labo/gl.js";

const MAX = 6;
const CSS = `
.fx-cadran{position:relative}
.fx-cadran-calque{position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;z-index:0}
.fx-cadran [data-fx-jalon]{position:relative;z-index:1;cursor:pointer;background-color:var(--fx-face);box-shadow:inset .09em 0 0 var(--fx-arete),0 -.2em 0 var(--fx-dessus),0 0 1.6em -.35em var(--fx-lueur)}
.fx-cadran [data-fx-jalon]::after{content:"";position:absolute;inset:0;border-radius:inherit;pointer-events:none;box-shadow:inset 0 0 0 .07em var(--fx-braise),inset 0 -.6em 1.2em -.6em var(--fx-lueur)}
.fx-cadran [data-fx-jalon]:focus{outline:none}
.fx-cadran [data-fx-jalon]:focus-visible{outline:2px solid var(--text-strong);outline-offset:5px}
`;

const FRAGMENT = `
precision highp float;
uniform vec2 uR; uniform vec2 uT; uniform vec4 uB[${MAX}]; uniform vec4 uS[${MAX}]; uniform float uN; uniform float uRay; uniform float uOmbre;
uniform vec3 uFond; uniform float uClair; uniform vec4 uSol;
/* lumière du jour restant : x = proximité de l'échéance, y = nuit */
vec3 teinteSoleil(float c){ return mix(mix(vec3(.66, .645, .61), vec3(1.02, .70, .34), smoothstep(.12, .62, c)), vec3(1.04, .56, .22), smoothstep(.62, 1., c)); }
vec3 teinteAir(float c){ return mix(vec3(.35, .35, .355), vec3(.32, .245, .225), smoothstep(.15, .8, c)); }
void main(){
  vec2 p = vec2(gl_FragCoord.x, uR.y - gl_FragCoord.y) * uT.x / uR.x;
  float somme = 0., c = 0., nuit = 0., vis = 1., contact = 0., braise = 0.;
  float voisin = uB[1].x - uB[0].x;
  for (int i = 0; i < ${MAX}; i++) {
    if (float(i) >= uN) break;
    vec4 b = uB[i], s = uS[i];                                             /* b : x, pied, demi-largeur, hauteur ; s : a, b, proximité, nuit */
    /* le temps varie continûment le long du sol ; l'ombre longue emporte sa lumière avec elle */
    float g = exp(-pow((p.x - b.x - max(p.y - b.y, 0.) * .35) / (voisin * .56), 2.)); somme += g; c += g * s.z; nuit += g * s.w;
    /* point de la carte qui fait de l'ombre ici : on remonte le rayon jusqu'au plan de la carte */
    float dy = p.y - b.y;
    float z = dy / max(s.y, .02), x = p.x - s.x * z - b.x;
    vec2 q = abs(vec2(x, z - b.w * .5)) - vec2(b.z, b.w * .5) + uRay;
    float d = length(max(q, 0.)) + min(max(q.x, q.y), 0.) - uRay;
    float pen = 1.2 + max(z, 0.) * .13;                                    /* la pénombre s'ouvre avec la hauteur */
    float o = smoothstep(pen, -pen, d) * smoothstep(-1.5, 1., dy) * (1. - s.w);
    vis *= 1. - o * mix(1., .80, clamp(z / b.w, 0., 1.));
    vec2 k = vec2(max(abs(p.x - b.x) - b.z, 0.), dy);
    contact = max(contact, exp(-length(k * vec2(1., dy < 0. ? 1. : .6)) / (b.w * .055)) * .55);
    braise += s.w * exp(-pow(length(vec2(max(abs(p.x - b.x) - b.z * .8, 0.) * .8, dy * 1.25)) / (b.w * .30), 1.25)) * step(-b.w, dy);
  }
  c /= max(somme, 1e-4); nuit /= max(somme, 1e-4);
  /* au-delà des jalons, la lumière reste celle du plus proche */
  vec3 soleil = teinteSoleil(c) * (1. - nuit), air = mix(teinteAir(c), vec3(.17, .155, .165), nuit);
  if (uClair > .5) { air = mix(vec3(.47, .465, .455), vec3(.46, .39, .345), smoothstep(.15, .8, c)); air = mix(air, vec3(.50, .445, .41), nuit); soleil = mix(soleil, vec3(dot(soleil, vec3(.33))), .42) * .80; }
  vec3 matiere = mix(vec3(.255, .243, .23), uFond * 1.02, uClair);
  vec3 sol = matiere * (air + soleil * mix(1., vis, uOmbre)) * (1. - contact);
  sol += vec3(.62, .20, .045) * braise * mix(.34, .26, uClair);
  /* le sol se fond dans la page avant les bords */
  vec2 e = (p - uSol.xy) / uSol.zw; float r = length(e);
  float env = smoothstep(1., .30, r);
  vec3 f = mix(uFond, sol, env);
  f += (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) - .5) / 255.;
  gl_FragColor = vec4(clamp(f, 0., 1.), 1.);
}`;

const borner = (a, b = 0, c = 1) => Math.max(b, Math.min(c, a));
const doux = (a) => a * a * (3 - 2 * a);
const palier = (a, b, x) => doux(borner((x - a) / (b - a)));
const meler = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
const rvb = (c, a = 1) => `rgba(${c.map((v) => Math.round(borner(v) * 255)).join(",")},${a.toFixed(3)})`;

export const effet = {
  id: "ombre-de-l-echeance",
  version: 1,
  nom: "Ombre de l'échéance",
  famille: "lumière",
  resume: "L'ombre d'une tâche s'allonge et sa lumière se réchauffe à mesure que l'échéance approche, comme sur un cadran solaire.",
  role: "Sentir l'urgence sans rouge ni compte à rebours : une ombre longue et dorée annonce la fin de journée, une tâche en retard est déjà dans la nuit.",
  usages: ["Jalons d'un projet", "Tâches de la semaine", "Abonnements ou contrats à renouveler"],
  origine: "sHADEX",
  themes: ["sombre", "clair"],
  cibles: ["[data-fx-jalon] data-fx-jours=\"12\" (6 au plus, du plus lointain au plus proche)", "[data-fx-chiffre]", "événement fx-echeance"],
  icone: '<path d="M5 14V5h5v9"/><path d="M5 14h5l10 6.5h-6z"/><circle cx="17" cy="6" r="2.2"/><path d="M2.5 14H5"/>',
  parametres: [
    { cle: "horizon", nom: "Jours avant l'alerte", type: "plage", min: 2, max: 10, pas: 0.5, defaut: 4 , unite: "j" },
    { cle: "longueur", nom: "Longueur des ombres", type: "plage", min: 0.6, max: 1.8, pas: 0.1, defaut: 1.3 },
    { cle: "ombre", nom: "Densité des ombres", type: "plage", min: 0.3, max: 1, pas: 0.05, defaut: 0.9 },
    { cle: "duree", nom: "Durée du changement", type: "plage", min: 200, max: 1200, pas: 50, defaut: 700, unite: "ms" },
  ],
  cout: { repos: "Aucun calcul. L'ombre ne se redessine que si une date change.", actif: "Une image de shader et quelques couleurs par image pendant un changement de date.", gpu: "Faible : une projection par jalon et par pixel, 700 px de large au plus." },
  mouvementReduit: "Les ombres prennent leur place d'un coup.",
  swift: { piste: "SwiftUI et Metal : TimelineView(.everyMinute) suffit au repos ; un [[ stitchable ]] colorEffect sur le sol reçoit les cadres des jalons et leurs jours restants en .floatArray, remonte chaque rayon jusqu'au plan de la carte et adoucit l'ombre selon la hauteur du point qui la projette.", fichier: "swiftui.swift" },
  textes: {
    en: { nom: "Deadline shadow", resume: "A task's shadow stretches and its light warms as the deadline nears, like on a sundial.", role: "Feel urgency with no red and no countdown: a long golden shadow means the day is ending, and a late task already stands in the night.", usages: ["Project milestones", "Tasks of the week", "Subscriptions or contracts to renew"], cout: { repos: "No work. The shadow is only redrawn when a date changes.", actif: "One shader frame and a few colours per frame while a date changes.", gpu: "Low: one projection per milestone and pixel, 700 px wide at most." }, mouvementReduit: "The shadows take their place at once.", parametres: { horizon: "Days before warning", longueur: "Shadow length", ombre: "Shadow density", duree: "Change duration" } },
    es: { nom: "Sombra del plazo", resume: "La sombra de una tarea se alarga y su luz se calienta a medida que vence el plazo, como en un reloj de sol.", role: "Sentir la urgencia sin rojo ni cuenta atrás: una sombra larga y dorada anuncia el final del día, y una tarea atrasada ya está en la noche.", usages: ["Hitos de un proyecto", "Tareas de la semana", "Suscripciones o contratos por renovar"], cout: { repos: "Sin cálculo. La sombra solo se redibuja si cambia una fecha.", actif: "Una imagen de shader y algunos colores por fotograma mientras cambia una fecha.", gpu: "Bajo: una proyección por hito y por píxel, 700 px de ancho como máximo." }, mouvementReduit: "Las sombras ocupan su sitio de golpe.", parametres: { horizon: "Días antes del aviso", longueur: "Longitud de las sombras", ombre: "Densidad de las sombras", duree: "Duración del cambio" } },
    it: { nom: "Ombra della scadenza", resume: "L'ombra di un'attività si allunga e la sua luce si scalda man mano che la scadenza si avvicina, come su una meridiana.", role: "Sentire l'urgenza senza rosso né conto alla rovescia: un'ombra lunga e dorata annuncia la fine della giornata, un'attività in ritardo è già nella notte.", usages: ["Tappe di un progetto", "Attività della settimana", "Abbonamenti o contratti da rinnovare"], cout: { repos: "Nessun calcolo. L'ombra si ridisegna solo se cambia una data.", actif: "Un'immagine di shader e qualche colore per fotogramma durante un cambio di data.", gpu: "Basso: una proiezione per tappa e per pixel, larghezza massima 700 px." }, mouvementReduit: "Le ombre prendono posto di colpo.", parametres: { horizon: "Giorni prima dell'avviso", longueur: "Lunghezza delle ombre", ombre: "Densità delle ombre", duree: "Durata del cambio" } },
  },
  vue: {
    html: `<div class="oe-rang">${[[12, 62, 40], [5, 74, 52], [1, 56, 68], [-2, 70, 44]].map(([j, a, b]) => `<div class="oe-jalon" data-fx-jalon data-fx-jours="${j}" tabindex="0"><b data-fx-chiffre>${j < 0 ? `\u2212${-j}` : j}</b><i style="width:${a}%"></i><i style="width:${b}%"></i></div>`).join("")}</div>`,
    css: `.vg-ombre-de-l-echeance{font-size:8.6px}.vg-ombre-de-l-echeance.grande{font-size:20px}
.vg-ombre-de-l-echeance .oe-rang{display:flex;gap:2.05em;margin-bottom:5.6em}
.vg-ombre-de-l-echeance .oe-jalon{display:flex;flex-direction:column;justify-content:flex-end;gap:.45em;width:4.3em;height:6.1em;padding:.7em;box-sizing:border-box;border-radius:.42em .42em .12em .12em}
.vg-ombre-de-l-echeance .oe-jalon b{margin-bottom:auto;font-size:2.05em;font-weight:650;line-height:1;letter-spacing:-.02em;font-variant-numeric:tabular-nums;color:var(--fx-encre,var(--text))}
.vg-ombre-de-l-echeance .oe-jalon i{height:.36em;border-radius:1em;background:var(--fx-encre,var(--text));opacity:.5}
.vg-ombre-de-l-echeance .oe-jalon i+i{height:.3em;opacity:.28}`,
    jouer: (racine) => racine.dispatchEvent(new CustomEvent("fx-cadran-scenario")),
  },

  monter(racine, reglages, ctx) {
    const liberer = injecter("fx-ombre-de-l-echeance-css", CSS);
    racine.classList.add("fx-cadran");
    let r = { ...reglages };
    const jalons = Array.from(racine.querySelectorAll("[data-fx-jalon]")).slice(0, MAX);
    const depart = jalons.map((j) => Number(j.dataset.fxJours) || 0);
    const textes = jalons.map((j) => j.querySelector("[data-fx-chiffre]")?.textContent);
    const jours = [...depart]; // jours restants, au dixième pendant une animation
    const calque = document.createElement("canvas");
    calque.className = "fx-cadran-calque";
    calque.setAttribute("aria-hidden", "true");
    racine.prepend(calque);

    let u = null, haut = 0, image = 0, course = null;
    const mesurer = () => {
      const l = racine.clientWidth, h = racine.clientHeight;
      if (!l || !jalons.length) return false;
      const k = Math.min(window.devicePixelRatio || 1, 2, 700 / l), a = racine.getBoundingClientRect(), z = l / (a.width || 1);
      calque.width = Math.round(l * k);
      calque.height = Math.round(h * k);
      const b = jalons.map((j) => { const c = j.getBoundingClientRect(); return { x: (c.left + c.width / 2 - a.left) * z, y: (c.bottom - a.top) * z, l: (c.width / 2) * z, h: c.height * z }; });
      haut = b[0].h;
      const g = Math.min(...b.map((c) => c.x)), d = Math.max(...b.map((c) => c.x));
      u = { uT: [l, h], uN: b.length, uRay: parseFloat(getComputedStyle(jalons[0]).borderTopLeftRadius) || 0, uSol: [(g + d) / 2, b[0].y + haut * 0.12, Math.min(l * 0.55, (d - g) * 0.5 + haut * 2), Math.min(h * 0.56, haut * 1.9)] };
      b.forEach((c, i) => { u[`uB[${i}]`] = [c.x, c.y, c.l, c.h]; });
      return true;
    };
    /** soleil d'une échéance : proximité (0 loin, 1 le jour même), nuit une fois dépassée */
    const soleil = (j) => {
      const c = Math.exp(-Math.max(j, 0) / r.horizon), nuit = palier(0.35, -0.9, j);
      const long = (0.22 + 1.05 * c) * r.longueur, angle = (8 + 50 * c) * (Math.PI / 180); // il descend et il tourne
      return { c, nuit, a: Math.sin(angle) * long, b: Math.cos(angle) * long };
    };
    const peindre = () => {
      if (!u) return;
      const debut = performance.now(), clair = ctx.theme() === "clair";
      const face = clair ? [0.985, 0.95, 0.885] : [0.33, 0.32, 0.31];
      jalons.forEach((el, i) => {
        const s = soleil(jours[i]);
        u[`uS[${i}]`] = [s.a, s.b, s.c, s.nuit];
        const or = palier(0.1, 0.7, s.c) * (1 - s.nuit);
        const chaud = meler([1, 0.97, 0.92], [1, 0.72, 0.38], or), st = el.style;
        // à contre-jour, la face ne reçoit que la lumière du ciel : elle se teinte et s'assombrit
        const f = face.map((v, k) => v * (1 - or * [0.1, 0.24, 0.42][k] * (clair ? 0.75 : 1)) * (1 - s.nuit * (clair ? 0.74 : 0.6)));
        st.setProperty("--fx-face", rvb(f));
        st.setProperty("--fx-dessus", rvb(meler(f, chaud, (clair ? 0.5 : 0.42) * (1 - s.nuit) * (0.55 + 0.45 * or)), 1 - palier(0.3, 0.9, s.nuit)));
        st.setProperty("--fx-arete", rvb(chaud, (1 - s.nuit) * (0.28 + 0.62 * or)));
        st.setProperty("--fx-braise", rvb([1, 0.47, 0.18], s.nuit * 0.85));
        st.setProperty("--fx-lueur", rvb([1, 0.4, 0.12], s.nuit * (clair ? 0.7 : 0.5)));
        st.setProperty("--fx-encre", rvb(meler(clair ? [0.2, 0.17, 0.11] : [0.92, 0.88, 0.81], [1, 0.56, 0.27], s.nuit)));
        const n = Math.round(jours[i]), t = n < 0 ? `\u2212${-n}` : String(n), ch = el.querySelector("[data-fx-chiffre]");
        if (ch && ch.textContent !== t) ch.textContent = t;
        el.setAttribute("aria-valuenow", String(n));
      });
      dessiner(calque, FRAGMENT, { ...u, uOmbre: r.ombre, uFond: couleur(getComputedStyle(racine).getPropertyValue("--bg") || "#131316"), uClair: clair ? 1 : 0 });
      ctx.compter(performance.now() - debut);
    };

    const arreter = () => { cancelAnimationFrame(image); image = 0; course = null; };
    const pas = (t) => {
      const a = borner((t - (course.t0 ??= t)) / course.ms), e = course.lineaire ? 0.45 * a + 0.55 * doux(a) : 1 - (1 - a) ** 3;
      course.vers.forEach((v, i) => { jours[i] = course.de[i] + (v - course.de[i]) * e; });
      peindre();
      if (a < 1) image = requestAnimationFrame(pas);
      else { image = 0; course = null; }
    };
    const aller = (vers, ms, lineaire = false) => {
      arreter();
      if (ctx.mouvementReduit()) { vers.forEach((v, i) => { jours[i] = v; }); peindre(); return; }
      course = { de: [...jours], vers, ms, lineaire };
      image = requestAnimationFrame(pas);
    };
    /** repousse (ou avance) une échéance : son soleil remonte */
    const deplacer = (i, dj) => {
      const but = course ? [...course.vers] : [...jours];
      but[i] = Math.round(but[i]) + dj;
      if (but[i] > 14) but[i] = depart[i]; // au-delà de deux semaines, retour à la date d'origine
      racine.dispatchEvent(new CustomEvent("fx-echeance", { detail: { index: i, jours: but[i] }, bubbles: true }));
      aller(but, r.duree);
    };

    const ecoute = new AbortController();
    const o = { signal: ecoute.signal };
    jalons.forEach((el, i) => {
      el.setAttribute("role", "spinbutton");
      el.addEventListener("click", () => deplacer(i, 7), o);
      el.addEventListener("keydown", (e) => {
        const d = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, Enter: 7, " ": 7 }[e.key];
        if (!d) return;
        e.preventDefault();
        deplacer(i, d);
      }, o);
    });

    /** une semaine passe : les soleils descendent, les ombres balayent le sol jusqu'à aujourd'hui */
    const scenario = () => {
      arreter();
      if (!ctx.mouvementReduit()) { depart.forEach((d, i) => { jours[i] = d + 8; }); peindre(); }
      aller([...depart], 2300, true);
    };
    racine.addEventListener("fx-cadran-scenario", scenario, o);

    const refaire = () => { if (mesurer()) peindre(); };
    const taille = new ResizeObserver(refaire);
    taille.observe(racine);
    const theme = new MutationObserver(peindre);
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

    return {
      regler(n) { r = { ...r, ...n }; peindre(); },
      rejouer: scenario,
      detruire() {
        arreter();
        ecoute.abort();
        taille.disconnect();
        theme.disconnect();
        calque.remove();
        jalons.forEach((el, i) => {
          for (const k of ["face", "dessus", "arete", "braise", "lueur", "encre"]) el.style.removeProperty(`--fx-${k}`);
          el.removeAttribute("role");
          el.removeAttribute("aria-valuenow");
          const ch = el.querySelector("[data-fx-chiffre]");
          if (ch) ch.textContent = textes[i];
        });
        racine.classList.remove("fx-cadran");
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
