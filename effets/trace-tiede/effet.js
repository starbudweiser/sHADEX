/**
 * trace-tiede : le texte garde la chaleur des passages où l'on s'est arrêté. Un profil de température
 * est tenu le long du document ; lire lentement dépose de la chaleur, qui diffuse et refroidit avec
 * le temps. Le refroidissement se calcule d'après l'heure, seulement quand on redessine : rien ne
 * tourne entre deux lectures.
 */

const CSS = `
.fx-tiede [data-fx-tiede]{position:relative;isolation:isolate}
.fx-tiede-fond{position:absolute;left:0;top:0;width:100%;height:100%;z-index:-1;pointer-events:none}
.fx-tiede-repere{position:absolute;left:0;top:0;width:3px;height:22px;margin-top:-11px;border-radius:2px;background:var(--text-strong);opacity:0;pointer-events:none;transition:opacity .25s ease}
.fx-tiede-repere.fx-tiede-la{opacity:.85}
`;

const borner = (a, b = 0, c = 1) => Math.max(b, Math.min(c, a));
const lisser = (a) => a * a * (3 - 2 * a);
/** hauteur d'une case du profil, en px */
const PAS = 3;
/** colonnes du dessin : la chaleur est très douce en largeur, 120 suffisent */
const COL = 120;

export const effet = {
  id: "trace-tiede",
  version: 1,
  nom: "Trace tiède",
  famille: "texte",
  labo: true,
  resume: "Le document garde la chaleur des passages où l'on s'est arrêté, puis elle refroidit.",
  role: "Retrouver d'un coup d'œil l'endroit où l'on en était et ce qu'on a lu avec attention, sans poser de marque-page.",
  usages: ["Long article", "Relecture d'un contrat", "Documentation technique"],
  origine: "sHADEX",
  themes: ["sombre", "clair"],
  cibles: ["[data-fx-tiede] (bloc de texte)"],
  icone: '<path d="M9 4h12M9 8h12M9 20h12"/><path d="M9 12h9M9 16h11"/><path d="M4 9c-1.500 1.500 1.500 2.500 0 4s1.500 2.500 0 4"/>',
  parametres: [
    { cle: "force", nom: "Chaleur visible", type: "plage", min: 0.2, max: 1.4, pas: 0.05, defaut: 0.9 },
    { cle: "portee", nom: "Étalement derrière le texte", type: "plage", min: 0.1, max: 1, pas: 0.05, defaut: 0.45 },
    { cle: "refroidir", nom: "Temps pour refroidir", type: "plage", min: 1, max: 240, pas: 1, defaut: 45, unite: "min" },
  ],
  cout: {
    repos: "Aucun calcul : le refroidissement est rattrapé au prochain passage.",
    actif: "Un petit dessin de 120 colonnes à chaque image pendant la lecture au curseur.",
    gpu: "Un calque étiré derrière le texte. Très faible.",
  },
  mouvementReduit: "La chaleur s'affiche d'un coup, sans repère qui descend.",
  swift: {
    piste: "SwiftUI : un tableau de températures par paragraphe, mis à jour par onScrollGeometryChange (lent = lu), dessiné dans un Canvas derrière le texte avec des LinearGradient par bande et .blur ; la température affichée vaut T0 × exp(-(maintenant - date) / tau), rangée avec le document.",
    fichier: "swiftui.swift",
  },
  textes: {
    en: {
      nom: "Warm trace",
      resume: "The document stays warm where you paused to read, then cools down with time.",
      role: "See at a glance where you were and what you read carefully, without placing a bookmark.",
      usages: ["Long article", "Contract review", "Technical documentation"],
      cout: { repos: "No work: cooling is caught up on the next visit.", actif: "A small 120-column drawing each frame while reading with the pointer.", gpu: "One stretched layer behind the text. Very low." },
      mouvementReduit: "The warmth appears at once, with no marker moving down.",
      parametres: { force: "Visible warmth", portee: "Spread behind the text", refroidir: "Time to cool down" },
    },
    es: {
      nom: "Huella tibia",
      resume: "El documento guarda el calor de los pasajes donde te detuviste y se enfría con el tiempo.",
      role: "Encontrar de un vistazo por dónde ibas y lo que leíste con atención, sin poner un marcador.",
      usages: ["Artículo largo", "Revisión de un contrato", "Documentación técnica"],
      cout: { repos: "Sin cálculo: el enfriamiento se recupera en la siguiente visita.", actif: "Un pequeño dibujo de 120 columnas por fotograma mientras se lee con el cursor.", gpu: "Una capa estirada detrás del texto. Muy bajo." },
      mouvementReduit: "El calor aparece de golpe, sin marca que baje.",
      parametres: { force: "Calor visible", portee: "Extensión detrás del texto", refroidir: "Tiempo para enfriarse" },
    },
    it: {
      nom: "Traccia tiepida",
      resume: "Il documento conserva il calore dei passi su cui ti sei fermato, poi si raffredda.",
      role: "Ritrovare a colpo d'occhio dove eri arrivato e che cosa hai letto con attenzione, senza mettere un segnalibro.",
      usages: ["Articolo lungo", "Rilettura di un contratto", "Documentazione tecnica"],
      cout: { repos: "Nessun calcolo: il raffreddamento viene recuperato alla visita successiva.", actif: "Un piccolo disegno di 120 colonne a ogni fotogramma mentre si legge con il cursore.", gpu: "Un livello stirato dietro il testo. Molto basso." },
      mouvementReduit: "Il calore appare di colpo, senza indicatore che scende.",
      parametres: { force: "Calore visibile", portee: "Estensione dietro il testo", refroidir: "Tempo per raffreddarsi" },
    },
  },
  vue: {
    html: `<div class="tt-page" data-fx-tiede><div class="tt-texte"><p data-mot="a"></p><p data-mot="b"></p></div></div>`,
    css: `
.vg-trace-tiede .tt-page{width:236px;height:166px;border-radius:12px;overflow:hidden;background:var(--surface);box-shadow:0 0 0 1px var(--border)}
.vg-trace-tiede .tt-texte{height:100%;padding:12px 16px 0 21px;overflow:hidden;mask-image:linear-gradient(#000 calc(100% - 30px),transparent calc(100% - 5px))}
.vg-trace-tiede p{margin:0 0 7px;font-size:11.8px;line-height:1.48;text-align:left;color:var(--text)}
.vg-trace-tiede .fx-tiede-repere{left:9px;height:14px;margin-top:-7px}
.vg-trace-tiede.grande .tt-page{width:min(88%,496px);height:auto;border-radius:18px}
.vg-trace-tiede.grande .tt-texte{height:auto;padding:28px 34px 18px 46px;mask-image:none}
.vg-trace-tiede.grande p{margin-bottom:13px;font-size:17.5px;line-height:1.58}
.vg-trace-tiede.grande .fx-tiede-repere{left:22px;height:22px;margin-top:-11px}`,
    mots: {
      fr: { a: "Le village vit au rythme de la rivière. Au printemps, elle déborde et nourrit les prés ; en été, on la traverse à pied. Chaque maison garde, près de la porte, une marque de la crue de 1910.", b: "Les anciens la montrent aux enfants, puis parlent du pont emporté en une nuit. Il a fallu deux ans pour le rebâtir, pierre après pierre, un peu plus haut. Depuis, personne n'a construit sur la rive basse, et les saules y sont revenus." },
      en: { a: "The village lives by the river. In spring it floods and feeds the meadows; in summer you can walk across it. By the door of every house there is a mark left by the flood of 1910.", b: "The old people show it to the children, then tell how the bridge was swept away in one night. It took two years to rebuild it, stone by stone, a little higher up. Since then nobody has built on the low bank, and the willows have come back." },
      es: { a: "El pueblo vive al ritmo del río. En primavera se desborda y alimenta los prados; en verano se cruza a pie. Cada casa conserva, junto a la puerta, una marca de la crecida de 1910.", b: "Los mayores se la enseñan a los niños y luego hablan del puente que el agua se llevó en una noche. Hicieron falta dos años para levantarlo otra vez, piedra a piedra, un poco más arriba. Desde entonces nadie ha construido en la orilla baja." },
      it: { a: "Il paese vive al ritmo del fiume. In primavera straripa e nutre i prati; d'estate lo si attraversa a piedi. Ogni casa conserva, accanto alla porta, un segno della piena del 1910.", b: "Gli anziani lo mostrano ai bambini, poi raccontano del ponte portato via in una notte. Ci sono voluti due anni per ricostruirlo, pietra su pietra, un po' più in alto. Da allora nessuno ha costruito sulla riva bassa." },
    },
    repos: (racine) => racine.dispatchEvent(new CustomEvent("fx-tiede-repos")),
    force: { force: 1.1 },
  },

  monter(racine, reglages, ctx) {
    const liberer = injecter("fx-trace-tiede-css", CSS);
    racine.classList.add("fx-tiede");
    let r = { ...reglages };
    const bloc = racine.querySelector("[data-fx-tiede]");
    const toile = document.createElement("canvas");
    toile.className = "fx-tiede-fond";
    toile.setAttribute("aria-hidden", "true");
    const repere = document.createElement("i");
    repere.className = "fx-tiede-repere";
    repere.setAttribute("aria-hidden", "true");
    bloc.prepend(toile);
    bloc.append(repere);
    const dessin = toile.getContext("2d");

    let profil = new Float32Array(1), image = 0, precedent = 0, scene = null, lecture = null;
    let date = Date.now(); // instant auquel le profil est à jour
    let ligne = 22, rampe = [];

    /** interligne et centres des lignes de texte, pour s'arrêter sur une ligne et non entre deux */
    let centres = [];
    const mesurer = () => {
      const n = Math.max(1, Math.ceil(bloc.clientHeight / PAS));
      if (n !== profil.length) {
        const neuf = new Float32Array(n);
        for (let i = 0; i < n; i++) neuf[i] = profil[Math.min(profil.length - 1, Math.round((i / n) * profil.length))] || 0;
        profil = neuf;
      }
      toile.width = COL;
      toile.height = n;
      const b = bloc.getBoundingClientRect(), z = b.height / bloc.offsetHeight || 1;
      const plage = document.createRange();
      plage.selectNodeContents(bloc);
      const ys = [];
      for (const q of plage.getClientRects()) {
        const y = (q.top + q.height / 2 - b.top) / z;
        if (q.width > 4 && q.height > 6 && q.height < 60 && !ys.some((v) => Math.abs(v - y) < 5)) ys.push(y);
      }
      centres = ys.sort((a, c) => a - c);
      ligne = centres.length > 1 ? centres[1] - centres[0] : 22;
    };
    const surLigne = (y) => centres.reduce((m, c) => (Math.abs(c - y) < Math.abs(m - y) ? c : m), centres[0] ?? y);

    /** couleurs de la chaleur : braise sourde, puis ambre ; lues dans le thème */
    const teinter = () => {
      const clair = ctx.theme() === "clair";
      const stops = clair ? [[176, 112, 44], [214, 122, 24], [236, 150, 30]] : [[148, 58, 22], [222, 108, 28], [251, 178, 46]];
      rampe = Array.from({ length: 64 }, (_, i) => {
        const t = (i / 63) * 2, k = Math.min(1, Math.floor(t)), f = t - k;
        return stops[k].map((v, c) => v + (stops[k + 1][c] - v) * f);
      });
      rampe.alpha = clair ? 0.62 : 0.66;
    };

    const peindre = () => {
      const n = toile.height, im = dessin.createImageData(COL, n), d = im.data;
      const L = bloc.clientWidth || 1, portee = 40 + r.portee * L * 0.72;
      // le long de x : un bord vif dans la marge, puis une nappe qui s'éteint
      const nappe = new Float32Array(COL), bord = new Float32Array(COL);
      for (let x = 0; x < COL; x++) {
        const px = (x / COL) * L;
        nappe[x] = 0.5 * Math.exp(-((px / portee) ** 1.5) * 1.6);
        bord[x] = 0.62 * Math.exp(-((px / (L * 0.03)) ** 2));
      }
      for (let y = 0; y < n; y++) {
        const T = profil[y];
        if (T < 0.004) continue;
        for (let x = 0; x < COL; x++) {
          // loin du bord, il ne reste que la braise : la teinte baisse avec la chaleur
          const q = nappe[x] + bord[x], a = Math.min(1, q * T ** 0.85 * r.force * rampe.alpha);
          const c = rampe[Math.min(63, Math.floor(T * Math.min(1, 0.25 + q * 0.8) * 63))];
          const i = (y * COL + x) * 4;
          d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2];
          // un rien de bruit évite les marches dans le dégradé
          d[i + 3] = a * 255 + Math.random() - 0.5;
        }
      }
      dessin.putImageData(im, 0, 0);
    };

    /** la chaleur diffuse un peu et baisse : `duree` en fraction du temps de refroidissement */
    const refroidir = (duree) => {
      if (duree <= 0) return;
      const f = Math.exp(-duree * 1.6), n = Math.min(24, Math.floor(duree * 40 + Math.random()));
      for (let k = 0; k < n; k++) {
        let avant = profil[0];
        for (let i = 1; i < profil.length - 1; i++) { const v = profil[i]; profil[i] = (avant + 2 * v + profil[i + 1]) / 4; avant = v; }
      }
      for (let i = 0; i < profil.length; i++) profil[i] *= f;
    };
    const rattraper = () => {
      const m = Date.now();
      refroidir((m - date) / (r.refroidir * 60000));
      date = m;
    };
    /** dépose de la chaleur autour de y, jusqu'à saturation */
    const deposer = (y, q) => {
      const s = (ligne * 0.92) / PAS, c = y / PAS;
      let plein = true;
      for (let i = Math.max(0, Math.floor(c - 3 * s)); i < Math.min(profil.length, c + 3 * s); i++) {
        const g = Math.exp(-(((i - c) / s) ** 2) * 0.9);
        if (profil[i] < g) { profil[i] += (g - profil[i]) * Math.min(1, q); if (g - profil[i] > 0.02) plein = false; }
      }
      return plein;
    };
    const placerRepere = (y, visible) => {
      repere.style.transform = `translateY(${y.toFixed(1)}px)`;
      repere.classList.toggle("fx-tiede-la", visible);
    };

    const arreter = () => { cancelAnimationFrame(image); image = 0; scene = null; };
    const animer = () => { if (!image) { precedent = 0; image = requestAnimationFrame(pas); } };
    function pas(t) {
      const debut = performance.now();
      const dt = precedent ? Math.min(0.05, (t - precedent) / 1000) : 1 / 60;
      precedent = t;
      let encore = false;
      if (scene) {
        const x = (t - (scene.t0 ??= t)) / 1000, { a, b, fin } = scene;
        // il descend, s'arrête sur deux passages, puis s'en va
        const etapes = [[0, 0.5, scene.haut, a], [0.5, 1.05, a, a], [1.05, 1.5, a, b], [1.5, 2.15, b, b], [2.15, 2.5, b, fin]];
        const e = etapes.find(([, f]) => x < f) ?? etapes.at(-1);
        const y = e[2] + (e[3] - e[2]) * lisser(borner((x - e[0]) / (e[1] - e[0])));
        placerRepere(y, x > 0.05 && x < 2.2);
        deposer(y, dt * (e[2] === e[3] ? 6 : 0.35));
        refroidir(dt * (x < 1.05 ? 0.05 : x < 2.1 ? 0.36 : 0.02)); // le temps passe plus vite pour la démonstration
        date = Date.now();
        if (x >= 2.5) { scene = null; placerRepere(y, false); }
        encore = true;
      } else if (lecture) {
        // lecture au curseur : lent, il chauffe ; rapide, il ne laisse rien
        lecture.v *= Math.exp(-dt / 0.08);
        const lent = 1 - borner(lecture.v / (ligne * 9));
        const plein = deposer(lecture.y, dt * 1.5 * lent * lent);
        rattraper();
        encore = !plein || lecture.v > 1;
      }
      peindre();
      image = encore ? requestAnimationFrame(pas) : 0;
      ctx.compter(performance.now() - debut);
    }

    const passages = () => {
      const h = bloc.clientHeight;
      return { haut: centres[0] ?? 0, a: surLigne(h * 0.32), b: surLigne(h * 0.68), fin: surLigne(h * 0.86) };
    };
    const repos = () => {
      arreter();
      profil.fill(0);
      const { a, b } = passages();
      deposer(a, 1);
      refroidir(0.42);
      deposer(b, 1);
      date = Date.now();
      placerRepere(b, false);
      peindre();
    };

    const ecoute = new AbortController();
    const o = { signal: ecoute.signal, passive: true };
    let figee = false;
    racine.addEventListener("fx-tiede-repos", () => { figee = true; repos(); }, o);
    bloc.addEventListener("pointermove", (e) => {
      const b = bloc.getBoundingClientRect(), y = surLigne((e.clientY - b.top) * (bloc.offsetHeight / (b.height || 1)));
      if (scene) arreter();
      figee = false;
      if (!lecture) { rattraper(); lecture = { y, v: 0, cy: e.clientY }; }
      lecture.v += Math.abs(e.clientY - lecture.cy) * 7;
      lecture.cy = e.clientY;
      lecture.y = y;
      placerRepere(y, true);
      if (ctx.mouvementReduit()) { deposer(y, 0.12); peindre(); } else animer();
    }, o);
    bloc.addEventListener("pointerleave", () => { lecture = null; repere.classList.remove("fx-tiede-la"); }, o);
    document.addEventListener("visibilitychange", () => { if (!document.hidden && !image && !figee) { rattraper(); peindre(); } }, o);

    const themes = new MutationObserver(() => { teinter(); if (!image) peindre(); });
    themes.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    const veille = new ResizeObserver(() => { mesurer(); if (figee && !image) repos(); else if (!image) peindre(); });
    teinter();
    mesurer();
    peindre();
    veille.observe(bloc);

    return {
      regler(n) {
        r = { ...r, ...n };
        if (!image) peindre();
      },
      rejouer() {
        arreter();
        lecture = null;
        figee = false;
        if (ctx.mouvementReduit()) { repos(); return; }
        profil.fill(0);
        scene = passages();
        animer();
      },
      detruire() {
        arreter();
        ecoute.abort();
        themes.disconnect();
        veille.disconnect();
        toile.remove();
        repere.remove();
        racine.classList.remove("fx-tiede");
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
