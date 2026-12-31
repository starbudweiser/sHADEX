/**
 * glissiere-a-creux : une piste vue en coupe, creusée aux valeurs conseillées (data-fx-creux). La bille
 * suit le profil au contact (courbe décalée du rayon), roule de la distance parcourue et tombe
 * d'elle-même au fond des creux. Partout ailleurs elle reste où on la laisse.
 * Clavier : flèches (Maj pour 10), Page préc. / suiv. pour aller au creux voisin, Début, Fin.
 * Au clavier, ou si la main s'arrête un instant avant de lâcher, la bille reste calée sur la valeur
 * exacte, même dans une pente.
 */

const CSS = `
.fx-creux{--fx-creux-ton:var(--fx-creux-couleur);--fx-creux-bille:color-mix(in srgb,var(--text-strong) 88%,#b98a4a)}
[data-theme="light"] .fx-creux{--fx-creux-ton:color-mix(in srgb,var(--fx-creux-couleur) 72%,#c65a00);--fx-creux-bille:#4d4230}
.fx-creux [data-fx-glissiere]{position:relative;cursor:pointer;touch-action:none;outline:none;user-select:none;-webkit-user-select:none}
.fx-creux [data-fx-glissiere]>svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
.fx-creux [data-n="sol"]{fill:#000;opacity:.34;filter:blur(calc(var(--fx-creux-r,20px) * .45))}
[data-theme="light"] .fx-creux [data-n="sol"]{fill:#5a3d12;opacity:.2}
.fx-creux [data-n="bloc"]{fill:var(--surface-raised);stroke:var(--border);stroke-width:1}
.fx-creux [data-n="arete"]{fill:none;stroke:var(--control-strong);stroke-linecap:round}
[data-theme="light"] .fx-creux [data-n="arete"]{stroke:var(--border-strong)}
.fx-creux [data-n="jour"]{fill:none;stroke-linecap:round;opacity:.3}
.fx-creux [data-n="plein"]{fill:none;stroke:var(--fx-creux-ton);stroke-linecap:round}
.fx-creux [data-n="contact"]{fill:none;stroke:#000;stroke-linecap:round;opacity:.42;filter:blur(calc(var(--fx-creux-r,20px) * .13))}
[data-theme="light"] .fx-creux [data-n="contact"]{stroke:#4a2c06;opacity:.32}
.fx-creux [data-n="reperes"] circle{fill:var(--text-muted);opacity:.55}
.fx-creux [data-n="valeur"]{fill:var(--text-strong);font-weight:650;text-anchor:middle;font-variant-numeric:tabular-nums;transition:fill .25s ease}
.fx-creux [data-n="valeur"].au-fond{fill:var(--fx-creux-ton)}
.fx-creux [data-n="point"]{fill:var(--fx-creux-ton)}
.fx-creux [data-n="bille"]{cursor:grab}
.fx-creux.fx-creux-tenu [data-n="bille"]{cursor:grabbing}
.fx-creux [data-n="foyer"]{fill:none;stroke:var(--text-strong);stroke-width:2;opacity:0}
.fx-creux [data-fx-glissiere]:focus-visible [data-n="foyer"]{opacity:1}
`;

const borner = (a, b = 0, c = 1) => Math.max(b, Math.min(c, a));
const doux = (u) => u * u * (3 - 2 * u);

export const effet = {
  id: "glissiere-a-creux",
  version: 1,
  nom: "Glissière à creux",
  famille: "relief 3D",
  resume: "Les valeurs conseillées sont des creux dans la piste : la bille y tombe d'elle-même, sauf si l'on s'arrête ailleurs.",
  role: "Guider vers les bons réglages sans crans ni liste. On sent les valeurs recommandées en passant dessus ; s'arrêter un instant garde n'importe quelle autre valeur.",
  usages: ["Qualité d'export", "Zoom ou vitesse de lecture", "Intensité d'un filtre"],
  origine: "sHADEX",
  themes: ["sombre", "clair"],
  cibles: ["[data-fx-glissiere]"],
  icone: "<path d=\"M2 16h3c2 0 2 4 5 4h4c3 0 3-4 5-4h3\"/><circle cx=\"12\" cy=\"13.5\" r=\"4.5\"/>",
  parametres: [
    { cle: "profondeur", nom: "Profondeur des creux", type: "plage", min: 0.2, max: 1, pas: 0.05, defaut: 1 },
    { cle: "attraction", nom: "Attraction", type: "plage", min: 0, max: 2, pas: 0.1, defaut: 1 },
    { cle: "amorti", nom: "Amorti", type: "plage", min: 0.3, max: 2, pas: 0.1, defaut: 1 },
    { cle: "couleur", nom: "Couleur", type: "couleur", defaut: "#fbbf24" },
  ],
  cout: { repos: "Aucun calcul.", actif: "Une petite simulation de bille à chaque image, tant qu'elle bouge.", gpu: "Négligeable, quelques tracés vectoriels." },
  mouvementReduit: "La bille va directement à la valeur, au fond du creux si elle en est proche.",
  swift: { piste: "SwiftUI : Shape pour la piste avec le même profil en cosinus, bille placée sur la courbe décalée du rayon. TimelineView(.animation, paused:) intègre a = -g·pente - c·v ; DragGesture ajoute un ressort vers le doigt. Déclarer accessibilityRepresentation { Slider } et NSHapticFeedbackManager .alignment au fond d'un creux.", fichier: "swiftui.swift" },
  textes: {
    en: { nom: "Dimpled slider", resume: "Recommended values are dips in the track: the ball drops into them by itself, unless you pause elsewhere.", role: "Guide people to good settings without stops or a list. You feel the recommended values as you pass over them; pausing for a moment keeps any other value.", usages: ["Export quality", "Zoom or playback speed", "Filter strength"], cout: { repos: "No work.", actif: "A small ball simulation each frame while it moves.", gpu: "Negligible, a few vector paths." }, mouvementReduit: "The ball goes straight to the value, or to the bottom of a dip when it is close.", parametres: { profondeur: "Dip depth", attraction: "Pull", amorti: "Damping", couleur: "Colour" } },
    es: { nom: "Deslizador con hoyuelos", resume: "Los valores recomendados son hoyuelos en la pista: la bola cae en ellos sola, salvo que uno se detenga en otro punto.", role: "Orientar hacia los buenos ajustes sin topes ni listas. Se notan los valores recomendados al pasar por encima; detenerse un instante conserva cualquier otro valor.", usages: ["Calidad de exportación", "Zoom o velocidad de reproducción", "Intensidad de un filtro"], cout: { repos: "Sin cálculo.", actif: "Una pequeña simulación de la bola en cada fotograma mientras se mueve.", gpu: "Insignificante, unos pocos trazados vectoriales." }, mouvementReduit: "La bola va directamente al valor, o al fondo del hoyuelo si está cerca.", parametres: { profondeur: "Profundidad de los hoyuelos", attraction: "Atracción", amorti: "Amortiguación", couleur: "Color" } },
    it: { nom: "Cursore con incavi", resume: "I valori consigliati sono incavi nella pista: la biglia ci cade da sola, a meno di fermarsi altrove.", role: "Guidare verso le regolazioni giuste senza scatti né elenchi. I valori consigliati si sentono passandoci sopra; fermarsi un istante conserva qualsiasi altro valore.", usages: ["Qualità di esportazione", "Zoom o velocità di riproduzione", "Intensità di un filtro"], cout: { repos: "Nessun calcolo.", actif: "Una piccola simulazione della biglia a ogni fotogramma, finché si muove.", gpu: "Trascurabile, qualche tracciato vettoriale." }, mouvementReduit: "La biglia va direttamente al valore, o in fondo all'incavo se è vicina.", parametres: { profondeur: "Profondità degli incavi", attraction: "Attrazione", amorti: "Smorzamento", couleur: "Colore" } },
  },
  vue: {
    html: `<div class="gc-piste" data-fx-glissiere data-fx-creux="20,50,80"></div>`,
    css: `.vg-glissiere-a-creux .gc-piste{width:214px;height:100px}
.vg-glissiere-a-creux.grande .gc-piste{width:480px;height:208px}`,
    repos: (racine) => racine.dispatchEvent(new CustomEvent("fx-creux-repos")),
    jouer: (racine) => racine.dispatchEvent(new CustomEvent("fx-creux-scenario")),
  },

  monter(racine, reglages, ctx) {
    const liberer = injecter("fx-creux-css", CSS);
    racine.classList.add("fx-creux");
    let r = { ...reglages };
    const piste = racine.querySelector("[data-fx-glissiere]");
    const NS = "http://www.w3.org/2000/svg";
    const id = `fx-creux-${Math.random().toString(36).slice(2, 8)}`;
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("aria-hidden", "true");
    svg.innerHTML = `<defs><linearGradient id="${id}-v" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".07"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
<linearGradient id="${id}-j" gradientUnits="userSpaceOnUse"></linearGradient>
<radialGradient id="${id}-b" cx=".36" cy=".28" r=".8"><stop offset="0" style="stop-color:color-mix(in srgb,var(--fx-creux-bille) 62%,#fff)"/><stop offset=".4" style="stop-color:var(--fx-creux-bille)"/><stop offset=".78" style="stop-color:color-mix(in srgb,var(--fx-creux-bille) 68%,#2a1c0c)"/><stop offset="1" style="stop-color:color-mix(in srgb,var(--fx-creux-bille) 42%,#160d04)"/></radialGradient></defs>
<path data-n="sol"/><path data-n="bloc"/><path data-n="ombrage" fill="url(#${id}-v)"/><path data-n="arete"/><path data-n="jour" stroke="url(#${id}-j)"/><path data-n="plein"/><path data-n="contact"/><g data-n="reperes"></g><text data-n="valeur"></text>
<g data-n="bille"><circle data-n="foyer"/><circle data-n="corps" fill="url(#${id}-b)"/><circle data-n="point"/></g>`;
    piste.append(svg);
    const n = Object.fromEntries(Array.from(svg.querySelectorAll("[data-n]"), (e) => [e.dataset.n, e]));
    const jour = svg.querySelector(`#${id}-j`);

    let g = null; // géométrie de la piste
    let x = 0, v = 0, tour = 0, cible = null, cale = false, image = 0, avant = 0, horloge = 0, prise = null, scenario = null, annonce = -1;

    const profil = (px) => {
      let y = 0;
      for (const c of g.creux) { const u = Math.abs(px - c) / g.demi; if (u < 1) y = Math.max(y, (g.fond * (1 + Math.cos(Math.PI * u))) / 2); }
      return g.y0 + y;
    };
    /** hauteur du centre de la bille posée en px : jamais dans la matière, même dans un creux serré */
    const centre = (px) => {
      let y = Infinity;
      for (let i = -12; i <= 12; i++) { const d = (i / 12) * g.r * 0.98; y = Math.min(y, profil(px + d) - Math.sqrt(g.r * g.r - d * d)); }
      return y - g.trait / 2;
    };
    const pente = (px) => (centre(px + 0.75) - centre(px - 0.75)) / 1.5;
    const valeur = () => Math.round(((x - g.x0) / (g.x1 - g.x0)) * 100);
    const abscisse = (val) => g.x0 + (borner(val, 0, 100) / 100) * (g.x1 - g.x0);
    const tranche = (a, b) => { let d = ""; const k = Math.max(1, Math.ceil((b - a) / 2.5)); for (let i = 0; i <= k; i++) { const px = a + ((b - a) * i) / k; d += `${i ? "L" : "M"}${px.toFixed(2)} ${profil(px).toFixed(2)}`; } return d; };

    const mesurer = () => {
      const L = piste.offsetWidth, H = piste.offsetHeight;
      if (!L) return false;
      const valeurs = (piste.getAttribute("data-fx-creux") || "").split(",").map(Number).filter((q) => q >= 0 && q <= 100);
      const R = H * 0.135, y0 = R * 2 + H * 0.03;
      g = { L, H, r: R, y0, x0: R * 1.35, x1: L - R * 1.35, trait: Math.max(2.5, H * 0.02) };
      g.creux = valeurs.map(abscisse);
      g.demi = R * 1.95;
      // creux aussi profond que possible sans coincer la bille : le rayon du fond reste supérieur au sien
      g.fond = r.profondeur * ((2 * g.demi * g.demi) / (Math.PI * Math.PI * R * 1.02));
      racine.style.setProperty("--fx-creux-r", `${R}px`);
      return true;
    };

    const dresser = () => {
      const { L, H, y0, r: R } = g, c = Math.min(H * 0.12, 22), bas = H;
      const dessus = tranche(c, L - c).replace("M", "L");
      const bloc = `M0 ${bas - c}L0 ${y0 + c}Q0 ${y0} ${c} ${y0}${dessus}Q${L} ${y0} ${L} ${y0 + c}L${L} ${bas - c}Q${L} ${bas} ${L - c} ${bas}L${c} ${bas}Q0 ${bas} 0 ${bas - c}Z`;
      n.bloc.setAttribute("d", bloc);
      n.ombrage.setAttribute("d", bloc);
      n.sol.setAttribute("d", bloc);
      n.sol.setAttribute("transform", `translate(${R * 0.15} ${R * 0.55})`);
      n.arete.setAttribute("d", tranche(c, L - c));
      n.jour.setAttribute("d", tranche(c, L - c));
      for (const p of [n.arete, n.jour, n.plein]) p.setAttribute("stroke-width", g.trait);
      n.contact.setAttribute("stroke-width", R * 0.34);
      // lumière en haut à gauche : le flanc droit d'un creux la reçoit, le flanc gauche est dans l'ombre
      jour.setAttribute("x1", 0); jour.setAttribute("x2", L);
      let stops = "";
      for (let i = 0; i <= 80; i++) {
        const px = (i / 80) * L, p = (profil(px + 1) - profil(px - 1)) / 2, lum = -p * 0.9;
        stops += `<stop offset="${(i / 80).toFixed(4)}" stop-color="${lum >= 0 ? "#fff" : "#000"}" stop-opacity="${Math.min(1, Math.abs(lum) * 1.5 + 0.08).toFixed(3)}"/>`;
      }
      jour.innerHTML = stops;
      const yr = y0 + (H - y0) * 0.6;
      n.reperes.innerHTML = g.creux.map((q) => `<circle cx="${q.toFixed(2)}" cy="${yr.toFixed(2)}" r="${(R * 0.12).toFixed(2)}"/>`).join("");
      n.valeur.setAttribute("font-size", (H * 0.17).toFixed(1));
      n.corps.setAttribute("r", R);
      n.foyer.setAttribute("r", R + 4);
      n.point.setAttribute("r", R * 0.15);
    };

    const peindre = () => {
      const y = centre(x), R = g.r, val = valeur();
      n.bille.setAttribute("transform", `translate(${x.toFixed(2)} ${y.toFixed(2)})`);
      n.point.setAttribute("cx", (Math.cos(tour - 0.9) * R * 0.6).toFixed(2));
      n.point.setAttribute("cy", (Math.sin(tour - 0.9) * R * 0.6).toFixed(2));
      const debut = Math.min(g.H * 0.12, 22);
      n.plein.setAttribute("d", tranche(debut, Math.max(debut + 0.1, x)));
      n.contact.setAttribute("d", tranche(x - R * 0.42, Math.min(g.L - debut, x + R * 0.95)));
      const fond = g.creux.some((c) => Math.abs(c - x) < 1);
      n.valeur.textContent = String(val);
      n.valeur.setAttribute("x", x.toFixed(2));
      n.valeur.setAttribute("y", (g.y0 + (g.H - g.y0) * 0.6 + g.H * 0.062).toFixed(2));
      n.valeur.classList.toggle("au-fond", fond);
      // un repère s'efface sous le chiffre
      g.creux.forEach((c, i) => (n.reperes.children[i].style.opacity = (0.55 * borner((Math.abs(c - x) - R * 0.9) / (R * 0.5))).toFixed(3)));
      if (val !== annonce) {
        annonce = val;
        piste.setAttribute("aria-valuenow", String(val));
        if (!scenario) piste.dispatchEvent(new CustomEvent("fx-valeur", { bubbles: true, detail: { valeur: val } }));
      }
    };

    const arreter = () => { cancelAnimationFrame(image); image = 0; };
    const animer = () => { if (!image) { avant = 0; image = requestAnimationFrame(avancer); } };
    const aller = (nx) => {
      nx = borner(nx, g.x0, g.x1);
      // roulement sans glissement : l'angle suit la longueur du chemin parcouru
      tour += (Math.hypot(nx - x, centre(nx) - centre(x)) * Math.sign(nx - x)) / g.r;
      if (nx === g.x0 || nx === g.x1) v = 0;
      x = nx;
    };
    function avancer(t) {
      const debut = performance.now();
      const dt = avant ? Math.min(0.034, (t - avant) / 1000) : 1 / 60;
      avant = t;
      horloge += dt;
      if (scenario) derouler();
      const G = g.r * 200 * r.attraction, k = 340;
      let vivant = !!scenario || prise !== null;
      for (let i = 0; i < 4; i++) {
        const h = dt / 4, p = pente(x);
        let a = cale ? 0 : G * p / (1 + p * p);
        if (cible !== null) a += (cible - x) * k - v * 34;
        else a -= v * 7.5 * r.amorti;
        v += a * h;
        aller(x + v * h);
      }
      const p = pente(x);
      if (cible !== null) {
        // dans une pente, le poids tient la bille un peu en deçà du point visé : elle y est quand même arrivée
        const pres = Math.abs(cible - x) < 0.3 + (cale ? 0 : g.r * 0.3 * r.attraction) && Math.abs(v) < 4;
        if (pres && cale && !prise) { aller(cible); v = 0; }
        else if (pres && !prise && !scenario) { cible = null; vivant = true; }
        else if (!prise || Math.abs(v) > 0.5) vivant = true;
      } else if (Math.abs(v) < 5 && (Math.abs(p) < 0.045 || !r.attraction)) {
        // au fond, la bille se cale exactement sur la valeur du creux ; à plat, elle reste où elle est
        const fond = g.creux.find((c) => Math.abs(c - x) < 1.2);
        if (fond !== undefined) x = fond;
        v = 0;
      } else vivant = true;
      if (prise && Math.abs(v) < 0.5 && Math.abs(cible - x) < 12) vivant = false;
      peindre();
      ctx.compter(performance.now() - debut);
      image = vivant ? requestAnimationFrame(avancer) : 0;
      if (!image && !prise && !scenario) piste.dispatchEvent(new CustomEvent("fx-valeur-posee", { bubbles: true, detail: { valeur: valeur() } }));
    }

    const poser = (px) => {
      // mouvement réduit : pas de roulement, mais les creux proches attirent toujours
      const c = cale ? undefined : g.creux.find((q) => Math.abs(q - px) < g.demi * 0.7);
      x = borner(c ?? px, g.x0, g.x1);
      v = 0; cible = null;
      peindre();
    };
    const viser = (px) => { cible = borner(px, g.x0, g.x1); if (ctx.mouvementReduit()) poser(cible); else animer(); };

    // scénario : partie du premier creux, la bille s'attarde dans le deuxième et finit dans le dernier
    const derouler = () => {
      const t = horloge - scenario.t0, [a, b, c] = scenario.arrets;
      if (t < 0.12) cible = null;
      else if (t < 0.62) cible = a + (b - g.demi * 0.55 - a) * doux(borner((t - 0.12) / 0.42));
      else if (t < 1.28) cible = null;
      else if (t < 1.75) cible = b + (c - g.demi * 0.55 - b) * doux(borner((t - 1.28) / 0.42));
      else { cible = null; if (t > 1.8) scenario = null; }
    };
    const jouer = () => {
      if (!mesurer()) return;
      arreter();
      prise = null; cale = false; v = 0; tour = 0; cible = null;
      racine.classList.remove("fx-creux-tenu");
      dresser();
      const c = [...g.creux].sort((p, q) => p - q), dernier = c.at(-1) ?? g.x1;
      if (ctx.mouvementReduit()) return poser(c[Math.floor(c.length / 2)] ?? g.L / 2);
      x = c[0] ?? g.x0;
      scenario = { t0: horloge, arrets: [x, c[Math.floor(c.length / 2)] ?? g.L / 2, dernier] };
      peindre();
      animer();
    };
    const auRepos = () => {
      if (!mesurer()) return;
      arreter();
      scenario = prise = cible = null; cale = false; v = 0; tour = 0.35;
      dresser();
      x = g.creux[Math.floor(g.creux.length / 2)] ?? g.L / 2;
      peindre();
    };

    const ecoute = new AbortController();
    const o = { signal: ecoute.signal };
    racine.addEventListener("fx-creux-repos", auRepos, o);
    racine.addEventListener("fx-creux-scenario", jouer, o);
    const ici = (e) => { const b = piste.getBoundingClientRect(); return (e.clientX - b.left) * (piste.offsetWidth / (b.width || 1)); };
    piste.addEventListener("pointerdown", (e) => {
      if (e.button !== 0 || !g) return;
      scenario = null;
      const px = ici(e), sur = Math.abs(px - x) < g.r * 1.3;
      prise = { id: e.pointerId, d: sur ? px - x : 0, bouge: performance.now() };
      cale = false;
      racine.classList.add("fx-creux-tenu");
      try { piste.setPointerCapture(e.pointerId); } catch {}
      viser(px - prise.d);
    }, o);
    piste.addEventListener("pointermove", (e) => {
      if (prise?.id !== e.pointerId) return;
      cale = false;
      prise.bouge = performance.now();
      viser(ici(e) - prise.d);
    }, o);
    for (const t of ["pointerup", "pointercancel"]) piste.addEventListener(t, (e) => {
      if (prise?.id !== e.pointerId) return;
      const clic = Math.abs((cible ?? x) - x) > g.r;
      // insister, c'est choisir : après un arrêt, la valeur est gardée telle quelle
      cale = !clic && performance.now() - prise.bouge > 450;
      prise = null;
      racine.classList.remove("fx-creux-tenu");
      // un clic au loin laisse la bille finir sa course ; sinon la main lâche et la piste décide
      if (!cale && !clic) cible = null;
      if (!ctx.mouvementReduit()) animer();
    }, o);
    piste.addEventListener("keydown", (e) => {
      if (!g) return;
      const val = Math.round((((cible ?? x) - g.x0) / (g.x1 - g.x0)) * 100), pas = e.shiftKey ? 10 : 1;
      const vers = { ArrowRight: val + pas, ArrowUp: val + pas, ArrowLeft: val - pas, ArrowDown: val - pas, Home: 0, End: 100 }[e.key];
      const c = [...g.creux].sort((p, q) => p - q);
      const creux = e.key === "PageUp" ? c.find((q) => q > x + 2) : e.key === "PageDown" ? c.reverse().find((q) => q < x - 2) : undefined;
      if (vers === undefined && creux === undefined) return;
      e.preventDefault();
      scenario = null;
      cale = creux === undefined;
      viser(creux ?? abscisse(vers));
    }, o);

    piste.tabIndex = 0;
    for (const [a, b] of [["role", "slider"], ["aria-valuemin", "0"], ["aria-valuemax", "100"]]) piste.setAttribute(a, b);
    const appliquer = () => racine.style.setProperty("--fx-creux-couleur", r.couleur);
    appliquer();
    if (mesurer()) { dresser(); x = g.creux[0] ?? g.x0; peindre(); }

    return {
      regler(p) {
        r = { ...r, ...p };
        appliquer();
        if (!mesurer()) return;
        dresser();
        peindre();
      },
      rejouer: jouer,
      detruire() {
        ecoute.abort();
        arreter();
        svg.remove();
        for (const a of ["role", "tabindex", "aria-valuemin", "aria-valuemax", "aria-valuenow"]) piste.removeAttribute(a);
        racine.classList.remove("fx-creux", "fx-creux-tenu");
        for (const k of ["couleur", "r"]) racine.style.removeProperty(`--fx-creux-${k}`);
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
