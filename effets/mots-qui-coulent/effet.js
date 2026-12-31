/**
 * mots-qui-coulent : quand la largeur change, chaque mot glisse vers sa nouvelle place au lieu de sauter.
 * Le texte reste un vrai paragraphe, simplement mesuré avant et après. Les lignes coulent comme un ruban :
 * les mots glissent le long de leur ligne ; celui qui déborde s'efface au bout, puis revient sur la
 * suivante une fois sa place dégagée. Aucun mot n'en recouvre un autre, à aucun instant.
 * Le mot repère (celui qu'on a cliqué) est relié à sa nouvelle place par un fil fin, dans l'interligne.
 */

const CSS = `
.fx-coule [data-fx-coule]{position:relative}
.fx-coule-mot{position:relative;display:inline-block;cursor:pointer}
.fx-coule-mot.fx-repere{z-index:2;margin:0 .24em;color:var(--text-strong)}
.fx-coule-mot.fx-repere::before{content:"";position:absolute;z-index:-1;inset:.08em -.22em;border-radius:.3em;background:color-mix(in srgb,var(--action) calc(var(--fx-coule-teinte,.35) * var(--fx-coule-gain,1) * 100%),var(--surface))}
.fx-coule-trace{position:absolute;left:0;top:0;width:100%;height:100%;overflow:visible;pointer-events:none}
.fx-coule-trace>*{fill:none;stroke:var(--fx-coule-trait,var(--action));stroke-width:1;stroke-linecap:round;opacity:0}
.fx-coule-trace rect{stroke-dasharray:3 3}
[data-theme="light"] .fx-coule{--fx-coule-gain:1.5;--fx-coule-trait:var(--action-pressed)}
.fx-coule [data-fx-tire]{touch-action:none;cursor:ew-resize}
`;

const borner = (a, b = 0, c = 1) => Math.max(b, Math.min(c, a));
const lisser = (a) => a * a * (3 - 2 * a);
const NS = "http://www.w3.org/2000/svg";
/** largeur de repos, entre la plus étroite et la plus large */
const REPOS = 0.4;

export const effet = {
  id: "mots-qui-coulent",
  version: 1,
  nom: "Mots qui coulent",
  famille: "texte",
  resume: "Quand la largeur change, chaque mot glisse vers sa nouvelle ligne : on ne perd pas sa place.",
  role: "Redimensionner un panneau de texte sans avoir à chercher ensuite le mot qu'on était en train de lire.",
  usages: ["Volet redimensionnable", "Passage en plein écran", "Lecteur d'articles"],
  origine: "sHADEX",
  themes: ["sombre", "clair"],
  cibles: ["[data-fx-coule] (paragraphe)", "[data-fx-largeur] (panneau)", "[data-fx-tire] (poignée)"],
  icone: '<path d="M4 5h10"/><rect x="16.500" y="3" width="4.500" height="4" rx="1"/><path d="M18.700 10.500c0 3.500-4 2.500-7 3.200-2 .5-3 1.300-3.700 2.300"/><rect x="4" y="17" width="4.500" height="4" rx="1"/><path d="M11 19h9"/>',
  parametres: [
    { cle: "duree", nom: "Temps du trajet", type: "plage", min: 150, max: 700, pas: 10, defaut: 320, unite: "ms" },
    { cle: "teinte", nom: "Teinte du mot repère", type: "plage", min: 0, max: 0.8, pas: 0.05, defaut: 0.35 },
    { cle: "trace", nom: "Fil du mot repère", type: "interrupteur", defaut: true },
  ],
  cout: {
    repos: "Aucun calcul.",
    actif: "Une mesure des mots à chaque changement de largeur, puis un transform par mot déplacé.",
    gpu: "Seuls les mots qui bougent sont redessinés. Faible jusqu'à quelques centaines de mots visibles.",
  },
  mouvementReduit: "Les mots prennent leur place d'un coup ; le mot repère reste teinté.",
  swift: {
    piste: "SwiftUI : un Layout en flux dont chaque mot est un Text identifié par son rang ; .animation(.smooth(duration: 0.32), value: largeur) fait glisser les mots, et une transition .asymmetric(insertion: .offset(x: -8).combined(with: .opacity), removal: .opacity) prend en charge ceux dont la ligne change.",
    fichier: "swiftui.swift",
  },
  textes: {
    en: {
      nom: "Flowing words",
      resume: "When the width changes, each word glides to its new line, so you never lose your place.",
      role: "Resize a text panel without having to hunt for the word you were reading.",
      usages: ["Resizable panel", "Going full screen", "Article reader"],
      cout: { repos: "No work.", actif: "One measurement of the words at each width change, then one transform per moved word.", gpu: "Only moving words are repainted. Low up to a few hundred visible words." },
      mouvementReduit: "Words take their place at once; the marked word stays tinted.",
      parametres: { duree: "Travel time", teinte: "Tint of the marked word", trace: "Thread of the marked word" },
    },
    es: {
      nom: "Palabras que fluyen",
      resume: "Al cambiar el ancho, cada palabra se desliza hasta su nueva línea y no pierdes el sitio.",
      role: "Cambiar el tamaño de un panel de texto sin tener que buscar después la palabra que se estaba leyendo.",
      usages: ["Panel ajustable", "Paso a pantalla completa", "Lector de artículos"],
      cout: { repos: "Sin cálculo.", actif: "Una medida de las palabras en cada cambio de ancho y un transform por palabra desplazada.", gpu: "Solo se repintan las palabras que se mueven. Bajo hasta unos cientos de palabras visibles." },
      mouvementReduit: "Las palabras ocupan su sitio de golpe; la palabra marcada sigue teñida.",
      parametres: { duree: "Tiempo del trayecto", teinte: "Tinte de la palabra marcada", trace: "Hilo de la palabra marcada" },
    },
    it: {
      nom: "Parole che scorrono",
      resume: "Quando cambia la larghezza, ogni parola scivola sulla sua nuova riga e non perdi il segno.",
      role: "Ridimensionare un pannello di testo senza dover poi cercare la parola che si stava leggendo.",
      usages: ["Pannello ridimensionabile", "Passaggio a schermo intero", "Lettore di articoli"],
      cout: { repos: "Nessun calcolo.", actif: "Una misura delle parole a ogni cambio di larghezza, poi un transform per ogni parola spostata.", gpu: "Vengono ridisegnate solo le parole in movimento. Basso fino a qualche centinaio di parole visibili." },
      mouvementReduit: "Le parole prendono posto di colpo; la parola segnata resta colorata.",
      parametres: { duree: "Tempo del tragitto", teinte: "Tinta della parola segnata", trace: "Filo della parola segnata" },
    },
  },
  vue: {
    html: `<div class="mc-cadre"><div class="mc-panneau" data-fx-largeur><p data-fx-coule><span data-mot="a"></span> <span data-mot="b"></span> <span class="mc-long" data-mot="c"></span></p><span class="mc-poignee" data-fx-tire role="separator" aria-orientation="vertical" tabindex="0" aria-label="Largeur du panneau"></span></div></div>`,
    css: `
.vg-mots-qui-coulent .mc-cadre{position:relative;width:236px;height:164px}
.vg-mots-qui-coulent .mc-panneau{position:relative;width:100%;min-width:146px;max-width:100%;height:100%;padding:13px 14px 0 15px;border-radius:12px;background:var(--surface);box-shadow:0 0 0 1px var(--border)}
.vg-mots-qui-coulent p{margin:0;font-size:12px;line-height:1.6;text-align:left;color:var(--text)}
.vg-mots-qui-coulent .mc-long{display:none}
.vg-mots-qui-coulent .mc-poignee{position:absolute;right:-9px;top:0;width:18px;height:100%;border-radius:9px;outline-offset:-2px}
.vg-mots-qui-coulent .mc-poignee::after{content:"";position:absolute;left:6px;top:50%;width:6px;height:34px;margin-top:-17px;border-radius:3px;background:var(--text-muted);box-shadow:0 0 0 3px var(--bg);transition:background .15s}
.vg-mots-qui-coulent .mc-poignee:hover::after,.vg-mots-qui-coulent .mc-poignee:focus-visible::after,.vg-mots-qui-coulent .mc-poignee.fx-tenue::after{background:var(--action)}
.vg-mots-qui-coulent .mc-poignee:focus-visible{outline:none}
.vg-mots-qui-coulent.grande .mc-cadre{width:min(92%,516px);height:312px}
.vg-mots-qui-coulent.grande .mc-panneau{min-width:318px;padding:27px 34px 0 32px;border-radius:18px}
.vg-mots-qui-coulent.grande p{font-size:19px;line-height:1.62}
.vg-mots-qui-coulent.grande .mc-long{display:inline}
.vg-mots-qui-coulent.grande .mc-poignee{right:-12px;width:24px}
.vg-mots-qui-coulent.grande .mc-poignee::after{left:9px;height:56px;margin-top:-28px;box-shadow:0 0 0 4px var(--bg)}`,
    mots: {
      fr: { a: "Le train longe la côte pendant une heure, puis s'enfonce dans les collines.", b: "À chaque virage, la mer réapparaît un instant entre les pins.", c: "Les voyageurs lèvent les yeux de leur livre et retrouvent leur ligne sans la chercher." },
      en: { a: "The train follows the coast for an hour, then heads into the hills.", b: "At every bend, the sea comes back for a moment between the pines.", c: "Passengers look up from their books and find their line again without searching." },
      es: { a: "El tren bordea la costa durante una hora y luego se adentra en las colinas.", b: "En cada curva, el mar reaparece un instante entre los pinos.", c: "Los viajeros levantan la vista del libro y vuelven a su línea sin buscarla." },
      it: { a: "Il treno costeggia il mare per un'ora, poi si addentra tra le colline.", b: "A ogni curva l'acqua riappare un istante tra i pini.", c: "I viaggiatori alzano gli occhi dal libro e ritrovano la riga senza cercarla." },
    },
    repos: (racine) => racine.dispatchEvent(new CustomEvent("fx-coule-repos")),
  },

  monter(racine, reglages, ctx) {
    const liberer = injecter("fx-mots-qui-coulent-css", CSS);
    racine.classList.add("fx-coule");
    let r = { ...reglages };
    const zone = racine.querySelector("[data-fx-coule]");
    const panneau = racine.querySelector("[data-fx-largeur]");
    const poignee = racine.querySelector("[data-fx-tire]");
    const avant = zone.innerHTML;
    const largeurInitiale = panneau?.style.width ?? "";

    // découpe en mots sans toucher aux éléments déjà présents
    const mots = [];
    const marcheur = document.createTreeWalker(zone, NodeFilter.SHOW_TEXT);
    const textes = [];
    while (marcheur.nextNode()) textes.push(marcheur.currentNode);
    for (const t of textes) {
      const f = document.createDocumentFragment();
      for (const bout of t.data.split(/(\s+)/)) {
        if (!bout) continue;
        if (/^\s+$/.test(bout)) { f.append(" "); continue; }
        const el = document.createElement("span");
        el.className = "fx-coule-mot";
        el.textContent = bout;
        f.append(el);
        // lx, ly : place dans la page ; px, py : place où on le voit. etat : "la", "sort" (il s'efface) ou "cache"
        mots.push({ el, rang: mots.length, vu: true, lx: 0, ly: 0, l: 0, px: 0, py: 0, tx: 0, vx: 0, o: 1, etat: "la", sens: 1 });
      }
      t.replaceWith(f);
    }

    const trace = document.createElementNS(NS, "svg");
    trace.setAttribute("class", "fx-coule-trace");
    trace.setAttribute("aria-hidden", "true");
    trace.innerHTML = `<rect rx="4"/><path class="fx-raccord"/><path class="fx-trajet" pathLength="1"/>`;
    const caseVide = trace.querySelector("rect"), raccord = trace.querySelector(".fx-raccord"), chemin = trace.querySelector(".fx-trajet");
    zone.append(trace);

    let repere = null, origine = null, trajet = null, image = 0, scene = null, tire = null, precedent = 0;
    let voile = 0, fige = false; // case pointillée : visible, puis effacée après le geste, sauf au repos
    let hauteur = 20, interligne = 28, espace = 5, em = 16, largeur = 0, calme = 0;

    /** place d'un mot dans la page, à la fraction de pixel, sans le décalage qu'on lui applique (tx) */
    const lire = (m, b = zone.getBoundingClientRect(), z = b.width / zone.offsetWidth || 1) => {
      if (!m.el.offsetParent) return null;
      const q = m.el.getBoundingClientRect();
      return { x: (q.left - b.left) / z - m.tx, y: m.el.offsetTop, l: q.width / z };
    };
    const mesurer = () => {
      let petit = 99;
      const b = zone.getBoundingClientRect(), z = b.width / zone.offsetWidth || 1;
      mots.forEach((m, i) => {
        const p = lire(m, b, z);
        m.vu = !!p;
        if (!p) return;
        Object.assign(m, { lx: p.x, ly: p.y, l: p.l });
        const a = mots[i - 1];
        if (a?.vu && a.ly === m.ly && a !== repere && m !== repere) petit = Math.min(petit, m.lx - a.lx - a.l);
      });
      if (petit < 99) espace = petit;
      hauteur = mots[0]?.el.offsetHeight || 20;
      const s = getComputedStyle(zone);
      em = parseFloat(s.fontSize) || 16;
      interligne = parseFloat(s.lineHeight) || hauteur * 1.4;
    };
    /** écart minimal entre deux voisins ; le fond teinté du repère en demande davantage */
    const ecart = (a, b) => espace - 0.1 + (a === repere || b === repere ? em * 0.2 : 0);
    const peindre = (m) => {
      const dx = m.px - m.lx, dy = m.py - m.ly, pose = Math.abs(dx) < 0.05 && !dy;
      m.tx = pose ? 0 : Number(dx.toFixed(2));
      m.el.style.transform = pose ? "" : `translate(${m.tx}px,${dy.toFixed(2)}px)`;
      m.el.style.opacity = m.o >= 1 ? "" : m.o.toFixed(3);
    };
    /** pose tout le texte à sa place, sans mouvement */
    const poser = () => {
      mesurer();
      for (const m of mots) { Object.assign(m, { px: m.lx, py: m.ly, vx: 0, o: 1, etat: "la" }); peindre(m); }
      trajet = null;
      tracer();
    };

    /** le bord droit du panneau, dans le repère du texte */
    const bordPanneau = () => {
      const a = panneau.getBoundingClientRect(), b = zone.getBoundingClientRect(), z = a.width / panneau.offsetWidth || 1;
      return (a.right - b.left) / z;
    };
    /** la case pointillée ne se montre que là où il n'y a plus de texte ni de bord à recouvrir */
    const caseLibre = () => {
      if (!origine || !repere || !panneau) return false;
      const g = origine.x - 5, d = origine.x + origine.l + 5, bord = bordPanneau();
      if (g < bord + 5 && d > bord - 14) return false;
      return !mots.some((m) => m.vu && Math.abs(m.ly - origine.y) < hauteur && m.lx < d && m.lx + m.l > g);
    };
    const arrondi = (pts, R) => {
      let d = `M${pts[0][0]} ${pts[0][1]}`;
      for (let i = 1; i < pts.length - 1; i++) {
        const [a, b, c] = [pts[i - 1], pts[i], pts[i + 1]];
        const u = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, v = Math.hypot(c[0] - b[0], c[1] - b[1]) || 1, q = Math.min(R, u / 2, v / 2);
        d += `L${b[0] - ((b[0] - a[0]) / u) * q} ${b[1] - ((b[1] - a[1]) / u) * q}Q${b[0]} ${b[1]} ${b[0] + ((c[0] - b[0]) / v) * q} ${b[1] + ((c[1] - b[1]) / v) * q}`;
      }
      return `${d}L${pts.at(-1)[0]} ${pts.at(-1)[1]}`;
    };
    const tracer = () => {
      const actif = r.trace && repere;
      // le trajet : un fil fin dans l'interligne et la marge, effacé dès que le mot est arrivé
      if (actif && trajet) {
        const A = { x: trajet.x + trajet.l / 2, y: trajet.y + hauteur / 2 }, B = { x: repere.lx + repere.l / 2, y: repere.ly + hauteur / 2 };
        const bas = B.y >= A.y ? 1 : -1, ya = A.y + (bas * interligne) / 2, yb = B.y - (bas * interligne) / 2;
        const marge = Math.max(A.x, zone.clientWidth + Math.min(11, (bordPanneau() - zone.clientWidth) * 0.4));
        chemin.setAttribute("d", Math.abs(ya - yb) < 2 ? `M${A.x} ${ya}L${B.x} ${yb}` : arrondi([[A.x, ya], [marge, ya], [marge, yb], [B.x, yb]], 7));
        chemin.style.strokeDasharray = `${lisser(borner(trajet.k)).toFixed(4)} 2`;
        chemin.style.opacity = (0.42 * trajet.o).toFixed(3);
      } else chemin.style.opacity = "0";
      const vue = actif && voile > 0 && Math.abs(repere.ly - (origine?.y ?? repere.ly)) > 2 && caseLibre();
      caseVide.style.opacity = vue ? (0.7 * borner(voile)).toFixed(3) : "0";
      raccord.style.opacity = "0";
      if (!vue) return;
      for (const [k, v] of Object.entries({ x: origine.x - 5, y: origine.y + 1, width: origine.l + 10, height: hauteur - 2 })) caseVide.setAttribute(k, v);
      // court raccord, hors du panneau : il descend à la hauteur de la ligne où le mot est parti
      const x = origine.x + origine.l / 2, bord = bordPanneau(), y = repere.ly + hauteur / 2, bas = y > origine.y ? 1 : -1;
      const de = bas > 0 ? origine.y + hauteur + 3 : origine.y - 3, bout = Math.max(bord + 9, x - 16);
      if (bout > x - 6 || (y - de) * bas < 6) return;
      raccord.setAttribute("d", arrondi([[x, de], [x, y], [bout, y]], 7));
      raccord.style.opacity = (0.55 * borner(voile)).toFixed(3);
    };

    /** la mise en page vient de changer */
    const deplacer = () => {
      mesurer();
      if (fige && !scene) { fige = false; voile = 0; }
      if (ctx.mouvementReduit()) { poser(); return; }
      let bouge = false;
      for (const m of mots) {
        if (!m.vu) continue;
        if (Math.abs(m.ly - m.py) > 2) {
          if (m.etat === "la") {
            m.etat = "sort";
            if (m === repere) {
              if (!origine || voile <= 0) origine = { x: m.px, y: m.py, l: m.l };
              voile = 2.2;
              if (r.trace) trajet = { x: m.px, y: m.py, l: m.l, k: 0, o: 1 };
            }
          }
          m.sens = m.ly > m.py ? 1 : -1; // vers le bas il sort par la droite, vers le haut par la gauche
        } else if (m.etat === "sort") m.etat = "la";
        if (m.etat !== "la" || Math.abs(m.px - m.lx) > 0.05) bouge = true;
        peindre(m);
      }
      if (bouge) animer(); else tracer();
    };

    const visibles = () => {
      const lignes = new Map();
      for (const m of mots) {
        if (!m.vu || m.etat === "cache") continue;
        const y = Math.round(m.py);
        if (!lignes.has(y)) lignes.set(y, []);
        lignes.get(y).push(m); // dans l'ordre de lecture, donc de gauche à droite
      }
      return lignes;
    };
    /** aucun mot n'en touche un autre : ceux qui glissent attendent que la voie soit libre */
    const degager = (ligne) => {
      for (let i = ligne.length - 2; i >= 0; i--) {
        const [m, s] = [ligne[i], ligne[i + 1]], max = s.px - ecart(m, s) - m.l;
        if (m.etat === "la" && m.px > max) { m.px = max; m.vx = Math.min(0, m.vx); }
      }
      for (let i = 0; i < ligne.length; i++) {
        const [p, m] = [ligne[i - 1], ligne[i]], min = p ? p.px + p.l + ecart(p, m) : -em * 0.45; // jamais hors de la marge
        if (m.etat === "la" && m.px < min) { m.px = min; m.vx = Math.max(0, m.vx); }
      }
      // place impossible (deux changements coup sur coup) : le mot qui sortait disparaît tout de suite
      for (let i = 1; i < ligne.length; i++) {
        const [p, m] = [ligne[i - 1], ligne[i]];
        if (p.px + p.l > m.px + 0.5) { const s = p.etat === "sort" ? p : m.etat === "sort" ? m : null; if (s) { s.o = 0; s.etat = "cache"; peindre(s); } }
      }
    };

    const animer = () => { if (!image) { precedent = 0; image = requestAnimationFrame(pas); } };
    function pas(t) {
      const debut = performance.now();
      const dt = precedent ? Math.min(0.034, (t - precedent) / 1000) : 1 / 60;
      precedent = t;
      let encore = false;
      if (scene) {
        // un seul geste : de la pleine largeur à la largeur de repos
        const x = (t - (scene.t0 ??= t)) / 1000 - 0.25, max = bornes().max;
        poserLargeur(max + (largeurRepos - max) * lisser(borner(x / 2.1)));
        siLargeurChange();
        if (x >= 2.1) { scene = null; fige = true; }
        encore = true;
      }
      const w = 4.6 / (r.duree / 1000), f = Math.exp(-w * dt), sortie = r.duree * 0.00028;
      for (const m of mots) {
        if (!m.vu) continue;
        if (m.etat === "sort") {
          m.o -= dt / sortie;
          m.px += m.sens * 55 * dt;
          if (m.o <= 0.04) { m.o = 0; m.etat = "cache"; }
        } else if (m.etat === "la") {
          const e = m.px - m.lx, u = m.vx + w * e;
          m.px = m.lx + (e + u * dt) * f;
          m.vx = (m.vx - w * u * dt) * f;
          if (Math.abs(m.px - m.lx) < 0.1 && Math.abs(m.vx) < 6) { m.px = m.lx; m.vx = 0; }
          if (m.o < 1) m.o = Math.min(1, m.o + dt / (r.duree * 0.0005));
        }
      }
      const lignes = visibles();
      lignes.forEach(degager);
      // un mot caché revient dès que ses voisins lui laissent la place, au plus près de la sienne
      calme = mots.some((m) => m.vu && (m.etat === "sort" || (m.etat === "la" && m.px !== m.lx))) ? 0 : calme + dt;
      for (const m of mots) {
        if (!m.vu || m.etat !== "cache") continue;
        encore = true;
        if (m === repere && trajet && trajet.k < 0.9) continue;
        const y = Math.round(m.ly), ligne = lignes.get(y) ?? [];
        const n = ligne.findIndex((v) => v.rang > m.rang), i = n < 0 ? ligne.length : n, a = ligne[i - 1], b = ligne[i];
        const min = a ? a.px + a.l + ecart(a, m) : -em * 0.45, max = b ? b.px - m.l - ecart(m, b) : zone.clientWidth - m.l + em * 0.45;
        // calme : tout est posé, sa place existe forcément (écarts d'arrondi)
        if (min > max && calme < 0.25) continue;
        const x = min > max ? m.lx : borner(m.lx - m.sens * em * 0.45, min, max);
        Object.assign(m, { etat: "la", px: x, py: m.ly, vx: 0, o: 0.05 });
        ligne.splice(i, 0, m);
        lignes.set(y, ligne);
      }
      for (const m of mots) {
        if (!m.vu) continue;
        if (m.etat !== "la" || m.px !== m.lx || m.o < 1) encore = true;
        peindre(m);
      }
      if (trajet) {
        trajet.k += dt / (r.duree * 0.0009);
        if (repere?.etat === "la") trajet.o -= dt / 0.2;
        if (trajet.o <= 0) trajet = null;
        encore = true;
      }
      if (voile > 0 && !scene && !tire && !fige) { voile -= dt / 0.7; encore = true; }
      tracer();
      image = encore ? requestAnimationFrame(pas) : 0;
      ctx.compter(performance.now() - debut);
    }

    const bornes = () => {
      const s = getComputedStyle(panneau);
      const max = panneau.parentElement.clientWidth;
      return { min: Math.min(max, parseFloat(s.minWidth) || max * 0.5), max };
    };
    const poserLargeur = (l) => {
      const { min, max } = bornes();
      const v = borner(l, min, max);
      panneau.style.width = `${v}px`;
      poignee?.setAttribute("aria-valuenow", String(Math.round((100 * (v - min)) / (max - min || 1))));
    };
    // au centième : une fraction de pixel suffit à renvoyer un mot à la ligne
    const largeurExacte = () => Math.round(zone.getBoundingClientRect().width * 100);
    const siLargeurChange = () => {
      const l = largeurExacte();
      if (l === largeur) return;
      largeur = l;
      deplacer();
    };
    const arreter = () => { cancelAnimationFrame(image); image = 0; scene = null; trajet = null; };

    const marquer = (m) => { repere?.el.classList.remove("fx-repere"); repere = m; m?.el.classList.add("fx-repere"); };
    let largeurRepos = 0;
    /** démonstration : un mot de fin de ligne, et une largeur de repos qui laisse son ancienne place hors du panneau */
    const preparer = () => {
      const { min, max } = bornes(), defaut = min + (max - min) * REPOS;
      const garde = repere;
      let mieux = null;
      poserLargeur(max);
      const large = zone.clientWidth;
      // en pleine largeur : les mots de la moitié droite, et un mot choisi par l'utilisateur s'il y en a un
      const candidats = (garde && !garde.demo ? [garde] : mots).filter((m) => (lire(m)?.x ?? 0) > large * 0.5 && (m === garde || m.el.textContent.length > 3));
      for (const m of candidats) {
        marquer(m);
        poserLargeur(max);
        const A = lire(m), libre = max - (bordPanneau() - A.x) - 13, dehors = libre >= min;
        const l = dehors ? Math.min(defaut, libre) : defaut; // à défaut, un repère sans case pointillée
        poserLargeur(l);
        const B = lire(m);
        if (B.y <= A.y + 2) continue;
        const note = Math.min(9, m.el.textContent.length) * 0.12 - Math.abs(m.rang / mots.length - 0.55) + ((l - min) / (max - min)) * 1.2 + (dehors ? 2 : 0);
        if (!mieux || note > mieux.note) mieux = { m, A, l, note };
      }
      marquer(mieux?.m ?? garde ?? null);
      if (mieux && mieux.m !== garde) mieux.m.demo = true;
      largeurRepos = mieux?.l ?? defaut;
      return mieux;
    };
    const repos = () => {
      arreter();
      if (!panneau || !zone.clientWidth) return;
      const c = preparer();
      poserLargeur(largeurRepos);
      largeur = largeurExacte();
      origine = c ? { x: c.A.x, y: c.A.y, l: c.A.l } : null;
      fige = !!c;
      voile = c ? 1 : 0;
      poser();
    };

    const ecoute = new AbortController();
    const o = { signal: ecoute.signal };
    racine.addEventListener("fx-coule-repos", repos, o);
    zone.addEventListener("click", (e) => {
      const m = mots.find((x) => x.el === e.target);
      if (!m || m === repere) return;
      arreter();
      fige = false;
      voile = 0;
      origine = null;
      m.demo = false;
      marquer(m);
      deplacer(); // le fond teinté prend un peu de place : ses voisins s'écartent
    }, o);
    poignee?.addEventListener("pointerdown", (e) => {
      if (e.button) return;
      e.preventDefault();
      poignee.focus({ preventScroll: true });
      poignee.setPointerCapture(e.pointerId);
      poignee.classList.add("fx-tenue");
      scene = null;
      const b = panneau.getBoundingClientRect();
      tire = { x: e.clientX, l: panneau.offsetWidth, zoom: b.width / panneau.offsetWidth || 1 };
    }, o);
    poignee?.addEventListener("pointermove", (e) => {
      if (tire) poserLargeur(tire.l + (e.clientX - tire.x) / tire.zoom);
    }, o);
    const lacher = () => { if (!tire) return; tire = null; poignee.classList.remove("fx-tenue"); if (voile > 0 && !fige) animer(); };
    poignee?.addEventListener("pointerup", lacher, o);
    poignee?.addEventListener("pointercancel", lacher, o);
    poignee?.addEventListener("keydown", (e) => {
      const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
      if (!d) return;
      e.preventDefault();
      scene = null;
      poserLargeur(panneau.offsetWidth + d * (e.shiftKey ? 60 : 18));
    }, o);

    // toute largeur qui change, d'où qu'elle vienne, fait couler les mots
    const veille = new ResizeObserver(siLargeurChange);
    const appliquer = () => racine.style.setProperty("--fx-coule-teinte", String(r.teinte));
    appliquer();
    poser();
    largeur = largeurExacte();
    veille.observe(zone);
    document.fonts?.ready.then(() => { if (!ecoute.signal.aborted && !image) (fige ? repos : poser)(); });

    return {
      regler(n) {
        r = { ...r, ...n };
        appliquer();
        tracer();
      },
      rejouer() {
        arreter();
        if (!panneau) return;
        if (ctx.mouvementReduit()) { repos(); return; }
        preparer();
        poserLargeur(bornes().max);
        largeur = largeurExacte();
        origine = null;
        voile = 0;
        fige = false;
        poser();
        scene = {};
        animer();
      },
      detruire() {
        ecoute.abort();
        veille.disconnect();
        arreter();
        zone.innerHTML = avant;
        if (panneau) panneau.style.width = largeurInitiale;
        poignee?.classList.remove("fx-tenue");
        poignee?.removeAttribute("aria-valuenow");
        racine.style.removeProperty("--fx-coule-teinte");
        racine.classList.remove("fx-coule");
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
