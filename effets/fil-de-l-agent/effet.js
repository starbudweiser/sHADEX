/**
 * fil-de-l-agent : un fil lumineux suit ce que l'agent lit et modifie. Lecture : le fil traverse le
 * bloc, dont le contour se pointille un instant. Modification : il longe le bas du bloc et y laisse une
 * couture, pendant que le nouveau contenu apparaît derrière lui. À la fin il se résorbe, les coutures
 * restent : cliquer un bloc cousu le découd et rend l'ancien contenu, cliquer un autre y envoie le fil.
 * Étapes : data-fx-etape (rang) sur chaque bloc ; un bloc avec [data-fx-apres] est modifié, sinon lu.
 */

const CSS = `
.fx-agent{--fx-agent-ton:var(--fx-agent-couleur);--fx-agent-coeur:color-mix(in srgb,var(--fx-agent-couleur) 40%,#fff6dc)}
[data-theme="light"] .fx-agent{--fx-agent-ton:color-mix(in srgb,var(--fx-agent-couleur) 60%,#b04a00);--fx-agent-coeur:color-mix(in srgb,var(--fx-agent-couleur) 74%,#a33c00)}
.fx-agent [data-fx-scene]{position:relative}
.fx-agent [data-fx-bloc]{position:relative;cursor:pointer;outline:none}
.fx-agent [data-fx-bloc]:focus-visible{outline:2px solid var(--text-strong);outline-offset:2px}
.fx-agent [data-fx-apres]{position:absolute;inset:0;border-radius:inherit}
.fx-agent [data-fx-fil]{position:absolute;inset:0;width:100%;height:100%;overflow:visible;pointer-events:none;fill:none;stroke-linecap:round;stroke-linejoin:round}
.fx-agent [data-n="lecture"] rect{stroke:var(--fx-agent-ton);stroke-width:1.5;opacity:0}
.fx-agent [data-n="coutures"] path{stroke:var(--fx-agent-ton)}
.fx-agent [data-n="coutures"] path:first-child{stroke:#000;opacity:.3}
[data-theme="light"] .fx-agent [data-n="coutures"] path{stroke:color-mix(in srgb,var(--fx-agent-ton) 74%,#7a2c00)}
[data-theme="light"] .fx-agent [data-n="coutures"] path:first-child{stroke:#6b3a00;opacity:.18}
.fx-agent [data-n="trainee"] path{stroke:var(--fx-agent-ton)}
.fx-agent [data-n="trainee"] path.coeur{stroke:var(--fx-agent-coeur)}
.fx-agent [data-n="tete"] circle{fill:var(--fx-agent-ton)}
.fx-agent [data-n="tete"] circle:last-child{fill:var(--fx-agent-coeur)}
`;

const borner = (a, b = 0, c = 1) => Math.max(b, Math.min(c, a));
const doux = (u) => u * u * (3 - 2 * u);
const COUCHES = 12;

export const effet = {
  id: "fil-de-l-agent",
  version: 1,
  nom: "Fil de l'agent",
  famille: "lumière",
  labo: true,
  resume: "Un fil lumineux montre ce que l'IA lit et modifie, et laisse une couture là où elle a changé quelque chose.",
  role: "Suivre le travail d'un agent sans lire un journal : où il est, ce qu'il a consulté, ce qu'il a touché. Chaque couture se défait d'un clic.",
  usages: ["Document modifié par une IA", "Relecture automatique d'une fiche", "Historique d'une automatisation"],
  origine: "sHADEX",
  themes: ["sombre", "clair"],
  cibles: ["[data-fx-scene]", "[data-fx-bloc]", "[data-fx-apres]"],
  icone: "<path d=\"M3 6h9a4 4 0 0 1 0 8H9a3 3 0 0 0-3 3\"/><path d=\"M9 20h2.5M14 20h2.5M19 20h2\"/><circle cx=\"6\" cy=\"19.5\" r=\"1.6\"/>",
  parametres: [
    { cle: "duree", nom: "Durée du parcours", type: "plage", min: 1.2, max: 6, pas: 0.1, defaut: 2.4, unite: "s" },
    { cle: "trainee", nom: "Longueur du fil visible", type: "plage", min: 0.15, max: 1, pas: 0.05, defaut: 0.55 },
    { cle: "point", nom: "Longueur des points", type: "plage", min: 3, max: 14, pas: 1, defaut: 8, unite: "px" },
    { cle: "couleur", nom: "Couleur", type: "couleur", defaut: "#fbbf24" },
  ],
  cout: { repos: "Aucun calcul.", actif: "Une douzaine de tracés courts redessinés à chaque image pendant le parcours.", gpu: "Faible, sans flou ni canvas." },
  mouvementReduit: "Pas de fil : les blocs modifiés prennent leur nouveau contenu et leur couture d'un coup.",
  swift: { piste: "SwiftUI : positions des blocs par anchorPreference, Path composé d'addCurve entre elles, puis .trim(from:to:) animé par keyframeAnimator pour le fil ; coutures en StrokeStyle(dash: [8, 6]). Le contenu suivant se découvre avec un .mask suivant la même progression.", fichier: "swiftui.swift" },
  textes: {
    en: { nom: "The agent's thread", resume: "A thread of light shows what the AI reads and edits, and leaves a seam where it changed something.", role: "Follow an agent's work without reading a log: where it is, what it looked at, what it touched. Any seam comes undone with a click.", usages: ["Document edited by an AI", "Automatic review of a record", "History of an automation"], cout: { repos: "No work.", actif: "About a dozen short paths redrawn each frame along the way.", gpu: "Low, no blur and no canvas." }, mouvementReduit: "No thread: edited blocks take their new content and their seam at once.", parametres: { duree: "Journey time", trainee: "Visible thread length", point: "Stitch length", couleur: "Colour" } },
    es: { nom: "El hilo del agente", resume: "Un hilo de luz muestra lo que la IA lee y modifica, y deja una costura donde ha cambiado algo.", role: "Seguir el trabajo de un agente sin leer un registro: dónde está, qué ha consultado, qué ha tocado. Cada costura se deshace con un clic.", usages: ["Documento modificado por una IA", "Revisión automática de una ficha", "Historial de una automatización"], cout: { repos: "Sin cálculo.", actif: "Una docena de trazados cortos redibujados en cada fotograma durante el recorrido.", gpu: "Bajo, sin desenfoque ni canvas." }, mouvementReduit: "Sin hilo: los bloques modificados toman su nuevo contenido y su costura de una vez.", parametres: { duree: "Duración del recorrido", trainee: "Longitud visible del hilo", point: "Longitud de las puntadas", couleur: "Color" } },
    it: { nom: "Il filo dell'agente", resume: "Un filo di luce mostra ciò che l'IA legge e modifica, e lascia una cucitura dove ha cambiato qualcosa.", role: "Seguire il lavoro di un agente senza leggere un registro: dov'è, che cosa ha consultato, che cosa ha toccato. Ogni cucitura si scuce con un clic.", usages: ["Documento modificato da un'IA", "Revisione automatica di una scheda", "Cronologia di un'automazione"], cout: { repos: "Nessun calcolo.", actif: "Una dozzina di tracciati brevi ridisegnati a ogni fotogramma durante il percorso.", gpu: "Basso, senza sfocatura né canvas." }, mouvementReduit: "Nessun filo: i blocchi modificati prendono subito il nuovo contenuto e la cucitura.", parametres: { duree: "Durata del percorso", trainee: "Lunghezza visibile del filo", point: "Lunghezza dei punti", couleur: "Colore" } },
  },
  vue: {
    html: `<div class="fa-page" data-fx-scene>${[
      ["fa-titre", 1, `<u class="fort" style="width:44%"></u>`],
      ["fa-etat", 2, `<em></em><u style="width:46%"></u>`, `<em></em><u style="width:46%"></u>`],
      ["fa-image", 4, `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3 17l5.5-6 4 4 3-3L21 17"/><circle cx="15.5" cy="8" r="1.6"/></svg>`, `<img src="${new URL("../../labo/illustrations/objet.jpg", import.meta.url)}" alt="" draggable="false">`],
      ["fa-texte", 3, `<u style="width:88%"></u><u style="width:96%"></u><u style="width:62%"></u>`],
      ["fa-barres", 5, [34, 52, 28, 44, 38, 56, 30].map((h) => `<b style="height:${h}%"></b>`).join(""), [46, 58, 52, 74, 68, 92, 100].map((h) => `<b style="height:${h}%"></b>`).join("")],
      ["fa-pied", 6, `<u style="width:56%"></u>`],
    ].map(([k, n, a, b]) => `<div class="fa-bloc ${k}" data-fx-bloc data-fx-etape="${n}"><span class="fa-c">${a}</span>${b ? `<span class="fa-apres" data-fx-apres><span class="fa-c">${b}</span></span>` : ""}</div>`).join("")}</div>`,
    css: `.vg-fil-de-l-agent .fa-page{box-sizing:border-box;display:grid;grid-template-columns:62px 1fr 56px;grid-template-rows:27px 1fr 32px;gap:8px;width:220px;height:144px;padding:10px;border-radius:15px;background:var(--surface);box-shadow:0 0 0 1px var(--border)}
.vg-fil-de-l-agent .fa-bloc{border-radius:7px;background:var(--control);color:var(--text-muted)}
.vg-fil-de-l-agent .fa-titre,.vg-fil-de-l-agent .fa-barres{grid-column:span 2}.vg-fil-de-l-agent .fa-texte{grid-column:span 2}
.vg-fil-de-l-agent .fa-c{position:absolute;inset:0;display:flex;flex-direction:column;justify-content:center;gap:5px;padding:0 10px}
.vg-fil-de-l-agent u{height:4px;border-radius:2px;background:currentColor;opacity:.42}.vg-fil-de-l-agent u.fort{height:6px;border-radius:3px;background:var(--text);opacity:.75}
.vg-fil-de-l-agent .fa-apres{background:color-mix(in srgb,color-mix(in srgb,var(--fx-agent-couleur) 62%,#d8431f) 13%,var(--control))}
.vg-fil-de-l-agent .fa-etat .fa-c{flex-direction:row;align-items:center;justify-content:flex-start;padding-bottom:5px}.vg-fil-de-l-agent em{width:9px;height:9px;border-radius:50%;background:currentColor;opacity:.42}
.vg-fil-de-l-agent .fa-apres em{background:var(--fx-agent-ton);opacity:1}.vg-fil-de-l-agent .fa-apres u{background:var(--text);opacity:.7}
.vg-fil-de-l-agent .fa-image{overflow:hidden}.vg-fil-de-l-agent .fa-image .fa-c{align-items:center;padding:0}.vg-fil-de-l-agent .fa-image svg{width:26px;height:26px;opacity:.55}
.vg-fil-de-l-agent .fa-image img{filter:brightness(.92)}
.vg-fil-de-l-agent .fa-barres .fa-c{flex-direction:row;align-items:flex-end;justify-content:center;gap:8px;padding:5px 12px 9px}.vg-fil-de-l-agent b{width:7px;border-radius:2px;background:currentColor;opacity:.45}
.vg-fil-de-l-agent .fa-apres b{background:var(--fx-agent-ton);opacity:.9}
.vg-fil-de-l-agent.grande .fa-page{grid-template-columns:132px 1fr 118px;grid-template-rows:56px 1fr 68px;gap:16px;width:460px;height:304px;padding:22px;border-radius:28px}
.vg-fil-de-l-agent.grande .fa-bloc{border-radius:14px}.vg-fil-de-l-agent.grande .fa-c{gap:11px;padding:0 22px}
.vg-fil-de-l-agent.grande u{height:8px;border-radius:4px}.vg-fil-de-l-agent.grande u.fort{height:12px;border-radius:6px}
.vg-fil-de-l-agent.grande .fa-etat .fa-c{padding-bottom:8px}.vg-fil-de-l-agent.grande em{width:17px;height:17px}.vg-fil-de-l-agent.grande .fa-image .fa-c{padding:0}.vg-fil-de-l-agent.grande .fa-image svg{width:52px;height:52px}
.vg-fil-de-l-agent.grande .fa-barres .fa-c{gap:17px;padding:10px 24px 18px}.vg-fil-de-l-agent.grande b{width:14px;border-radius:4px}`,
    repos: (racine) => racine.dispatchEvent(new CustomEvent("fx-agent-repos")),
    jouer: (racine) => racine.dispatchEvent(new CustomEvent("fx-agent-scenario")),
    force: { point: 5 },
  },

  monter(racine, reglages, ctx) {
    const liberer = injecter("fx-agent-css", CSS);
    racine.classList.add("fx-agent");
    let r = { ...reglages };
    const scene = racine.querySelector("[data-fx-scene]");
    const NS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("data-fx-fil", "");
    svg.setAttribute("aria-hidden", "true");
    svg.innerHTML = `<g data-n="lecture"></g><g data-n="coutures"></g><g data-n="trainee">${`<path/>`.repeat(COUCHES)}<path class="coeur"/></g><g data-n="tete"><circle opacity=".16"/><circle opacity=".3"/><circle/></g>`;
    scene.append(svg);
    const groupe = (n) => svg.querySelector(`[data-n="${n}"]`);
    const couches = Array.from(groupe("trainee").children), tete = groupe("tete");
    const blocs = Array.from(scene.querySelectorAll("[data-fx-bloc]")).map((el, i) => {
      const contour = groupe("lecture").appendChild(document.createElementNS(NS, "rect"));
      const g = groupe("coutures").appendChild(document.createElementNS(NS, "g"));
      g.innerHTML = "<path/><path/>";
      // cousu : part de la couture faite ; sens : direction du fil ; lu : intensité du pointillé
      return { el, apres: el.querySelector("[data-fx-apres]"), rang: Number(el.getAttribute("data-fx-etape")) || i + 1, contour, couture: g.children, cousu: 0, sens: 1, lu: 0, defait: false };
    });
    const parcoursEntier = [...blocs].sort((a, b) => a.rang - b.rang);

    let route = null; // { pts, long, etapes, temps }
    let t = 0, image = 0, avant = 0, dernier = null, unite = 1, fige = false;

    const mesurer = () => {
      if (!scene.offsetWidth) return false;
      unite = scene.offsetWidth / 460;
      for (const b of blocs) {
        const e = b.el;
        Object.assign(b, { x: e.offsetLeft, y: e.offsetTop, l: e.offsetWidth, h: e.offsetHeight, r: parseFloat(getComputedStyle(e).borderTopLeftRadius) || 0 });
        b.marge = Math.max(3.5, 8 * unite);
        for (const [k, v] of [["x", b.x - 2.5], ["y", b.y - 2.5], ["width", b.l + 5], ["height", b.h + 5], ["rx", b.r + 2.5], ["stroke-dasharray", `${(1.2).toFixed(1)} ${Math.max(3.6, 6 * unite).toFixed(1)}`]]) b.contour.setAttribute(k, v);
      }
      return true;
    };

    /** compose le trajet : segments droits le long des blocs, raccordés par des courbes tangentes */
    const tracer = (suite, depart) => {
      const pts = [], etapes = [];
      let long = 0;
      const ajouter = (x, y) => { const p = pts.at(-1); if (p) { const d = Math.hypot(x - p[0], y - p[1]); if (d < 0.01) return; long += d; } pts.push([x, y, long]); };
      let p = depart; // { x, y, s } point et sens d'où vient le fil
      for (const b of suite) {
        const mod = !!b.apres && !b.cousu;
        const cx = b.x + b.l / 2, dx = p ? cx - p.x : 1;
        const s = p && Math.abs(dx) < b.l * 0.3 ? -p.s : Math.sign(dx) || 1;
        // une modification longe le bas du bloc, une lecture le traverse à mi-hauteur
        const y = mod ? b.y + b.h - b.marge : b.y + b.h / 2, bord = mod ? b.marge + b.r * 0.35 : b.l * 0.14;
        const x0 = s > 0 ? b.x + bord : b.x + b.l - bord, x1 = s > 0 ? b.x + b.l - bord : b.x + bord;
        if (p) {
          const d = Math.hypot(x0 - p.x, y - p.y), demi = s !== p.s;
          const k = demi ? Math.min(Math.abs(y - p.y) * 0.46, 78 * unite) : d * 0.45;
          for (let i = 1; i <= 26; i++) {
            const u = i / 26, v = 1 - u, a = v * v * v, c = 3 * v * v * u, e = 3 * v * u * u, f = u * u * u;
            ajouter(a * p.x + c * (p.x + p.s * k) + e * (x0 - s * k) + f * x0, a * p.y + c * p.y + e * y + f * y);
          }
        } else ajouter(x0, y);
        const de = long;
        for (let i = 1; i <= 10; i++) ajouter(x0 + ((x1 - x0) * i) / 10, y);
        etapes.push({ b, mod, de, a: long, s });
        p = { x: x1, y, s };
      }
      // le fil ralentit sur les blocs : table temps -> distance
      const n = 240, temps = [0];
      const allure = (d) => { let w = 1; for (const e of etapes) { const m = 26 * unite, k = Math.min(borner((d - e.de + m) / (2 * m)), borner((e.a + m - d) / (2 * m))); w = Math.min(w, 1 - (e.mod ? 0.62 : 0.5) * doux(k)); } return w; };
      for (let i = 1; i <= n; i++) temps.push(temps[i - 1] + 1 / allure(((i - 0.5) / n) * long));
      const total = temps[n];
      return { pts, long, etapes, fin: p, temps: temps.map((v) => v / total) };
    };
    const distance = (u) => {
      const T = route.temps, n = T.length - 1;
      let a = 0, b = n;
      while (b - a > 1) { const m = (a + b) >> 1; if (T[m] <= u) a = m; else b = m; }
      return ((a + (u - T[a]) / (T[b] - T[a] || 1)) / n) * route.long;
    };
    const point = (d) => {
      const P = route.pts;
      let a = 0, b = P.length - 1;
      while (b - a > 1) { const m = (a + b) >> 1; if (P[m][2] <= d) a = m; else b = m; }
      const k = borner((d - P[a][2]) / (P[b][2] - P[a][2] || 1));
      return [P[a][0] + (P[b][0] - P[a][0]) * k, P[a][1] + (P[b][1] - P[a][1]) * k];
    };
    const f = (x) => x.toFixed(2);
    const troncon = (a, b) => {
      if (b - a < 0.05) return "";
      let d = `M${point(a).map(f).join(" ")}`;
      for (const p of route.pts) if (p[2] > a && p[2] < b) d += `L${f(p[0])} ${f(p[1])}`;
      return `${d}L${point(b).map(f).join(" ")}`;
    };

    const peindreBlocs = () => {
      for (const b of blocs) {
        b.contour.style.opacity = (0.85 * b.lu).toFixed(3);
        if (!b.apres) continue;
        const c = b.cousu, y = b.y + b.h - b.marge, bord = b.marge + b.r * 0.35;
        const x0 = b.sens > 0 ? b.x + bord : b.x + b.l - bord, x1 = x0 + b.sens * (b.l - 2 * bord) * c;
        // les points gardent leur pas : la longueur totale tombe juste sur un nombre entier de points
        const plein = b.l - 2 * bord, pas = r.point * 1.7, n = Math.max(2, Math.round((plein + pas - r.point) / pas)), ajuste = (plein - r.point) / (n - 1);
        for (const [i, p] of [...b.couture].entries()) {
          p.setAttribute("d", c > 0.01 ? `M${f(x0)} ${f(y + (i ? 0 : 1))}L${f(x1)} ${f(y + (i ? 0 : 1))}` : "");
          p.setAttribute("stroke-width", Math.max(1.6, 2.6 * unite).toFixed(2));
          p.setAttribute("stroke-dasharray", `${f(r.point)} ${f(ajuste - r.point)}`);
        }
        b.apres.style.visibility = c > 0 ? "" : "hidden";
        // le nouveau contenu apparaît derrière le fil, avec un bord fondu
        const q = -12 + 124 * c;
        b.apres.style.maskImage = c >= 1 || c <= 0 ? "" : `linear-gradient(to ${b.sens > 0 ? "right" : "left"},#000 ${f(q - 10)}%,transparent ${f(q + 10)}%)`;
      }
    };
    const peindreFil = (a, b, force) => {
      const visible = b - a > 0.5 && force > 0.01;
      couches.forEach((c, i) => {
        if (!visible) return c.setAttribute("d", "");
        const coeur = i === COUCHES, k = coeur ? 0.16 : 1 - i / COUCHES;
        c.setAttribute("d", troncon(b - (b - a) * k, b));
        c.setAttribute("stroke-width", f(Math.max(1.3, (coeur ? 1.8 : 2.4) * unite)));
        c.style.opacity = f(force * (coeur ? 0.9 : 0.2));
      });
      tete.style.opacity = visible ? f(force) : "0";
      if (visible) {
        const [x, y] = point(b);
        [...tete.children].forEach((c, i) => { c.setAttribute("cx", f(x)); c.setAttribute("cy", f(y)); c.setAttribute("r", f([15, 8.5, 4.2][i] * Math.max(0.55, unite))); });
      }
    };

    /** état complet de la scène quand le fil est à l'instant u (0 à 1) ; au-delà de 1, il se résorbe */
    const placer = (u, dt) => {
      const d = distance(Math.min(1, u)), L = r.trainee * scene.offsetWidth * 1.3;
      for (const e of route.etapes) {
        const c = borner((d - e.de) / (e.a - e.de || 1));
        if (e.mod) { e.b.cousu = Math.max(e.b.cousu, c); e.b.sens = e.s; }
        const dedans = d > e.de - 14 * unite && d < e.a + 10 * unite && u < 1.02 && !e.mod;
        const vise = dedans ? 1 : 0;
        e.b.lu = dt === null ? vise : e.b.lu + (vise - e.b.lu) * (1 - Math.exp(-dt / (vise ? 0.07 : 0.22)));
        if (!vise && e.b.lu < 0.01) e.b.lu = 0;
      }
      const reste = doux(borner((u - 1) / 0.2)), q = Math.max(0, d - L * borner(d / L));
      peindreFil(q + (d - q) * reste, d, 1 - borner((u - 1.1) / 0.1));
      peindreBlocs();
    };

    const arreter = () => { cancelAnimationFrame(image); image = 0; };
    const animer = () => { if (!image) { avant = 0; image = requestAnimationFrame(avancer); } };
    function avancer(h) {
      const debut = performance.now();
      const dt = avant ? Math.min(0.034, (h - avant) / 1000) : 1 / 60;
      avant = h;
      let vivant = false;
      for (const b of blocs) if (b.defait) {
        b.cousu = Math.max(0, b.cousu - dt / 0.35);
        if (b.cousu) vivant = true; else b.defait = false;
      }
      if (route) {
        t += dt / route.duree;
        placer(t, dt);
        if (t < 1.22 || route.etapes.some((e) => e.b.lu)) vivant = true;
        else { dernier = route.fin; route = null; scene.dispatchEvent(new CustomEvent("fx-agent-fini", { bubbles: true })); }
      } else peindreBlocs();
      ctx.compter(performance.now() - debut);
      image = vivant ? requestAnimationFrame(avancer) : 0;
    }

    const finirRoute = () => {
      // un parcours interrompu est mené à son terme sans animation
      if (route) { for (const e of route.etapes) { if (e.mod) { e.b.cousu = 1; e.b.sens = e.s; } e.b.lu = 0; } dernier = route.fin; route = null; }
      peindreFil(0, 0, 0);
    };
    const envoyer = (suite, depart) => {
      if (!mesurer()) return;
      route = tracer(suite, depart);
      route.duree = Math.max(0.6, (r.duree * route.long) / (scene.offsetWidth * 4));
      if (suite.length === blocs.length) route.duree = r.duree;
      t = 0;
      if (ctx.mouvementReduit()) { finirRoute(); peindreBlocs(); return; }
      animer();
    };
    const vider = () => {
      arreter();
      route = dernier = null;
      fige = false;
      for (const b of blocs) Object.assign(b, { cousu: 0, lu: 0, defait: false, sens: 1 });
      peindreFil(0, 0, 0);
    };
    const scenario = () => { vider(); if (!mesurer()) return; peindreBlocs(); envoyer(parcoursEntier, null); };
    // repos : trois coutures faites, le fil lit le dernier bloc
    const auRepos = () => {
      vider();
      if (!mesurer()) return;
      route = tracer(parcoursEntier, null);
      if (ctx.mouvementReduit()) { finirRoute(); return peindreBlocs(); }
      fige = true;
      const e = route.etapes.at(-1), but = e.de + (e.a - e.de) * 0.35;
      let u = 0;
      while (u < 1 && distance(u) < but) u += 0.002;
      placer(u, null);
    };
    const toucher = (b) => {
      fige = false;
      finirRoute();
      if (b.apres && b.cousu >= 1) { b.defait = true; animer(); if (ctx.mouvementReduit()) { arreter(); b.cousu = 0; b.defait = false; peindreBlocs(); } }
      else if (!b.defait) {
        // le fil repart du dernier bloc visité, déjà tourné vers le nouveau
        const de = dernier ?? { x: -8 * unite, y: b.y - 10 * unite };
        envoyer([b], { ...de, s: Math.sign(b.x + b.l / 2 - de.x) || 1 });
      }
    };

    const ecoute = new AbortController();
    const o = { signal: ecoute.signal };
    racine.addEventListener("fx-agent-repos", auRepos, o);
    racine.addEventListener("fx-agent-scenario", scenario, o);
    blocs.forEach((b) => {
      b.el.tabIndex = 0;
      b.el.setAttribute("role", "button");
      b.el.setAttribute("aria-label", String(b.rang));
      b.el.addEventListener("click", () => toucher(b), o);
      b.el.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); if (!e.repeat) toucher(b); } }, o);
    });
    const appliquer = () => racine.style.setProperty("--fx-agent-couleur", r.couleur);
    appliquer();
    if (mesurer()) peindreBlocs();

    return {
      regler(p) { r = { ...r, ...p }; appliquer(); if (fige) auRepos(); else if (!image && mesurer()) peindreBlocs(); },
      rejouer: scenario,
      detruire() {
        ecoute.abort();
        arreter();
        svg.remove();
        for (const b of blocs) {
          for (const a of ["role", "tabindex", "aria-label"]) b.el.removeAttribute(a);
          for (const k of ["visibility", "mask-image"]) b.apres?.style.removeProperty(k);
        }
        racine.classList.remove("fx-agent");
        racine.style.removeProperty("--fx-agent-couleur");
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
