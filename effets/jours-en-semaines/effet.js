/**
 * jours-en-semaines : changer d'échelle de temps regroupe les barres au lieu de les remplacer.
 * Les 7 barres d'une semaine se rejoignent, puis leurs sommets s'égalisent, comme un liquide :
 * la barre large obtenue est exactement leur moyenne. Une silhouette claire, au repos, montre déjà où elles iront.
 * Une semaine = un seul tracé SVG (union de 7 rectangles) : aucune couture entre barres jointes.
 */

const CSS = `
.fx-semaines [data-fx-barres]{overflow:visible;touch-action:pan-y}
.fx-semaines [data-fx-barres] path{transition:opacity .22s ease}
.fx-semaines [data-fx-barres] .fx-sem-fantome{opacity:var(--fx-sem-fantome,.16);transition:none}
.fx-semaines [data-fx-barres] text{text-anchor:middle;font-variant-numeric:tabular-nums;font-weight:600;fill:var(--text-strong);pointer-events:none}
.fx-semaines [data-fx-barres].fx-sem-vise path.fx-sem-corps{opacity:.42}
.fx-semaines [data-fx-barres].fx-sem-vise path.fx-sem-corps.fx-sem-ici{opacity:1}
.fx-semaines [data-fx-echelle]:focus-visible{outline:2px solid var(--action);outline-offset:2px}
[data-fx-reduit] .fx-semaines [data-fx-curseur]{transition:none!important}
`;
const NS = "http://www.w3.org/2000/svg";
const borner = (a) => Math.max(0, Math.min(1, a));
const doux = (t) => t * t * t * (t * (6 * t - 15) + 10);
const entre = (a, b, t) => a + (b - a) * t;
const PAR = 7;

/** rectangle posé sur la base, coins du haut arrondis séparément */
const barre = (x, l, h, base, g, d) => {
  const y = base - h;
  return `M${x.toFixed(2)} ${base}V${(y + g).toFixed(2)}q0 ${-g.toFixed(2)} ${g.toFixed(2)} ${-g.toFixed(2)}H${(x + l - d).toFixed(2)}q${d.toFixed(2)} 0 ${d.toFixed(2)} ${d.toFixed(2)}V${base}Z`;
};

export const effet = {
  id: "jours-en-semaines",
  version: 1,
  nom: "Jours en semaines",
  famille: "données",
  resume: "Changer d'échelle fond les barres des jours en semaines, puis les sépare.",
  role: "Montrer d'où vient un total ou une moyenne : on voit les sept jours se rejoindre et s'égaliser, on ne perd pas le fil en changeant d'échelle.",
  usages: ["Tableau de bord", "Suivi d'activité", "Historique de ventes"],
  origine: "sHADEX",
  themes: ["sombre", "clair"],
  cibles: ["[data-fx-barres] (data-valeurs)", "[data-fx-echelle]"],
  icone: '<path d="M4 20v-7M7 20v-4M10 20V9"/><path d="M14 20V8h7v12z"/>',
  parametres: [
    { cle: "duree", nom: "Durée du regroupement", type: "plage", min: 0.4, max: 1.6, pas: 0.05, defaut: 0.95, unite: "s" },
    { cle: "decalage", nom: "Décalage entre semaines", type: "plage", min: 0, max: 0.3, pas: 0.02, defaut: 0.12 },
    { cle: "fantome", nom: "Présence de la silhouette", type: "plage", min: 0, max: 0.35, pas: 0.01, defaut: 0.17 },
  ],
  cout: { repos: "Aucun calcul.", actif: "Quatre tracés SVG recalculés à chaque image pendant le regroupement.", gpu: "Très faible." },
  mouvementReduit: "Les barres changent d'échelle d'un coup, sans glissement.",
  swift: { piste: "Swift Charts : garder un BarMark par jour et animer x, width et y vers la semaine (.chartXScale fixe, withAnimation(.smooth(duration: 0.95))). Pour une union sans couture, dessiner la semaine dans une Shape dont animatableData porte le rapprochement et l'égalisation (AnimatablePair).", fichier: "swiftui.swift" },
  textes: {
    en: { nom: "Days into weeks", resume: "Changing the time scale melts daily bars into weeks, then splits them again.", role: "Show where a total or an average comes from: you see seven days join and level out, and never lose the thread when the scale changes.", usages: ["Dashboard", "Activity tracking", "Sales history"], cout: { repos: "No work.", actif: "Four SVG paths redrawn each frame while the bars regroup.", gpu: "Very low." }, mouvementReduit: "Bars switch scale at once, with no slide.", parametres: { duree: "Regrouping time", decalage: "Delay between weeks", fantome: "Silhouette strength" } },
    es: { nom: "Días en semanas", resume: "Cambiar de escala funde las barras de los días en semanas y luego las separa.", role: "Mostrar de dónde sale un total o una media: se ve cómo los siete días se juntan y se igualan, sin perder el hilo al cambiar de escala.", usages: ["Panel de control", "Seguimiento de actividad", "Historial de ventas"], cout: { repos: "Sin cálculo.", actif: "Cuatro trazados SVG recalculados en cada fotograma durante la agrupación.", gpu: "Muy bajo." }, mouvementReduit: "Las barras cambian de escala de golpe, sin deslizarse.", parametres: { duree: "Duración de la agrupación", decalage: "Desfase entre semanas", fantome: "Presencia de la silueta" } },
    it: { nom: "Giorni in settimane", resume: "Cambiare scala fonde le barre dei giorni in settimane, poi le separa.", role: "Mostrare da dove viene un totale o una media: si vedono i sette giorni unirsi e livellarsi, senza perdere il filo quando la scala cambia.", usages: ["Pannello di controllo", "Monitoraggio attività", "Storico vendite"], cout: { repos: "Nessun calcolo.", actif: "Quattro tracciati SVG ricalcolati a ogni fotogramma durante il raggruppamento.", gpu: "Molto basso." }, mouvementReduit: "Le barre cambiano scala di colpo, senza scorrere.", parametres: { duree: "Durata del raggruppamento", decalage: "Ritardo tra le settimane", fantome: "Presenza della sagoma" } },
  },
  vue: {
    html: `<div class="js-carte"><div class="js-choix" role="group"><i data-fx-curseur></i><button type="button" data-fx-echelle="jours" data-mot="jours"></button><button type="button" data-fx-echelle="semaines" data-mot="semaines"></button></div>
<svg class="js-graphe" viewBox="0 0 196 104" data-fx-barres data-valeurs="34 42 38 47 51 22 18 40 45 52 49 58 27 23 37 44 41 50 46 24 17 48 55 61 57 66 35 28" aria-hidden="true"></svg></div>`,
    css: `.vg-jours-en-semaines:not(.grande) .js-carte{pointer-events:none}
.vg-jours-en-semaines{--js1:#8d8474;--js2:#a78f68;--js3:#bd8f55;--js4:#cf8a48}
[data-theme="light"] .vg-jours-en-semaines{--js1:#8b8069;--js2:#a1854f;--js3:#b57f3c;--js4:#b96a2c}
.vg-jours-en-semaines .js-carte{display:flex;flex-direction:column;align-items:center;gap:10px;width:226px;padding:12px 15px 14px;box-sizing:border-box;border-radius:16px;background:var(--surface);box-shadow:0 0 0 1px var(--border)}
.vg-jours-en-semaines .js-graphe{display:block;width:196px;height:104px;font-size:9.5px}
.vg-jours-en-semaines .js-choix{position:relative;display:grid;grid-template-columns:1fr 1fr;padding:2px;border-radius:9px;background:var(--bg-sunken)}
.vg-jours-en-semaines .js-choix i{position:absolute;left:2px;top:2px;bottom:2px;width:calc(50% - 2px);border-radius:7px;background:var(--control-strong);transform:translateX(calc(var(--fx-sem-p,0) * 100%));transition:transform .28s cubic-bezier(.3,.7,.2,1)}
.vg-jours-en-semaines .js-choix button{position:relative;border:0;background:none;padding:3px 11px;font:600 10.5px/1.35 var(--font-sans);color:var(--text-strong);cursor:pointer;border-radius:7px;transition:color .28s ease}
.vg-jours-en-semaines .js-choix button[aria-pressed=false]{color:var(--text-muted)}
.vg-jours-en-semaines.grande .js-carte{width:488px;padding:24px 32px 30px;gap:20px;border-radius:26px}
.vg-jours-en-semaines.grande .js-graphe{width:424px;height:225px;font-size:7.4px}
.vg-jours-en-semaines.grande .js-choix{border-radius:12px;padding:3px}.vg-jours-en-semaines.grande .js-choix i{left:3px;top:3px;bottom:3px;width:calc(50% - 3px);border-radius:9px}
.vg-jours-en-semaines.grande .js-choix button{font-size:14px;padding:6px 20px;border-radius:9px}`,
    mots: { fr: { jours: "Jours", semaines: "Semaines" }, en: { jours: "Days", semaines: "Weeks" }, es: { jours: "Días", semaines: "Semanas" }, it: { jours: "Giorni", semaines: "Settimane" } },
  },

  monter(racine, reglages, ctx) {
    const liberer = injecter("fx-semaines-css", CSS);
    racine.classList.add("fx-semaines");
    let r = { ...reglages };
    const svg = racine.querySelector("[data-fx-barres]");
    const boutons = Array.from(racine.querySelectorAll("[data-fx-echelle]"));
    const valeurs = svg.dataset.valeurs.split(/\s+/).map(Number);
    const [, , L, H] = svg.getAttribute("viewBox").split(" ").map(Number);
    const n = Math.floor(valeurs.length / PAR);
    // géométrie : une semaine occupe L/n, son écart avec la suivante est le même dans les deux échelles
    const vide = L * 0.034, large = (L - vide * (n - 1)) / n, pasJour = large / PAR, plein = pasJour * 0.66;
    const haut = H - 13, max = Math.max(...valeurs);
    const semaines = Array.from({ length: n }, (_, s) => {
      const v = valeurs.slice(s * PAR, s * PAR + PAR);
      const moyenne = v.reduce((a, b) => a + b, 0) / PAR;
      const x = s * (large + vide);
      const g = document.createElementNS(NS, "g");
      const teinte = `var(--js${(s % 4) + 1}, var(--text-muted))`;
      g.innerHTML = `<path class="fx-sem-fantome" d="${barre(x, large, (moyenne / max) * haut, H, 4, 4)}"/><path class="fx-sem-corps"/><path class="fx-sem-corps fx-sem-jour"/><text></text>`;
      const [f, corps, jour, texte] = g.children;
      f.style.fill = corps.style.fill = jour.style.fill = teinte;
      svg.appendChild(g);
      return { v, moyenne, x, corps, jour, texte, etale: 0 };
    });

    let p = 0, cible = 0, rythme = 1; // 0 : jours, 1 : semaines
    let vise = null; // { s, j } : barre sous le curseur
    let image = 0, avant = 0, minuteurs = [];

    const dessiner = () => {
      const recul = r.decalage * (n - 1);
      semaines.forEach((w, s) => {
        const t = borner(p * (1 + recul) - s * r.decalage);
        const joint = doux(borner(t / 0.58)); // les barres se rapprochent
        const egal = doux(borner((t - 0.36) / 0.64)) * (1 - w.etale); // puis leurs sommets s'égalisent
        const ecart = (pasJour - plein) / 2;
        let d = "", seul = "";
        w.v.forEach((v, j) => {
          const x = w.x + j * pasJour + entre(ecart, j ? -0.15 : 0, joint);
          const l = entre(plein, pasJour + (j ? 0.15 : 0) + (j < PAR - 1 ? 0.15 : 0), joint);
          const h = (entre(v, w.moyenne, egal) / max) * haut;
          const dehors = entre(1.7, 4, joint), dedans = 1.7 * (1 - joint);
          const trace = barre(x, l, h, H, j ? dedans : dehors, j < PAR - 1 ? dedans : dehors);
          if (vise?.s === s && vise.j === j && p < 0.02) seul = trace;
          else d += trace;
        });
        w.corps.setAttribute("d", d);
        w.jour.setAttribute("d", seul);
        const jour = vise?.s === s && p < 0.02 ? vise.j : -1;
        w.corps.classList.toggle("fx-sem-ici", vise?.s === s && p > 0.98);
        w.jour.classList.toggle("fx-sem-ici", jour >= 0);
        const val = jour >= 0 ? w.v[jour] : w.moyenne;
        // au-dessus des voisines plus hautes, pour ne jamais les recouvrir
        const sommet = jour >= 0 ? Math.max(...w.v.slice(Math.max(0, jour - 1), jour + 2)) : entre(Math.max(...w.v), w.moyenne, egal);
        w.texte.textContent = Math.round(val);
        w.texte.setAttribute("x", (jour >= 0 ? w.x + (jour + 0.5) * pasJour : w.x + large / 2).toFixed(2));
        w.texte.setAttribute("y", (H - (sommet / max) * haut - 4).toFixed(2));
        w.texte.style.opacity = jour >= 0 ? 1 : borner((t - 0.72) / 0.28);
      });
      svg.classList.toggle("fx-sem-vise", !!vise && (p < 0.02 || p > 0.98));
    };
    const pas = (t) => {
      const debut = performance.now();
      const dt = avant ? Math.min(0.05, (t - avant) / 1000) : 1 / 60;
      avant = t;
      const v = (dt * rythme) / r.duree;
      p = cible > p ? Math.min(cible, p + v) : Math.max(cible, p - v);
      let bouge = p !== cible;
      semaines.forEach((w, s) => {
        const veut = vise?.s === s && p === 1 ? 1 : 0;
        w.etale += (veut - w.etale) * (1 - Math.exp(-dt / 0.075));
        if (Math.abs(veut - w.etale) < 0.004) w.etale = veut;
        else bouge = true;
      });
      dessiner();
      ctx.compter(performance.now() - debut);
      image = bouge ? requestAnimationFrame(pas) : 0;
    };
    const lancer = () => {
      if (ctx.mouvementReduit()) {
        p = cible;
        semaines.forEach((w, s) => (w.etale = vise?.s === s && p === 1 ? 1 : 0));
        return dessiner();
      }
      if (!image) { avant = 0; image = requestAnimationFrame(pas); }
    };
    const aller = (c, v = 1) => {
      cible = c;
      rythme = v;
      racine.style.setProperty("--fx-sem-p", c);
      boutons.forEach((b) => b.setAttribute("aria-pressed", String((b.dataset.fxEchelle === "semaines") === (c === 1))));
      lancer();
    };
    const stop = () => { minuteurs.forEach(clearTimeout); minuteurs = []; };

    const ecoute = new AbortController();
    const o = { signal: ecoute.signal };
    boutons.forEach((b) => b.addEventListener("click", () => { stop(); vise = null; aller(b.dataset.fxEchelle === "semaines" ? 1 : 0); }, o));
    svg.addEventListener("pointermove", (e) => {
      const b = svg.getBoundingClientRect();
      const x = ((e.clientX - b.left) / b.width) * L;
      const s = Math.max(0, Math.min(n - 1, Math.floor(x / (large + vide))));
      const j = Math.max(0, Math.min(PAR - 1, Math.floor((x - s * (large + vide)) / pasJour)));
      if (vise?.s === s && vise.j === j) return;
      vise = { s, j };
      if (p === 0 || p === 1) lancer();
    }, o);
    svg.addEventListener("pointerleave", () => { vise = null; lancer(); }, o);

    dessiner();
    boutons.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.fxEchelle === "jours")));
    racine.style.setProperty("--fx-sem-fantome", r.fantome);

    return {
      regler(q) {
        r = { ...r, ...q };
        racine.style.setProperty("--fx-sem-fantome", r.fantome);
        dessiner();
      },
      rejouer() {
        stop();
        vise = null;
        if (ctx.mouvementReduit()) return aller(cible ? 0 : 1);
        // toujours depuis les jours, même si on relance en plein mouvement
        cancelAnimationFrame(image);
        image = 0;
        p = 0;
        semaines.forEach((w) => (w.etale = 0));
        dessiner();
        minuteurs.push(setTimeout(() => aller(1), 160), setTimeout(() => aller(0, 1.25), 160 + r.duree * 1000 + 620));
      },
      detruire() {
        ecoute.abort();
        stop();
        cancelAnimationFrame(image);
        svg.replaceChildren();
        svg.classList.remove("fx-sem-vise");
        boutons.forEach((b) => b.removeAttribute("aria-pressed"));
        racine.classList.remove("fx-semaines");
        racine.style.removeProperty("--fx-sem-p");
        racine.style.removeProperty("--fx-sem-fantome");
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
