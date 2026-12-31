/**
 * encre-qui-seche : ce qui vient d'être écrit reste « humide » (teinte chaude, trait plus dense, léger
 * halo dans le papier), puis sèche jusqu'à la couleur du texte. Le clavier, l'événement `fx-ecrire`
 * (detail : le texte ajouté) et « Rejouer » passent par le même chemin.
 * Le trait s'épaissit par un contour, jamais par la graisse : aucune ligne ne bouge pendant le séchage.
 */

const CSS = `
.fx-encre-seche{--fx-encre-teinte:var(--action)}
[data-theme="light"] .fx-encre-seche{--fx-encre-teinte:color-mix(in oklab,var(--warning) 45%,var(--action-pressed))}
.fx-encre-mot{color:color-mix(in oklab,var(--fx-encre-teinte) calc(var(--fx-encre-h,0) * var(--fx-encre-force,1) * 100%),var(--text));-webkit-text-stroke:calc(var(--fx-encre-h,0) * var(--fx-encre-dense,.5) * .034em) currentColor;text-shadow:0 0 calc(var(--fx-encre-h,0) * .32em) color-mix(in srgb,var(--fx-encre-teinte) calc(var(--fx-encre-h,0) * var(--fx-encre-force,1) * 26%),transparent);opacity:var(--fx-encre-o,1)}
.fx-encre-saisie{position:absolute;left:0;bottom:0;width:100%;height:100%;margin:0;padding:0;border:0;opacity:0;resize:none;cursor:text;caret-color:transparent}
.fx-encre-curseur{position:relative}
.fx-encre-curseur.fx-encre-la::after{content:"";position:absolute;left:1px;top:-.02em;width:2px;height:1.2em;border-radius:1px;background:var(--fx-encre-teinte)}
`;

const borner = (a) => Math.max(0, Math.min(1, a));

export const effet = {
  id: "encre-qui-seche",
  version: 1,
  nom: "Encre qui sèche",
  famille: "texte",
  resume: "Le texte qui vient d'être écrit reste chaud et dense, puis sèche en quelques secondes.",
  role: "Voir d'un coup d'œil ce qui vient de changer dans un texte, que ce soit vous, un collègue ou une IA qui l'ait écrit.",
  usages: ["Réponse d'une IA", "Document à plusieurs", "Prise de notes"],
  origine: "sHADEX",
  themes: ["sombre", "clair"],
  cibles: ["[data-fx-encre] (paragraphe)"],
  icone: '<path d="M4 5h16M4 10h8M4 15h6"/><path d="M17 11c2.200 2.600 3.200 4.200 3.200 5.800a3.200 3.200 0 0 1-6.400 0c0-1.600 1-3.200 3.200-5.800z"/>',
  parametres: [
    { cle: "sechage", nom: "Temps de séchage", type: "plage", min: 0.8, max: 8, pas: 0.2, defaut: 2.6, unite: "s" },
    { cle: "force", nom: "Chaleur de l'encre fraîche", type: "plage", min: 0.3, max: 1, pas: 0.05, defaut: 1 },
    { cle: "densite", nom: "Épaisseur du trait frais", type: "plage", min: 0, max: 1, pas: 0.05, defaut: 0.6 },
  ],
  cout: {
    repos: "Aucun calcul.",
    actif: "Une variable CSS par mot encore humide, à chaque image, jusqu'à la fin du séchage.",
    gpu: "Quelques mots repeints. Très faible.",
  },
  mouvementReduit: "Le texte s'affiche directement sec, à sa couleur normale.",
  swift: {
    piste: "SwiftUI (macOS 15) : un TextRenderer lit un TextAttribute portant la date d'écriture de chaque mot et dessine chaque Run avec sa teinte et un léger contour ; une TimelineView(.animation(paused: toutSec)) ne tourne que tant qu'un mot est humide.",
    fichier: "swiftui.swift",
  },
  textes: {
    en: {
      nom: "Drying ink",
      resume: "Freshly written text stays warm and dense, then dries within a few seconds.",
      role: "See at a glance what has just changed in a text, whether you, a colleague or an AI wrote it.",
      usages: ["AI answer", "Shared document", "Note taking"],
      cout: { repos: "No work.", actif: "One CSS variable per wet word, each frame, until it is dry.", gpu: "A few words repainted. Very low." },
      mouvementReduit: "The text appears already dry, in its normal colour.",
      parametres: { sechage: "Drying time", force: "Warmth of fresh ink", densite: "Thickness of fresh strokes" },
    },
    es: {
      nom: "Tinta que se seca",
      resume: "El texto recién escrito sigue cálido y denso, y se seca en unos segundos.",
      role: "Ver de un vistazo lo que acaba de cambiar en un texto, lo hayas escrito tú, un compañero o una IA.",
      usages: ["Respuesta de una IA", "Documento compartido", "Toma de notas"],
      cout: { repos: "Sin cálculo.", actif: "Una variable CSS por palabra húmeda, en cada fotograma, hasta que se seca.", gpu: "Se repintan unas pocas palabras. Muy bajo." },
      mouvementReduit: "El texto aparece ya seco, con su color normal.",
      parametres: { sechage: "Tiempo de secado", force: "Calidez de la tinta fresca", densite: "Grosor del trazo fresco" },
    },
    it: {
      nom: "Inchiostro che asciuga",
      resume: "Il testo appena scritto resta caldo e denso, poi asciuga in pochi secondi.",
      role: "Vedere a colpo d'occhio che cosa è appena cambiato in un testo, scritto da te, da un collega o da un'IA.",
      usages: ["Risposta di un'IA", "Documento condiviso", "Appunti"],
      cout: { repos: "Nessun calcolo.", actif: "Una variabile CSS per ogni parola umida, a ogni fotogramma, finché non è asciutta.", gpu: "Poche parole ridisegnate. Molto basso." },
      mouvementReduit: "Il testo appare già asciutto, nel suo colore normale.",
      parametres: { sechage: "Tempo di asciugatura", force: "Calore dell'inchiostro fresco", densite: "Spessore del tratto fresco" },
    },
  },
  vue: {
    html: `<div class="es-page"><p data-fx-encre data-mot="texte"></p></div>`,
    css: `
.vg-encre-qui-seche .es-page{width:228px;padding:15px 17px;border-radius:12px;background:var(--surface);box-shadow:0 0 0 1px var(--border)}
.vg-encre-qui-seche p{margin:0;font-size:12.5px;line-height:1.5;color:var(--text);text-align:left}
.vg-encre-qui-seche.grande .es-page{width:min(80%,496px);padding:34px 38px;border-radius:18px}
.vg-encre-qui-seche.grande p{font-size:20px;line-height:1.55}`,
    mots: {
      fr: { texte: "La réunion de lundi passe à mardi, dix heures. Camille apporte les maquettes, Samir les chiffres du trimestre. Prévoyez vingt minutes de plus : nous choisirons ensemble la version finale." },
      en: { texte: "Monday's meeting moves to Tuesday at ten. Camille is bringing the mock-ups, Samir the figures for the quarter. Please allow twenty extra minutes so we can choose the final version together." },
      es: { texte: "La reunión del lunes pasa al martes a las diez. Camille trae las maquetas y Samir, las cifras del trimestre. Reservad veinte minutos más: elegiremos juntos la versión final." },
      it: { texte: "La riunione di lunedì si sposta a martedì alle dieci. Camille porta i bozzetti, Samir i dati del trimestre. Tenete venti minuti in più: sceglieremo insieme la versione finale." },
    },
    repos: (racine) => racine.dispatchEvent(new CustomEvent("fx-encre-repos")),
    jouer: (racine) => {
      racine.dispatchEvent(new CustomEvent("fx-encre-scenario"));
      // vignette : le texte reprend sa pose, à moitié sec, quand le curseur s'en va
      if (!racine.classList.contains("grande")) racine.addEventListener("pointerleave", () => racine.dispatchEvent(new CustomEvent("fx-encre-repos")), { once: true });
    },
  },

  monter(racine, reglages, ctx) {
    const liberer = injecter("fx-encre-qui-seche-css", CSS);
    racine.classList.add("fx-encre-seche");
    let r = { ...reglages };
    const zone = racine.querySelector("[data-fx-encre]");
    const texte = zone.textContent;
    const place = zone.style.position;
    zone.style.position = "relative";

    const curseur = document.createElement("i");
    curseur.className = "fx-encre-curseur";
    curseur.setAttribute("aria-hidden", "true");
    // champ invisible : il laisse le système gérer accents, dictée et clavier
    const saisie = document.createElement("textarea");
    saisie.className = "fx-encre-saisie";
    saisie.spellcheck = false;
    saisie.setAttribute("aria-label", texte);

    /** mots : { el, pose } ; pose = instant d'écriture, null si sec, > maintenant si pas encore écrit */
    let mots = [], debutFrais = 0, image = 0, fige = false;

    const span = (contenu) => {
      const el = document.createElement("span");
      el.className = "fx-encre-mot";
      el.textContent = contenu;
      return el;
    };
    const composer = () => {
      zone.replaceChildren();
      mots = texte.split(/\s+/).filter(Boolean).map((m, i) => {
        if (i) zone.append(" ");
        const el = span(m);
        zone.append(el);
        return { el, pose: null };
      });
      zone.append(curseur, saisie);
      // la dernière phrase : après le dernier mot qui en termine une autre
      debutFrais = mots.findLastIndex((m, i) => i < mots.length - 1 && /[.!?…]$/.test(m.el.textContent)) + 1;
    };

    const peindre = (m, h, o = 1) => {
      if (h > 0.001) m.el.style.setProperty("--fx-encre-h", h.toFixed(3));
      else m.el.style.removeProperty("--fx-encre-h");
      if (o < 1) m.el.style.setProperty("--fx-encre-o", o.toFixed(3));
      else m.el.style.removeProperty("--fx-encre-o");
    };
    const poserCurseur = () => {
      const enCours = mots.some((m) => m.pose !== null && m.pose > performance.now() - 260);
      curseur.classList.toggle("fx-encre-la", !ctx.mouvementReduit() && (enCours || document.activeElement === saisie));
    };

    const animer = () => { if (!image) image = requestAnimationFrame(pas); };
    function pas() {
      const t0 = performance.now();
      let humide = false, dernier = null;
      for (const m of mots) {
        if (m.pose === null) continue;
        const age = t0 - m.pose;
        if (age < 0) { peindre(m, 1, 0); humide = true; continue; }
        dernier = m;
        const x = age / (r.sechage * 1000);
        if (x >= 1) { m.pose = null; peindre(m, 0); continue; }
        // séchage continu dès la pose, plus lent sur la fin : le front suit la plume
        peindre(m, (1 - x) ** 1.35, borner(age / 110));
        humide = true;
      }
      if (dernier && curseur.previousSibling !== dernier.el) dernier.el.after(curseur);
      poserCurseur();
      image = humide ? requestAnimationFrame(pas) : 0;
      ctx.compter(performance.now() - t0);
    }

    const arreter = () => { cancelAnimationFrame(image); image = 0; };
    /** pose les mots à partir de `de`, l'un après l'autre, au rythme de leur longueur */
    const ecrire = (de, delai = 0) => {
      let t = performance.now() + delai;
      for (let i = de; i < mots.length; i++) {
        t += 34 + mots[i].el.textContent.length * 15;
        mots[i].pose = t;
        if (/[,;:.]$/.test(mots[i].el.textContent)) t += 90;
      }
      animer();
    };

    /** ajoute du texte à la fin ; faux s'il n'y a plus la place */
    const ajouter = (ajout) => {
      const de = mots.length;
      for (const bout of ajout.match(/\s+|\S+/g) ?? []) {
        if (/\s/.test(bout)) { if (mots.length && !mots.at(-1).clos) mots.at(-1).clos = true; continue; }
        const dernier = mots.at(-1);
        if (dernier && !dernier.clos) {
          dernier.el.textContent += bout;
          dernier.pose = performance.now() - 120;
        } else {
          const el = span(bout);
          (dernier ? dernier.el : curseur)[dernier ? "after" : "before"](" ", el);
          mots.push({ el, pose: performance.now() });
        }
      }
      mots.at(-1)?.el.after(curseur);
      const b = racine.getBoundingClientRect(), p = zone.parentElement.getBoundingClientRect();
      if (p.bottom > b.bottom - 14) {
        while (mots.length > de) retirer();
        return false;
      }
      return true;
    };
    const retirer = () => {
      const m = mots.pop();
      if (!m) return;
      const avant = m.el.previousSibling;
      if (avant?.nodeType === 3) avant.remove();
      m.el.remove();
      mots.at(-1)?.el.after(curseur);
    };

    const degeler = () => {
      if (!fige) return;
      fige = false;
      // les mots figés reprennent leur séchage là où ils en étaient
      const n = performance.now();
      mots.forEach((m) => {
        const h = parseFloat(m.el.style.getPropertyValue("--fx-encre-h")) || 0;
        if (h) m.pose = n - (1 - h ** (1 / 1.35)) * r.sechage * 1000;
      });
      animer();
    };

    const repos = () => {
      arreter();
      composer();
      fige = !ctx.mouvementReduit();
      if (!fige) return;
      const n = mots.length - debutFrais;
      mots.forEach((m, i) => i >= debutFrais && peindre(m, borner((i - debutFrais + 1) / n) ** 1.15));
    };
    const scenario = () => {
      arreter();
      fige = false;
      composer();
      if (ctx.mouvementReduit()) return;
      mots[debutFrais - 1]?.el.after(curseur);
      ecrire(debutFrais, 120);
    };

    composer();
    const ecoute = new AbortController();
    const o = { signal: ecoute.signal };
    racine.addEventListener("fx-encre-repos", repos, o);
    racine.addEventListener("fx-encre-scenario", scenario, o);
    racine.addEventListener("fx-ecrire", (e) => {
      degeler();
      const de = mots.length;
      if (mots.length) mots.at(-1).clos = true;
      if (!ajouter(String(e.detail ?? ""))) return;
      if (ctx.mouvementReduit()) mots.forEach((m) => { m.pose = null; peindre(m, 0); });
      else ecrire(de);
    }, { ...o, capture: true }); // capture : reçu aussi depuis le paragraphe
    const taper = () => {
      const v = saisie.value;
      saisie.value = "";
      if (!v) return;
      degeler();
      ajouter(v);
      if (ctx.mouvementReduit()) mots.forEach((m) => { m.pose = null; peindre(m, 0); });
      else animer();
    };
    saisie.addEventListener("input", (e) => { if (!e.isComposing) taper(); }, o);
    saisie.addEventListener("compositionend", taper, o);
    saisie.addEventListener("keydown", (e) => {
      if (e.key !== "Backspace" || saisie.value) return;
      e.preventDefault();
      const m = mots.at(-1);
      if (!m) return;
      if (m.clos) m.clos = false;
      else if (m.el.textContent.length > 1) m.el.textContent = m.el.textContent.slice(0, -1);
      else { retirer(); if (mots.length) mots.at(-1).clos = true; }
    }, o);
    saisie.addEventListener("focus", () => { degeler(); if (mots.length && fige === false && !mots.at(-1).clos) mots.at(-1).clos = true; poserCurseur(); }, o);
    saisie.addEventListener("blur", poserCurseur, o);

    const appliquer = () => {
      racine.style.setProperty("--fx-encre-force", String(r.force));
      racine.style.setProperty("--fx-encre-dense", String(r.densite));
    };
    appliquer();

    return {
      regler(n) {
        r = { ...r, ...n };
        appliquer();
      },
      rejouer: scenario,
      detruire() {
        arreter();
        ecoute.abort();
        zone.textContent = texte;
        zone.style.position = place;
        racine.style.removeProperty("--fx-encre-force");
        racine.style.removeProperty("--fx-encre-dense");
        racine.classList.remove("fx-encre-seche");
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
