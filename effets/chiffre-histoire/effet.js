/**
 * chiffre-histoire : un grand chiffre rempli par sa propre courbe.
 * Trois copies du chiffre superposées : une très claire, une à mi-teinte coupée par la courbe,
 * une pleine coupée par la courbe et par le jour visé. Rien d'autre qu'un clip-path, donc net à toute échelle.
 * Parcourir la courbe remonte le temps : le chiffre prend la valeur de ce jour-là.
 */

const CSS = `
.fx-histoire [data-fx-histoire]{position:relative;touch-action:pan-y;cursor:ew-resize;font-variant-numeric:tabular-nums}
.fx-histoire [data-fx-histoire]:focus-visible{outline:2px solid var(--action);outline-offset:6px;border-radius:12px}
.fx-histoire .fx-his-c{display:block;pointer-events:none}
.fx-histoire .fx-his-c+.fx-his-c{position:absolute;left:0;top:0}
.fx-histoire .fx-his-c[data-n="0"]{opacity:var(--fx-his-clair,.16)}
.fx-histoire .fx-his-c[data-n="1"]{opacity:.32}
.fx-histoire svg{position:absolute;left:0;top:0;width:100%;height:100%;overflow:visible;pointer-events:none}
.fx-histoire .fx-his-fil{fill:none;stroke:var(--text-strong);opacity:.3;stroke-linecap:round;stroke-linejoin:round}
.fx-histoire .fx-his-point{fill:var(--action);stroke:var(--bg)}
[data-theme="light"] .fx-histoire .fx-his-point{fill:var(--action-pressed)}
.fx-histoire .fx-his-jour{stroke:var(--text-muted);stroke-linecap:round;opacity:.45}
`;
const borner = (a, m = 0, M = 1) => Math.max(m, Math.min(M, a));
const doux = (t) => t * t * (3 - 2 * t);
const entre = (a, b, t) => a + (b - a) * t;

export const effet = {
  id: "chiffre-histoire",
  version: 1,
  nom: "Chiffre et son histoire",
  famille: "données",
  resume: "Le grand chiffre est rempli par la courbe de ses 30 derniers jours.",
  role: "Donner une valeur et sa tendance dans la même forme, sans graphique à côté, et permettre de remonter le temps sur le chiffre lui-même.",
  usages: ["Indicateur principal", "Page d'accueil d'un suivi", "Widget"],
  origine: "sHADEX",
  themes: ["sombre", "clair"],
  cibles: ["[data-fx-histoire] (data-valeurs)"],
  icone: '<path d="M5 4h9l-5.5 7a5 5 0 1 1-4.5 7"/><path d="M12.5 19l3-3 2 1.5L21.5 12"/>',
  parametres: [
    { cle: "clair", nom: "Présence au-dessus de la courbe", type: "plage", min: 0.06, max: 0.35, pas: 0.01, defaut: 0.17 },
    { cle: "duree", nom: "Durée du parcours", type: "plage", min: 1, max: 4, pas: 0.1, defaut: 2.3, unite: "s" },
    { cle: "jours", nom: "Repères des jours", type: "interrupteur", defaut: true },
  ],
  cout: { repos: "Aucun calcul.", actif: "Un tracé de découpe et un point par image pendant le parcours.", gpu: "Très faible." },
  mouvementReduit: "Le chiffre suit le curseur sans glissement ; il s'affiche directement à sa valeur du jour.",
  swift: { piste: "SwiftUI : un Text en .monospacedDigit() posé trois fois dans un ZStack, les deux du dessus en .mask { AireSousCourbe(jusqua: x) } où AireSousCourbe est une Shape animatable. .contentTransition(.numericText()) pour le changement de valeur, .onContinuousHover ou chartXSelection pour parcourir.", fichier: "swiftui.swift" },
  textes: {
    en: { nom: "Number with its history", resume: "The big number is filled by the curve of its last 30 days.", role: "Give a value and its trend in one shape, with no chart beside it, and let people go back in time on the number itself.", usages: ["Main indicator", "Tracking home page", "Widget"], cout: { repos: "No work.", actif: "One clip path and one dot per frame while scrubbing.", gpu: "Very low." }, mouvementReduit: "The number follows the cursor with no glide; it shows today's value straight away.", parametres: { clair: "Presence above the curve", duree: "Playback time", jours: "Day marks" } },
    es: { nom: "Cifra y su historia", resume: "La gran cifra se llena con la curva de sus últimos 30 días.", role: "Dar un valor y su tendencia en una misma forma, sin gráfico al lado, y poder volver atrás en el tiempo sobre la propia cifra.", usages: ["Indicador principal", "Página de inicio de un seguimiento", "Widget"], cout: { repos: "Sin cálculo.", actif: "Un trazado de recorte y un punto por fotograma durante el recorrido.", gpu: "Muy bajo." }, mouvementReduit: "La cifra sigue el cursor sin deslizarse; muestra directamente el valor del día.", parametres: { clair: "Presencia sobre la curva", duree: "Duración del recorrido", jours: "Marcas de los días" } },
    it: { nom: "Cifra e la sua storia", resume: "La grande cifra è riempita dalla curva dei suoi ultimi 30 giorni.", role: "Dare un valore e la sua tendenza nella stessa forma, senza grafico accanto, e poter tornare indietro nel tempo sulla cifra stessa.", usages: ["Indicatore principale", "Pagina iniziale di un monitoraggio", "Widget"], cout: { repos: "Nessun calcolo.", actif: "Un tracciato di ritaglio e un punto per fotogramma durante il percorso.", gpu: "Molto basso." }, mouvementReduit: "La cifra segue il cursore senza scorrere; mostra subito il valore del giorno.", parametres: { clair: "Presenza sopra la curva", duree: "Durata del percorso", jours: "Segni dei giorni" } },
  },
  vue: {
    html: `<div class="ch-chiffre" data-fx-histoire data-valeurs="512 548 531 586 624 603 571 590 642 688 715 702 661 634 648 695 742 781 768 729 705 718 764 812 839 861 832 806 823 847" tabindex="0" role="slider" aria-label="Valeur du jour"></div>`,
    css: `.vg-chiffre-histoire:not(.grande) .ch-chiffre{pointer-events:none}
.vg-chiffre-histoire .ch-chiffre{font-size:110px;line-height:.86;height:.98em;font-weight:800;letter-spacing:-.03em;color:var(--text-strong)}
.vg-chiffre-histoire.grande .ch-chiffre{font-size:240px}`,
  },

  monter(racine, reglages, ctx) {
    const liberer = injecter("fx-histoire-css", CSS);
    racine.classList.add("fx-histoire");
    let r = { ...reglages };
    const zone = racine.querySelector("[data-fx-histoire]");
    const contenu = zone.innerHTML;
    const valeurs = zone.dataset.valeurs.split(/\s+/).map(Number);
    const n = valeurs.length, [min, max] = [Math.min(...valeurs), Math.max(...valeurs)];
    zone.innerHTML = `${[0, 1, 2].map((k) => `<span class="fx-his-c" data-n="${k}" aria-hidden="true"></span>`).join("")}<svg aria-hidden="true"><g></g><path class="fx-his-fil"/><circle class="fx-his-point"/></svg>`;
    const copies = Array.from(zone.querySelectorAll(".fx-his-c"));
    const [marques, fil, point] = zone.querySelector("svg").children;

    let ici = n - 1, cible = n - 1; // jour visé, fractionnaire pendant le glissement
    let l = 0, h = 0, corps = 0, image = 0, avant = 0, film = null, montre = null;

    /** valeur lissée entre deux jours (Catmull-Rom) : le point suit exactement le bord du remplissage */
    const lire = (d) => {
      const i = borner(Math.floor(d), 0, n - 2), f = d - i;
      const v = [i - 1, i, i + 1, i + 2].map((k) => valeurs[borner(k, 0, n - 1)]);
      return 0.5 * (2 * v[1] + (v[2] - v[0]) * f + (2 * v[0] - 5 * v[1] + 4 * v[2] - v[3]) * f * f + (3 * v[1] - v[0] - 3 * v[2] + v[3]) * f ** 3);
    };
    const X = (d) => l * entre(0.012, 0.985, d / (n - 1));
    // la courbe occupe la hauteur utile des chiffres : jamais tout à fait vide, jamais tout à fait plein
    const Y = (v) => corps * entre(0.655, 0.165, (v - min) / (max - min || 1));
    const aire = (d) => {
      let t = `M-4 ${h}L-4 ${Y(lire(0)).toFixed(1)}`;
      const pas = 0.2;
      for (let q = 0; q < d; q += pas) t += `L${X(q).toFixed(1)} ${Y(lire(q)).toFixed(1)}`;
      t += `L${X(d).toFixed(1)} ${Y(lire(d)).toFixed(1)}`;
      return d >= n - 1 ? `${t}L${(l + 9).toFixed(1)} ${Y(lire(d)).toFixed(1)}V${h}Z` : `${t}V${h}Z`;
    };

    const ecrire = (v) => {
      if (v === montre) return;
      montre = v;
      copies.forEach((c) => (c.textContent = v));
      zone.setAttribute("aria-valuenow", String(v));
    };
    const dessiner = () => {
      if (!l) return;
      const jour = Math.round(ici);
      ecrire(valeurs[jour]);
      copies[2].style.clipPath = `path("${aire(ici)}")`;
      point.setAttribute("cx", X(ici).toFixed(2));
      point.setAttribute("cy", Y(lire(ici)).toFixed(2));
      Array.from(marques.children).forEach((m, k) => {
        const p = r.jours ? borner(1 - Math.abs(k - ici) / 1.6) : 0;
        m.setAttribute("y2", (h - corps * (0.012 + 0.026 * p)).toFixed(2));
        m.style.opacity = r.jours ? (0.34 + 0.6 * p).toFixed(2) : "0";
      });
    };
    const mesurer = () => {
      corps = parseFloat(getComputedStyle(zone).fontSize);
      l = zone.clientWidth;
      h = zone.clientHeight;
      if (!l) return;
      copies[1].style.clipPath = `path("${aire(n - 1)}")`;
      let t = "";
      for (let q = 0; q <= n - 1; q += 0.2) t += `${q ? "L" : "M"}${X(q).toFixed(1)} ${Y(lire(q)).toFixed(1)}`;
      fil.setAttribute("d", t);
      fil.style.strokeWidth = `${corps * 0.0065 + 0.4}px`;
      point.setAttribute("r", (corps * 0.032 + 0.6).toFixed(2));
      point.style.strokeWidth = `${(corps * 0.017 + 0.4).toFixed(2)}px`;
      marques.innerHTML = valeurs.map((_, k) => `<line class="fx-his-jour" x1="${X(k).toFixed(2)}" x2="${X(k).toFixed(2)}" y1="${h}" y2="${h}" style="stroke-width:${(corps * 0.009 + 0.3).toFixed(2)}"/>`).join("");
      if (!image) dessiner();
    };

    const pas = (t) => {
      const debut = performance.now();
      const dt = avant ? Math.min(0.05, (t - avant) / 1000) : 1 / 60;
      avant = t;
      let bouge = true;
      if (film) {
        const p = borner((t - (film.t0 ??= t)) / 1000 / r.duree);
        // retour rapide au premier jour, puis lecture jusqu'à aujourd'hui
        ici = p < 0.16 ? entre(film.de, 0, doux(p / 0.16)) : entre(0, n - 1, doux((p - 0.16) / 0.84) * 0.6 + ((p - 0.16) / 0.84) * 0.4);
        if (p === 1) { film = null; ici = cible = n - 1; bouge = false; }
      } else {
        ici += (cible - ici) * (1 - Math.exp(-dt / 0.07));
        if (Math.abs(cible - ici) < 0.01) { ici = cible; bouge = false; }
      }
      dessiner();
      ctx.compter(performance.now() - debut);
      image = bouge ? requestAnimationFrame(pas) : 0;
    };
    const aller = (d) => {
      film = null;
      cible = borner(d, 0, n - 1);
      if (ctx.mouvementReduit()) { ici = cible; return dessiner(); }
      if (!image) { avant = 0; image = requestAnimationFrame(pas); }
    };

    const ecoute = new AbortController();
    const o = { signal: ecoute.signal };
    zone.addEventListener("pointermove", (e) => {
      const b = zone.getBoundingClientRect();
      const x = (e.clientX - b.left) / b.width;
      aller(Math.round(((x - 0.012) / 0.973) * (n - 1)));
    }, o);
    zone.addEventListener("pointerleave", () => aller(n - 1), o);
    zone.addEventListener("blur", () => aller(n - 1), o);
    zone.addEventListener("keydown", (e) => {
      const d = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, PageDown: -7, PageUp: 7 }[e.key];
      const v = e.key === "Home" ? 0 : e.key === "End" ? n - 1 : d ? Math.round(cible) + d : null;
      if (v === null) return;
      e.preventDefault();
      aller(v);
    }, o);
    const taille = new ResizeObserver(mesurer);
    taille.observe(zone);
    zone.setAttribute("aria-valuemin", String(min));
    zone.setAttribute("aria-valuemax", String(max));
    zone.style.setProperty("--fx-his-clair", r.clair);
    ecrire(valeurs[n - 1]);
    mesurer();

    return {
      regler(p) {
        r = { ...r, ...p };
        zone.style.setProperty("--fx-his-clair", r.clair);
        if (!image) dessiner();
      },
      rejouer() {
        if (ctx.mouvementReduit()) return aller(n - 1);
        film = { de: ici };
        cible = n - 1;
        if (!image) { avant = 0; image = requestAnimationFrame(pas); }
      },
      detruire() {
        ecoute.abort();
        taille.disconnect();
        cancelAnimationFrame(image);
        zone.innerHTML = contenu;
        for (const a of ["aria-valuemin", "aria-valuemax", "aria-valuenow"]) zone.removeAttribute(a);
        zone.style.removeProperty("--fx-his-clair");
        racine.classList.remove("fx-histoire");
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
