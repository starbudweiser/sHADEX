/**
 * duplication-mitose : dupliquer un objet le fait se diviser. Le corps de la carte est un seul tracé
 * fermé dont les bords haut et bas se creusent jusqu'au col, puis deux tracés qui se détendent.
 * Tout est une fonction du temps : la division se rejoue à l'envers pour annuler.
 */

const CSS = `
.fx-mitose{--fx-mitose-ton:var(--fx-mitose-couleur)}
[data-theme="light"] .fx-mitose{--fx-mitose-ton:color-mix(in srgb,var(--fx-mitose-couleur) 58%,#8a3f00)}
.fx-mitose [data-fx-scene]{position:relative}
.fx-mitose [data-fx-objet]{position:absolute;left:50%;top:50%;background:none!important;box-shadow:none!important;border-color:transparent!important;outline:none;cursor:pointer;will-change:transform}
.fx-mitose [data-fx-corps]{position:absolute;left:50%;top:50%;width:1px;height:1px;overflow:visible;pointer-events:none}
.fx-mitose [data-fx-ombre]{fill:#000;opacity:.34;filter:blur(calc(var(--fx-mitose-h,200px) * .06))}
[data-theme="light"] .fx-mitose [data-fx-ombre]{fill:#5a3d12;opacity:.2}
.fx-mitose [data-fx-peau]{fill:var(--surface-raised);stroke:var(--border-strong);stroke-width:1}
.fx-mitose [data-fx-marque]{fill:none;stroke-width:2}
.fx-mitose [data-fx-marque][data-eteint]{transition:opacity .5s ease}
.fx-mitose [data-fx-objet]:focus-visible{outline:2px solid var(--text-strong)!important;outline-offset:3px}
`;

const borner = (a, b = 0, c = 1) => Math.max(b, Math.min(c, a));
const doux = (u) => u * u * u * (u * (6 * u - 15) + 10);

export const effet = {
  id: "duplication-mitose",
  version: 1,
  nom: "Duplication par division",
  famille: "transition",
  resume: "L'objet dupliqué s'étire, se pince et se sépare : on voit la copie et d'où elle vient.",
  role: "Lever le doute après une duplication. La copie sort de l'original sous les yeux et garde un moment un liseré chaud ; annuler les fait se rejoindre.",
  usages: ["Dupliquer une carte ou un calque", "Copier un événement dans un agenda", "Scinder une tâche en deux"],
  origine: "sHADEX",
  themes: ["sombre", "clair"],
  cibles: ["[data-fx-scene]", "[data-fx-objet]"],
  icone: "<path d=\"M12 10.5C10.8 7.8 9.8 5 7 5H5.5A2.5 2.5 0 0 0 3 7.5v9A2.5 2.5 0 0 0 5.5 19H7c2.8 0 3.8-2.8 5-5.5 1.2 2.7 2.2 5.5 5 5.5h1.5a2.5 2.5 0 0 0 2.5-2.5v-9A2.5 2.5 0 0 0 18.5 5H17c-2.8 0-3.8 2.8-5 5.5z\"/>",
  parametres: [
    { cle: "duree", nom: "Durée de l'étirement", type: "plage", min: 0.4, max: 1.8, pas: 0.05, defaut: 0.95, unite: "s" },
    { cle: "rebond", nom: "Rebond après la séparation", type: "plage", min: 0, max: 1, pas: 0.05, defaut: 0.5 },
    { cle: "marque", nom: "Liseré de la copie", type: "plage", min: 0, max: 5, pas: 0.5, defaut: 2, unite: "s" },
    { cle: "couleur", nom: "Couleur", type: "couleur", defaut: "#fbbf24" },
  ],
  cout: { repos: "Aucun calcul.", actif: "Un tracé vectoriel d'environ 120 points recalculé à chaque image, pendant une seconde et demie.", gpu: "Faible, une ombre floutée sous la carte." },
  mouvementReduit: "La copie apparaît directement à sa place, avec son liseré.",
  swift: { piste: "SwiftUI : une Shape animable (animatableData = progression) dont path(in:) trace le contour creusé, puis deux sous-tracés après la rupture ; TimelineView ou withAnimation(.spring) pour la détente, contenu dupliqué par matchedGeometryEffect et masqué par la même Shape.", fichier: "swiftui.swift" },
  textes: {
    en: { nom: "Split to duplicate", resume: "The duplicated object stretches, pinches and parts: you see the copy and where it came from.", role: "Remove any doubt after duplicating. The copy comes out of the original before your eyes and keeps a warm edge for a while; undoing brings them back together.", usages: ["Duplicate a card or a layer", "Copy a calendar event", "Split a task in two"], cout: { repos: "No work.", actif: "A vector path of about 120 points recomputed each frame for a second and a half.", gpu: "Low, one blurred shadow under the card." }, mouvementReduit: "The copy appears straight in place, with its warm edge.", parametres: { duree: "Stretch time", rebond: "Bounce after parting", marque: "Edge on the copy", couleur: "Colour" } },
    es: { nom: "Duplicar por división", resume: "El objeto duplicado se estira, se estrecha y se separa: se ve cuál es la copia y de dónde sale.", role: "Quitar la duda después de duplicar. La copia sale del original a la vista y conserva un rato un borde cálido; al deshacer, vuelven a unirse.", usages: ["Duplicar una tarjeta o una capa", "Copiar un evento de la agenda", "Dividir una tarea en dos"], cout: { repos: "Sin cálculo.", actif: "Un trazado vectorial de unos 120 puntos recalculado en cada fotograma durante segundo y medio.", gpu: "Bajo, una sombra desenfocada bajo la tarjeta." }, mouvementReduit: "La copia aparece directamente en su sitio, con su borde cálido.", parametres: { duree: "Duración del estiramiento", rebond: "Rebote tras separarse", marque: "Borde de la copia", couleur: "Color" } },
    it: { nom: "Duplicazione per divisione", resume: "L'oggetto duplicato si allunga, si strozza e si separa: si vede la copia e da dove viene.", role: "Togliere ogni dubbio dopo una duplicazione. La copia esce dall'originale sotto gli occhi e conserva per un po' un bordo caldo; annullando si ricongiungono.", usages: ["Duplicare una scheda o un livello", "Copiare un evento in agenda", "Dividere un'attività in due"], cout: { repos: "Nessun calcolo.", actif: "Un tracciato vettoriale di circa 120 punti ricalcolato a ogni fotogramma per un secondo e mezzo.", gpu: "Basso, un'ombra sfocata sotto la scheda." }, mouvementReduit: "La copia appare direttamente al suo posto, con il bordo caldo.", parametres: { duree: "Durata dell'allungamento", rebond: "Rimbalzo dopo la separazione", marque: "Bordo della copia", couleur: "Colore" } },
  },
  vue: {
    html: `<div class="dm-scene" data-fx-scene><div class="dm-carte" data-fx-objet><img src="${new URL("../../labo/illustrations/objet.jpg", import.meta.url)}" alt="" draggable="false"><i></i><i></i></div></div>`,
    css: `.vg-duplication-mitose .dm-scene{width:206px;height:112px}
.vg-duplication-mitose .dm-carte{box-sizing:border-box;width:92px;height:112px;padding:7px;border-radius:15px;background:var(--surface-raised)}
.vg-duplication-mitose .dm-carte img{height:66px;border-radius:9px}
.vg-duplication-mitose .dm-carte i{display:block;height:5px;margin:10px auto 0;width:40px;border-radius:3px;background:var(--text-muted);opacity:.6}
.vg-duplication-mitose .dm-carte i+i{width:24px;margin-top:6px;opacity:.32}
.vg-duplication-mitose.grande .dm-scene{width:440px;height:236px}
.vg-duplication-mitose.grande .dm-carte{width:196px;height:236px;padding:14px;border-radius:28px}
.vg-duplication-mitose.grande .dm-carte img{height:142px;border-radius:16px}
.vg-duplication-mitose.grande .dm-carte i{height:9px;margin-top:20px;width:84px;border-radius:5px}
.vg-duplication-mitose.grande .dm-carte i+i{width:50px;margin-top:12px}`,
    repos: (racine) => racine.dispatchEvent(new CustomEvent("fx-mitose-repos")),
    jouer: (racine) => racine.dispatchEvent(new CustomEvent("fx-mitose-scenario")),
  },

  monter(racine, reglages, ctx) {
    const liberer = injecter("fx-mitose-css", CSS);
    racine.classList.add("fx-mitose");
    let r = { ...reglages };
    const scene = racine.querySelector("[data-fx-scene]");
    const original = scene.querySelector("[data-fx-objet]");
    const copie = original.cloneNode(true);
    copie.setAttribute("aria-hidden", "true");
    const NS = "http://www.w3.org/2000/svg";
    const marqueId = `fx-mitose-${Math.random().toString(36).slice(2, 8)}`;
    const calque = (html) => {
      const s = document.createElementNS(NS, "svg");
      s.setAttribute("data-fx-corps", "");
      s.setAttribute("aria-hidden", "true");
      s.innerHTML = html;
      return s;
    };
    const dessous = calque(`<path data-fx-ombre/><path data-fx-peau/>`);
    const dessus = calque(`<defs><linearGradient id="${marqueId}" gradientUnits="userSpaceOnUse" y1="0" y2="0"><stop offset="0" style="stop-color:var(--fx-mitose-ton)" stop-opacity="0"/><stop offset="1" style="stop-color:var(--fx-mitose-ton)"/></linearGradient></defs><path data-fx-marque stroke="url(#${marqueId})"/>`);
    scene.prepend(dessous);
    scene.append(copie, dessus);
    const [ombre, peau] = dessous.children;
    const degrade = dessus.querySelector("linearGradient"), marque = dessus.querySelector("[data-fx-marque]");

    let L = 0, H = 0, R = 0, ecart = 0, marge = 0;
    let t = 0, sens = 0, image = 0, avant = 0, minuterie = 0, fige = false;
    const DETENTE = 0.75;
    const rupture = () => r.duree;
    const fin = () => r.duree + DETENTE;

    const mesurer = () => {
      L = original.offsetWidth;
      H = original.offsetHeight;
      R = parseFloat(getComputedStyle(original).borderTopLeftRadius) || 12;
      marge = parseFloat(getComputedStyle(original).paddingLeft) || 0;
      ecart = Math.max(8, scene.offsetWidth - 2 * L);
      racine.style.setProperty("--fx-mitose-h", `${H}px`);
      return L > 0;
    };

    /** géométrie à l'instant t : écartement des centres, demi-hauteur du col, forme du creux */
    const etat = () => {
      const tb = rupture(), sb = L * 1.05;
      if (t < tb) {
        const q = t / tb, g = borner((q - 0.16) / 0.84);
        const e = 0.55 * doux(q) + 0.45 * Math.sin((q * Math.PI) / 2) ** 1.6;
        return { s: sb * e, col: (H / 2) * Math.cos((g * Math.PI) / 2) ** 0.9, creux: L * (0.2 + 0.2 * g), g, rompu: false };
      }
      const u = t - tb, amorti = 13 - 7 * r.rebond, w = 6 + 12 * r.rebond;
      const ressort = Math.exp(-amorti * u) * (Math.cos(w * u) + (amorti / w) * Math.sin(w * u));
      const a = Math.exp(-(17 - 7 * r.rebond) * u) * Math.cos((10 + 13 * r.rebond) * u);
      // le reste d'oscillation est éteint avant la fin pour un arrêt sans à-coup
      const eteint = 1 - doux(borner((u - DETENTE * 0.6) / (DETENTE * 0.4)));
      return { s: L + ecart + (sb - L - ecart) * ressort * eteint, a: a * eteint, creux: L * 0.4, g: 1, rompu: true };
    };

    const N = 34;
    /** bord intérieur haut d'une moitié, du col vers l'extérieur : points [x, y] côté droit, y compté vers le haut */
    const bordInterieur = (e) => {
      const p = [];
      for (let i = 0; i <= N; i++) {
        const u = i / N, k = u * u * (3 - 2 * u);
        if (!e.rompu) p.push([e.creux * u, e.col + (H / 2 - e.col) * k]);
        else {
          const y = (H / 2) * k, xe = e.s / 2 - L / 2, dy = y - (H / 2 - R);
          const droit = xe + (dy > 0 ? R - Math.sqrt(Math.max(0, R * R - dy * dy)) : 0);
          // pointe d'étirement, arrondie de plus en plus à mesure qu'elle se rétracte
          const rond = 0.004 + 0.5 * borner(1 - e.a), v = Math.min(1, Math.hypot(k, rond * (1 - k)));
          p.push([droit + (e.creux * (0.5 - Math.sin(Math.asin(1 - 2 * v) / 3)) - droit) * e.a, y]);
        }
      }
      return p;
    };
    const f = (x) => x.toFixed(2);
    // extrémité arrondie d'une carte, parcourue du haut vers le bas (c = 1 à droite, -1 à gauche)
    const bout = (x, c) => { const s = c > 0 ? 1 : 0; return `L${f(c * (x - R))} ${f(-H / 2)}A${R} ${R} 0 0 ${s} ${f(c * x)} ${f(-H / 2 + R)}L${f(c * x)} ${f(H / 2 - R)}A${R} ${R} 0 0 ${s} ${f(c * (x - R))} ${f(H / 2)}`; };
    const ligne = (pts, c, signe) => pts.map(([x, y]) => `L${f(c * x)} ${f(-signe * y)}`).join("");

    const peindre = () => {
      const e = etat(), pts = bordInterieur(e), x = e.s / 2 + L / 2;
      const inverse = [...pts].reverse();
      const moitie = (c) => `M${f(c * pts[0][0])} ${f(-pts[0][1])}${ligne(pts.slice(1), c, 1)}${bout(x, c)}${ligne(inverse, c, -1)}`;
      // avant la rupture : un seul contour, parcouru dans le sens horaire depuis le haut à gauche
      const corps = e.rompu ? `${moitie(1)}Z${moitie(-1)}Z`
        : `M${f(-pts[N][0])} ${f(-H / 2)}${ligne(inverse, -1, 1)}${ligne(pts.slice(1), 1, 1)}${bout(x, 1)}${ligne(inverse, 1, -1)}${ligne(pts.slice(1), -1, -1)}L${f(-x + R)} ${f(H / 2)}A${R} ${R} 0 0 1 ${f(-x)} ${f(H / 2 - R)}L${f(-x)} ${f(-H / 2 + R)}A${R} ${R} 0 0 1 ${f(-x + R)} ${f(-H / 2)}Z`;
      peau.setAttribute("d", corps);
      ombre.setAttribute("d", corps);
      ombre.setAttribute("transform", `translate(${f(H * 0.015)} ${f(H * 0.06)})`);
      marque.setAttribute("d", moitie(1) + (e.rompu ? "Z" : ""));
      degrade.setAttribute("x1", f(e.rompu ? -9999 : e.creux * 0.2));
      degrade.setAttribute("x2", f(e.rompu ? -9998 : e.creux + L * 0.5));
      if (!marque.dataset.eteint) marque.style.opacity = f(borner(e.g * 1.3 - 0.15));

      // contenu : les deux exemplaires glissent l'un sur l'autre, chacun coupé net sur la ligne médiane,
      // et gardent leur marge intérieure le long du creux
      const sol = [];
      for (let i = 0; i <= N; i++) {
        const [ax, ay] = pts[Math.max(0, i - 1)], [bx, by] = pts[Math.min(N, i + 1)], l = Math.hypot(bx - ax, by - ay) || 1;
        const qx = pts[i][0] + ((by - ay) / l) * marge, qy = pts[i][1] - ((bx - ax) / l) * marge;
        if (qy > 0.2 && (!sol.length || qx >= sol.at(-1)[0] - 0.01 || e.rompu)) sol.push([qx, qy]);
      }
      // la jointure reste invisible tant que l'écart tient en quelques pixels, puis un trait fin la marque
      const trait = Math.min(2, H * 0.013) * doux(borner((e.s - 4) / 14)), ouvert = !e.rompu && e.col > marge + 0.2;
      for (const [el, c] of [[original, -1], [copie, 1]]) {
        const cx = (c * e.s) / 2;
        el.style.transform = `translate(-50%,-50%) translateX(${f(cx)}px)`;
        if (t <= 0 || t >= fin()) { el.style.clipPath = ""; continue; }
        const vers = ([px, py], s) => `${f(c * px - cx + L / 2)} ${f(H / 2 - s * py)}`;
        const milieu = trait / 2;
        const bord = ouvert ? [[milieu, sol[0]?.[1] ?? 0], ...sol.filter((p) => p[0] > milieu)] : sol;
        const [, yh] = bord.at(-1) ?? [0, 0];
        el.style.clipPath = bord.length ? `path("M${[...bord, [x, yh]].map((p) => vers(p, 1)).join("L")}L${[[x, yh], ...[...bord].reverse()].map((p) => vers(p, -1)).join("L")}Z")` : "";
      }
      copie.style.visibility = t > 0 ? "" : "hidden";
    };

    const arreter = () => { cancelAnimationFrame(image); image = 0; };
    const animer = () => { if (!image) { avant = 0; image = requestAnimationFrame(avancer); } };
    function avancer(h) {
      const debut = performance.now();
      const dt = avant ? Math.min(0.034, (h - avant) / 1000) : 1 / 60;
      avant = h;
      // au retour, la détente se rembobine vite : seule la fusion se regarde
      t = borner(t + sens * dt * (sens < 0 && t > rupture() + 0.12 ? 3 : 1), 0, fin());
      peindre();
      ctx.compter(performance.now() - debut);
      image = t > 0 && t < fin() ? requestAnimationFrame(avancer) : 0;
      if (!image) finir();
    }
    const finir = () => {
      sens = 0;
      fige = false;
      const deux = t > 0;
      if (deux) copie.removeAttribute("aria-hidden"); else copie.setAttribute("aria-hidden", "true");
      copie.tabIndex = deux ? 0 : -1;
      clearTimeout(minuterie);
      if (deux) minuterie = setTimeout(() => { marque.dataset.eteint = "1"; marque.style.opacity = "0"; }, Math.max(0, (r.marque - DETENTE) * 1000));
      scene.dispatchEvent(new CustomEvent(deux ? "fx-duplique" : "fx-reuni", { bubbles: true }));
    };
    const lancer = (dir) => {
      if (!mesurer()) return;
      clearTimeout(minuterie);
      delete marque.dataset.eteint;
      sens = dir;
      // la copie va disparaître : le clavier revient à l'original
      if (dir < 0 && document.activeElement === copie) original.focus({ preventScroll: true });
      if (ctx.mouvementReduit()) { arreter(); t = dir > 0 ? fin() : 0; peindre(); finir(); }
      else animer();
    };
    const basculer = () => lancer(sens > 0 || (!sens && t >= fin()) ? -1.5 : 1);

    const scenario = () => {
      arreter();
      if (!mesurer()) return;
      fige = false;
      t = 0;
      sens = 0;
      peindre();
      lancer(1);
    };
    const ecoute = new AbortController();
    const o = { signal: ecoute.signal };
    // repos : la division est suspendue juste avant la rupture
    racine.addEventListener("fx-mitose-repos", () => {
      arreter();
      clearTimeout(minuterie);
      if (!mesurer()) return;
      delete marque.dataset.eteint;
      fige = !ctx.mouvementReduit();
      t = fige ? rupture() * 0.9 : fin();
      sens = 0;
      peindre();
    }, o);
    racine.addEventListener("fx-mitose-scenario", scenario, o);
    for (const el of [original, copie]) {
      el.setAttribute("role", "button");
      el.addEventListener("click", basculer, o);
      el.addEventListener("keydown", (e) => {
        if (e.key !== "Enter" && e.key !== " " && !((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "d")) return;
        e.preventDefault();
        if (!e.repeat) basculer();
      }, o);
    }
    original.tabIndex = 0;
    copie.tabIndex = -1;
    const appliquer = () => racine.style.setProperty("--fx-mitose-couleur", r.couleur);
    appliquer();
    if (mesurer()) peindre();

    return {
      regler(p) {
        r = { ...r, ...p };
        appliquer();
        if (image) return;
        if (fige) t = rupture() * 0.9; else if (t > 0) t = fin();
        if (mesurer()) peindre();
      },
      rejouer: scenario,
      detruire() {
        ecoute.abort();
        arreter();
        clearTimeout(minuterie);
        for (const x of [copie, dessous, dessus]) x.remove();
        for (const k of ["transform", "clip-path", "visibility"]) original.style.removeProperty(k);
        for (const a of ["role", "tabindex"]) original.removeAttribute(a);
        if (!original.getAttribute("style")) original.removeAttribute("style");
        racine.classList.remove("fx-mitose");
        for (const k of ["couleur", "h"]) racine.style.removeProperty(`--fx-mitose-${k}`);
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
