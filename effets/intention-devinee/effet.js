/**
 * intention-devinee : la vitesse et la direction du curseur désignent la cible probable,
 * préparée discrètement avant l'arrivée.
 * Cibles : [data-fx-cible]. La cible préparée porte data-fx-prete et l'événement "fx:intention"
 * (detail { cible, precedente }) permet à l'application de précharger son contenu.
 * Hystérésis : une rivale doit dépasser la cible tenue d'une marge et le rester un instant.
 * Aucun rAF ; un seul délai après le dernier mouvement, rien au repos.
 * Point simulé (démonstration, tests) : CustomEvent "fx:intention-point" { x, y, t } sur la racine.
 * Contrat : dev/docs/CONTRAT_EFFET.md.
 */

const CSS = `
.fx-intention [data-fx-cible]{transition:background-color .22s ease,box-shadow .22s ease,transform .22s cubic-bezier(.2,.8,.25,1)}
.fx-intention [data-fx-cible].fx-intention-prete{background-color:color-mix(in srgb,var(--accent-fill) var(--fx-intention-teinte,12%),var(--surface));box-shadow:0 0 0 1px color-mix(in srgb,var(--accent-fill) 70%,var(--border)),0 4px 12px rgb(0 0 0/.14);transform:translateY(-1px)}
.fx-intention-trace{position:absolute;left:0;top:0;width:100%;height:100%;overflow:visible;pointer-events:none;opacity:0;transition:opacity .3s ease;z-index:5}
.fx-intention-trace.vu{opacity:var(--fx-intention-trace,.35);transition-duration:.15s}
.fx-intention-trace line{stroke:var(--text-strong);stroke-width:1.5;stroke-dasharray:3 5;stroke-linecap:round}
.fx-intention-trace circle{fill:none;stroke:var(--text-strong);stroke-width:1.5}
[data-fx-reduit] .fx-intention [data-fx-cible],.fx-intention[data-fx-reduit] [data-fx-cible]{transition:none;transform:none}
[data-fx-reduit] .fx-intention-trace,[data-fx-reduit].fx-intention .fx-intention-trace{display:none}
`;

const borne = (v, a, b) => Math.min(b, Math.max(a, v));

export const effet = {
  id: "intention-devinee",
  version: 1,
  labo: true,
  nom: "Intention devinée",
  famille: "retour",
  resume: "La cible que vise le curseur se prépare avant qu'il arrive.",
  role: "Lire la trajectoire du curseur pour mettre en avant, et précharger, le bouton ou la ligne visée avant le survol.",
  usages: ["Barre d'actions", "Liste dont le détail se précharge", "Grille de choix"],
  origine: "sHADEX",
  themes: ["sombre", "clair"],
  cibles: ["[data-fx-cible]"],
  icone: `<rect x="13" y="4" width="8" height="6" rx="1.5"/><path d="M4 19l1.5-1.5M8 15l1.500-1.5M11.500 11.500L13 10"/>`,
  parametres: [
    { cle: "anticipation", nom: "Anticipation", type: "plage", min: 150, max: 600, pas: 10, defaut: 320, unite: "ms" },
    { cle: "fermete", nom: "Fermeté du choix", type: "plage", min: 0, max: 80, pas: 5, defaut: 30, unite: "%" },
    { cle: "teinte", nom: "Intensité de la préparation", type: "plage", min: 4, max: 30, pas: 1, defaut: 12, unite: "%" },
    { cle: "trace", nom: "Tracé de prévision", type: "plage", min: 0, max: 80, pas: 5, defaut: 35, unite: "%" },
  ],
  cout: {
    repos: "Aucun calcul.",
    actif: "Un calcul de distance par cible à chaque mouvement du curseur.",
    gpu: "Composition pendant les transitions. Très faible.",
  },
  mouvementReduit: "La cible visée change de teinte sans transition ni soulèvement, sans tracé.",
  swift: {
    piste: "SwiftUI : .onContinuousHover sur le conteneur, vitesse calculée sur les 80 dernières ms ; les cadres des cibles viennent d'une PreferenceKey avec GeometryReader. La cible retenue reçoit un fond Color.accentColor.opacity(0.12) et déclenche le préchargement dans .task(id:). Tracé avec un Path en pointillé dans .overlay.",
    fichier: "swiftui.swift",
  },
  textes: {
    en: {
      nom: "Guessed intent",
      resume: "The target the cursor is heading for gets ready before it arrives.",
      role: "Read the cursor path to highlight, and preload, the button or row being aimed at before hover.",
      usages: ["Action bar", "List with preloaded details", "Grid of choices"],
      cout: { repos: "No computation.", actif: "One distance calculation per target on each cursor move.", gpu: "Compositing during transitions. Very low." },
      mouvementReduit: "The aimed target changes tint with no transition, lift or path.",
      parametres: { anticipation: "Look-ahead", fermete: "Choice steadiness", teinte: "Preparation strength", trace: "Predicted path" },
    },
    es: {
      nom: "Intención adivinada",
      resume: "El destino al que apunta el cursor se prepara antes de que llegue.",
      role: "Leer la trayectoria del cursor para destacar, y precargar, el botón o la fila antes de pasar por encima.",
      usages: ["Barra de acciones", "Lista con detalle precargado", "Cuadrícula de opciones"],
      cout: { repos: "Ningún cálculo.", actif: "Un cálculo de distancia por destino en cada movimiento del cursor.", gpu: "Composición durante las transiciones. Muy baja." },
      mouvementReduit: "El destino cambia de tono sin transición, elevación ni trazo.",
      parametres: { anticipation: "Anticipación", fermete: "Firmeza de la elección", teinte: "Intensidad de la preparación", trace: "Trazo previsto" },
    },
    it: {
      nom: "Intenzione indovinata",
      resume: "Il bersaglio verso cui va il cursore si prepara prima che arrivi.",
      role: "Leggere la traiettoria del cursore per evidenziare, e precaricare, il pulsante o la riga prima del passaggio.",
      usages: ["Barra delle azioni", "Elenco con dettaglio precaricato", "Griglia di scelte"],
      cout: { repos: "Nessun calcolo.", actif: "Un calcolo di distanza per bersaglio a ogni movimento del cursore.", gpu: "Composizione durante le transizioni. Molto bassa." },
      mouvementReduit: "Il bersaglio cambia tinta senza transizioni, sollevamento né tracciato.",
      parametres: { anticipation: "Anticipo", fermete: "Fermezza della scelta", teinte: "Intensità della preparazione", trace: "Tracciato previsto" },
    },
  },
  vue: {
    html: `<div class="id-grille">${Array.from({ length: 6 }, () => `<button type="button" class="id-choix" data-fx-cible aria-label="Choix"><i></i><i></i></button>`).join("")}</div><svg class="id-curseur" viewBox="0 0 16 22" aria-hidden="true"><path d="M1 1v17l4.500-4 3 7 3-1.300-3-6.700h6z"/></svg>`,
    css: `
.vg-intention-devinee .id-grille{display:grid;grid-template-columns:repeat(3,1fr);gap:18px 10px;width:84%;margin-bottom:44px}
.vg-intention-devinee .id-choix{display:flex;flex-direction:column;align-items:flex-start;gap:6px;padding:12px 9px;border:0;border-radius:9px;background:var(--surface);box-shadow:0 0 0 1px var(--border)}
.vg-intention-devinee .id-choix:focus-visible{outline:2px solid var(--accent-fill);outline-offset:2px}
.vg-intention-devinee .id-choix i{display:block;height:6px;width:80%;border-radius:3px;background:var(--text-strong)}
.vg-intention-devinee .id-choix i+i{width:50%;background:var(--text-muted);opacity:.65}
.vg-intention-devinee .id-curseur{position:absolute;left:0;top:0;width:13px;height:18px;fill:var(--text-strong);stroke:var(--bg);pointer-events:none;z-index:6}
.vg-intention-devinee.grande .id-grille{width:min(80%,480px);gap:44px 22px;margin-bottom:100px}
.vg-intention-devinee.grande .id-choix{gap:11px;padding:24px 18px;border-radius:13px}
.vg-intention-devinee.grande .id-choix i{height:10px;border-radius:5px}
.vg-intention-devinee.grande:hover .id-curseur{opacity:0}`,
    repos: (racine) => requestAnimationFrame(() => parcourir(racine, false)),
    jouer: (racine) => parcourir(racine, true),
    force: { teinte: 20, trace: 55, anticipation: 420 },
  },

  monter(racine, reglages, ctx) {
    const liberer = injecter("fx-intention-devinee-css", CSS);
    racine.classList.add("fx-intention");
    const positionPosee = getComputedStyle(racine).position === "static";
    if (positionPosee) racine.style.position = "relative";
    const NS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("class", "fx-intention-trace");
    svg.setAttribute("aria-hidden", "true");
    const trait = svg.appendChild(document.createElementNS(NS, "line"));
    const point = svg.appendChild(document.createElementNS(NS, "circle"));
    point.setAttribute("r", "4");
    racine.appendChild(svg);

    let r = { ...reglages };
    let points = [];
    let tenue = null;
    let rivale = null;
    let depuis = 0;
    let delai = 0;

    const cibles = () => Array.from(racine.querySelectorAll("[data-fx-cible]"))
      .filter((el) => !el.disabled && el.getAttribute("aria-disabled") !== "true" && el.getClientRects().length);
    const preparer = (el) => {
      if (el === tenue) return;
      const precedente = tenue;
      precedente?.classList.remove("fx-intention-prete");
      precedente?.removeAttribute("data-fx-prete");
      tenue = el;
      el?.classList.add("fx-intention-prete");
      el?.setAttribute("data-fx-prete", "");
      racine.dispatchEvent(new CustomEvent("fx:intention", { bubbles: true, detail: { cible: el, precedente } }));
    };
    const cacher = () => svg.classList.remove("vu");
    const oublier = () => {
      clearTimeout(delai);
      points = [];
      rivale = null;
      cacher();
    };

    /* note d'une cible vue depuis p, à la vitesse v : 0 = hors de portée, 2 = curseur dessus */
    const noter = (b, p, v, vitesse) => {
      if (p.x >= b.left && p.x <= b.right && p.y >= b.top && p.y <= b.bottom) return 2;
      if (vitesse < 0.08) return 0;
      const dx = borne(p.x, b.left, b.right) - p.x;
      const dy = borne(p.y, b.top, b.bottom) - p.y;
      const distance = Math.hypot(dx, dy);
      const portee = vitesse * r.anticipation + 24;
      if (distance > portee * 1.6) return 0;
      const cx = (b.left + b.right) / 2 - p.x;
      const cy = (b.top + b.bottom) / 2 - p.y;
      const ecart = (x, y) => Math.acos(borne((x * v.x + y * v.y) / ((Math.hypot(x, y) || 1) * vitesse), -1, 1));
      const bord = ecart(dx, dy);
      if (bord > 1.2) return 0;
      const centre = ecart(cx, cy);
      /* à alignement comparable, la plus proche l'emporte */
      return (Math.exp(-((centre / 0.55) ** 2)) * 0.6 + Math.exp(-((bord / 0.35) ** 2)) * 0.4) / (1 + distance / portee);
    };

    const tracer = (p, b) => {
      const boite = racine.getBoundingClientRect();
      const ex = boite.width / (racine.offsetWidth || boite.width) || 1;
      const ey = boite.height / (racine.offsetHeight || boite.height) || 1;
      const x = (n) => (n - boite.left) / ex - racine.clientLeft;
      const y = (n) => (n - boite.top) / ey - racine.clientTop;
      const bx = borne((b.left + b.right) / 2, b.left + 8, b.right - 8);
      const by = borne(p.y, b.top + 6, b.bottom - 6);
      trait.setAttribute("x1", x(p.x));
      trait.setAttribute("y1", y(p.y));
      trait.setAttribute("x2", x(bx));
      trait.setAttribute("y2", y(by));
      point.setAttribute("cx", x(bx));
      point.setAttribute("cy", y(by));
      svg.classList.add("vu");
    };

    const suivre = (x, y, t) => {
      clearTimeout(delai);
      const p = { x, y, t };
      points.push(p);
      points = points.filter((q) => t - q.t <= 90);
      const a = points[0];
      const dt = t - a.t;
      const v = dt > 8 ? { x: (x - a.x) / dt, y: (y - a.y) / dt } : { x: 0, y: 0 };
      const vitesse = Math.hypot(v.x, v.y);
      let meilleure = null;
      let note = 0;
      let noteTenue = 0;
      for (const el of cibles()) {
        const n = noter(el.getBoundingClientRect(), p, v, vitesse);
        if (el === tenue) noteTenue = n;
        if (n > note) { note = n; meilleure = el; }
      }
      if (note === 2) {
        preparer(meilleure);
        rivale = null;
      } else if (meilleure && meilleure !== tenue && note > 0.3 && note > noteTenue * (1 + r.fermete / 100)) {
        if (rivale !== meilleure) { rivale = meilleure; depuis = t; }
        if (t - depuis >= 40 + r.fermete) { preparer(meilleure); rivale = null; }
      } else rivale = null;
      if (tenue?.isConnected && note !== 2 && vitesse >= 0.08 && r.trace > 0) tracer(p, tenue.getBoundingClientRect());
      else cacher();
      if (racine.hasAttribute("data-fx-fige")) return;
      /* à l'arrêt : le tracé s'efface ; loin de tout, la préparation finit par se relâcher */
      delai = setTimeout(() => {
        cacher();
        points = [];
        rivale = null;
        const sur = cibles().find((el) => noter(el.getBoundingClientRect(), p, v, 0) === 2);
        if (sur) preparer(sur);
        else delai = setTimeout(() => preparer(null), 800);
      }, 140);
    };

    const ecoutes = {
      pointermove: (e) => {
        if (e.pointerType === "touch") return;
        racine.removeAttribute("data-fx-fige");
        suivre(e.clientX, e.clientY, e.timeStamp);
      },
      pointerleave: () => { oublier(); preparer(null); },
      "fx:intention-point": (e) => suivre(e.detail.x, e.detail.y, e.detail.t),
      /* clavier : aucune prévision, la cible qui a le focus est celle qu'on prépare */
      focusin: (e) => {
        const el = e.target.closest?.("[data-fx-cible]");
        if (el && el.matches(":focus-visible") && cibles().includes(el)) { oublier(); preparer(el); }
      },
      focusout: (e) => { if (tenue && e.target === tenue && !racine.contains(e.relatedTarget)) preparer(null); },
    };
    for (const [n, f] of Object.entries(ecoutes)) racine.addEventListener(n, f);
    const appliquer = () => {
      racine.style.setProperty("--fx-intention-teinte", `${r.teinte}%`);
      racine.style.setProperty("--fx-intention-trace", String(r.trace / 100));
      if (!r.trace) cacher();
    };
    appliquer();
    return {
      regler(n) {
        r = { ...r, ...n };
        appliquer();
      },
      rejouer() {
        const l = cibles();
        if (l.length) preparer(l[(l.indexOf(tenue) + 1) % l.length]);
      },
      detruire() {
        oublier();
        for (const [n, f] of Object.entries(ecoutes)) racine.removeEventListener(n, f);
        tenue?.classList.remove("fx-intention-prete");
        tenue?.removeAttribute("data-fx-prete");
        svg.remove();
        racine.classList.remove("fx-intention");
        racine.removeAttribute("data-fx-fige");
        if (positionPosee) racine.style.removeProperty("position");
        for (const k of ["--fx-intention-teinte", "--fx-intention-trace"]) racine.style.removeProperty(k);
        liberer();
      },
    };
  },
};

const trajets = new WeakMap();

/** démonstration : un curseur simulé part d'en bas vers une cible ; au repos il s'arrête à mi-chemin */
function parcourir(racine, anime) {
  cancelAnimationFrame(trajets.get(racine));
  const curseur = racine.querySelector(".id-curseur");
  const cibles = racine.querySelectorAll("[data-fx-cible]");
  if (!curseur || cibles.length < 3 || !racine.isConnected) return;
  const boite = racine.getBoundingClientRect();
  const centre = (el) => {
    const b = el.getBoundingClientRect();
    return { x: b.left + b.width / 2, y: b.top + b.height / 2 };
  };
  const poser = (x, y) => (curseur.style.transform = `translate(${x - boite.left}px,${y - boite.top}px)`);
  const depart = { x: boite.left + boite.width * 0.2, y: boite.top + boite.height * 0.96 };
  const reduit = !!racine.closest("[data-fx-reduit]");
  const aller = (de, vers, part, t) => {
    const x = de.x + (vers.x - de.x) * part;
    const y = de.y + (vers.y - de.y) * part;
    poser(x, y);
    racine.dispatchEvent(new CustomEvent("fx:intention-point", { detail: { x, y, t } }));
  };
  const premier = centre(cibles[4]);
  racine.setAttribute("data-fx-fige", "");
  if (!anime || reduit) {
    const t = performance.now() + 500;
    const but = anime ? centre(cibles[2]) : premier;
    const part = anime ? 1 : 0.55;
    for (let i = 0; i <= 8; i++) aller(depart, but, (part * i) / 8, t + i * 16);
    return;
  }
  const etapes = [[depart, premier], [premier, centre(cibles[2])]];
  let debut = 0;
  const image = (t) => {
    if (!racine.isConnected) return;
    debut ||= t;
    const i = Math.floor((t - debut) / 1100);
    if (i >= etapes.length) return;
    const u = Math.min(1, ((t - debut) % 1100) / 750);
    if (u < 1) aller(...etapes[i], u * u * (3 - 2 * u), t);
    trajets.set(racine, requestAnimationFrame(image));
  };
  trajets.set(racine, requestAnimationFrame(image));
}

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
