/**
 * densite-vivante : la liste se resserre quand on défile vite, pour balayer, et s'aère autour
 * de l'endroit où l'on ralentit. L'élément sous le regard (pointeur, sinon le haut du milieu)
 * garde exactement sa place : la position de défilement est compensée à chaque image.
 */

const CSS = `
.fx-densite [data-fx-densite]{overflow-y:auto;overflow-anchor:none;scroll-behavior:auto;position:relative}
.fx-densite [data-fx-densite]:focus-visible{outline:2px solid var(--accent-fill);outline-offset:2px}
.fx-densite [data-fx-ligne]{box-sizing:border-box;overflow:hidden;flex:none}
.fx-densite [data-fx-detail]{opacity:calc(1 - var(--fx-densite-c,0) * 1.6)}
.fx-densite [data-fx-cale]{height:0;flex:none}
.fx-densite [data-fx-ligne].fx-densite-repere{box-shadow:inset 3px 0 0 color-mix(in srgb,var(--accent-fill) calc(var(--fx-densite-vif,0) * 100%),transparent)}
`;

const borner = (a) => Math.max(0, Math.min(1, a));

export const effet = {
  id: "densite-vivante",
  version: 1,
  nom: "Densité vivante",
  famille: "retour",
  labo: true,
  resume: "La liste se resserre quand on défile vite et s'aère là où l'on ralentit.",
  role: "Balayer une longue liste d'un coup d'œil, puis retrouver le détail à l'endroit où l'on s'arrête, sans que l'élément regardé ne bouge.",
  usages: ["Boîte de réception", "Journal d'activité", "Bibliothèque de fichiers"],
  origine: "sHADEX",
  themes: ["sombre", "clair"],
  cibles: ["[data-fx-densite]", "[data-fx-ligne]", "[data-fx-detail]"],
  icone: "<path d=\"M5 3h14M5 6h14M4 11h16M4 15h10M5 19h14M5 21h14\"/>",
  parametres: [
    { cle: "serrage", nom: "Hauteur resserrée", type: "plage", min: 0.3, max: 0.8, pas: 0.05, defaut: 0.45 },
    { cle: "seuil", nom: "Vitesse qui resserre", type: "plage", min: 150, max: 2000, pas: 50, defaut: 600, unite: "px/s" },
    { cle: "portee", nom: "Zone aérée en premier", type: "plage", min: 0.2, max: 1, pas: 0.05, defaut: 0.55 },
    { cle: "retour", nom: "Temps pour s'aérer", type: "plage", min: 0.2, max: 1.2, pas: 0.05, defaut: 0.55, unite: "s" },
  ],
  cout: { repos: "Aucun calcul.", actif: "Hauteur des lignes recalculée à chaque image pendant le défilement et le retour.", gpu: "Faible. Prévoir une liste virtualisée au-delà de quelques centaines de lignes." },
  mouvementReduit: "La liste garde sa densité confortable et défile normalement.",
  swift: { piste: "SwiftUI (macOS 15) : onScrollGeometryChange donne la vitesse, scrollPosition(id:anchor:) retient la ligne sous le regard, et la hauteur des lignes suit une densité animée. Sur AppKit, NSTableView noteHeightOfRows puis correction de bounds.origin.y.", fichier: "swiftui.swift" },
  textes: {
    en: { nom: "Living density", resume: "The list tightens when you scroll fast and breathes where you slow down.", role: "Sweep through a long list at a glance, then get the detail back where you stop, without the item you're looking at moving.", usages: ["Inbox", "Activity log", "File library"], cout: { repos: "No work.", actif: "Row heights recomputed each frame while scrolling and settling.", gpu: "Low. Use a virtualised list beyond a few hundred rows." }, mouvementReduit: "The list keeps its comfortable density and scrolls normally.", parametres: { serrage: "Tight row height", seuil: "Speed that tightens", portee: "Area that opens first", retour: "Time to open up" } },
    es: { nom: "Densidad viva", resume: "La lista se aprieta al desplazarse deprisa y respira donde se frena.", role: "Recorrer una lista larga de un vistazo y recuperar el detalle donde te detienes, sin que se mueva el elemento que miras.", usages: ["Bandeja de entrada", "Registro de actividad", "Biblioteca de archivos"], cout: { repos: "Sin cálculo.", actif: "La altura de las filas se recalcula en cada fotograma durante el desplazamiento y el regreso.", gpu: "Bajo. Usar una lista virtualizada a partir de unos cientos de filas." }, mouvementReduit: "La lista conserva su densidad cómoda y se desplaza con normalidad.", parametres: { serrage: "Altura apretada", seuil: "Velocidad que aprieta", portee: "Zona que se abre primero", retour: "Tiempo para abrirse" } },
    it: { nom: "Densità viva", resume: "L'elenco si stringe quando scorri veloce e respira dove rallenti.", role: "Passare in rassegna un lungo elenco con un colpo d'occhio e ritrovare il dettaglio dove ti fermi, senza che l'elemento che guardi si sposti.", usages: ["Posta in arrivo", "Registro attività", "Libreria di file"], cout: { repos: "Nessun calcolo.", actif: "L'altezza delle righe viene ricalcolata a ogni fotogramma durante lo scorrimento e il ritorno.", gpu: "Basso. Usare un elenco virtualizzato oltre qualche centinaio di righe." }, mouvementReduit: "L'elenco mantiene la densità comoda e scorre normalmente.", parametres: { serrage: "Altezza compatta", seuil: "Velocità che compatta", portee: "Zona che si apre per prima", retour: "Tempo per aprirsi" } },
  },
  vue: {
    html: `<div class="dv-liste" data-fx-densite tabindex="0" aria-label="Liste à densité variable">${Array.from({ length: 70 }, (_, i) => `<div class="dv-ligne" data-fx-ligne><b style="opacity:${[0.9, 0.55, 0.4, 0.7][i % 4]}"></b><span><i style="width:${[72, 54, 86, 63, 48][i % 5]}%"></i><i data-fx-detail style="width:${[92, 80, 66][i % 3]}%"></i></span></div>`).join("")}</div>`,
    css: `.vg-densite-vivante .dv-liste{display:flex;flex-direction:column;width:210px;height:164px;border-radius:14px;background:var(--surface);box-shadow:0 0 0 1px var(--border);scrollbar-width:thin}
.vg-densite-vivante .dv-ligne{display:flex;align-items:center;gap:10px;height:38px;padding:0 12px;border-bottom:1px solid var(--border)}
.vg-densite-vivante b{flex:none;width:8px;height:8px;border-radius:50%;background:var(--text-muted)}
.vg-densite-vivante span{flex:1;display:flex;flex-direction:column;justify-content:center;gap:calc(7px * (1 - var(--fx-densite-c,0)));height:0}
.vg-densite-vivante i{flex:none;height:6px;border-radius:3px;background:var(--text);opacity:.6}
.vg-densite-vivante i+i{height:calc(5px * (1 - var(--fx-densite-c,0)));background:var(--text-muted)}
.vg-densite-vivante i[data-fx-detail]{opacity:calc(.45 * (1 - var(--fx-densite-c,0) * 1.6))}
.vg-densite-vivante.grande .dv-liste{width:420px;height:360px;border-radius:20px}
.vg-densite-vivante.grande .dv-ligne{height:62px;gap:16px;padding:0 22px}
.vg-densite-vivante.grande b{width:12px;height:12px}.vg-densite-vivante.grande span{gap:calc(11px * (1 - var(--fx-densite-c,0)))}
.vg-densite-vivante.grande i{height:9px;border-radius:5px}.vg-densite-vivante.grande i+i{height:calc(7px * (1 - var(--fx-densite-c,0)))}`,
    repos: (racine) => racine.dispatchEvent(new CustomEvent("fx-densite-repos")),
    jouer: (racine) => racine.dispatchEvent(new CustomEvent("fx-densite-scenario")),
    force: { serrage: 0.35 },
  },

  monter(racine, reglages, ctx) {
    const liberer = injecter("fx-densite-css", CSS);
    racine.classList.add("fx-densite");
    let r = { ...reglages };
    const liste = racine.querySelector("[data-fx-densite]");
    const lignes = Array.from(liste.querySelectorAll("[data-fx-ligne]"));
    const [haut, bas] = [0, 1].map(() => {
      const d = document.createElement("div");
      d.setAttribute("data-fx-cale", "");
      d.setAttribute("aria-hidden", "true");
      return d;
    });
    liste.prepend(haut);
    liste.append(bas);

    let pleine = 0; // hauteur confortable d'une ligne, lue dans la feuille de style
    let hauteurs = [], serres = lignes.map(() => 0);
    let c = 0, vitesse = 0, dernier = 0, image = 0, avant = 0, immobile = 0;
    let ancre = null, pointeur = null, scene = null, fige = false;

    const mesurer = () => {
      if (!pleine && lignes[0]) {
        pleine = lignes[0].offsetHeight;
        hauteurs = lignes.map(() => pleine);
      }
      return pleine > 0;
    };
    const sommet = (i) => { let y = 0; for (let k = 0; k < i; k++) y += hauteurs[k]; return y; };
    const viser = () => {
      const vue = liste.clientHeight;
      const cale = parseFloat(haut.style.height) || 0;
      const st = liste.scrollTop;
      // aux extrémités, on s'accroche au bord pour ne pas ouvrir de vide
      const regard = st < 1 ? 0 : st > liste.scrollHeight - vue - 1 ? vue - 1 : pointeur ?? vue * 0.4;
      const y = st + regard - cale;
      let i = 0, s = 0;
      while (i < lignes.length - 1 && s + hauteurs[i] <= y) s += hauteurs[i++];
      ancre?.el.classList.remove("fx-densite-repere");
      ancre = { i, el: lignes[i], f: borner((y - s) / hauteurs[i]), y: regard };
      ancre.el.classList.add("fx-densite-repere");
    };

    /** répartit la densité autour de l'ancre puis replace l'ancre exactement au même endroit */
    const disposer = () => {
      if (!ancre) return;
      const vue = liste.clientHeight;
      const rayon = Math.max(1, vue * r.portee);
      const centre = sommet(ancre.i) + ancre.f * hauteurs[ancre.i];
      let y = 0;
      const ecarts = hauteurs.map((h) => { const d = Math.abs(y + h / 2 - centre); y += h; return d; });
      lignes.forEach((el, i) => {
        const proche = borner(1 - ecarts[i] / rayon);
        const s = borner(c * 2.4 - 1.4 * proche * proche * (3 - 2 * proche));
        if (Math.abs(s - serres[i]) < 0.002 && !(s === 0 && serres[i])) return;
        serres[i] = s;
        hauteurs[i] = pleine * (1 - s * (1 - r.serrage));
        if (s) {
          el.style.height = `${hauteurs[i]}px`;
          el.style.setProperty("--fx-densite-c", s.toFixed(3));
        } else {
          el.style.removeProperty("height");
          el.style.removeProperty("--fx-densite-c");
        }
      });
      const voulu = sommet(ancre.i) + ancre.f * hauteurs[ancre.i] - ancre.y;
      const max = sommet(lignes.length) - vue;
      const caleHaut = c ? Math.max(0, -voulu) : 0;
      haut.style.height = `${caleHaut}px`;
      bas.style.height = `${c ? Math.max(0, voulu - Math.max(0, max)) : 0}px`;
      liste.scrollTop = voulu + caleHaut;
      dernier = liste.scrollTop;
      racine.style.setProperty("--fx-densite-vif", borner(c * 2.5).toFixed(3));
    };

    const arreter = () => { cancelAnimationFrame(image); image = 0; };
    const animer = () => { if (!image) { avant = 0; immobile = 0; image = requestAnimationFrame(pas); } };
    function pas(t) {
      const debut = performance.now();
      const dt = avant ? Math.min(0.05, Math.max(0.008, (t - avant) / 1000)) : 1 / 60;
      avant = t;
      if (scene) {
        const p = borner((t - (scene.t0 ??= t)) / 2100);
        // élan puis freinage long : on voit la liste se serrer, puis s'aérer au point d'arrivée
        const e = p < 0.3 ? (p / 0.3) ** 2 * 0.36 : 1 - 0.64 * ((1 - p) / 0.7) ** 2.4;
        liste.scrollTop += (scene.de + (scene.a - scene.de) * e) - scene.ici;
        scene.ici = scene.de + (scene.a - scene.de) * e;
        if (p === 1) scene = null;
      }
      const delta = liste.scrollTop - dernier;
      if (Math.abs(delta) > 0.6) { immobile = 0; viser(); } else immobile += dt;
      dernier = liste.scrollTop;
      // la vitesse est lissée ; les trous entre deux crans de molette ne comptent pas comme un arrêt
      const brute = immobile > 0.09 ? 0 : Math.abs(delta) / dt;
      if (immobile === 0 || immobile > 0.09) vitesse += (brute - vitesse) * (1 - Math.exp(-dt / 0.08));
      const voulue = borner((vitesse - r.seuil) / (r.seuil * 1.8));
      const avantC = c;
      c = voulue > c ? c + (voulue - c) * (1 - Math.exp(-dt / 0.11)) : Math.max(voulue, c - dt / r.retour);
      if (c < 0.001) c = 0;
      if (c || avantC) disposer();
      ctx.compter(performance.now() - debut);
      image = scene || c || immobile < 0.2 ? requestAnimationFrame(pas) : 0;
      if (!image) { vitesse = 0; ancre?.el.classList.remove("fx-densite-repere"); }
    }

    const aerer = () => {
      arreter();
      scene = null;
      fige = false;
      vitesse = 0;
      if (c && ancre) { c = 0; disposer(); }
      c = 0;
      ancre?.el.classList.remove("fx-densite-repere");
      racine.style.removeProperty("--fx-densite-vif");
    };
    const reprendre = () => {
      // l'utilisateur prend la main sur une démonstration ou sur l'état figé
      if (scene) scene = null;
      if (fige) { fige = false; animer(); }
    };

    const ecoute = new AbortController();
    const o = { signal: ecoute.signal, passive: true };
    liste.addEventListener("scroll", () => {
      if (ctx.mouvementReduit()) { if (c) aerer(); dernier = liste.scrollTop; return; }
      if (fige) { if (Math.abs(liste.scrollTop - dernier) <= 0.6) return; fige = false; }
      if (!image && Math.abs(liste.scrollTop - dernier) <= 0.6) return;
      if (mesurer()) animer();
    }, o);
    liste.addEventListener("pointermove", (e) => {
      const b = liste.getBoundingClientRect();
      pointeur = (e.clientY - b.top) * (liste.offsetHeight / (b.height || 1));
    }, o);
    liste.addEventListener("pointerleave", () => (pointeur = null), o);
    for (const t of ["wheel", "pointerdown", "keydown"]) liste.addEventListener(t, reprendre, o);

    // repos : resserré au loin, aéré au milieu
    racine.addEventListener("fx-densite-repos", () => {
      requestAnimationFrame(() => {
        if (ecoute.signal.aborted || image || !mesurer()) return;
        aerer();
        liste.scrollTop = pleine * 18;
        dernier = liste.scrollTop;
        pointeur = liste.clientHeight / 2;
        viser();
        c = 0.72;
        disposer();
        pointeur = null;
        fige = true;
      });
    }, o);
    const scenario = () => {
      if (!mesurer()) return;
      aerer();
      pointeur = null;
      if (ctx.mouvementReduit()) return;
      const de = pleine * 4;
      liste.scrollTop = de;
      dernier = liste.scrollTop;
      scene = { de, a: pleine * 24, ici: de };
      animer();
    };
    racine.addEventListener("fx-densite-scenario", scenario, o);
    dernier = liste.scrollTop;

    return {
      regler(p) {
        r = { ...r, ...p };
        if (fige) { serres = serres.map(() => -1); disposer(); }
      },
      rejouer: scenario,
      detruire() {
        ecoute.abort();
        aerer();
        for (const el of lignes) {
          el.style.removeProperty("height");
          el.style.removeProperty("--fx-densite-c");
        }
        haut.remove();
        bas.remove();
        racine.classList.remove("fx-densite");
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
