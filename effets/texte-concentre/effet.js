/**
 * texte-concentre : un curseur réduit un texte à l'essentiel. Chaque passage porte un niveau
 * (`data-fx-niveau` : 3 = toujours là, 2 = utile, 1 = détail) et part à son palier. À chaque position
 * du curseur le texte est composé proprement ; les mots glissent d'une composition à la suivante,
 * et ceux qui devraient traverser le paragraphe changent de place en fondu.
 */

const CSS = `
.fx-concentre [data-fx-concentre]{position:relative}
.fx-concentre [data-fx-concentre]>[data-fx-niveau]{display:contents}
.fx-concentre-mot{position:absolute;left:0;top:0;white-space:pre;transform-origin:0 0}
.fx-concentre-mot[data-n="3"]{color:var(--text-strong)}
.fx-concentre-mot:not([data-n="3"]){color:var(--text)}
`;

const borner = (a) => Math.max(0, Math.min(1, a));
const lisser = (a) => a * a * (3 - 2 * a);
const REPOS = 0.26;
/** position du curseur où chaque niveau disparaît */
const SEUILS = { 1: 0.36, 2: 0.72 };

export const effet = {
  id: "texte-concentre",
  version: 1,
  nom: "Texte concentré",
  famille: "texte",
  labo: true,
  resume: "Un curseur efface les mots secondaires : ceux qui restent se rapprochent et forment une phrase.",
  role: "Régler soi-même la longueur d'un texte, du paragraphe complet à la phrase qui le résume, sans ouvrir une autre version.",
  usages: ["Résumé d'un message", "Compte rendu", "Fiche d'aide"],
  origine: "sHADEX",
  themes: ["sombre", "clair"],
  cibles: ["[data-fx-concentre] (paragraphe)", "[data-fx-niveau=\"1|2|3\"] (passages)", "[data-fx-curseur] (input range)"],
  icone: '<path d="M3 4h18M3 8h18M3 12h18"/><path d="M12 14.500v3M10 16l2 2 2-2"/><path d="M7 21h10"/>',
  parametres: [
    { cle: "grossir", nom: "Agrandissement de l'essentiel", type: "plage", min: 1, max: 1.7, pas: 0.05, defaut: 1.45 },
    { cle: "duree", nom: "Durée du rejeu", type: "plage", min: 1, max: 3, pas: 0.1, defaut: 1.5, unite: "s" },
  ],
  cout: {
    repos: "Aucun calcul.",
    actif: "Un transform et une opacité par mot, seulement pendant le geste. Une mise en page calculée à chaque passage qui part ou revient.",
    gpu: "Quelques dizaines de mots redessinés. Faible.",
  },
  mouvementReduit: "Le texte passe d'un coup à la longueur choisie, sans glissement.",
  swift: {
    piste: "SwiftUI : un Layout personnalisé place chaque mot (Text) avec une valeur animatableData de 0 à 1 qui mélange deux dispositions calculées, l'opacité suivant le LayoutValueKey de niveau ; le tout piloté par un Slider.",
    fichier: "swiftui.swift",
  },
  textes: {
    en: {
      nom: "Condensed text",
      resume: "A slider clears the secondary words; the rest close up and still read as a sentence.",
      role: "Choose how long a text is, from the full paragraph to the one sentence that sums it up, without opening another version.",
      usages: ["Message summary", "Meeting notes", "Help page"],
      cout: { repos: "No work.", actif: "One transform and one opacity per word, only during the gesture. One layout computed each time a passage leaves or returns.", gpu: "A few dozen words repainted. Low." },
      mouvementReduit: "The text switches at once to the chosen length, with no gliding.",
      parametres: { grossir: "Enlargement of the essential", duree: "Replay duration" },
    },
    es: {
      nom: "Texto concentrado",
      resume: "Un control borra las palabras secundarias; las demás se acercan y forman una frase.",
      role: "Elegir la longitud de un texto, del párrafo completo a la frase que lo resume, sin abrir otra versión.",
      usages: ["Resumen de un mensaje", "Acta de reunión", "Página de ayuda"],
      cout: { repos: "Sin cálculo.", actif: "Un transform y una opacidad por palabra, solo durante el gesto. Una composición calculada cada vez que un pasaje sale o vuelve.", gpu: "Se repintan unas decenas de palabras. Bajo." },
      mouvementReduit: "El texto pasa de golpe a la longitud elegida, sin deslizarse.",
      parametres: { grossir: "Ampliación de lo esencial", duree: "Duración de la repetición" },
    },
    it: {
      nom: "Testo concentrato",
      resume: "Un cursore toglie le parole secondarie; le altre si avvicinano e formano una frase.",
      role: "Scegliere la lunghezza di un testo, dal paragrafo intero alla frase che lo riassume, senza aprire un'altra versione.",
      usages: ["Riassunto di un messaggio", "Verbale di riunione", "Pagina di aiuto"],
      cout: { repos: "Nessun calcolo.", actif: "Un transform e un'opacità per parola, solo durante il gesto. Un'impaginazione calcolata ogni volta che un passaggio esce o rientra.", gpu: "Qualche decina di parole ridisegnate. Basso." },
      mouvementReduit: "Il testo passa di colpo alla lunghezza scelta, senza scorrere.",
      parametres: { grossir: "Ingrandimento dell'essenziale", duree: "Durata della ripetizione" },
    },
  },
  vue: {
    // les passages se suivent ; un passage qui commence par une ponctuation se colle au mot précédent
    html: `<div class="tc-page"><p data-fx-concentre>${["a3", "b2", "c1", "d3", "e2", "f1", "g2", "h3", "i2", "j1", "k3"].map((s) => `<span data-fx-niveau="${s[1]}" data-mot="${s[0]}"></span>`).join(" ")}</p><div class="tc-reglage"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 3h12M2 6.300h12M2 9.700h12M2 13h8"/></svg><input type="range" min="0" max="1000" value="0" data-fx-curseur aria-label="Concentration"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10" class="tc-gras"/></svg></div></div>`,
    css: `
.vg-texte-concentre .tc-page{width:236px;padding:12px 16px 7px;border-radius:12px;background:var(--surface);box-shadow:0 0 0 1px var(--border)}
.vg-texte-concentre p{margin:0;font-size:11.5px;line-height:1.36;text-align:left;height:127px}
.vg-texte-concentre .tc-reglage{display:flex;align-items:center;gap:8px;margin-top:4px;color:var(--text-muted)}
.vg-texte-concentre svg{flex:none;width:13px;height:13px;fill:none;stroke:currentColor;stroke-width:1.4;stroke-linecap:round}.vg-texte-concentre .tc-gras{stroke-width:2.6}
.vg-texte-concentre input{--tc-bille:12px;-webkit-appearance:none;appearance:none;flex:1;min-width:0;height:18px;margin:0;background:none;cursor:pointer}
.vg-texte-concentre input::-webkit-slider-runnable-track{height:3px;border-radius:2px;background:linear-gradient(90deg,var(--action) var(--fx-concentre-c,0%),var(--control-strong) 0)}
.vg-texte-concentre input::-webkit-slider-thumb{-webkit-appearance:none;width:var(--tc-bille);height:var(--tc-bille);margin-top:calc((3px - var(--tc-bille)) / 2);border-radius:50%;background:var(--action);box-shadow:0 1px 3px rgba(0,0,0,.35)}
.vg-texte-concentre input:focus-visible{outline:2px solid var(--action);outline-offset:2px;border-radius:9px}
.vg-texte-concentre.grande .tc-page{width:min(82%,508px);padding:30px 34px 20px;border-radius:18px}
.vg-texte-concentre.grande p{font-size:19px;line-height:1.5;height:200px}
.vg-texte-concentre.grande .tc-reglage{gap:14px;margin-top:20px}.vg-texte-concentre.grande svg{width:18px;height:18px}
.vg-texte-concentre.grande input{--tc-bille:18px;height:26px}
[data-theme="light"] .vg-texte-concentre input::-webkit-slider-runnable-track{background:linear-gradient(90deg,var(--action-pressed) var(--fx-concentre-c,0%),var(--control-strong) 0)}
[data-theme="light"] .vg-texte-concentre input::-webkit-slider-thumb{background:var(--action-pressed)}`,
    mots: {
      fr: { a: "L'équipe", b: "chargée des inscriptions", c: ", après trois semaines d'essais auprès de deux cents personnes,", d: "a choisi la version courte", e: "du formulaire, qui se remplit en une minute", f: "au lieu de quatre", g: ",", h: "et la mettra en ligne jeudi", i: "matin", j: "pour tous les clients européens", k: "." },
      en: { a: "The team", b: "in charge of sign-ups", c: ", after three weeks of testing with two hundred people,", d: "chose the short version", e: "of the form, which takes one minute to fill in", f: "instead of four", g: ",", h: "and will release it on Thursday", i: "morning", j: "for every customer in Europe", k: "." },
      es: { a: "El equipo", b: "de inscripciones", c: ", tras tres semanas de pruebas con doscientas personas,", d: "ha elegido la versión corta", e: "del formulario, que se rellena en un minuto", f: "en lugar de cuatro", g: ",", h: "y la publicará el jueves", i: "por la mañana", j: "para todos los clientes europeos", k: "." },
      it: { a: "Il team", b: "delle iscrizioni", c: ", dopo tre settimane di prove con duecento persone,", d: "ha scelto la versione breve", e: "del modulo, che si compila in un minuto", f: "invece di quattro", g: ",", h: "e la pubblicherà giovedì", i: "mattina", j: "per tutti i clienti europei", k: "." },
    },
    repos: (racine) => racine.dispatchEvent(new CustomEvent("fx-concentre-repos")),
  },

  monter(racine, reglages, ctx) {
    const liberer = injecter("fx-texte-concentre-css", CSS);
    racine.classList.add("fx-concentre");
    let r = { ...reglages };
    const zone = racine.querySelector("[data-fx-concentre]");
    const curseur = racine.querySelector("[data-fx-curseur]");
    const avant = zone.innerHTML;

    // un jeton = un mot ; `colle` : ponctuation qui suit le mot précédent sans espace
    const passages = [], jetons = [];
    for (const el of zone.querySelectorAll("[data-fx-niveau]")) {
      const niveau = Number(el.dataset.fxNiveau) || 1;
      const p = { niveau, seuil: SEUILS[niveau] ?? 2, large: 0 };
      const mots = el.textContent.split(/\s+/).filter(Boolean);
      el.replaceChildren();
      for (const m of mots) {
        const [, signe, reste] = m.match(/^([,.;:!?…]*)(.*)$/);
        for (const bout of [signe, reste].filter(Boolean)) {
          const mot = document.createElement("span");
          mot.className = "fx-concentre-mot";
          mot.dataset.n = String(p.niveau);
          mot.textContent = bout;
          el.append(jetons.length ? " " : "", mot);
          jetons.push({ el: mot, p, colle: bout === signe, l: 0, x: 0, y: 0, k: 1, o: 1, vx: 0, vy: 0, vk: 0, v: null, saut: false });
        }
      }
      passages.push(p);
    }
    let c = 0, cible = 0, image = 0, scene = null, blanc = 0, hauteur = 0, ligne = 0, etape = -1, age = 9;
    const present = (j) => c < j.p.seuil;

    /** calcule la place des mots présents, au grossissement k ; renvoie la hauteur du bloc */
    const composer = (k) => {
      const large = zone.clientWidth, h = ligne * k;
      let x = 0, y = 0, groupe = [];
      for (const j of jetons) {
        j.v = null;
        if (!present(j)) continue;
        const l = j.l * k;
        if (groupe.length && !j.colle) { x += blanc * k; groupe = []; if (x + l > large) { x = 0; y += h; } }
        else if (groupe.length && x + l > large && groupe[0].v.x > 0) {
          // la ponctuation emmène son mot à la ligne
          x = 0; y += h;
          for (const g of groupe) { g.v = { x, y, k }; x += g.l * k; }
        }
        j.v = { x, y, k };
        groupe.push(j);
        x += l;
      }
      return y + h;
    };
    /** nouvelle mise en page : le texte grossit à mesure qu'il se vide, sans dépasser sa zone */
    const disposer = (net) => {
      const enleve = passages.reduce((s, p) => s + (c >= p.seuil ? p.large : 0), 0);
      const total = passages.reduce((s, p) => s + (p.seuil < 2 ? p.large : 0), 0) || 1;
      let k = 1 + (r.grossir - 1) * (enleve / total) ** 1.5;
      while (composer(k) > hauteur + 1 && k > 1) k = Math.max(1, k - 0.03);
      const marge = Math.max(0, (hauteur - composer(k)) / 2);
      // les mots qui restent voisins, sur la même ligne avant et après, bougent d'un bloc
      const groupes = [];
      let g = null;
      for (const j of jetons) {
        if (!j.v) { if (net) j.o = 0; g = null; continue; }
        j.v.y += marge;
        j.saut = false;
        if (net) { Object.assign(j, j.v, { o: 1, vx: 0, vy: 0, vk: 0 }); continue; }
        if (j.o < 0.02) { Object.assign(j, j.v, { vx: 0, vy: 0, vk: 0 }); g = null; continue; }
        const d = g?.at(-1);
        if (!d || Math.abs(d.y - j.y) > 2 || Math.abs(d.v.y - j.v.y) > 2) groupes.push((g = []));
        g.push(j);
      }
      // un bloc qui en croiserait un autre en chemin change de place en fondu ; les autres glissent
      const boite = (b, t) => {
        const [d, f] = [b[0], b.at(-1)], m = (u, v) => u + (v - u) * t, e = m(d.k, d.v.k);
        return { g: m(d.x, d.v.x), d: m(f.x, f.v.x) + f.l * e, y: m(d.y, d.v.y), h: ligne * e };
      };
      const croise = (a, b) => [0.12, 0.25, 0.4, 0.55, 0.7, 0.85].some((t) => {
        const A = boite(a, t), B = boite(b, t);
        return A.g < B.d - 1 && B.g < A.d - 1 && Math.abs(A.y - B.y) < A.h * 0.6;
      });
      const libres = [];
      for (const b of groupes.sort((a, b) => Math.abs(a[0].v.x - a[0].x) - Math.abs(b[0].v.x - b[0].x))) {
        if (libres.some((l) => croise(b, l))) b.forEach((j) => (j.saut = true));
        else libres.push(b);
      }
      age = net ? 9 : 0;
    };

    const mesurer = () => {
      if (!zone.clientWidth) return;
      for (const j of jetons) j.el.style.transform = "none";
      const zoom = zone.getBoundingClientRect().width / zone.offsetWidth || 1;
      passages.forEach((p) => (p.large = 0));
      for (const j of jetons) { j.l = j.el.getBoundingClientRect().width / zoom; j.p.large += j.l; }
      const s = getComputedStyle(zone);
      ligne = parseFloat(s.lineHeight) || parseFloat(s.fontSize) * 1.5;
      hauteur = zone.clientHeight;
      const essai = ["a a", "aa"].map((t) => {
        const e = document.createElement("span");
        e.className = "fx-concentre-mot";
        e.textContent = t;
        zone.append(e);
        const l = e.getBoundingClientRect().width / zoom;
        e.remove();
        return l;
      });
      blanc = essai[0] - essai[1];
      disposer(true);
      peindre();
    };

    const peindre = () => {
      for (const j of jetons) {
        // le prochain passage à partir pâlit avant de s'effacer
        const pale = j.p.seuil > 1 ? 1 : 1 - 0.68 * lisser(borner(1 - (j.p.seuil - c) / 0.3));
        const o = j.o * (present(j) ? pale : 0.32);
        j.el.style.transform = `translate(${j.x.toFixed(2)}px,${j.y.toFixed(2)}px) scale(${j.k.toFixed(4)})`;
        j.el.style.opacity = o > 0.995 ? "" : o.toFixed(3);
        j.el.style.visibility = j.o < 0.04 ? "hidden" : "";
      }
    };
    const montrer = (v) => {
      if (!curseur) return;
      curseur.value = String(Math.round(v * 1000));
      curseur.style.setProperty("--fx-concentre-c", `${(v * 100).toFixed(1)}%`);
    };
    /** les passages présents ont-ils changé ? */
    const suivre = (net) => {
      const e = passages.filter((p) => c >= p.seuil).length;
      if (e === etape && !net) return;
      etape = e;
      disposer(net);
    };

    const arreter = () => { cancelAnimationFrame(image); image = 0; scene = null; };
    let precedent = 0;
    const animer = () => { if (!image) { precedent = 0; image = requestAnimationFrame(pas); } };
    function pas(t) {
      const debut = performance.now();
      const dt = precedent ? Math.min(0.034, (t - precedent) / 1000) : 1 / 60;
      precedent = t;
      let encore = false;
      if (scene) {
        const d = r.duree * 1000, x = (t - (scene.t0 ??= t)) / d;
        // deux paliers, le temps de lire, puis retour
        c = x < 0.36 ? 0.54 * lisser(x / 0.36) : x < 0.62 ? 0.54 : x < 1 ? 0.54 + 0.46 * lisser((x - 0.62) / 0.38) : x < 1.6 ? 1 : 1 - (1 - REPOS) * lisser(borner((x - 1.6) / 0.5));
        if (x >= 2.1) { scene = null; c = REPOS; }
        cible = c;
        montrer(c);
        encore = !!scene;
      } else if (c !== cible) {
        c += (cible - c) * (1 - Math.exp(-dt / 0.05));
        if (Math.abs(cible - c) < 0.0008) c = cible;
        encore = true;
      }
      suivre();
      // ressort sans rebond, repris de là où en est chaque mot
      age += dt;
      const w = 14, f = Math.exp(-w * dt);
      for (const j of jetons) {
        if (!j.v) { if (j.o > 0) { j.o = Math.max(0, j.o - dt / 0.13); encore = true; } continue; }
        if (j.saut) {
          j.o -= dt / 0.11;
          encore = true;
          if (j.o > 0.02) continue;
          Object.assign(j, j.v, { o: 0.03, x: j.v.x + Math.sign(j.v.x - j.x) * ligne * 0.45, vx: 0, vy: 0, vk: 0, saut: false });
        }
        // les partants s'effacent, les autres glissent, puis ceux qui changent de place reviennent
        if (age < (j.o < 0.05 ? 0.3 : 0.1)) { encore = true; continue; }
        if (j.o < 1) { j.o = Math.min(1, Math.max(j.o, 0.021) + dt / 0.22); encore = true; }
        for (const [a, va] of [["x", "vx"], ["y", "vy"], ["k", "vk"]]) {
          const e = j[a] - j.v[a], u = j[va] + w * e;
          if (Math.abs(e) < 0.0004 && Math.abs(j[va]) < 0.004) { j[a] = j.v[a]; j[va] = 0; continue; }
          j[a] = j.v[a] + (e + u * dt) * f;
          j[va] = (j[va] - w * u * dt) * f;
          encore = true;
        }
      }
      peindre();
      image = encore ? requestAnimationFrame(pas) : 0;
      ctx.compter(performance.now() - debut);
    }
    const poser = (v) => { cible = c = v; montrer(v); suivre(true); peindre(); };

    const ecoute = new AbortController();
    const o = { signal: ecoute.signal };
    curseur?.addEventListener("input", () => {
      if (scene) arreter();
      cible = Number(curseur.value) / 1000;
      if (ctx.mouvementReduit()) { arreter(); poser(cible); return; }
      curseur.style.setProperty("--fx-concentre-c", `${(cible * 100).toFixed(1)}%`);
      animer();
    }, o);
    racine.addEventListener("fx-concentre-repos", () => { arreter(); poser(REPOS); }, o);

    const veille = new ResizeObserver(mesurer);
    veille.observe(zone);
    document.fonts?.ready.then(() => { if (!ecoute.signal.aborted) mesurer(); });
    mesurer();
    montrer(c);

    return {
      regler(n) {
        r = { ...r, ...n };
        mesurer();
      },
      rejouer() {
        arreter();
        if (ctx.mouvementReduit()) { poser(1); return; }
        cible = c = 0;
        scene = {};
        animer();
      },
      detruire() {
        arreter();
        ecoute.abort();
        veille.disconnect();
        zone.innerHTML = avant;
        curseur?.style.removeProperty("--fx-concentre-c");
        racine.classList.remove("fx-concentre");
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
