/**
 * cibles-accueillantes : dès qu'un objet est saisi, les bacs qui l'acceptent (data-fx-accepte) se
 * tournent vers lui et s'entrouvrent, les autres se détournent et ternissent. L'inclinaison suit la
 * position de l'objet. Lâché dans un bac ouvert, il glisse entre le dos et le rabat.
 * Clavier : Espace pour saisir, flèches pour viser un bac, Espace pour déposer, Échap pour annuler.
 */

const CSS = `
.fx-accueil{--fx-accueil-ton:color-mix(in srgb,var(--fx-accueil-couleur) 72%,#e2561a);--fx-accueil-dos:var(--control-hover);--fx-accueil-face:color-mix(in srgb,var(--control) 82%,var(--surface));--fx-accueil-jour:rgb(255 255 255/.1)}
[data-theme="light"] .fx-accueil{--fx-accueil-ton:color-mix(in srgb,var(--fx-accueil-couleur) 68%,#c8500a);--fx-accueil-dos:var(--control-pressed);--fx-accueil-face:var(--surface);--fx-accueil-jour:rgb(255 255 255/.9)}
.fx-accueil [data-fx-scene]{position:relative;isolation:isolate;user-select:none;-webkit-user-select:none}
.fx-accueil [data-fx-bac]{position:absolute}
.fx-accueil [data-fx-dos],.fx-accueil [data-fx-rabat]{position:absolute;inset:0;transform-origin:50% 50%;backface-visibility:hidden}
.fx-accueil [data-fx-dos]{z-index:1}
.fx-accueil [data-fx-rabat]{z-index:3;display:grid;place-items:center;padding-top:22%;color:var(--text-muted)}
.fx-accueil [data-fx-dos]::before{content:"";position:absolute;inset:0;border-radius:var(--fx-accueil-r,12px);background:linear-gradient(transparent 12%,color-mix(in srgb,var(--fx-accueil-ton) calc(var(--fx-accueil-vif,0) * 62%),transparent) 34%,color-mix(in srgb,var(--fx-accueil-ton) calc(var(--fx-accueil-vif,0) * 34%),transparent)) var(--fx-accueil-dos);box-shadow:0 .35em 1em rgb(0 0 0/.22),inset 0 1px var(--fx-accueil-jour)}
.fx-accueil [data-fx-dos]::after{content:"";position:absolute;left:9%;bottom:calc(100% - var(--fx-accueil-r,12px));width:36%;height:calc(var(--fx-accueil-r,12px) * 1.5);border-radius:calc(var(--fx-accueil-r,12px) * .6) calc(var(--fx-accueil-r,12px) * .6) 0 0;background:var(--fx-accueil-dos);box-shadow:inset 0 1px var(--fx-accueil-jour)}
.fx-accueil [data-fx-rabat]::before{content:"";position:absolute;inset:22% 0 0;border-radius:var(--fx-accueil-r,12px);background:linear-gradient(rgb(255 255 255/.05),transparent 60%) var(--fx-accueil-face);box-shadow:0 -1px 5px rgb(0 0 0/.18),inset 0 1px var(--fx-accueil-jour)}
.fx-accueil [data-fx-rabat]>*{position:relative}
.fx-accueil [data-fx-objet]{position:absolute;z-index:5;cursor:grab;touch-action:none;outline:none}
.fx-accueil.fx-accueil-tenu [data-fx-objet]{cursor:grabbing}
.fx-accueil [data-fx-objet]:focus-visible{outline:2px solid var(--text-strong);outline-offset:3px}
`;

const borner = (a, b = 0, c = 1) => Math.max(b, Math.min(c, a));
const doux = (u) => u * u * (3 - 2 * u);

export const effet = {
  id: "cibles-accueillantes",
  version: 1,
  nom: "Cibles accueillantes",
  famille: "retour",
  resume: "Saisir un objet fait pencher vers lui les destinations qui l'acceptent ; les autres se détournent.",
  role: "Répondre à « où puis-je poser ceci ? » avant même d'approcher. Les dossiers compatibles s'ouvrent du côté de l'objet, les autres s'effacent.",
  usages: ["Ranger un fichier dans un dossier", "Tableau de tâches par colonnes", "Affecter un média à une piste"],
  origine: "sHADEX",
  themes: ["sombre", "clair"],
  cibles: ["[data-fx-scene]", "[data-fx-objet]", "[data-fx-bac]"],
  icone: "<path d=\"M3 4l5 3v10l-5 3zM21 4l-5 3v10l5 3z\"/><rect x=\"10.8\" y=\"10.8\" width=\"2.4\" height=\"2.4\" rx=\".6\"/>",
  parametres: [
    { cle: "angle", nom: "Inclinaison des bacs", type: "plage", min: 10, max: 45, pas: 1, defaut: 32, unite: "°" },
    { cle: "ouverture", nom: "Ouverture des bacs", type: "plage", min: 15, max: 65, pas: 1, defaut: 48, unite: "°" },
    { cle: "refus", nom: "Effacement des autres", type: "plage", min: 0, max: 0.8, pas: 0.05, defaut: 0.55 },
    { cle: "couleur", nom: "Couleur", type: "couleur", defaut: "#fbbf24" },
  ],
  cout: { repos: "Aucun calcul.", actif: "Une boucle d'animation pendant le geste : deux transformations par bac.", gpu: "Faible, quelques plans inclinés." },
  mouvementReduit: "Les bacs compatibles s'ouvrent sans s'incliner ni bouger, les autres s'estompent.",
  swift: { piste: "SwiftUI : DragGesture publie la position dans un @State ; chaque bac calcule son vecteur avec onGeometryChange et applique rotation3DEffect(angle, axis: (-dy, dx, 0), perspective: 0.6) sous .spring(duration: 0.35). Le rabat est une seconde vue avec anchor: .bottom ; dropDestination(for:) donne la compatibilité.", fichier: "swiftui.swift" },
  textes: {
    en: { nom: "Welcoming targets", resume: "Pick up an object and the places that accept it lean towards it; the others turn away.", role: "Answer “where can I put this?” before you even get close. Compatible folders open on the object's side, the rest fade back.", usages: ["Filing a document in a folder", "Task board with columns", "Assigning a clip to a track"], cout: { repos: "No work.", actif: "An animation loop during the gesture: two transforms per bin.", gpu: "Low, a few tilted planes." }, mouvementReduit: "Compatible bins open without tilting or moving, the others dim.", parametres: { angle: "Bin tilt", ouverture: "Bin opening", refus: "Fading of the others", couleur: "Colour" } },
    es: { nom: "Destinos acogedores", resume: "Al coger un objeto, los destinos que lo aceptan se inclinan hacia él; los demás se apartan.", role: "Responder a «¿dónde puedo soltar esto?» antes de acercarse. Las carpetas compatibles se abren del lado del objeto y las demás se atenúan.", usages: ["Guardar un archivo en una carpeta", "Tablero de tareas por columnas", "Asignar un clip a una pista"], cout: { repos: "Sin cálculo.", actif: "Un bucle de animación durante el gesto: dos transformaciones por bandeja.", gpu: "Bajo, unos pocos planos inclinados." }, mouvementReduit: "Las bandejas compatibles se abren sin inclinarse ni moverse y las demás se atenúan.", parametres: { angle: "Inclinación de las bandejas", ouverture: "Apertura de las bandejas", refus: "Atenuación de las demás", couleur: "Color" } },
    it: { nom: "Destinazioni accoglienti", resume: "Quando prendi un oggetto, le destinazioni che lo accettano si piegano verso di lui; le altre si voltano.", role: "Rispondere a «dove posso metterlo?» prima ancora di avvicinarsi. Le cartelle compatibili si aprono dal lato dell'oggetto, le altre si attenuano.", usages: ["Riporre un file in una cartella", "Bacheca di attività a colonne", "Assegnare un media a una traccia"], cout: { repos: "Nessun calcolo.", actif: "Un ciclo di animazione durante il gesto: due trasformazioni per contenitore.", gpu: "Basso, qualche piano inclinato." }, mouvementReduit: "I contenitori compatibili si aprono senza inclinarsi né muoversi, gli altri si attenuano.", parametres: { angle: "Inclinazione dei contenitori", ouverture: "Apertura dei contenitori", refus: "Attenuazione degli altri", couleur: "Colore" } },
  },
  vue: {
    html: `<div class="ca-scene" data-fx-scene>${[
      ["hg", 0, `<path d="M9 18V6l10-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/>`],
      ["hd", 1, `<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M4 17l5-5 3.5 3.5L16 12l4.5 4.5"/><circle cx="8.5" cy="9" r="1.2"/>`],
      ["bg", 1, `<path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 16.9l-5.2 2.8 1-5.9L3.5 9.7l5.9-.8z"/>`],
      ["bd", 0, `<path d="M5 6h14M5 11h14M5 16h9"/>`],
    ].map(([p, ok, d]) => `<div class="ca-bac ca-${p}" data-fx-bac${ok ? " data-fx-accepte" : ""}><b data-fx-dos></b><b data-fx-rabat><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg></b></div>`).join("")}
<span class="ca-place"></span><div class="ca-objet" data-fx-objet><img src="${new URL("../../labo/illustrations/objet.jpg", import.meta.url)}" alt="" draggable="false"></div></div>`,
    css: `.vg-cibles-accueillantes .ca-scene{width:218px;height:140px;font-size:7px;--fx-accueil-r:7px}
.vg-cibles-accueillantes .ca-bac{width:62px;height:46px}
.vg-cibles-accueillantes .ca-hg{left:0;top:4px}.vg-cibles-accueillantes .ca-hd{right:0;top:4px}
.vg-cibles-accueillantes .ca-bg{left:0;bottom:0}.vg-cibles-accueillantes .ca-bd{right:0;bottom:0}
.vg-cibles-accueillantes .ca-bac svg{width:18px;height:18px}
.vg-cibles-accueillantes .ca-objet,.vg-cibles-accueillantes .ca-place{box-sizing:border-box;left:82px;top:52px;width:54px;height:40px;border-radius:7px}
.vg-cibles-accueillantes .ca-place{position:absolute;background:var(--control);opacity:.4}
.vg-cibles-accueillantes .ca-objet{padding:2.5px;background:var(--text-strong)}
[data-theme="light"] .vg-cibles-accueillantes .ca-objet{background:#fffdf7}
.vg-cibles-accueillantes .ca-objet img{border-radius:5px;pointer-events:none}
.vg-cibles-accueillantes.grande .ca-scene{width:460px;height:300px;font-size:14px;--fx-accueil-r:14px}
.vg-cibles-accueillantes.grande .ca-bac{width:132px;height:98px}
.vg-cibles-accueillantes.grande .ca-hg,.vg-cibles-accueillantes.grande .ca-hd{top:10px}
.vg-cibles-accueillantes.grande .ca-bac svg{width:34px;height:34px}
.vg-cibles-accueillantes.grande .ca-objet,.vg-cibles-accueillantes.grande .ca-place{left:174px;top:111px;width:112px;height:84px;border-radius:13px}
.vg-cibles-accueillantes.grande .ca-objet{padding:4px}
.vg-cibles-accueillantes.grande .ca-objet img{border-radius:9px}`,
    repos: (racine) => racine.dispatchEvent(new CustomEvent("fx-accueil-repos")),
    jouer: (racine) => racine.dispatchEvent(new CustomEvent("fx-accueil-scenario")),
  },

  monter(racine, reglages, ctx) {
    const liberer = injecter("fx-accueil-css", CSS);
    racine.classList.add("fx-accueil");
    let r = { ...reglages };
    const scene = racine.querySelector("[data-fx-scene]");
    const objet = scene.querySelector("[data-fx-objet]");
    const bacs = Array.from(scene.querySelectorAll("[data-fx-bac]")).map((el) => ({
      el, dos: el.querySelector("[data-fx-dos]"), rabat: el.querySelector("[data-fx-rabat]"), accepte: el.hasAttribute("data-fx-accepte"),
      // valeurs animées par ressort : inclinaisons, ouverture, retrait, élan
      v: { rx: 0, ry: 0, o: 0, s: 1, dx: 0, dy: 0, vif: 0 }, d: { rx: 0, ry: 0, o: 0, s: 0, dx: 0, dy: 0, vif: 0 }, gorge: 0,
    }));

    let centre = null, image = 0, avant = 0, horloge = 0;
    // objet : décalage depuis sa place, vitesse, levée, échelle et opacité
    const pos = { x: 0, y: 0, vx: 0, vy: 0, leve: 0, vl: 0, ech: 1, op: 1, tour: 0 };
    let but = { x: 0, y: 0 }, prise = null, avale = null, scenario = null;

    const mesurer = () => {
      if (!scene.offsetWidth) return false;
      centre = { x: objet.offsetLeft + objet.offsetWidth / 2, y: objet.offsetTop + objet.offsetHeight / 2 };
      for (const b of bacs) {
        b.l = b.el.offsetWidth;
        b.h = b.el.offsetHeight;
        b.x = b.el.offsetLeft + b.l / 2 - centre.x;
        b.y = b.el.offsetTop + b.h / 2 - centre.y;
      }
      return true;
    };
    const sousObjet = (accepte) => bacs.find((b) => (!accepte || b.accepte) && Math.abs(pos.x - b.x) < b.l * 0.62 && Math.abs(pos.y - b.y) < b.h * 0.72);

    /** où chaque bac veut aller, selon la position de l'objet et sa levée */
    const viser = (b) => {
      const h = borner(pos.leve), ex = pos.x - b.x, ey = pos.y - b.y, d = Math.hypot(ex, ey) || 1;
      const portee = Math.hypot(b.x, b.y);
      const pres = borner(1 - (d - b.l * 0.35) / portee), calme = ctx.mouvementReduit() ? 0 : Math.min(1, d / (b.l * 0.55));
      const ux = (ex / d) * calme, uy = (ey / d) * calme;
      if (b.accepte) {
        const A = r.angle * (0.62 + 0.38 * pres) * h;
        // un bac tourné vers le haut cache son ouverture : son rabat s'écarte davantage
        return { rx: -A * uy, ry: A * ux, o: r.ouverture * (0.5 + 0.5 * pres) * h + Math.max(0, -A * uy) * 0.95, s: 1 + 0.07 * pres * h * (calme ? 1 : 0), dx: ux * b.l * 0.06 * h, dy: uy * b.l * 0.06 * h, vif: h * (0.35 + 0.65 * pres) };
      }
      const A = r.angle * 0.8 * h;
      return { rx: A * uy, ry: -A * ux, o: 0, s: 1 - (calme ? 0.1 : 0) * h, dx: -ux * b.l * 0.05 * h, dy: -uy * b.l * 0.05 * h, vif: 0 };
    };

    const peindre = () => {
      const persp = bacs[0].l * 4.2;
      for (const b of bacs) {
        const v = b.v, plat = !b.gorge && Math.abs(v.rx) + Math.abs(v.ry) + v.o + Math.abs(v.dx) + Math.abs(v.dy) < 0.01;
        // à plat, aucune transformation : le bac est rendu comme un élément ordinaire
        const base = plat ? "" : `perspective(${persp}px) translate(${v.dx.toFixed(2)}px,${v.dy.toFixed(2)}px) rotateX(${v.rx.toFixed(2)}deg) rotateY(${v.ry.toFixed(2)}deg) scale(${(v.s + b.gorge * 0.05).toFixed(4)})`;
        b.dos.style.transform = base;
        b.rabat.style.transform = plat ? "" : `${base} translateY(${b.h / 2}px) rotateX(${(-v.o).toFixed(2)}deg) translateY(${-b.h / 2}px)`;
        // lumière en haut à gauche : la face qui s'en détourne s'assombrit
        const lum = 1 + (v.rx * 0.22 - v.ry * 0.2) / 100, h = borner(pos.leve);
        const voile = b.accepte ? 1 : 1 - r.refus * h;
        for (const [el, o] of [[b.dos, 0], [b.rabat, v.o * 0.0016]]) {
          el.style.filter = Math.abs(lum - o - 1) < 0.004 ? "" : `brightness(${(lum - o).toFixed(3)}) saturate(${(1 + (1 - lum + o) * 3).toFixed(2)})`;
          el.style.opacity = voile > 0.995 ? "" : voile.toFixed(3);
        }
        b.el.style.setProperty("--fx-accueil-vif", v.vif.toFixed(3));
      }
      const l = borner(pos.leve), e = (1 + 0.08 * l) * pos.ech;
      objet.style.transform = `translate(${pos.x.toFixed(2)}px,${pos.y.toFixed(2)}px) rotate(${pos.tour.toFixed(2)}deg) scale(${e.toFixed(4)})`;
      objet.style.boxShadow = `0 ${(0.15 + 1.1 * l).toFixed(2)}em ${(0.5 + 2 * l).toFixed(2)}em rgb(0 0 0/${(0.25 + 0.17 * l).toFixed(3)})`;
      objet.style.opacity = pos.op > 0.995 ? "" : pos.op.toFixed(3);
      objet.style.zIndex = avale?.dedans ? 2 : "";
    };

    const arreter = () => { cancelAnimationFrame(image); image = 0; };
    const animer = () => { if (!image) { avant = 0; image = requestAnimationFrame(avancer); } };
    function avancer(t) {
      const debut = performance.now();
      const dt = avant ? Math.min(0.034, (t - avant) / 1000) : 1 / 60;
      avant = t;
      const net = ctx.mouvementReduit();
      horloge += dt;
      if (scenario) derouler();
      let vivant = !!scenario;
      if (avale) {
        vivant = true;
        avaler(dt);
      } else {
        const ox = pos.x, k = prise ? 900 : 190, c = prise ? 58 : 24;
        for (const [p, v] of [["x", "vx"], ["y", "vy"]]) {
          if (net) { pos[p] = but[p]; pos[v] = 0; continue; }
          pos[v] += ((but[p] - pos[p]) * k - pos[v] * c) * dt;
          pos[p] += pos[v] * dt;
        }
        const penche = borner((pos.x - ox) / dt / 90, -7, 7);
        pos.tour += (penche - pos.tour) * (1 - Math.exp(-dt / 0.09));
        const voulu = prise ? 1 : 0;
        pos.vl += ((voulu - pos.leve) * 210 - pos.vl * 25) * dt;
        pos.leve = net ? voulu : pos.leve + pos.vl * dt;
        if (Math.hypot(pos.x - but.x, pos.y - but.y) + Math.abs(pos.vx) * 0.02 + Math.abs(pos.leve - voulu) * 40 > 0.12) vivant = true;
        else { pos.x = but.x; pos.y = but.y; pos.vx = pos.vy = 0; pos.leve = voulu; pos.vl = 0; pos.tour = 0; }
      }
      for (const b of bacs) {
        const cible = viser(b);
        b.gorge = b.gorge > 0.002 ? b.gorge * Math.exp(-dt / 0.12) : 0;
        if (b.gorge) vivant = true;
        for (const q in cible) {
          if (net) { b.v[q] = cible[q]; continue; }
          b.d[q] += ((cible[q] - b.v[q]) * 150 - b.d[q] * 19) * dt;
          b.v[q] += b.d[q] * dt;
          const fin = q === "s" || q === "vif" ? 0.001 : 0.05;
          if (Math.abs(cible[q] - b.v[q]) + Math.abs(b.d[q]) * 0.05 > fin) vivant = true;
          else { b.v[q] = cible[q]; b.d[q] = 0; }
        }
      }
      peindre();
      ctx.compter(performance.now() - debut);
      image = vivant ? requestAnimationFrame(avancer) : 0;
    }

    /** dépôt : l'objet se présente devant l'ouverture, descend entre dos et rabat, puis revient à sa place */
    const avaler = (dt) => {
      const a = avale, b = a.bac;
      a.t += dt;
      const haut = b.y - b.h * 0.52, fond = b.y + b.h * 0.12;
      const p1 = doux(borner(a.t / 0.2)), p2 = borner((a.t - 0.2) / 0.2) ** 1.7, p3 = borner((a.t - 0.85) / 0.35);
      if (p3 <= 0) {
        a.dedans = p1 >= 1;
        pos.x = a.x + (b.x - a.x) * p1;
        pos.y = a.y + (haut - a.y) * p1 + (fond - haut) * p2;
        pos.ech = a.e + (0.62 - a.e) * p1;
        pos.tour *= 1 - p1;
        pos.op = p2 >= 1 ? 0 : 1;
        pos.leve = 1 - doux(borner((a.t - 0.38) / 0.3));
        if (p2 >= 1 && !a.fait) {
          a.fait = true;
          b.gorge = 1;
          if (!a.jouee) scene.dispatchEvent(new CustomEvent("fx-depose", { bubbles: true, detail: { bac: b.el } }));
        }
        return;
      }
      a.dedans = false;
      Object.assign(pos, { x: 0, y: 0, vx: 0, vy: 0, leve: 0, vl: 0, tour: 0, op: doux(p3), ech: 0.86 + 0.14 * (1 - (1 - p3) ** 3) });
      if (p3 >= 1) { avale = null; but = { x: 0, y: 0 }; }
    };

    const lacher = (valider) => {
      if (!prise) return;
      const jouee = prise.jouee, b = valider && sousObjet(true);
      prise = null;
      racine.classList.remove("fx-accueil-tenu");
      objet.removeAttribute("aria-pressed");
      if (b && ctx.mouvementReduit()) {
        but = { x: 0, y: 0 };
        scene.dispatchEvent(new CustomEvent("fx-depose", { bubbles: true, detail: { bac: b.el } }));
      } else if (b) avale = { bac: b, t: 0, x: pos.x, y: pos.y, e: 1, jouee };
      else but = { x: 0, y: 0 };
      animer();
    };
    const remettre = () => {
      arreter();
      scenario = prise = avale = null;
      racine.classList.remove("fx-accueil-tenu");
      objet.removeAttribute("aria-pressed");
      Object.assign(pos, { x: 0, y: 0, vx: 0, vy: 0, leve: 0, vl: 0, ech: 1, op: 1, tour: 0 });
      but = { x: 0, y: 0 };
      for (const b of bacs) { b.gorge = 0; b.v = viser(b); for (const q in b.d) b.d[q] = 0; }
    };
    const saisir = (p) => {
      if (scenario || avale || pos.leve > 0.99 && !prise) remettre();
      prise = p;
      racine.classList.add("fx-accueil-tenu");
      objet.setAttribute("aria-pressed", "true");
      animer();
    };

    // scénario : l'objet se lève, hésite vers un premier bac ouvert, puis va dans l'autre
    const derouler = () => {
      const t = horloge - scenario.t0, [a, b] = scenario.bacs;
      if (t > 0.12 && !scenario.pris) { scenario.pris = true; prise = { jouee: true }; }
      const p1 = doux(borner((t - 0.3) / 0.65)), p2 = doux(borner((t - 0.95) / 0.75));
      const premier = [a.x * 0.4, a.y * 0.4], dernier = [b.x, b.y - b.h * 0.12];
      const cx = premier[0] * p1, cy = premier[1] * p1;
      but = { x: cx + (dernier[0] - cx) * p2, y: cy + (dernier[1] - cy) * p2 - Math.sin(p2 * Math.PI) * b.h * 0.16 };
      if (t > 1.78) { scenario = null; lacher(true); }
    };
    const jouer = () => {
      if (!mesurer()) return;
      remettre();
      peindre();
      const ouverts = bacs.filter((b) => b.accepte);
      if (!ouverts.length) return;
      if (ctx.mouvementReduit()) return poserAuRepos();
      scenario = { t0: horloge, bacs: [ouverts.at(-1), ouverts[0]] };
      animer();
    };
    // repos : l'objet est tenu en l'air, en route vers un bac compatible
    const poserAuRepos = () => {
      if (!mesurer()) return;
      remettre();
      const b = bacs.find((x) => x.accepte);
      if (!b) return peindre();
      pos.leve = 1;
      pos.x = but.x = b.x * 0.3;
      pos.y = but.y = b.y * 0.22;
      for (const x of bacs) x.v = viser(x);
      peindre();
    };

    const ecoute = new AbortController();
    const o = { signal: ecoute.signal };
    racine.addEventListener("fx-accueil-repos", poserAuRepos, o);
    racine.addEventListener("fx-accueil-scenario", jouer, o);
    const ici = (e) => { const b = scene.getBoundingClientRect(), z = b.width / scene.offsetWidth || 1; return { x: (e.clientX - b.left) / z, y: (e.clientY - b.top) / z }; };
    objet.addEventListener("pointerdown", (e) => {
      if (e.button !== 0) return;
      e.preventDefault();
      mesurer();
      const p = ici(e);
      const fige = !image && pos.leve > 0.99 ? { x: pos.x, y: pos.y } : null;
      if (scenario || avale) remettre();
      saisir({ id: e.pointerId, dx: p.x - pos.x, dy: p.y - pos.y });
      if (fige) { Object.assign(pos, fige, { leve: 1 }); prise.dx = p.x - fige.x; prise.dy = p.y - fige.y; }
      but = { x: pos.x, y: pos.y };
      try { objet.setPointerCapture(e.pointerId); } catch {}
    }, o);
    objet.addEventListener("pointermove", (e) => {
      if (prise?.id !== e.pointerId) return;
      const p = ici(e);
      but = { x: p.x - prise.dx, y: p.y - prise.dy };
      animer();
    }, o);
    objet.addEventListener("pointerup", (e) => { if (prise?.id === e.pointerId) lacher(true); }, o);
    objet.addEventListener("pointercancel", (e) => { if (prise?.id === e.pointerId) lacher(false); }, o);
    objet.addEventListener("keydown", (e) => {
      const dir = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
      if (e.key === " " || e.key === "Enter") {
        e.preventDefault();
        if (e.repeat) return;
        mesurer();
        if (prise?.clavier) lacher(true);
        else saisir({ clavier: true });
      } else if (e.key === "Escape" && prise) { e.preventDefault(); e.stopPropagation(); lacher(false); }
      else if (dir && prise?.clavier) {
        e.preventDefault();
        const vers = bacs.filter((b) => b.accepte && b.x * dir[0] + b.y * dir[1] > 0).sort((a, b) => Math.hypot(a.x - but.x, a.y - but.y) - Math.hypot(b.x - but.x, b.y - but.y))[0];
        if (vers) but = { x: vers.x, y: vers.y - vers.h * 0.12 };
        animer();
      }
    }, o);
    objet.addEventListener("blur", () => { if (prise?.clavier) lacher(false); }, o);

    objet.tabIndex = 0;
    objet.setAttribute("role", "button");
    const appliquer = () => racine.style.setProperty("--fx-accueil-couleur", r.couleur);
    appliquer();
    if (mesurer()) { remettre(); peindre(); }

    return {
      regler(p) {
        r = { ...r, ...p };
        appliquer();
        if (!image && mesurer()) { for (const b of bacs) b.v = viser(b); peindre(); }
      },
      rejouer: jouer,
      detruire() {
        ecoute.abort();
        arreter();
        for (const a of ["role", "tabindex", "aria-pressed"]) objet.removeAttribute(a);
        for (const k of ["transform", "box-shadow", "opacity", "z-index"]) objet.style.removeProperty(k);
        for (const b of bacs) {
          b.el.style.removeProperty("--fx-accueil-vif");
          for (const x of [b.dos, b.rabat]) for (const k of ["transform", "filter", "opacity"]) x.style.removeProperty(k);
        }
        racine.classList.remove("fx-accueil", "fx-accueil-tenu");
        racine.style.removeProperty("--fx-accueil-couleur");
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
