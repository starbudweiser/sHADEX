/**
 * loupe-du-temps : sous la loupe, le même écran tel qu'il était hier, aligné au pixel.
 * Deux calques superposés ; celui d'avant est découpé en disque (clip-path) et suit le curseur.
 * L'effet compare lui-même les valeurs : seules celles qui ont changé reçoivent un liseré ambré.
 */

const CSS = `
.fx-loupe{touch-action:pan-y}
.fx-loupe [data-fx-scene]{position:relative;cursor:none}
.fx-loupe [data-fx-scene]:focus-visible{outline:2px solid var(--action);outline-offset:3px}
.fx-loupe [data-fx-avant]{position:absolute;inset:0;clip-path:circle(calc(var(--fx-loupe-r,80px) * var(--fx-loupe-o,1)) at var(--fx-loupe-x,50%) var(--fx-loupe-y,50%));pointer-events:none}
.fx-loupe [data-fx-avant] .fx-loupe-change{position:relative}
.fx-loupe [data-fx-avant] .fx-loupe-change::after{content:"";position:absolute;inset:-.14em -.26em;border:max(1.5px,.055em) solid var(--fx-loupe-change,#eaa23f);border-radius:.38em}
.fx-loupe .fx-loupe-anneau{position:absolute;left:0;top:0;box-sizing:border-box;width:calc(var(--fx-loupe-r,80px) * 2);height:calc(var(--fx-loupe-r,80px) * 2);margin:calc(var(--fx-loupe-r,80px) * -1);border-radius:50%;transform:translate(var(--fx-loupe-x,0),var(--fx-loupe-y,0)) scale(var(--fx-loupe-o,1));pointer-events:none;
box-shadow:0 0 0 1.5px #b08f63,0 0 0 2.5px rgb(0 0 0/.5),0 10px 26px -4px rgb(0 0 0/.65),0 2px 6px rgb(0 0 0/.4),inset 0 7px 18px -5px rgb(0 0 0/.6),inset 0 -6px 16px -8px rgb(255 206 140/.34)}
[data-theme="light"] .fx-loupe{--fx-loupe-change:#b4570c}
[data-theme="light"] .fx-loupe .fx-loupe-anneau{box-shadow:0 0 0 1.5px #f1e4c8,0 0 0 2.5px rgb(40 28 12/.55),0 10px 24px -4px rgb(0 0 0/.5),0 2px 6px rgb(0 0 0/.28),inset 0 5px 14px -4px rgb(60 36 8/.5),inset 0 -4px 10px -5px rgb(255 246 222/.55)}
`;
const borner = (a, m = 0, M = 1) => Math.max(m, Math.min(M, a));

/** le même tableau de bord, à deux dates */
const ecran = (valeurs, courbe) => `<div class="lt-ecran">
<div class="lt-ligne">${valeurs.map((v, i) => `<span class="lt-col"><i style="width:${[78, 52, 66][i]}%"></i><b data-fx-valeur>${v}</b></span>`).join("")}</div>
<svg class="lt-courbe" viewBox="0 0 200 60" preserveAspectRatio="none" aria-hidden="true"><path class="lt-aire" d="${courbe}V60H0Z"/><path class="lt-trait" d="${courbe}" vector-effect="non-scaling-stroke"/></svg></div>`;

export const effet = {
  id: "loupe-du-temps",
  version: 1,
  nom: "Loupe du temps",
  famille: "données",
  labo: true,
  resume: "Une loupe montre, au même endroit, ce que l'écran affichait avant.",
  role: "Comparer avec hier ou avec la version précédente sans changer de page ni chercher la valeur correspondante : elle est exactement dessous.",
  usages: ["Tableau de bord", "Historique d'un document", "Suivi de prix"],
  origine: "sHADEX",
  themes: ["sombre", "clair"],
  cibles: ["[data-fx-scene]", "[data-fx-avant]", "[data-fx-valeur]"],
  icone: '<circle cx="10.5" cy="10.5" r="7.5"/><path d="M16 16l5 5"/><path d="M10.5 6.5v4.2l-2.7 1.8"/>',
  parametres: [
    { cle: "rayon", nom: "Taille de la loupe", type: "plage", min: 0.24, max: 0.42, pas: 0.01, defaut: 0.32 },
    { cle: "inertie", nom: "Inertie", type: "plage", min: 0, max: 0.2, pas: 0.01, defaut: 0.06, unite: "s" },
    { cle: "liseres", nom: "Entourer ce qui a changé", type: "interrupteur", defaut: true },
  ],
  cout: { repos: "Aucun calcul.", actif: "Deux variables de position par image pendant que la loupe se déplace.", gpu: "Un calque découpé en disque. Faible." },
  mouvementReduit: "La loupe suit le curseur sans inertie ; « Rejouer » la remet à sa place.",
  swift: { piste: "SwiftUI : poser la vue de l'instant précédent en .overlay avec la même disposition, puis .mask { Circle().frame(width: 2 * r).position(p) }. .onContinuousHover donne la position, .animation(.interactiveSpring) l'inertie. Comparer les deux modèles pour savoir quelles valeurs entourer.", fichier: "swiftui.swift" },
  textes: {
    en: { nom: "Time lens", resume: "A lens shows, in the very same place, what the screen displayed before.", role: "Compare with yesterday or the previous version without changing page or hunting for the matching value: it sits right underneath.", usages: ["Dashboard", "Document history", "Price tracking"], cout: { repos: "No work.", actif: "Two position variables per frame while the lens moves.", gpu: "One layer clipped to a disc. Low." }, mouvementReduit: "The lens follows the cursor with no inertia; Replay puts it back in place.", parametres: { rayon: "Lens size", inertie: "Inertia", liseres: "Outline what changed" } },
    es: { nom: "Lupa del tiempo", resume: "Una lupa muestra, en el mismo sitio, lo que la pantalla mostraba antes.", role: "Comparar con ayer o con la versión anterior sin cambiar de página ni buscar el valor correspondiente: está justo debajo.", usages: ["Panel de control", "Historial de un documento", "Seguimiento de precios"], cout: { repos: "Sin cálculo.", actif: "Dos variables de posición por fotograma mientras la lupa se mueve.", gpu: "Una capa recortada en disco. Bajo." }, mouvementReduit: "La lupa sigue el cursor sin inercia; Repetir la devuelve a su sitio.", parametres: { rayon: "Tamaño de la lupa", inertie: "Inercia", liseres: "Rodear lo que ha cambiado" } },
    it: { nom: "Lente del tempo", resume: "Una lente mostra, nello stesso punto, ciò che lo schermo indicava prima.", role: "Confrontare con ieri o con la versione precedente senza cambiare pagina né cercare il valore corrispondente: è esattamente lì sotto.", usages: ["Pannello di controllo", "Cronologia di un documento", "Andamento dei prezzi"], cout: { repos: "Nessun calcolo.", actif: "Due variabili di posizione per fotogramma mentre la lente si sposta.", gpu: "Un livello ritagliato a disco. Basso." }, mouvementReduit: "La lente segue il cursore senza inerzia; Ripeti la rimette al suo posto.", parametres: { rayon: "Dimensione della lente", inertie: "Inerzia", liseres: "Cerchiare ciò che è cambiato" } },
  },
  vue: {
    html: `<div class="lt-carte" data-fx-scene tabindex="0" role="group" aria-label="Loupe du temps"><div data-fx-maintenant>${ecran(["1 284", "37", "92 %"], "M0 51C10 50 16 44 26 45S44 51 54 47 72 33 84 34 102 40 114 34 132 19 144 20 162 23 172 13 190 4 200 5")}</div>
<div class="lt-hier" data-fx-avant aria-hidden="true">${ecran(["1 130", "37", "78 %"], "M0 43C10 44 16 51 26 49S44 34 54 35 72 44 84 43 102 28 114 27 132 34 144 33 162 21 172 23 190 30 200 28")}</div></div>`,
    css: `.vg-loupe-du-temps:not(.grande) .lt-carte{pointer-events:none}
.vg-loupe-du-temps{--lt-papier:#3b2918;--lt-encre:#f1dfbd;--lt-etiquette:#5a4026}
[data-theme="light"] .vg-loupe-du-temps{--lt-papier:#dabf8e;--lt-encre:#46300f;--lt-etiquette:#f1e4c8}
.vg-loupe-du-temps .lt-carte{width:226px;height:154px;border-radius:16px;background:var(--surface);box-shadow:0 0 0 1px var(--border)}
.vg-loupe-du-temps .lt-ecran{position:absolute;inset:0;box-sizing:border-box;padding:18px 17px 16px;display:flex;flex-direction:column;justify-content:space-between;color:var(--text-strong)}
.vg-loupe-du-temps .lt-hier{border-radius:inherit}
.vg-loupe-du-temps .lt-hier .lt-ecran{background:var(--lt-papier);color:var(--lt-encre);box-shadow:0 0 0 400px var(--lt-papier)}
.vg-loupe-du-temps .lt-ligne{display:grid;grid-template-columns:1.25fr .8fr 1fr;gap:10px}
.vg-loupe-du-temps .lt-col{display:flex;flex-direction:column;align-items:flex-start;gap:8px}
.vg-loupe-du-temps .lt-col i{height:5px;max-width:42px;border-radius:3px;background:currentColor;opacity:.3}
.vg-loupe-du-temps .lt-col b{font-size:20px;line-height:1;font-weight:650;letter-spacing:-.01em;font-variant-numeric:tabular-nums;white-space:nowrap}
.vg-loupe-du-temps .lt-courbe{display:block;width:100%;height:78px;overflow:visible}
.vg-loupe-du-temps .lt-trait{fill:none;stroke:currentColor;stroke-width:2;stroke-linejoin:round;stroke-linecap:round}
.vg-loupe-du-temps .lt-aire{fill:currentColor;opacity:.09}
.vg-loupe-du-temps .fx-loupe-date{position:absolute;left:50%;bottom:0;transform:translate(-50%,50%);padding:.22em .75em;border-radius:99px;background:var(--lt-etiquette);color:var(--lt-encre);font-size:10.5px;font-weight:650;line-height:1.35;white-space:nowrap;box-shadow:0 0 0 1px #b08f63,0 2px 6px rgb(0 0 0/.45)}
[data-theme="light"] .vg-loupe-du-temps .fx-loupe-date{box-shadow:0 0 0 1px rgb(40 28 12/.4),0 2px 5px rgb(0 0 0/.25)}
.vg-loupe-du-temps.grande .lt-carte{width:488px;height:332px;border-radius:26px}
.vg-loupe-du-temps.grande .lt-ecran{padding:38px 36px 34px}
.vg-loupe-du-temps.grande .lt-col{gap:15px}.vg-loupe-du-temps.grande .lt-col i{height:9px;max-width:86px;border-radius:5px}
.vg-loupe-du-temps.grande .lt-col b{font-size:42px}
.vg-loupe-du-temps.grande .lt-courbe{height:172px}.vg-loupe-du-temps.grande .lt-trait{stroke-width:3.4}
.vg-loupe-du-temps.grande .fx-loupe-date{font-size:15px}`,
    mots: { fr: { hier: "Hier" }, en: { hier: "Yesterday" }, es: { hier: "Ayer" }, it: { hier: "Ieri" } },
    force: { rayon: 0.32 },
  },

  monter(racine, reglages, ctx) {
    const liberer = injecter("fx-loupe-css", CSS);
    racine.classList.add("fx-loupe");
    let r = { ...reglages };
    const scene = racine.querySelector("[data-fx-scene]");
    const avant = racine.querySelector("[data-fx-avant]");
    const anneau = document.createElement("div");
    anneau.className = "fx-loupe-anneau";
    anneau.setAttribute("aria-hidden", "true");
    const mots = effet.vue.mots[document.documentElement.lang] ?? effet.vue.mots.fr;
    anneau.innerHTML = `<span class="fx-loupe-date">${mots.hier}</span>`;
    scene.appendChild(anneau);

    // ce qui a changé entre les deux instants
    const ici = racine.querySelectorAll("[data-fx-maintenant] [data-fx-valeur]");
    const jadis = Array.from(avant.querySelectorAll("[data-fx-valeur]"));
    const comparer = () => jadis.forEach((e, i) => e.classList.toggle("fx-loupe-change", r.liseres && e.textContent !== ici[i]?.textContent));

    const REPOS = [0.77, 0.445]; // sur une valeur qui a changé et la courbe dessous
    let l = 0, h = 0, x = 0, y = 0, cx = 0, cy = 0, posee = REPOS;
    let image = 0, dernier = 0, trajet = null;

    const dessiner = () => {
      scene.style.setProperty("--fx-loupe-x", `${x.toFixed(2)}px`);
      scene.style.setProperty("--fx-loupe-y", `${y.toFixed(2)}px`);
    };
    const mesurer = () => {
      l = scene.clientWidth;
      h = scene.clientHeight;
      scene.style.setProperty("--fx-loupe-r", `${(h * r.rayon).toFixed(1)}px`);
      if (image) return;
      [x, y] = [cx, cy] = [posee[0] * l, posee[1] * h];
      dessiner();
    };
    // la scène : premier chiffre, le long de la courbe, puis la valeur qui a le plus changé
    const ETAPES = [[0.215, 0.33], [0.37, 0.6], [0.6, 0.62], REPOS, REPOS];
    const pas = (t) => {
      const debut = performance.now();
      const dt = dernier ? Math.min(0.05, (t - dernier) / 1000) : 1 / 60;
      dernier = t;
      let fini = true;
      if (trajet) {
        const p = borner((t - (trajet.t0 ??= t)) / 2450), e = p * p * (3 - 2 * p);
        // courbe de Catmull-Rom entre les étapes : un seul geste, sans angle
        const u = e * (trajet.par.length - 3), i = Math.min(trajet.par.length - 4, Math.floor(u)), f = u - i;
        const q = trajet.par.slice(i, i + 4);
        const lisse = (a) => 0.5 * (2 * q[1][a] + (q[2][a] - q[0][a]) * f + (2 * q[0][a] - 5 * q[1][a] + 4 * q[2][a] - q[3][a]) * f * f + (3 * q[1][a] - q[0][a] - 3 * q[2][a] + q[3][a]) * f ** 3);
        [cx, cy] = [lisse(0) * l, lisse(1) * h];
        posee = [cx / l, cy / h];
        if (p < 1) fini = false;
        else trajet = null;
      }
      const k = r.inertie > 0 ? 1 - Math.exp(-dt / r.inertie) : 1;
      x += (cx - x) * k;
      y += (cy - y) * k;
      if (Math.hypot(cx - x, cy - y) < 0.15) [x, y] = [cx, cy];
      else fini = false;
      dessiner();
      ctx.compter(performance.now() - debut);
      image = fini ? 0 : requestAnimationFrame(pas);
    };
    const aller = (px, py) => {
      const m = h * r.rayon * 0.8;
      cx = borner(px, m, l - m);
      cy = borner(py, m, h - m);
      posee = [cx / l, cy / h];
      if (ctx.mouvementReduit()) { [x, y] = [cx, cy]; return dessiner(); }
      if (!image) { dernier = 0; image = requestAnimationFrame(pas); }
    };

    const ecoute = new AbortController();
    const o = { signal: ecoute.signal };
    scene.addEventListener("pointermove", (e) => {
      const b = scene.getBoundingClientRect();
      trajet = null;
      aller(((e.clientX - b.left) / b.width) * l, ((e.clientY - b.top) / b.height) * h);
    }, o);
    scene.addEventListener("keydown", (e) => {
      const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
      if (!d) return;
      e.preventDefault();
      trajet = null;
      aller(cx + d[0] * l * 0.08, cy + d[1] * h * 0.1);
    }, o);
    const taille = new ResizeObserver(mesurer);
    taille.observe(scene);
    comparer();
    mesurer();

    return {
      regler(p) { r = { ...r, ...p }; comparer(); mesurer(); },
      rejouer() {
        if (ctx.mouvementReduit()) { trajet = null; return aller(REPOS[0] * l, REPOS[1] * h); }
        const de = [x / l, y / h];
        trajet = { par: [de, de, ...ETAPES] };
        if (!image) { dernier = 0; image = requestAnimationFrame(pas); }
      },
      detruire() {
        ecoute.abort();
        taille.disconnect();
        cancelAnimationFrame(image);
        anneau.remove();
        jadis.forEach((e) => e.classList.remove("fx-loupe-change"));
        for (const k of ["x", "y", "r"]) scene.style.removeProperty(`--fx-loupe-${k}`);
        racine.classList.remove("fx-loupe");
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
