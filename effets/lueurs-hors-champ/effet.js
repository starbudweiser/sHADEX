/**
 * lueurs-hors-champ : chaque élément marqué (erreur, non lu) situé hors de la zone visible envoie une lueur au bord,
 * à son abscisse. Loin, elle est large et pâle ; proche, étroite et vive. Les tuiles du bord s'éclairent du côté de
 * la source. Quand l'élément entre, la lueur se fond en lui. Cliquer une lueur y conduit.
 */

const CSS = `
.fx-hors{--fx-hors-lampe:color-mix(in srgb,var(--action) 52%,#ff8436);--fx-hors-vif:color-mix(in srgb,var(--action) 25%,#fff6e4)}
[data-theme="light"] .fx-hors{--fx-hors-lampe:color-mix(in srgb,var(--action-hover) 72%,#f07010);--fx-hors-vif:color-mix(in srgb,var(--action) 70%,#fff6e4)}
.fx-hors [data-fx-cadre]{position:relative}
.fx-hors [data-fx-defile]{overflow-y:auto;overflow-anchor:none;scroll-behavior:auto;position:relative}
.fx-hors [data-fx-defile]:focus{outline:none}
.fx-hors [data-fx-defile]:focus-visible{outline:2px solid var(--text-strong);outline-offset:3px}
.fx-hors-voute{position:absolute;inset:0;z-index:2;overflow:hidden;border-radius:inherit;pointer-events:none}
.fx-hors-lueur{all:unset;position:absolute;left:0;width:var(--b,40px);height:var(--h,30px);transform:translateX(calc(var(--x,0px) - 50%));opacity:var(--a,0);cursor:pointer}
.fx-hors-lueur.fx-lueurs-haut{top:0}.fx-hors-lueur.fx-lueurs-bas{bottom:0}
.fx-hors-lueur::before,.fx-hors-lueur::after{content:"";position:absolute;left:50%;transform:translateX(-50%);pointer-events:none}
.fx-hors-lueur::before{width:var(--l,80px);height:100%}
.fx-hors-lueur::after{width:calc(var(--l,80px) * .86);height:var(--t,2px)}
.fx-hors-lueur.fx-lueurs-haut::before{top:0;background:radial-gradient(ellipse 50% 100% at 50% 0,color-mix(in srgb,var(--fx-hors-lampe) 88%,transparent) 0,color-mix(in srgb,var(--fx-hors-lampe) 46%,transparent) 26%,color-mix(in srgb,var(--fx-hors-lampe) 15%,transparent) 58%,transparent 100%)}
.fx-hors-lueur.fx-lueurs-bas::before{bottom:0;background:radial-gradient(ellipse 50% 100% at 50% 100%,color-mix(in srgb,var(--fx-hors-lampe) 88%,transparent) 0,color-mix(in srgb,var(--fx-hors-lampe) 46%,transparent) 26%,color-mix(in srgb,var(--fx-hors-lampe) 15%,transparent) 58%,transparent 100%)}
.fx-hors-lueur::after{background:radial-gradient(ellipse 50% 500% at 50% 50%,var(--fx-hors-vif) 0,color-mix(in srgb,var(--fx-hors-lampe) 80%,transparent) 42%,transparent 100%)}
.fx-hors-lueur.fx-lueurs-haut::after{top:0}.fx-hors-lueur.fx-lueurs-bas::after{bottom:0}
.fx-hors-lueur:focus-visible{outline:2px solid var(--text-strong);outline-offset:-4px;border-radius:6px}
.fx-hors [data-fx-tuile]{position:relative}
.fx-hors [data-fx-tuile]::after{content:"";position:absolute;inset:0;border-radius:inherit;pointer-events:none;opacity:var(--fx-hors-e,0);
 box-shadow:inset 0 calc(var(--fx-hors-s,0) * -1.5px) 0 -.3px var(--fx-hors-vif);
 background:linear-gradient(calc(90deg + var(--fx-hors-s,0) * -90deg),color-mix(in srgb,var(--fx-hors-lampe) 34%,transparent),transparent 62%)}
.fx-hors [data-fx-marque]::before{content:"";position:absolute;inset:0;border-radius:inherit;pointer-events:none;opacity:var(--fx-hors-r,0);background:radial-gradient(ellipse 95% 110% at 50% 46%,color-mix(in srgb,var(--fx-hors-lampe) 62%,#fff0d0),color-mix(in srgb,var(--fx-hors-lampe) 92%,#fff0d0) 100%);box-shadow:0 0 1.5em .05em color-mix(in srgb,var(--fx-hors-lampe) 58%,transparent)}
`;

const borner = (a, b = 0, c = 1) => Math.max(b, Math.min(c, a));
const doux = (a) => a * a * (3 - 2 * a);
const MARQUES = [1, 20, 27]; // tuiles marquées de la démonstration

export const effet = {
  id: "lueurs-hors-champ",
  version: 1,
  nom: "Lueurs hors champ",
  famille: "lumière",
  resume: "Une erreur ou un message non lu hors de l'écran envoie une lueur au bord, dans sa direction.",
  role: "Savoir qu'il reste quelque chose à voir, de quel côté et à quelle distance, sans compteur ni flèche : la lueur se resserre et s'avive en approchant.",
  usages: ["Erreurs dans un long formulaire", "Messages non lus d'une conversation", "Résultats de recherche dans un document"],
  origine: "sHADEX",
  themes: ["sombre", "clair"],
  cibles: ["[data-fx-cadre] (cadre fixe)", "[data-fx-defile] (zone qui défile)", "[data-fx-marque] (éléments signalés)", "[data-fx-tuile]"],
  icone: '<path d="M4 3v13h16V3"/><path d="M7.5 16a4.5 4.5 0 0 1 9 0"/><circle cx="12" cy="20.5" r="1.6"/>',
  parametres: [
    { cle: "portee", nom: "Distance perçue", type: "plage", min: 80, max: 900, pas: 20, defaut: 260, unite: "px" },
    { cle: "hauteur", nom: "Hauteur des lueurs", type: "plage", min: 16, max: 90, pas: 2, defaut: 58, unite: "px" },
    { cle: "force", nom: "Intensité", type: "plage", min: 0.3, max: 1, pas: 0.05, defaut: 0.9 },
    { cle: "duree", nom: "Durée du trajet", type: "plage", min: 300, max: 1200, pas: 50, defaut: 650, unite: "ms" },
  ],
  cout: { repos: "Aucun calcul.", actif: "Quelques variables CSS par image pendant le défilement ; aucune mesure, les positions sont lues une fois.", gpu: "Faible : un dégradé par élément signalé." },
  mouvementReduit: "Les lueurs suivent le défilement, mais un clic conduit à l'élément sans glisser.",
  swift: { piste: "SwiftUI : .onScrollGeometryChange donne la zone visible, anchorPreference les cadres des éléments signalés ; un .overlay de EllipticalGradient par élément, aligné en haut ou en bas, largeur et opacité selon exp(-distance / portée). Au tap, ScrollPosition.scrollTo(id:anchor: .center) dans withAnimation.", fichier: "swiftui.swift" },
  textes: {
    en: { nom: "Off-screen glows", resume: "An error or unread message off screen sends a glow to the edge, in its direction.", role: "Know something is left to see, on which side and how far, with no counter or arrow: the glow tightens and brightens as you get closer.", usages: ["Errors in a long form", "Unread messages in a conversation", "Search results in a document"], cout: { repos: "No work.", actif: "A few CSS variables per frame while scrolling; no measuring, positions are read once.", gpu: "Low: one gradient per flagged item." }, mouvementReduit: "The glows follow the scroll, but a click goes to the item without gliding.", parametres: { portee: "Perceived distance", hauteur: "Glow height", force: "Intensity", duree: "Travel time" } },
    es: { nom: "Resplandores fuera de campo", resume: "Un error o un mensaje sin leer fuera de la pantalla envía un resplandor al borde, en su dirección.", role: "Saber que queda algo por ver, de qué lado y a qué distancia, sin contador ni flecha: el resplandor se estrecha y se aviva al acercarse.", usages: ["Errores en un formulario largo", "Mensajes sin leer de una conversación", "Resultados de búsqueda en un documento"], cout: { repos: "Sin cálculo.", actif: "Algunas variables CSS por fotograma al desplazarse; sin mediciones, las posiciones se leen una vez.", gpu: "Bajo: un degradado por elemento señalado." }, mouvementReduit: "Los resplandores siguen el desplazamiento, pero un clic lleva al elemento sin deslizarse.", parametres: { portee: "Distancia percibida", hauteur: "Altura de los resplandores", force: "Intensidad", duree: "Duración del trayecto" } },
    it: { nom: "Bagliori fuori campo", resume: "Un errore o un messaggio non letto fuori dallo schermo manda un bagliore al bordo, nella sua direzione.", role: "Sapere che resta qualcosa da vedere, da che parte e a che distanza, senza contatore né freccia: il bagliore si stringe e si ravviva avvicinandosi.", usages: ["Errori in un modulo lungo", "Messaggi non letti di una conversazione", "Risultati di ricerca in un documento"], cout: { repos: "Nessun calcolo.", actif: "Qualche variabile CSS per fotogramma durante lo scorrimento; nessuna misura, le posizioni si leggono una volta.", gpu: "Basso: una sfumatura per elemento segnalato." }, mouvementReduit: "I bagliori seguono lo scorrimento, ma un clic porta all'elemento senza scivolare.", parametres: { portee: "Distanza percepita", hauteur: "Altezza dei bagliori", force: "Intensità", duree: "Durata del tragitto" } },
  },
  vue: {
    html: `<div class="lh-cadre" data-fx-cadre><div class="lh-defile" data-fx-defile tabindex="0">${Array.from({ length: 36 }, (_, i) => `<div class="lh-tuile" data-fx-tuile${MARQUES.includes(i) ? " data-fx-marque" : ""}><i style="width:${[58, 44, 66, 50, 62, 40, 54][i % 7]}%"></i><i style="width:${[34, 46, 30, 40, 26][i % 5]}%"></i></div>`).join("")}</div></div>`,
    css: `.vg-lueurs-hors-champ{font-size:9.2px}.vg-lueurs-hors-champ.grande{font-size:20px}
.vg-lueurs-hors-champ .lh-cadre{width:22.4em;height:15.6em;border-radius:1.05em;background:var(--surface);box-shadow:0 0 0 1px var(--border),0 .9em 2.2em -.9em rgba(0,0,0,.55)}
[data-theme="light"] .vg-lueurs-hors-champ .lh-cadre{background:var(--control);box-shadow:0 0 0 1px var(--border-strong),0 .9em 2em -1em rgba(80,55,15,.5)}
.vg-lueurs-hors-champ .lh-defile{height:100%;box-sizing:border-box;display:grid;grid-template-columns:repeat(3,1fr);grid-auto-rows:4em;gap:.85em;padding:1em;border-radius:inherit;scrollbar-width:none}
.vg-lueurs-hors-champ .lh-defile::-webkit-scrollbar{display:none}
.vg-lueurs-hors-champ .lh-tuile{display:flex;flex-direction:column;justify-content:flex-end;gap:.36em;min-width:0;padding:.8em .85em;box-sizing:border-box;border-radius:.6em;background:var(--control);box-shadow:0 .1em 0 color-mix(in srgb,var(--control) 62%,#000)}
[data-theme="light"] .vg-lueurs-hors-champ .lh-tuile{background:var(--surface);box-shadow:0 .1em 0 color-mix(in srgb,var(--control-strong) 82%,#4a3510)}
.vg-lueurs-hors-champ .lh-tuile i{position:relative;z-index:1;height:.36em;border-radius:1em;background:var(--text-muted);opacity:.62}
.vg-lueurs-hors-champ .lh-tuile i+i{height:.27em;opacity:.34}
.vg-lueurs-hors-champ .lh-tuile[data-fx-marque] i:first-child{background:color-mix(in srgb,#4a2c04 calc(var(--fx-hors-r,0) * 100%),color-mix(in srgb,var(--action-hover) 88%,var(--text)));opacity:1}`,
    repos: (racine) => racine.dispatchEvent(new CustomEvent("fx-hors-repos")),
    jouer: (racine) => racine.dispatchEvent(new CustomEvent("fx-hors-scenario")),
    force: { portee: 120, hauteur: 34, force: 1 },
  },

  monter(racine, reglages, ctx) {
    const liberer = injecter("fx-lueurs-hors-champ-css", CSS);
    racine.classList.add("fx-hors");
    let r = { ...reglages };
    const cadre = racine.querySelector("[data-fx-cadre]");
    const zone = cadre.querySelector("[data-fx-defile]");
    const tuiles = Array.from(zone.querySelectorAll("[data-fx-tuile]"));
    const voute = document.createElement("div");
    voute.className = "fx-hors-voute";
    cadre.append(voute);
    // une lueur par élément signalé : un vrai bouton, au bord d'où il viendra
    const marques = Array.from(zone.querySelectorAll("[data-fx-marque]")).map((el, i) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "fx-hors-lueur";
      b.setAttribute("aria-label", el.getAttribute("aria-label") || el.textContent.trim().slice(0, 60) || String(i + 1));
      voute.append(b);
      return { el, b, vu: 0, recu: 0, a: 0 };
    });

    let boites = [], vue = 0, image = 0, avant = 0, trajet = null, fige = false;
    const mesurer = () => {
      vue = zone.clientHeight;
      if (!vue) return false;
      const lire = (el) => ({ x: el.offsetLeft + el.offsetWidth / 2, y: el.offsetTop, l: el.offsetWidth, h: el.offsetHeight });
      boites = tuiles.map(lire);
      marques.forEach((m) => { m.c = lire(m.el); });
      return true;
    };
    const poser = (el, nom, v) => { if (v) el.style.setProperty(nom, v); else el.style.removeProperty(nom); };

    const peindre = () => {
      if (!vue) return;
      const debut = performance.now(), st = zone.scrollTop, feux = [];
      for (const m of marques) {
        const dessus = st - (m.c.y + m.c.h), dessous = m.c.y - (st + vue), haut = dessus > dessous; // distances au bord, négatives une fois entré
        const d = Math.max(dessus, dessous);
        m.vu = borner(-d / m.c.h); // part visible de l'élément
        const pres = Math.exp(-Math.max(d, 0) / r.portee);
        const l = zone.clientWidth * 1.15 * (1 - pres) ** 1.15 + m.c.l * 1.45 * pres; // loin large, proche étroite
        const h = r.hauteur * (0.62 + 0.38 * pres);
        m.a = (0.3 + 0.7 * pres ** 1.2) * (1 - doux(m.vu)) * r.force;
        const s = m.b.style;
        m.b.classList.toggle("fx-lueurs-haut", haut);
        m.b.classList.toggle("fx-lueurs-bas", !haut);
        s.setProperty("--x", `${m.c.x.toFixed(1)}px`);
        s.setProperty("--b", `${m.c.l}px`);
        s.setProperty("--l", `${l.toFixed(1)}px`);
        s.setProperty("--h", `${h.toFixed(1)}px`);
        s.setProperty("--t", `${(0.8 + 1.1 * pres).toFixed(2)}px`);
        s.setProperty("--a", m.a.toFixed(3));
        s.pointerEvents = m.vu > 0.4 ? "none" : "auto";
        m.b.tabIndex = m.vu > 0.4 ? -1 : 0;
        m.el.style.setProperty("--fx-hors-r", (Math.max(m.recu, m.vu < 1 ? doux(m.vu) * 0.9 : 0)).toFixed(3));
        if (m.a > 0.01) feux.push({ x: m.c.x, l, a: m.a, haut });
      }
      // les tuiles du bord reçoivent la lumière sur leur tranche tournée vers la source
      tuiles.forEach((t, i) => {
        const b = boites[i], y = b.y - st;
        let e = 0, sens = 0;
        if (y + b.h > 0 && y < vue) for (const f of feux) {
          const loin = f.haut ? Math.max(0, y) : Math.max(0, vue - y - b.h), dx = (b.x - f.x) / (f.l * 0.5);
          const q = f.a * Math.exp(-loin / (r.hauteur * 0.42)) * Math.exp(-dx * dx * 1.6);
          if (q > e) { e = q; sens = f.haut ? -1 : 1; }
        }
        poser(t, "--fx-hors-e", e > 0.02 ? e.toFixed(3) : "");
        poser(t, "--fx-hors-s", e > 0.02 ? String(sens) : "");
      });
      ctx.compter(performance.now() - debut);
    };

    const arreter = () => { cancelAnimationFrame(image); image = 0; };
    const animer = () => { if (!image) { avant = 0; image = requestAnimationFrame(pas); } };
    function pas(t) {
      const dt = avant ? borner((t - avant) / 1000, 0.004, 0.05) : 1 / 60;
      avant = t;
      let bouge = false;
      if (trajet) {
        const a = borner((t - (trajet.t0 ??= t)) / trajet.ms);
        zone.scrollTop = trajet.de + (trajet.a - trajet.de) * doux(a);
        bouge = true;
        if (a === 1) { const suite = trajet.suite; trajet = null; suite?.(); }
      }
      for (const m of marques) {
        // en entrant, l'élément garde la lumière un instant, puis redevient calme
        if (m.vu >= 1 && !m.pris) { m.pris = true; m.recu = 0.9; }
        if (m.vu <= 0) { m.pris = false; m.recu = 0; }
        if (m.recu > 0) { m.recu = Math.max(0, m.recu - dt / 0.75); bouge = true; }
      }
      peindre();
      image = bouge ? requestAnimationFrame(pas) : 0;
    }
    const aller = (y, ms, suite) => {
      const but = borner(y, 0, zone.scrollHeight - vue);
      if (ctx.mouvementReduit()) { trajet = null; zone.scrollTop = but; peindre(); suite?.(); return; }
      trajet = { de: zone.scrollTop, a: but, ms, suite };
      animer();
    };
    const centrer = (m) => m.c.y + m.c.h / 2 - vue / 2;

    let attente = 0;
    const taire = () => { clearTimeout(attente); attente = 0; trajet = null; fige = false; };
    const ecoute = new AbortController();
    const o = { signal: ecoute.signal, passive: true };
    zone.addEventListener("scroll", () => { if (!image && mesurerSiBesoin()) animer(); }, o);
    const mesurerSiBesoin = () => vue > 0 || mesurer();
    for (const n of ["wheel", "pointerdown", "keydown"]) zone.addEventListener(n, taire, o);
    voute.addEventListener("click", (e) => {
      const m = marques.find((x) => x.b === e.target);
      if (!m) return;
      taire();
      aller(centrer(m), r.duree, () => racine.dispatchEvent(new CustomEvent("fx-lueur", { detail: { element: m.el }, bubbles: true })));
    }, o);
    // la molette au-dessus d'une lueur fait défiler la zone, pas la page
    voute.addEventListener("wheel", (e) => { e.preventDefault(); taire(); zone.scrollTop += e.deltaY; }, { signal: ecoute.signal, passive: false });

    /** au départ : une marque au-dessus, une juste en dessous, une plus loin */
    const accueil = () => {
      if (marques.length < 2) return 0;
      const m = marques[1], pasLigne = m.c.h * 1.21;
      return borner(m.c.y - vue - pasLigne * 0.28, 0, zone.scrollHeight - vue);
    };
    racine.addEventListener("fx-hors-repos", () => { fige = true; if (mesurer()) { zone.scrollTop = accueil(); peindre(); } }, o);

    /** on descend vers la lueur la plus proche : elle se resserre, entre dans l'élément ; puis retour */
    const scenario = () => {
      if (!mesurer() || !marques.length) return;
      taire();
      arreter();
      marques.forEach((m) => { m.recu = 0; m.pris = false; });
      const de = accueil(), m = marques[1] ?? marques[0];
      zone.scrollTop = de;
      peindre();
      if (ctx.mouvementReduit()) return;
      attente = setTimeout(() => aller(centrer(m), 850, () => { attente = setTimeout(() => aller(de, 800, () => { fige = true; }), 420); }), 120);
    };
    racine.addEventListener("fx-hors-scenario", scenario, o);

    const taille = new ResizeObserver(() => { if (mesurer()) { if (fige) zone.scrollTop = accueil(); peindre(); } });
    taille.observe(zone);

    return {
      regler(n) { r = { ...r, ...n }; peindre(); },
      rejouer: scenario,
      detruire() {
        taire();
        arreter();
        ecoute.abort();
        taille.disconnect();
        voute.remove();
        for (const t of tuiles) for (const k of ["e", "s", "r"]) t.style.removeProperty(`--fx-hors-${k}`);
        for (const m of marques) m.el.style.removeProperty("--fx-hors-r");
        racine.classList.remove("fx-hors");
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
