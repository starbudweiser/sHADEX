/**
 * ombre-d-atterrissage : pendant un glisser, l'ombre de l'objet quitte l'objet et se cale dans la case où il va
 * tomber. La lumière vient d'en haut à gauche : plus l'objet est haut, plus son ombre est loin et floue ;
 * en descendant, elle se resserre jusqu'au contact. Au lâcher, l'objet rejoint son ombre.
 */

const CSS = `
.fx-pose [data-fx-plateau]{position:relative}
.fx-pose [data-fx-objet]{position:relative;z-index:2;touch-action:none;user-select:none;-webkit-user-select:none;cursor:grab;transition:box-shadow .2s}
.fx-pose [data-fx-objet].fx-pose-tenu{z-index:5;cursor:grabbing;will-change:transform}
.fx-pose [data-fx-objet]:focus{outline:none}
.fx-pose [data-fx-objet]:focus-visible{outline:2px solid var(--text-strong);outline-offset:3px}
.fx-pose-ombre{position:absolute;left:0;top:0;z-index:3;pointer-events:none;opacity:0;background:#000;will-change:transform,filter}
[data-theme="light"] .fx-pose-ombre{background:#3d2a0c}
`;

const borner = (a, b = 0, c = 1) => Math.max(b, Math.min(c, a));
const doux = (a) => a * a * (3 - 2 * a);

export const effet = {
  id: "ombre-d-atterrissage",
  version: 1,
  nom: "Ombre d'atterrissage",
  famille: "lumière",
  resume: "Pendant un glisser, l'ombre se pose avant l'objet, dans la case exacte où il va tomber.",
  role: "Savoir où l'objet va arriver avant de le lâcher, sans cadre en pointillé ni surbrillance : l'ombre vise pour vous.",
  usages: ["Tableau de cartes", "Mise en page par blocs", "Organisation d'un écran d'accueil"],
  origine: "sHADEX",
  themes: ["sombre", "clair"],
  cibles: ["[data-fx-plateau]", "[data-fx-case] (une par emplacement)", "[data-fx-objet] (dans une case)"],
  icone: '<rect x="3" y="3" width="10" height="8" rx="1.5"/><path d="M12 20.5h7.5a1.5 1.5 0 0 0 1.5-1.5v-5a1.5 1.5 0 0 0-1.5-1.5H16M9 14.5V19A1.5 1.5 0 0 0 10.5 20.5" stroke-dasharray="2 2"/>',
  parametres: [
    { cle: "hauteur", nom: "Hauteur de l'objet", type: "plage", min: 0.3, max: 1.4, pas: 0.05, defaut: 1 },
    { cle: "flou", nom: "Flou de l'ombre en l'air", type: "plage", min: 4, max: 30, pas: 1, defaut: 14, unite: "px" },
    { cle: "densite", nom: "Densité de l'ombre", type: "plage", min: 0.3, max: 0.9, pas: 0.05, defaut: 0.75 },
    { cle: "duree", nom: "Durée de la pose", type: "plage", min: 150, max: 600, pas: 10, defaut: 320, unite: "ms" },
  ],
  cout: { repos: "Aucun calcul.", actif: "Deux transformations et un flou par image pendant le glisser.", gpu: "Faible : un seul élément flouté, de la taille de l'objet." },
  mouvementReduit: "L'ombre indique la case sans glisser, l'objet s'y place d'un coup.",
  swift: { piste: "SwiftUI : DragGesture sur la carte, puis un RoundedRectangle().fill(.black).blur(radius:) placé à part dans le ZStack, sous la carte, dont la position suit la case la plus proche avec .spring(response: 0.28, dampingFraction: 0.8). Au onEnded, matchedGeometryEffect amène la carte dans la case.", fichier: "swiftui.swift" },
  textes: {
    en: { nom: "Landing shadow", resume: "While you drag, the shadow lands before the object, in the exact slot where it will drop.", role: "Know where the object will end up before letting go, with no dashed frame or highlight: the shadow aims for you.", usages: ["Card board", "Block layout", "Arranging a home screen"], cout: { repos: "No work.", actif: "Two transforms and one blur per frame while dragging.", gpu: "Low: a single blurred element, the size of the object." }, mouvementReduit: "The shadow marks the slot without gliding, and the object goes there at once.", parametres: { hauteur: "Object height", flou: "Shadow blur in the air", densite: "Shadow density", duree: "Landing time" } },
    es: { nom: "Sombra de aterrizaje", resume: "Al arrastrar, la sombra se posa antes que el objeto, en la casilla exacta donde va a caer.", role: "Saber dónde quedará el objeto antes de soltarlo, sin marco punteado ni resaltado: la sombra apunta por ti.", usages: ["Tablero de tarjetas", "Maquetación por bloques", "Organizar una pantalla de inicio"], cout: { repos: "Sin cálculo.", actif: "Dos transformaciones y un desenfoque por fotograma durante el arrastre.", gpu: "Bajo: un solo elemento desenfocado, del tamaño del objeto." }, mouvementReduit: "La sombra indica la casilla sin deslizarse y el objeto se coloca de golpe.", parametres: { hauteur: "Altura del objeto", flou: "Desenfoque en el aire", densite: "Densidad de la sombra", duree: "Duración de la caída" } },
    it: { nom: "Ombra di atterraggio", resume: "Mentre trascini, l'ombra si posa prima dell'oggetto, nella casella esatta in cui cadrà.", role: "Sapere dove finirà l'oggetto prima di lasciarlo, senza cornice tratteggiata né evidenziazione: è l'ombra a mirare.", usages: ["Bacheca di schede", "Impaginazione a blocchi", "Organizzare una schermata iniziale"], cout: { repos: "Nessun calcolo.", actif: "Due trasformazioni e una sfocatura per fotogramma durante il trascinamento.", gpu: "Basso: un solo elemento sfocato, grande quanto l'oggetto." }, mouvementReduit: "L'ombra indica la casella senza scivolare e l'oggetto ci va di colpo.", parametres: { hauteur: "Altezza dell'oggetto", flou: "Sfocatura in aria", densite: "Densità dell'ombra", duree: "Durata della posa" } },
  },
  vue: {
    html: `<div class="oa-plateau" data-fx-plateau>${[62, 48, 0, 54, -1, 0].map((x) => `<div class="oa-case" data-fx-case>${x < 0 ? `<div class="oa-carte oa-photo" data-fx-objet data-fx-tenu tabindex="0" role="button"><img draggable="false" src="${new URL("../../labo/illustrations/montagne.jpg", import.meta.url)}" alt=""></div>` : x ? `<div class="oa-carte" data-fx-objet tabindex="0" role="button"><i style="width:${x}%"></i><i style="width:${x * 0.6}%"></i></div>` : ""}</div>`).join("")}</div>`,
    css: `.vg-ombre-d-atterrissage{font-size:8.4px}.vg-ombre-d-atterrissage.grande{font-size:20px}
.vg-ombre-d-atterrissage .oa-plateau{display:grid;grid-template-columns:repeat(3,6.9em);grid-auto-rows:5em;gap:.8em;padding:.9em;border-radius:1.1em;background:color-mix(in srgb,var(--control-strong) 88%,var(--text-muted));margin-top:1.8em;box-shadow:0 .1em 0 color-mix(in srgb,var(--control-strong) 60%,#000),0 .8em 1.8em -.6em rgba(0,0,0,.45)}
.vg-ombre-d-atterrissage .oa-case{border-radius:.55em;background:color-mix(in srgb,var(--control-strong) 94%,#000);box-shadow:inset .05em .07em .12em rgba(0,0,0,.28),inset -.04em -.05em 0 rgba(255,255,255,.07)}
.vg-ombre-d-atterrissage .oa-carte{display:flex;flex-direction:column;justify-content:flex-end;gap:.4em;width:100%;height:100%;box-sizing:border-box;padding:.75em;border-radius:.55em;background:color-mix(in srgb,var(--control-strong) 52%,var(--text-muted));box-shadow:.06em .1em .22em rgba(0,0,0,.45),inset .05em .05em 0 rgba(255,255,255,.14)}
.vg-ombre-d-atterrissage .oa-carte i{height:.38em;border-radius:1em;background:var(--text);opacity:.62}.vg-ombre-d-atterrissage .oa-carte i+i{opacity:.32}
.vg-ombre-d-atterrissage .oa-photo{padding:.18em;background:var(--text)}
.vg-ombre-d-atterrissage .oa-carte img{border-radius:.4em;pointer-events:none}
[data-theme="light"] .vg-ombre-d-atterrissage .oa-plateau{background:var(--control);box-shadow:0 .1em 0 var(--control-strong),0 .8em 1.6em -.7em rgba(80,55,15,.4)}
[data-theme="light"] .vg-ombre-d-atterrissage .oa-case{background:color-mix(in srgb,var(--control) 92%,#7a5a20);box-shadow:inset .05em .07em .14em rgba(80,55,15,.3),inset -.04em -.05em 0 rgba(255,255,255,.5)}
[data-theme="light"] .vg-ombre-d-atterrissage .oa-carte{background:var(--surface);box-shadow:.06em .1em .24em rgba(80,55,15,.42)}
[data-theme="light"] .vg-ombre-d-atterrissage .oa-photo{background:#fffaf0}`,
    repos: (racine) => racine.dispatchEvent(new CustomEvent("fx-pose-repos")),
    jouer: (racine) => racine.dispatchEvent(new CustomEvent("fx-pose-scenario")),
    force: { flou: 6, hauteur: 1.05 },
  },

  monter(racine, reglages, ctx) {
    const liberer = injecter("fx-ombre-d-atterrissage-css", CSS);
    racine.classList.add("fx-pose");
    let r = { ...reglages };
    const plateau = racine.querySelector("[data-fx-plateau]");
    const cases = Array.from(plateau.querySelectorAll("[data-fx-case]"));
    const maisons = Array.from(plateau.querySelectorAll("[data-fx-objet]")).map((o) => ({ o, c: o.parentElement }));
    const vedette = plateau.querySelector("[data-fx-tenu]") ?? maisons[0]?.o; // l'objet de la démonstration
    const ombre = document.createElement("div");
    ombre.className = "fx-pose-ombre";
    ombre.setAttribute("aria-hidden", "true");
    plateau.append(ombre);

    let tenu = null, k = -1, origine = null; // objet en main, case visée, case de départ
    let p = { x: 0, y: 0 }, h = 0, incline = 0; // position du centre dans le plateau, hauteur de 0 à 1, inclinaison
    let s = { x: 0, y: 0, vx: 0, vy: 0 }; // l'ombre, avec son élan
    let main = null, geste = null, chute = null, scene = null, fige = false;
    let image = 0, avant = 0;

    const centre = (c) => ({ x: c.offsetLeft + c.offsetWidth / 2, y: c.offsetTop + c.offsetHeight / 2 });
    /** décalage de l'ombre pour un objet à hauteur 1 : la lumière vient d'en haut à gauche */
    const jet = () => { const c = cases[0]; return { x: c.offsetWidth * 0.42 * r.hauteur, y: c.offsetHeight * 0.74 * r.hauteur }; };
    const libre = (c) => !c.querySelector("[data-fx-objet]") || c.contains(tenu);
    const viser = () => {
      const j = jet(), x = p.x + j.x * h, y = p.y + j.y * h; // le point du sol que l'objet surplombe
      let mieux = -1, d = Infinity;
      cases.forEach((c, i) => {
        if (!libre(c)) return;
        const m = centre(c), e = Math.hypot(m.x - x, m.y - y) - (i === k ? c.offsetWidth * 0.1 : 0); // la case tenue garde un peu l'ombre
        if (e < d) { d = e; mieux = i; }
      });
      k = mieux;
    };

    const peindre = () => {
      const m = centre(tenu.parentElement), c = tenu.parentElement;
      tenu.style.transform = `translate(${(p.x - m.x).toFixed(2)}px,${(p.y - m.y).toFixed(2)}px) rotate(${incline.toFixed(2)}deg) scale(${(1 + 0.09 * h * r.hauteur).toFixed(4)})`;
      ombre.style.width = `${c.offsetWidth}px`;
      ombre.style.height = `${c.offsetHeight}px`;
      ombre.style.borderRadius = getComputedStyle(tenu).borderTopLeftRadius;
      ombre.style.transform = `translate(${(s.x - c.offsetWidth / 2).toFixed(2)}px,${(s.y - c.offsetHeight / 2).toFixed(2)}px) scale(${(1 - 0.03 * h).toFixed(4)})`;
      ombre.style.filter = `blur(${(0.6 + r.flou * h * h).toFixed(2)}px)`;
      ombre.style.opacity = (r.densite * (1 - 0.22 * h) * borner(h * 6)).toFixed(3);
    };

    const prendre = (o, haut = 0) => {
      if (tenu && tenu !== o) poserNet();
      if (tenu === o) return;
      tenu = o;
      origine = o.parentElement;
      p = centre(origine);
      h = haut;
      k = cases.indexOf(origine);
      s = { ...centre(origine), vx: 0, vy: 0 };
      o.classList.add("fx-pose-tenu");
    };
    /** l'objet change réellement de case */
    const ranger = () => {
      const c = cases[k] ?? origine;
      if (c !== tenu.parentElement) {
        const actif = document.activeElement === tenu;
        c.append(tenu);
        if (actif) tenu.focus({ preventScroll: true });
        racine.dispatchEvent(new CustomEvent("fx-depose", { detail: { objet: tenu, index: k } }));
      }
      tenu.classList.remove("fx-pose-tenu");
      tenu.style.removeProperty("transform");
      ombre.style.opacity = "0";
      tenu = null; chute = null; geste = null; main = null; h = 0; incline = 0;
    };
    const poserNet = () => { if (!tenu) return; arreter(); ranger(); };
    const lacher = () => {
      if (!tenu) return;
      fige = false;
      geste = null; main = null;
      if (ctx.mouvementReduit()) return poserNet();
      chute = { ...p, h, i: incline };
      animer();
    };

    const arreter = () => { cancelAnimationFrame(image); image = 0; };
    const animer = () => { if (!image) { avant = 0; image = requestAnimationFrame(pas); } };
    function pas(t) {
      const debut = performance.now();
      const dt = avant ? borner((t - avant) / 1000, 0.004, 0.04) : 1 / 60;
      avant = t;
      image = 0;
      if (scene) scene.avancer(t);
      if (!tenu) { if (scene) image = requestAnimationFrame(pas); return; }
      const x0 = p.x;
      let bouge = !!scene;
      if (chute) {
        const a = borner((t - (chute.t0 ??= t)) / r.duree), e = doux(a), m = centre(cases[k]);
        p = { x: chute.x + (m.x - chute.x) * e, y: chute.y + (m.y - chute.y) * e };
        h = chute.h * (1 - e);
        incline = chute.i * (1 - e);
        bouge = true;
        if (a === 1) { ranger(); ctx.compter(performance.now() - debut); if (scene) image = requestAnimationFrame(pas); return; }
      } else if (main) {
        const q = 1 - Math.exp(-dt / 0.045);
        const j = jet();
        // main.h : hauteur imposée, main est alors la place de l'objet ; sinon main est le point du sol, l'objet le surplombe
        const but = main.h === undefined ? { x: main.x - j.x * h, y: main.y - j.y * h } : main;
        p = { x: p.x + (but.x - p.x) * q, y: p.y + (but.y - p.y) * q };
        viser();
        const m = centre(cases[k]);
        const loin = borner(Math.hypot(p.x + j.x * h - m.x, p.y + j.y * h - m.y) / (cases[0].offsetWidth * 0.9));
        const hv = main.h ?? 0.5 + 0.45 * loin; // plus près de l'aplomb de la case, plus bas
        h += (hv - h) * (1 - Math.exp(-dt / 0.09));
        const penche = borner((p.x - x0) / dt / (cases[0].offsetWidth * 6), -1, 1) * 3.2;
        incline += (penche - incline) * (1 - Math.exp(-dt / 0.1));
        bouge ||= Math.hypot(but.x - p.x, but.y - p.y) > 0.1 || Math.abs(hv - h) > 0.002 || Math.abs(incline) > 0.02;
      }
      // l'ombre rejoint sa case comme un aimant : vive, un soupçon d'élan
      const but = centre(cases[k]);
      for (let n = 0; n < 4; n++) for (const [a, v] of [["x", "vx"], ["y", "vy"]]) { s[v] += ((but[a] - s[a]) * 420 - s[v] * 33) * dt / 4; s[a] += s[v] * dt / 4; }
      bouge ||= Math.hypot(but.x - s.x, but.y - s.y) > 0.1 || Math.hypot(s.vx, s.vy) > 1;
      if (!bouge) { s = { ...but, vx: 0, vy: 0 }; incline = 0; }
      peindre();
      ctx.compter(performance.now() - debut);
      if (bouge) image = requestAnimationFrame(pas);
    }

    /* souris et doigt */
    const local = (e) => {
      const b = plateau.getBoundingClientRect(), z = plateau.offsetWidth / (b.width || 1);
      return { x: (e.clientX - b.left) * z, y: (e.clientY - b.top) * z };
    };
    const ecoute = new AbortController();
    const o = { signal: ecoute.signal };
    plateau.addEventListener("pointerdown", (e) => {
      if (e.button) return;
      scene = null;
      const objet = e.target.closest("[data-fx-objet]");
      if (!objet) return lacher();
      const q = local(e);
      chute = null;
      fige = false;
      prendre(objet);
      const j = jet(); // on tient l'objet par le point du sol qu'il surplombe
      geste = { dx: p.x + j.x * h - q.x, dy: p.y + j.y * h - q.y, id: e.pointerId };
      try { objet.setPointerCapture(e.pointerId); } catch {}
      main = { x: q.x + geste.dx, y: q.y + geste.dy };
      animer();
    }, o);
    plateau.addEventListener("pointermove", (e) => {
      if (!geste || e.pointerId !== geste.id) return;
      const q = local(e);
      main = { x: q.x + geste.dx, y: q.y + geste.dy };
      animer();
    }, o);
    for (const n of ["pointerup", "pointercancel"]) plateau.addEventListener(n, (e) => { if (geste?.id === e.pointerId) lacher(); }, o);

    /* clavier : Espace prend ou pose, les flèches changent de case, Échap rend l'objet à sa place */
    const survoler = (i) => { const m = centre(cases[i]), j = jet(); main = { x: m.x - j.x * 0.8, y: m.y - j.y * 0.8, h: 0.8 }; k = i; animer(); };
    plateau.addEventListener("keydown", (e) => {
      const objet = e.target.closest("[data-fx-objet]");
      if (!objet) return;
      if (e.key === " " || e.key === "Enter") {
        e.preventDefault();
        scene = null;
        if (tenu === objet && !chute) return lacher();
        prendre(objet);
        survoler(cases.indexOf(objet.parentElement));
      } else if (e.key === "Escape" && tenu) { scene = null; k = cases.indexOf(origine); lacher(); }
      else if (tenu === objet && !chute) {
        const sens = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
        if (!sens) return;
        e.preventDefault();
        scene = null;
        const b = centre(cases[k]);
        let mieux = -1, d = Infinity;
        cases.forEach((c, i) => {
          if (!libre(c)) return;
          const m = centre(c), long = (m.x - b.x) * sens[0] + (m.y - b.y) * sens[1], travers = Math.abs((m.x - b.x) * sens[1] + (m.y - b.y) * sens[0]);
          if (long > 1 && long + travers * 2 < d) { d = long + travers * 2; mieux = i; }
        });
        if (mieux >= 0) survoler(mieux);
      }
    }, o);

    /** état montré sans interaction : l'objet tenu en l'air, son ombre déjà dans la case */
    const suspendre = (i) => {
      const m = centre(cases[i]), j = jet();
      prendre(vedette, 0.8);
      k = i;
      p = { x: m.x - j.x * 0.8, y: m.y - j.y * 0.8 };
      h = 0.8;
      s = { ...m, vx: 0, vy: 0 };
      main = null;
      fige = true;
      peindre();
    };
    racine.addEventListener("fx-pose-repos", () => { if (vedette && plateau.offsetWidth) suspendre(cases.indexOf(vedette.parentElement)); }, o);

    /** l'objet rejoint son ombre, puis repart ; l'ombre arrive avant lui dans une autre case */
    const scenario = () => {
      if (!vedette || !plateau.offsetWidth) return;
      arreter();
      scene = null;
      if (tenu && tenu !== vedette) poserNet();
      if (ctx.mouvementReduit()) { if (tenu) poserNet(); return; }
      if (!tenu) suspendre(cases.indexOf(vedette.parentElement));
      fige = false; geste = null;
      const de = k;
      lacher();
      const libres = cases.map((c, i) => i).filter((i) => i !== de && !cases[i].querySelector("[data-fx-objet]"));
      const vers = libres.sort((a, b) => Math.hypot(centre(cases[b]).x - centre(cases[de]).x, centre(cases[b]).y - centre(cases[de]).y) - Math.hypot(centre(cases[a]).x - centre(cases[de]).x, centre(cases[a]).y - centre(cases[de]).y))[0];
      if (vers === undefined) return;
      const depart = r.duree + 330, trajet = 1150;
      scene = {
        avancer(t) {
          const ms = t - (this.t0 ??= t);
          if (ms < depart) return;
          if (!tenu) prendre(vedette);
          const a = centre(cases[de]), b = centre(cases[vers]), j = jet(), q = borner((ms - depart) / trajet), e = doux(q);
          const lever = doux(borner(q * 2.6));
          // un arc : la main ne va jamais tout droit
          const arc = Math.sin(Math.PI * e) * cases[0].offsetWidth * 0.32;
          main = { x: a.x + (b.x - a.x) * e + arc - j.x * 0.8 * lever, y: a.y + (b.y - a.y) * e + arc * 0.25 - j.y * 0.8 * lever, h: 0.8 * lever };
          if (q === 1 && ms > depart + trajet + 250) { scene = null; fige = true; }
        },
      };
      animer();
    };
    racine.addEventListener("fx-pose-scenario", scenario, o);

    const taille = new ResizeObserver(() => { if (fige && tenu) suspendre(k); });
    taille.observe(plateau);

    return {
      regler(n) { r = { ...r, ...n }; if (fige && tenu) suspendre(k); },
      rejouer: scenario,
      detruire() {
        arreter();
        scene = null;
        ecoute.abort();
        taille.disconnect();
        if (tenu) { tenu.classList.remove("fx-pose-tenu"); tenu.style.removeProperty("transform"); }
        maisons.forEach(({ o: objet, c }) => { if (objet.parentElement !== c) c.append(objet); });
        ombre.remove();
        racine.classList.remove("fx-pose");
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
