/**
 * lamelles-reversibles : changer d'unité retourne toute la colonne comme des persiennes, depuis la
 * ligne cliquée. Chaque lamelle est un vrai volume (deux faces, deux tranches) qui tourne sur son axe
 * avec son inertie ; sa lumière dépend de l'angle, éclairage en haut à gauche. Les faces sont projetées
 * une à une, et seules celles tournées vers l'œil sont affichées : le volume est convexe, elles ne se
 * recouvrent jamais, donc aucun contexte 3D partagé n'est nécessaire.
 */

const CSS = `
.fx-lames{--fx-lames-ton:var(--fx-lames-couleur);--fx-lames-recto:var(--control-hover);--fx-lames-verso:color-mix(in srgb,color-mix(in srgb,var(--fx-lames-couleur) 58%,#d8431f) 26%,var(--control));--fx-lames-tranche:var(--control-strong);--fx-lames-creux:var(--bg-sunken);--fx-lames-nuit:0 0 0}
[data-theme="light"] .fx-lames{--fx-lames-ton:color-mix(in srgb,var(--fx-lames-couleur) 34%,#8a3f00);--fx-lames-recto:color-mix(in srgb,var(--control) 55%,var(--surface));--fx-lames-verso:color-mix(in srgb,color-mix(in srgb,var(--fx-lames-couleur) 74%,#e2661f) 36%,var(--surface));--fx-lames-tranche:var(--control-pressed);--fx-lames-creux:color-mix(in srgb,var(--control-pressed) 82%,#7a5a2c);--fx-lames-nuit:96 58 16}
.fx-lames [data-fx-lamelle]{position:relative;display:block;cursor:pointer;outline:none;border-radius:3px;background:var(--fx-lames-creux);user-select:none;-webkit-user-select:none}
.fx-lames [data-fx-lamelle]:focus-visible{box-shadow:0 0 0 2px var(--text-strong)}
.fx-lames [data-fx-corps]{position:absolute;inset:0;pointer-events:none}
.fx-lames [data-fx-corps]>*{position:absolute;left:0;right:0;border-radius:3px}
.fx-lames :is([data-fx-recto],[data-fx-verso]){top:0;bottom:0;display:flex;align-items:center;justify-content:flex-end;font-variant-numeric:tabular-nums;white-space:nowrap}
.fx-lames [data-fx-recto]{background:var(--fx-lames-recto);color:var(--text-strong)}
.fx-lames [data-fx-verso]{background:var(--fx-lames-verso);color:var(--fx-lames-ton)}
.fx-lames [data-fx-tranche]{top:50%;background:var(--fx-lames-tranche)}
.fx-lames [data-fx-corps]>*::after{content:"";position:absolute;inset:0;border-radius:inherit;background:var(--fx-lames-l,transparent)}
`;

const borner = (a, b = 0, c = 1) => Math.max(b, Math.min(c, a));

export const effet = {
  id: "lamelles-reversibles",
  version: 1,
  nom: "Lamelles réversibles",
  famille: "relief 3D",
  resume: "Changer d'unité retourne la colonne comme des persiennes, depuis la ligne cliquée.",
  role: "Passer des montants aux pourcentages sans perdre sa ligne : la valeur se retourne sur place, et le mouvement dit que c'est la même donnée vue autrement.",
  usages: ["Budget en euros ou en pourcentage", "Tableau de bourse", "Résultats en valeur ou en variation"],
  origine: "sHADEX",
  themes: ["sombre", "clair"],
  cibles: ["[data-fx-lamelle]", "[data-fx-recto]", "[data-fx-verso]"],
  icone: "<path d=\"M4 3.5h16v4.5H4zM6.5 11.5h11l2.5 3.5H4z\"/><path d=\"M4 19.5h16\"/>",
  parametres: [
    { cle: "duree", nom: "Durée d'un retournement", type: "plage", min: 0.25, max: 1.2, pas: 0.05, defaut: 0.55, unite: "s" },
    { cle: "decalage", nom: "Décalage entre lignes", type: "plage", min: 0, max: 160, pas: 5, defaut: 70, unite: "ms" },
    { cle: "rebond", nom: "Rebond à l'arrivée", type: "plage", min: 0, max: 1, pas: 0.05, defaut: 0.4 },
    { cle: "epaisseur", nom: "Épaisseur des lamelles", type: "plage", min: 0.1, max: 0.45, pas: 0.05, defaut: 0.25 },
    { cle: "couleur", nom: "Couleur du verso", type: "couleur", defaut: "#fbbf24" },
  ],
  cout: { repos: "Aucun calcul.", actif: "Une transformation et une teinte par face, pendant environ une seconde.", gpu: "Faible, quatre faces par ligne." },
  mouvementReduit: "Les valeurs changent sans rotation.",
  swift: { piste: "SwiftUI : deux faces dans un ZStack, rotation3DEffect(.degrees(angle), axis: (1, 0, 0), perspective: 0.4) et bascule de face à 90°. Cascade : .animation(.spring(duration: 0.55, bounce: 0.2).delay(abs(i - source) * 0.07), value: unite). En volume réel : CATransformLayer avec quatre CALayer.", fichier: "swiftui.swift" },
  textes: {
    en: { nom: "Reversible slats", resume: "Switching units flips the whole column like blinds, starting from the row you clicked.", role: "Go from amounts to percentages without losing your row: each value turns over in place, and the motion says it's the same figure seen differently.", usages: ["Budget in euros or per cent", "Stock table", "Results as value or change"], cout: { repos: "No work.", actif: "One transform and one tint per face, for about a second.", gpu: "Low, four faces per row." }, mouvementReduit: "Values change with no rotation.", parametres: { duree: "Flip time", decalage: "Delay between rows", rebond: "Bounce on arrival", epaisseur: "Slat thickness", couleur: "Reverse colour" } },
    es: { nom: "Lamas reversibles", resume: "Cambiar de unidad gira toda la columna como una persiana, desde la fila pulsada.", role: "Pasar de importes a porcentajes sin perder la fila: el valor gira en su sitio y el movimiento indica que es el mismo dato visto de otra forma.", usages: ["Presupuesto en euros o en porcentaje", "Tabla de bolsa", "Resultados en valor o en variación"], cout: { repos: "Sin cálculo.", actif: "Una transformación y un tono por cara, durante un segundo aproximadamente.", gpu: "Bajo, cuatro caras por fila." }, mouvementReduit: "Los valores cambian sin rotación.", parametres: { duree: "Duración del giro", decalage: "Retardo entre filas", rebond: "Rebote al llegar", epaisseur: "Grosor de las lamas", couleur: "Color del reverso" } },
    it: { nom: "Lamelle reversibili", resume: "Cambiare unità gira tutta la colonna come una veneziana, a partire dalla riga cliccata.", role: "Passare dagli importi alle percentuali senza perdere la riga: il valore si gira sul posto e il movimento dice che è lo stesso dato visto in altro modo.", usages: ["Bilancio in euro o in percentuale", "Tabella di borsa", "Risultati in valore o in variazione"], cout: { repos: "Nessun calcolo.", actif: "Una trasformazione e una tinta per faccia, per circa un secondo.", gpu: "Basso, quattro facce per riga." }, mouvementReduit: "I valori cambiano senza rotazione.", parametres: { duree: "Durata del giro", decalage: "Ritardo tra le righe", rebond: "Rimbalzo all'arrivo", epaisseur: "Spessore delle lamelle", couleur: "Colore del retro" } },
  },
  vue: {
    html: `<div class="lr-table">${[["1\u202f260", 35], ["900", 25], ["648", 18], ["432", 12], ["252", 7], ["108", 3]].map(([m, p]) => `<div class="lr-ligne"><i></i><u style="width:${18 + p * 1.9}%"></u><span class="lr-lame" data-fx-lamelle><span data-fx-recto>${m}\u00a0€</span><span data-fx-verso>${p}\u00a0%</span></span></div>`).join("")}</div>`,
    css: `.vg-lamelles-reversibles .lr-table{box-sizing:border-box;display:grid;gap:3px;width:216px;padding:11px 11px 11px 14px;border-radius:14px;background:var(--surface);box-shadow:0 0 0 1px var(--border)}
.vg-lamelles-reversibles .lr-ligne{display:grid;grid-template-columns:7px 1fr 72px;align-items:center;gap:9px;height:18px}
.vg-lamelles-reversibles i{width:7px;height:7px;border-radius:50%;background:var(--text-muted);opacity:.5}
.vg-lamelles-reversibles u{height:5px;border-radius:3px;background:var(--text-muted);opacity:.45}
.vg-lamelles-reversibles .lr-lame{height:18px;font-size:12px;font-weight:600}
.vg-lamelles-reversibles [data-fx-lamelle] :is([data-fx-recto],[data-fx-verso]){padding-right:9px}
.vg-lamelles-reversibles.grande .lr-table{gap:6px;width:456px;padding:22px 22px 22px 30px;border-radius:28px}
.vg-lamelles-reversibles.grande .lr-ligne{grid-template-columns:14px 1fr 150px;gap:18px;height:38px}
.vg-lamelles-reversibles.grande i{width:14px;height:14px}.vg-lamelles-reversibles.grande u{height:10px;border-radius:5px}
.vg-lamelles-reversibles.grande .lr-lame{height:38px;font-size:21px}
.vg-lamelles-reversibles.grande [data-fx-lamelle] :is([data-fx-recto],[data-fx-verso]){padding-right:18px}`,
    repos: (racine) => racine.dispatchEvent(new CustomEvent("fx-lames-repos")),
    jouer: (racine) => racine.dispatchEvent(new CustomEvent("fx-lames-scenario")),
  },

  monter(racine, reglages, ctx) {
    const liberer = injecter("fx-lames-css", CSS);
    racine.classList.add("fx-lames");
    let r = { ...reglages };
    const lames = Array.from(racine.querySelectorAll("[data-fx-lamelle]")).map((el) => {
      const recto = el.querySelector("[data-fx-recto]"), verso = el.querySelector("[data-fx-verso]");
      const corps = document.createElement("span");
      corps.setAttribute("data-fx-corps", "");
      const tranches = [0, 1].map(() => { const s = document.createElement("span"); s.setAttribute("data-fx-tranche", ""); return s; });
      corps.append(recto, verso, ...tranches);
      el.append(corps);
      return { el, corps, recto, verso, tranches, a: 0, v: 0, but: 0, attente: 0 };
    });
    let verso = false, image = 0, avant = 0, scene = [], fige = false;

    const mesurer = () => {
      const h = lames[0]?.el.offsetHeight;
      if (!h) return false;
      const e = h * r.epaisseur;
      for (const l of lames) {
        l.h = h; l.e = e;
        for (const t of l.tranches) { t.style.height = `${e}px`; t.style.marginTop = `${-e / 2}px`; }
      }
      return true;
    };

    /** pose une face : angle de sa normale (0 = face à l'œil), distance de la face à l'axe */
    const poserFace = (el, angle, rayon, l) => {
      const a = (angle * Math.PI) / 180, P = l.h * 15, recul = l.e / 2;
      // visible si la normale regarde l'œil, perspective comprise
      const vue = Math.cos(a) * (P + recul) - rayon > 0;
      el.style.visibility = vue ? "" : "hidden";
      if (!vue) return;
      // de face, aucune transformation : le chiffre est rendu comme du texte ordinaire, parfaitement net
      el.style.transform = Math.abs(angle) < 0.05 && rayon === recul ? "" : `perspective(${P}px) translateZ(${-recul}px) rotateX(${angle.toFixed(2)}deg) translateZ(${rayon.toFixed(2)}px)`;
      // lumière venant du haut, un peu de face : une face tournée vers le haut s'éclaircit
      const lum = (0.62 * Math.sin(a) + 0.78 * Math.cos(a)) / 0.78 - 1;
      el.style.setProperty("--fx-lames-l", Math.abs(lum) < 0.01 ? "transparent" : lum > 0 ? `rgb(255 255 255/${(lum * 0.3).toFixed(3)})` : `rgb(var(--fx-lames-nuit)/${borner(-lum * 0.55, 0, 0.6).toFixed(3)})`);
    };
    const peindre = () => {
      for (const l of lames) {
        poserFace(l.recto, l.a, l.e / 2, l);
        poserFace(l.verso, l.a - 180, l.e / 2, l);
        poserFace(l.tranches[0], l.a + 90, l.h / 2, l);
        poserFace(l.tranches[1], l.a - 90, l.h / 2, l);
      }
    };

    const arreter = () => { cancelAnimationFrame(image); image = 0; };
    const animer = () => { if (!image) { avant = 0; image = requestAnimationFrame(avancer); } };
    function avancer(t) {
      const debut = performance.now();
      const dt = avant ? Math.min(0.034, (t - avant) / 1000) : 1 / 60;
      avant = t;
      const zeta = 1 - 0.55 * r.rebond, w = (4.4 + 1.2 * r.rebond) / r.duree;
      let vivant = false;
      for (const l of lames) {
        if (l.attente > 0) { l.attente -= dt; vivant = true; continue; }
        l.v += (w * w * (l.but - l.a) - 2 * zeta * w * l.v) * dt;
        l.a += l.v * dt;
        if (Math.abs(l.but - l.a) < 0.15 && Math.abs(l.v) < 3) { l.a = l.but; l.v = 0; }
        else vivant = true;
      }
      peindre();
      ctx.compter(performance.now() - debut);
      image = vivant ? requestAnimationFrame(avancer) : 0;
    }

    const annoncer = () => {
      for (const l of lames) {
        l.el.setAttribute("aria-pressed", String(verso));
        for (const [f, cachee] of [[l.recto, verso], [l.verso, !verso]]) f.setAttribute("aria-hidden", String(cachee));
      }
    };
    const retourner = (depuis) => {
      if (!mesurer()) return;
      if (fige) { fige = false; verso = true; }
      verso = !verso;
      annoncer();
      lames.forEach((l, i) => { l.but = verso ? 180 : 0; l.attente = (Math.abs(i - depuis) * r.decalage) / 1000; });
      if (ctx.mouvementReduit()) { arreter(); for (const l of lames) { l.a = l.but; l.v = 0; } peindre(); }
      else animer();
      racine.dispatchEvent(new CustomEvent("fx-unite", { bubbles: true, detail: { verso } }));
    };
    const poser = (etat) => {
      arreter();
      fige = false;
      verso = etat;
      annoncer();
      for (const l of lames) Object.assign(l, { a: etat ? 180 : 0, but: etat ? 180 : 0, v: 0, attente: 0 });
      if (mesurer()) peindre();
    };
    const couper = () => { scene.forEach(clearTimeout); scene = []; };
    // scénario : retour aux montants, puis la cascade part de la deuxième ligne
    const scenario = () => {
      couper();
      poser(false);
      if (ctx.mouvementReduit()) { retourner(0); return; }
      scene.push(setTimeout(() => retourner(1), 300));
    };
    // repos : la cascade est arrêtée en chemin, une lamelle montre sa tranche
    const auRepos = () => {
      couper();
      poser(ctx.mouvementReduit());
      if (ctx.mouvementReduit() || !lames[0]?.h) return;
      fige = true;
      const pas = [180, 180, 152, 104, 46, 0];
      lames.forEach((l, i) => (l.a = l.but = pas[Math.round((i * 5) / Math.max(1, lames.length - 1))]));
      peindre();
    };

    const ecoute = new AbortController();
    const o = { signal: ecoute.signal };
    racine.addEventListener("fx-lames-repos", auRepos, o);
    racine.addEventListener("fx-lames-scenario", scenario, o);
    lames.forEach((l, i) => {
      l.el.tabIndex = i ? -1 : 0;
      l.el.setAttribute("role", "button");
      l.el.addEventListener("click", () => { couper(); retourner(i); }, o);
      l.el.addEventListener("keydown", (e) => {
        const j = { ArrowUp: i - 1, ArrowDown: i + 1, Home: 0, End: lames.length - 1 }[e.key];
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); if (!e.repeat) { couper(); retourner(i); } }
        else if (lames[j]) { e.preventDefault(); l.el.tabIndex = -1; lames[j].el.tabIndex = 0; lames[j].el.focus(); }
      }, o);
    });
    const appliquer = () => racine.style.setProperty("--fx-lames-couleur", r.couleur);
    appliquer();
    poser(false);

    return {
      regler(p) { r = { ...r, ...p }; appliquer(); if (mesurer()) peindre(); },
      rejouer: scenario,
      detruire() {
        ecoute.abort();
        couper();
        arreter();
        for (const l of lames) {
          l.el.append(l.recto, l.verso);
          l.corps.remove();
          for (const f of [l.recto, l.verso]) { for (const k of ["transform", "visibility", "--fx-lames-l"]) f.style.removeProperty(k); f.removeAttribute("aria-hidden"); }
          for (const a of ["role", "tabindex", "aria-pressed"]) l.el.removeAttribute(a);
        }
        racine.classList.remove("fx-lames");
        racine.style.removeProperty("--fx-lames-couleur");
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
