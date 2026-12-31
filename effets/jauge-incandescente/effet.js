/**
 * jauge-incandescente : un quota qui approche de sa limite chauffe comme un barreau de métal.
 * Le bout du barreau porte la chaleur : il rougit vite, refroidit lentement, et la chaleur remonte vers la base.
 * Sa lumière atteint vraiment la carte, la rainure et les textes voisins : chaque élément « éclairable »
 * reçoit le même dégradé radial, centré sur le bout, exprimé dans son propre repère.
 */

const CSS = `
.fx-jauge [data-fx-jauge]{position:relative;touch-action:none;cursor:ew-resize}
.fx-jauge [data-fx-jauge]:focus-visible{outline:2px solid var(--action);outline-offset:4px}
.fx-jauge .fx-jauge-barreau{position:absolute;left:0;top:0;bottom:0;border-radius:inherit;pointer-events:none}
.fx-jauge [data-fx-eclaire]{--fx-jauge-ici:calc(var(--fx-jauge-x) - var(--fx-jauge-ex,0px)) calc(var(--fx-jauge-y) - var(--fx-jauge-ey,0px));
--fx-jauge-lueur:radial-gradient(circle var(--fx-jauge-r) at var(--fx-jauge-ici),rgb(var(--fx-jauge-c)/calc(var(--fx-jauge-a)*var(--fx-jauge-g,1))),rgb(var(--fx-jauge-c)/calc(var(--fx-jauge-a)*var(--fx-jauge-g,1)*.52)) 16%,rgb(var(--fx-jauge-c)/calc(var(--fx-jauge-a)*var(--fx-jauge-g,1)*.24)) 34%,rgb(var(--fx-jauge-c)/calc(var(--fx-jauge-a)*var(--fx-jauge-g,1)*.08)) 60%,transparent)}
`;
const borner = (a, m = 0, M = 1) => Math.max(m, Math.min(M, a));
const doux = (t) => t * t * (3 - 2 * t);
const entre = (a, b, t) => a + (b - a) * t;

/* couleurs d'un métal selon sa température (0 : froid, 1 : jaune pâle) */
const CHAUFFE = [[0, 74, 20, 12], [0.22, 92, 20, 10], [0.42, 150, 32, 12], [0.6, 212, 66, 18], [0.78, 246, 128, 34], [0.92, 255, 184, 78], [1, 255, 224, 158]];
const teinte = (t) => {
  const i = Math.max(1, CHAUFFE.findIndex((c) => c[0] >= t));
  const [a, b] = [CHAUFFE[i - 1], CHAUFFE[i]];
  const f = (t - a[0]) / (b[0] - a[0]);
  return [1, 2, 3].map((k) => entre(a[k], b[k], f));
};

export const effet = {
  id: "jauge-incandescente",
  version: 1,
  nom: "Jauge incandescente",
  famille: "lumière",
  resume: "Un quota proche de sa limite chauffe comme un métal et éclaire ce qui l'entoure.",
  role: "Faire sentir l'approche d'une limite avant de l'atteindre, sans alerte ni clignotement : la chaleur monte avec la valeur.",
  usages: ["Espace disque", "Budget consommé", "Quota de requêtes"],
  origine: "sHADEX",
  themes: ["sombre", "clair"],
  cibles: ["[data-fx-jauge]", "[data-fx-eclaire]", "[data-fx-pourcent]"],
  icone: '<path d="M3.5 12h9" stroke-width="5"/><path d="M18 12h3.5M16.8 7.8l2.4-2.4M16.8 16.2l2.4 2.4M12.5 6V3M12.5 18v3"/>',
  parametres: [
    { cle: "seuil", nom: "Chauffe à partir de", type: "plage", min: 0.3, max: 0.85, pas: 0.05, defaut: 0.55 },
    { cle: "refroidissement", nom: "Temps pour refroidir", type: "plage", min: 0.3, max: 3, pas: 0.1, defaut: 1.3, unite: "s" },
    { cle: "lueur", nom: "Lumière portée", type: "plage", min: 0, max: 1.5, pas: 0.05, defaut: 1 },
  ],
  cout: { repos: "Aucun calcul.", actif: "Un dégradé et quelques variables par image, tant que la valeur ou la température change.", gpu: "Faible : dégradés CSS, sans flou." },
  mouvementReduit: "La valeur et sa température s'affichent directement, sans chauffe progressive.",
  swift: { piste: "SwiftUI : Capsule remplie d'un LinearGradient dont les Gradient.Stop suivent la température, dans une TimelineView(.animation(paused: stable)). La lumière portée : un RadialGradient commun en .overlay(.blendMode(.plusLighter)), centré sur le bout par coordinateSpace nommé ; .foregroundStyle du texte avec le même dégradé.", fichier: "swiftui.swift" },
  textes: {
    en: { nom: "Glowing gauge", resume: "A quota close to its limit heats up like metal and lights what surrounds it.", role: "Let people feel a limit coming before they hit it, with no alert and no blinking: the heat rises with the value.", usages: ["Disk space", "Budget spent", "Request quota"], cout: { repos: "No work.", actif: "One gradient and a few variables per frame, while the value or temperature changes.", gpu: "Low: CSS gradients, no blur." }, mouvementReduit: "The value and its temperature appear straight away, with no gradual heating.", parametres: { seuil: "Starts heating at", refroidissement: "Time to cool down", lueur: "Cast light" } },
    es: { nom: "Indicador incandescente", resume: "Una cuota cerca de su límite se calienta como un metal e ilumina lo que la rodea.", role: "Hacer sentir que un límite se acerca antes de alcanzarlo, sin alertas ni parpadeos: el calor sube con el valor.", usages: ["Espacio en disco", "Presupuesto consumido", "Cuota de peticiones"], cout: { repos: "Sin cálculo.", actif: "Un degradado y unas pocas variables por fotograma mientras cambia el valor o la temperatura.", gpu: "Bajo: degradados CSS, sin desenfoque." }, mouvementReduit: "El valor y su temperatura aparecen directamente, sin calentamiento progresivo.", parametres: { seuil: "Se calienta a partir de", refroidissement: "Tiempo de enfriamiento", lueur: "Luz proyectada" } },
    it: { nom: "Indicatore incandescente", resume: "Una quota vicina al limite si scalda come un metallo e illumina ciò che la circonda.", role: "Far sentire che un limite si avvicina prima di raggiungerlo, senza avvisi né lampeggi: il calore sale con il valore.", usages: ["Spazio su disco", "Budget consumato", "Quota di richieste"], cout: { repos: "Nessun calcolo.", actif: "Un gradiente e poche variabili per fotogramma finché valore o temperatura cambiano.", gpu: "Basso: gradienti CSS, senza sfocatura." }, mouvementReduit: "Il valore e la sua temperatura compaiono subito, senza riscaldamento graduale.", parametres: { seuil: "Si scalda a partire da", refroidissement: "Tempo di raffreddamento", lueur: "Luce proiettata" } },
  },
  vue: {
    html: `<div class="ji-carte" data-fx-eclaire><div class="ji-haut"><span class="ji-titres"><i data-fx-eclaire style="width:58%"></i><i data-fx-eclaire style="width:88%"></i><i data-fx-eclaire style="width:74%"></i></span><b data-fx-eclaire data-fx-pourcent></b></div>
<div class="ji-piste" data-fx-jauge data-fx-eclaire data-valeur="0.88" tabindex="0" role="slider" aria-label="Jauge" aria-valuemin="0" aria-valuemax="100"></div></div>`,
    css: `.vg-jauge-incandescente:not(.grande) .ji-carte{pointer-events:none}
.vg-jauge-incandescente .ji-carte{--fx-jauge-g:.8;box-sizing:border-box;width:226px;height:136px;padding:20px;display:flex;flex-direction:column;justify-content:space-between;border-radius:18px;background:var(--fx-jauge-lueur),var(--surface);box-shadow:0 0 0 1px var(--border)}
.vg-jauge-incandescente .ji-haut{display:flex;justify-content:space-between;align-items:flex-start}
.vg-jauge-incandescente .ji-titres{display:flex;flex-direction:column;gap:7px;width:84px;padding-top:5px}
.vg-jauge-incandescente .ji-titres i{--fx-jauge-g:.95;height:6px;border-radius:3px;background:var(--fx-jauge-lueur),var(--control-strong)}
.vg-jauge-incandescente .ji-haut b{--fx-jauge-g:1.5;font-size:36px;line-height:1.05;font-weight:650;letter-spacing:-.02em;font-variant-numeric:tabular-nums;color:transparent;background:var(--fx-jauge-lueur),linear-gradient(var(--text),var(--text));-webkit-background-clip:text;background-clip:text}
.vg-jauge-incandescente .ji-piste{--fx-jauge-g:.9;height:30px;border-radius:15px;background:var(--fx-jauge-lueur),var(--bg-sunken);box-shadow:inset 0 1.5px 3px rgb(0 0 0/.45),inset 0 -1px 0 rgb(255 255 255/.05)}
[data-theme="light"] .vg-jauge-incandescente .ji-carte{--fx-jauge-g:.62}
[data-theme="light"] .vg-jauge-incandescente .ji-piste{box-shadow:inset 0 1.5px 3px rgb(80 58 20/.3),inset 0 -1px 0 rgb(255 255 255/.6);background:var(--fx-jauge-lueur),#dccfb2}
.vg-jauge-incandescente.grande .ji-carte{width:488px;height:290px;padding:42px;border-radius:30px}
.vg-jauge-incandescente.grande .ji-titres{width:178px;gap:14px;padding-top:11px}.vg-jauge-incandescente.grande .ji-titres i{height:11px;border-radius:6px}
.vg-jauge-incandescente.grande .ji-haut b{font-size:78px}
.vg-jauge-incandescente.grande .ji-piste{height:62px;border-radius:31px}`,
  },

  monter(racine, reglages, ctx) {
    const liberer = injecter("fx-jauge-css", CSS);
    racine.classList.add("fx-jauge");
    let r = { ...reglages };
    const piste = racine.querySelector("[data-fx-jauge]");
    const scene = racine.querySelector("[data-fx-eclaire]");
    const chiffre = racine.querySelector("[data-fx-pourcent]");
    const eclaires = Array.from(racine.querySelectorAll("[data-fx-eclaire]"));
    const barreau = document.createElement("div");
    barreau.className = "fx-jauge-barreau";
    piste.appendChild(barreau);
    const REPOS = Number(piste.dataset.valeur) || 0.5;

    const chaud = (v) => doux(borner((v - r.seuil) / (1 - r.seuil))) * 0.97;
    let valeur = REPOS, cible = REPOS;
    let temp = chaud(valeur), diffuse = temp; // température du bout, et chaleur déjà remontée dans le barreau
    let image = 0, avant = 0, scene0 = null, geo = null;

    const mesurer = () => {
      const b = scene.getBoundingClientRect(), p = piste.getBoundingClientRect();
      if (!b.width) return;
      const z = b.width / scene.offsetWidth || 1; // zoom éventuel de la page
      geo = { x: (p.left - b.left) / z, y: (p.top + p.height / 2 - b.top) / z, l: p.width / z, h: p.height / z, L: b.width / z };
      for (const e of eclaires) {
        const q = e.getBoundingClientRect();
        e.style.setProperty("--fx-jauge-ex", `${((q.left - b.left) / z).toFixed(1)}px`);
        e.style.setProperty("--fx-jauge-ey", `${((q.top - b.top) / z).toFixed(1)}px`);
      }
      dessiner();
    };
    const dessiner = () => {
      if (!geo) return;
      const clair = ctx.theme() === "clair";
      const l = geo.h + (geo.l - geo.h) * valeur; // le bout reste toujours rond
      const metal = clair ? [150, 143, 130] : [112, 110, 112];
      // la température décroît du bout vers la base ; elle porte plus loin quand la chaleur a eu le temps de remonter
      const longueur = geo.l * (0.1 + 0.26 * diffuse);
      const arrets = [];
      for (let i = 0; i <= 14; i++) {
        const s = (i / 14) ** 1.6 * l, t = temp * Math.exp(-Math.max(0, s - geo.h * 0.3) / longueur);
        const e = doux(borner((t - 0.07) / 0.4)), c = teinte(t);
        arrets.push(`rgb(${[0, 1, 2].map((k) => Math.round(entre(metal[k], c[k], e))).join(" ")}) ${s.toFixed(1)}px`);
      }
      const mat = doux(borner((temp - 0.35) / 0.6)); // un métal qui rayonne perd ses ombres
      barreau.style.width = `${l.toFixed(2)}px`;
      barreau.style.background = `linear-gradient(180deg,rgb(255 255 255/${(0.26 - 0.08 * mat).toFixed(3)}),rgb(255 255 255/.05) 30%,rgb(0 0 0/.02) 56%,rgb(0 0 0/${(0.34 - 0.16 * mat).toFixed(3)})),linear-gradient(270deg,${arrets.join(",")})`;
      const c = teinte(borner(temp * 0.9 + 0.06)).map(Math.round).join(" ");
      const a = (temp ** 1.5) * r.lueur;
      barreau.style.boxShadow = `inset 0 1px 0 rgb(255 255 255/.22),0 0 0 .5px rgb(0 0 0/.35)`;
      const st = racine.style;
      st.setProperty("--fx-jauge-x", `${(geo.x + l - geo.h * 0.5).toFixed(1)}px`);
      st.setProperty("--fx-jauge-y", `${geo.y.toFixed(1)}px`);
      st.setProperty("--fx-jauge-r", `${(geo.L * 0.62).toFixed(1)}px`);
      st.setProperty("--fx-jauge-c", c);
      st.setProperty("--fx-jauge-a", (a * (clair ? 0.95 : 0.85)).toFixed(3));
      const n = Math.round(valeur * 100);
      if (chiffre) chiffre.textContent = `${n} %`;
      piste.setAttribute("aria-valuenow", String(n));
    };

    /* scénario : la jauge se vide et refroidit, puis remonte jusqu'à la limite */
    const ETAPES = [[0, null], [0.5, 0.4], [1.05, 0.4], [1.95, 0.96], [2.15, 0.96], [2.6, REPOS]];
    const pas = (t) => {
      const debut = performance.now();
      const dt = avant ? Math.min(0.05, (t - avant) / 1000) : 1 / 60;
      avant = t;
      if (scene0) {
        const x = (t - (scene0.t0 ??= t)) / 1000;
        const i = ETAPES.findIndex((e) => e[0] > x);
        if (i < 0) { valeur = cible = REPOS; scene0 = null; }
        else {
          const [a, b] = [ETAPES[i - 1], ETAPES[i]];
          cible = valeur = entre(a[1] ?? scene0.de, b[1], doux((x - a[0]) / (b[0] - a[0])));
        }
      } else valeur += (cible - valeur) * (1 - Math.exp(-dt / 0.07));
      const veut = chaud(valeur);
      temp += (veut - temp) * (1 - Math.exp(-dt / (veut > temp ? 0.22 : r.refroidissement * 0.55)));
      diffuse += (temp - diffuse) * (1 - Math.exp(-dt / (temp > diffuse ? 0.6 : r.refroidissement * 0.7)));
      const fini = !scene0 && Math.abs(cible - valeur) < 0.0008 && Math.abs(veut - temp) < 0.004 && Math.abs(temp - diffuse) < 0.012;
      if (fini) { valeur = cible; temp = diffuse = chaud(valeur); }
      dessiner();
      ctx.compter(performance.now() - debut);
      image = fini ? 0 : requestAnimationFrame(pas);
    };
    const lancer = () => {
      if (ctx.mouvementReduit()) {
        scene0 = null;
        valeur = cible;
        temp = diffuse = chaud(valeur);
        return dessiner();
      }
      if (!image) { avant = 0; image = requestAnimationFrame(pas); }
    };
    const aller = (v) => { scene0 = null; cible = borner(v); lancer(); };

    const ecoute = new AbortController();
    const o = { signal: ecoute.signal };
    const suivre = (e) => {
      const b = piste.getBoundingClientRect(), m = b.height / 2;
      aller((e.clientX - b.left - m) / (b.width - 2 * m));
    };
    piste.addEventListener("pointerdown", (e) => { if (e.button) return; piste.setPointerCapture(e.pointerId); suivre(e); }, o);
    piste.addEventListener("pointermove", (e) => { if (piste.hasPointerCapture(e.pointerId)) suivre(e); }, o);
    piste.addEventListener("keydown", (e) => {
      const d = { ArrowLeft: -0.02, ArrowDown: -0.02, ArrowRight: 0.02, ArrowUp: 0.02, PageDown: -0.1, PageUp: 0.1 }[e.key];
      const v = e.key === "Home" ? 0 : e.key === "End" ? 1 : d ? cible + d : null;
      if (v === null) return;
      e.preventDefault();
      aller(v);
    }, o);
    const taille = new ResizeObserver(mesurer);
    taille.observe(scene);
    const theme = new MutationObserver(() => { if (!image) dessiner(); });
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    mesurer();

    return {
      regler(p) { r = { ...r, ...p }; lancer(); },
      rejouer() {
        if (ctx.mouvementReduit()) { cible = REPOS; return lancer(); }
        scene0 = { de: valeur };
        lancer();
      },
      detruire() {
        ecoute.abort();
        taille.disconnect();
        theme.disconnect();
        cancelAnimationFrame(image);
        barreau.remove();
        if (chiffre) chiffre.textContent = "";
        piste.removeAttribute("aria-valuenow");
        for (const e of eclaires) for (const k of ["ex", "ey"]) e.style.removeProperty(`--fx-jauge-${k}`);
        for (const k of ["x", "y", "r", "c", "a"]) racine.style.removeProperty(`--fx-jauge-${k}`);
        racine.classList.remove("fx-jauge");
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
