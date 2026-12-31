/**
 * texte-entrouvert : un clic sur un mot fend la page sous sa ligne et ouvre la note dans le creux.
 * Le texte est coupé exactement à la fin de la ligne du mot (aucun retour à la ligne ne change) ;
 * la feuille du dessous descend et découvre la note, posée au fond. Second clic ou Échap : on referme.
 */

/** air laissé entre le texte et le bord de la découpe, en haut comme en bas */
const MARGE = 7;

const CSS = `
.fx-entrouvert{--fx-fond-creux:color-mix(in srgb,var(--bg-sunken) 60%,var(--surface));--fx-ombre:rgba(0,0,0,.7);--fx-arete:rgba(255,255,255,.17)}
[data-theme="light"] .fx-entrouvert{--fx-fond-creux:color-mix(in srgb,var(--control-strong) 72%,var(--bg-sunken));--fx-ombre:rgba(70,52,16,.42);--fx-arete:rgba(255,255,255,.95)}
.fx-entrouvert [data-fx-mot]{all:unset;cursor:pointer;white-space:nowrap;color:var(--text-strong);text-decoration-line:underline;text-decoration-style:dotted;text-decoration-thickness:2px;text-decoration-color:var(--action);text-underline-offset:.26em;transition:color .2s ease}
.fx-entrouvert [data-fx-mot][aria-expanded="true"]{color:var(--action);text-decoration-style:solid}
[data-theme="light"] .fx-entrouvert [data-fx-mot]{text-decoration-color:var(--action-pressed)}
[data-theme="light"] .fx-entrouvert [data-fx-mot][aria-expanded="true"]{color:var(--warning)}
.fx-entrouvert [data-fx-mot]:focus-visible{outline:2px solid var(--action);outline-offset:3px;border-radius:3px}
.fx-tiroir{display:block;position:relative;height:0;margin-left:calc(var(--fx-gauche,0) * -1px);width:calc(var(--fx-large,100) * 1px)}
.fx-tiroir-fond{position:absolute;inset:${MARGE}px 0;background:var(--fx-fond-creux)}
.fx-tiroir-vue{position:absolute;inset:0;overflow:hidden}
.fx-tiroir-note{display:block;position:absolute;left:0;right:0;top:0;box-sizing:border-box;padding:var(--fx-air,20px) calc(var(--fx-gauche,0) * 1px)}
.fx-tiroir-vue::before,.fx-tiroir-vue::after{content:"";position:absolute;left:0;right:0;pointer-events:none;z-index:1}
.fx-tiroir-vue::before{top:0;height:calc(var(--fx-prof,.6) * 34px);background:linear-gradient(var(--fx-ombre),transparent);mask-image:linear-gradient(#000,rgba(0,0,0,.4) 40%,transparent)}
.fx-tiroir-vue::after{bottom:0;height:calc(var(--fx-prof,.6) * 14px);background:linear-gradient(transparent,var(--fx-ombre));opacity:.34}
.fx-tiroir-fond::after{content:"";position:absolute;left:0;right:0;bottom:-1px;height:1px;background:var(--fx-arete)}
.fx-tiroir-ergot{transform-origin:50% 100%;position:absolute;left:calc(var(--fx-mot,50) * 1px);bottom:calc(100% - .5px);width:22px;height:9px;margin-left:-11px;background:linear-gradient(var(--fx-ombre),var(--fx-ombre)),var(--fx-fond-creux);clip-path:path("M0 9C5 9 8 0 11 0S17 9 22 9Z")}
`;

export const effet = {
  id: "texte-entrouvert",
  version: 1,
  nom: "Texte entrouvert",
  famille: "texte",
  resume: "Un clic sur un mot écarte les lignes : la note s'ouvre dans le creux, sans quitter la phrase.",
  role: "Lire une définition ou une note à l'endroit même où l'on en a besoin, sans bulle qui cache le texte ni aller-retour en bas de page.",
  usages: ["Définition d'un terme", "Note de bas de page", "Détail d'un contrat"],
  origine: "sHADEX",
  themes: ["sombre", "clair"],
  cibles: ["[data-fx-mot] (bouton dans le texte)", "[data-fx-note] (une par mot, dans le même ordre)"],
  icone: '<path d="M4 4h16M4 8h7"/><path d="M3 12.500h4l2-2.300 2 2.300h10"/><path d="M3 17h18"/><path d="M4 21h12"/>',
  parametres: [
    { cle: "duree", nom: "Durée d'ouverture", type: "plage", min: 150, max: 700, pas: 10, defaut: 460, unite: "ms" },
    { cle: "profondeur", nom: "Profondeur du creux", type: "plage", min: 0.2, max: 1, pas: 0.05, defaut: 0.65 },
    { cle: "air", nom: "Espace autour de la note", type: "plage", min: 8, max: 32, pas: 1, defaut: 20, unite: "px" },
  ],
  cout: {
    repos: "Aucun calcul.",
    actif: "Une animation de hauteur à l'ouverture et à la fermeture ; la coupe est recalculée si la largeur change.",
    gpu: "La page est remise en place pendant l'ouverture. Faible pour un document ordinaire.",
  },
  mouvementReduit: "Le creux s'ouvre et se ferme d'un coup, sans glissement.",
  swift: {
    piste: "SwiftUI : TextKit 2 donne la fin de la ligne du mot (NSTextLayoutFragment.textLineFragments) ; le paragraphe est dessiné en deux Text séparés par une vue dont la hauteur s'anime avec .smooth, ombrée par .shadow(.inner(radius: 9, y: 5)) dans une Shape à ergot.",
    fichier: "swiftui.swift",
  },
  textes: {
    en: {
      nom: "Parted text",
      resume: "Clicking a word parts the lines: the note opens in the gap, without leaving the sentence.",
      role: "Read a definition or a note exactly where you need it, with no bubble hiding the text and no trip to the bottom of the page.",
      usages: ["Definition of a term", "Footnote", "Contract detail"],
      cout: { repos: "No work.", actif: "One height animation on opening and closing; the cut is recomputed if the width changes.", gpu: "The page is laid out again while opening. Low for an ordinary document." },
      mouvementReduit: "The gap opens and closes at once, with no sliding.",
      parametres: { duree: "Opening time", profondeur: "Depth of the gap", air: "Space around the note" },
    },
    es: {
      nom: "Texto entreabierto",
      resume: "Un clic en una palabra separa las líneas y la nota se abre en el hueco, sin salir de la frase.",
      role: "Leer una definición o una nota justo donde hace falta, sin globos que tapen el texto ni viajes al pie de la página.",
      usages: ["Definición de un término", "Nota al pie", "Detalle de un contrato"],
      cout: { repos: "Sin cálculo.", actif: "Una animación de altura al abrir y al cerrar; el corte se recalcula si cambia el ancho.", gpu: "La página se recoloca durante la apertura. Bajo en un documento normal." },
      mouvementReduit: "El hueco se abre y se cierra de golpe, sin deslizarse.",
      parametres: { duree: "Duración de la apertura", profondeur: "Profundidad del hueco", air: "Espacio alrededor de la nota" },
    },
    it: {
      nom: "Testo socchiuso",
      resume: "Un clic su una parola scosta le righe: la nota si apre nell'incavo, senza lasciare la frase.",
      role: "Leggere una definizione o una nota proprio dove serve, senza fumetti che coprono il testo né viaggi a fondo pagina.",
      usages: ["Definizione di un termine", "Nota a piè di pagina", "Dettaglio di un contratto"],
      cout: { repos: "Nessun calcolo.", actif: "Un'animazione di altezza in apertura e in chiusura; il taglio viene ricalcolato se cambia la larghezza.", gpu: "La pagina viene reimpaginata durante l'apertura. Basso per un documento normale." },
      mouvementReduit: "L'incavo si apre e si chiude di colpo, senza scorrere.",
      parametres: { duree: "Durata dell'apertura", profondeur: "Profondità dell'incavo", air: "Spazio attorno alla nota" },
    },
  },
  vue: {
    html: `<div class="te-page" data-fx-page><div class="te-texte"><p><span data-mot="a"></span> <button type="button" data-fx-mot data-mot="mot"></button> <span data-mot="b"></span></p></div></div><div hidden data-fx-note data-mot="note"></div>`,
    css: `
.vg-texte-entrouvert .te-page{position:relative;width:236px;height:166px;border-radius:12px;overflow:hidden;background:var(--surface);box-shadow:0 0 0 1px var(--border)}
.vg-texte-entrouvert .te-texte{height:100%;overflow:hidden;mask-image:linear-gradient(#000 calc(100% - 34px),transparent calc(100% - 6px))}
.vg-texte-entrouvert p{margin:0;padding:13px 16px;font-size:12px;line-height:1.55;text-align:left;color:var(--text)}
.vg-texte-entrouvert .fx-tiroir-note{font-size:11.5px;line-height:1.45;color:var(--text)}
.vg-texte-entrouvert.grande .te-page{width:min(78%,484px);height:344px;border-radius:18px}
.vg-texte-entrouvert.grande .te-texte{mask-image:linear-gradient(#000 calc(100% - 70px),transparent calc(100% - 14px))}
.vg-texte-entrouvert.grande p{padding:30px 36px;font-size:19px;line-height:1.58}
.vg-texte-entrouvert.grande .fx-tiroir-note{font-size:17px;line-height:1.5}`,
    mots: {
      fr: { a: "Dans un site profond, on se perd vite. Le", mot: "fil d'Ariane", b: "montre où l'on se trouve : il part de l'accueil et descend jusqu'à la page affichée. Chaque étape est un lien, on remonte d'un clic. Sur un petit écran, on ne garde que la dernière étape, avec une flèche de retour. Il ne remplace pas le menu, il le complète. Placez-le en haut de page, toujours au même endroit : on finit par le lire sans le regarder.", note: "Dans le mythe grec, Ariane donne à Thésée une pelote de fil pour qu'il retrouve la sortie du labyrinthe." },
      en: { a: "On a deep website, people soon get lost. The", mot: "breadcrumb trail", b: "shows where you are: it starts at the home page and goes down to the page on screen. Each step is a link, so one click takes you back up. On a small screen, only the last step is kept, with a back arrow. It does not replace the menu, it completes it. Put it at the top of the page, always in the same spot, and people end up reading it without looking.", note: "The name comes from the tale of Hansel and Gretel, who drop crumbs of bread to find their way home." },
      es: { a: "En un sitio con muchos niveles es fácil perderse. Las", mot: "migas de pan", b: "muestran dónde estás: salen de la portada y bajan hasta la página que ves. Cada paso es un enlace y con un clic vuelves a subir. En una pantalla pequeña solo se conserva el último paso, con una flecha para volver. No sustituyen al menú, lo completan. Colócalas arriba, siempre en el mismo sitio, y la gente acabará leyéndolas sin mirarlas.", note: "Viene del cuento de Hansel y Gretel, que dejan caer migas para saber volver a casa." },
      it: { a: "In un sito con molti livelli ci si perde in fretta. Le", mot: "briciole di pane", b: "mostrano dove sei: partono dalla pagina iniziale e scendono fino a quella aperta. Ogni passo è un link e con un clic si risale. Su uno schermo piccolo resta solo l'ultimo passo, con una freccia per tornare. Non sostituiscono il menu, lo completano. Mettile in alto, sempre nello stesso punto, e si finirà per leggerle senza guardarle.", note: "Il nome viene dalla fiaba di Hansel e Gretel, che lasciano cadere briciole per ritrovare la via di casa." },
    },
    repos: (racine) => racine.dispatchEvent(new CustomEvent("fx-entrouvert-repos")),
    force: { air: 11, profondeur: 0.5 },
  },

  monter(racine, reglages, ctx) {
    const liberer = injecter("fx-texte-entrouvert-css", CSS);
    racine.classList.add("fx-entrouvert");
    let r = { ...reglages };
    const mots = Array.from(racine.querySelectorAll("[data-fx-mot]"));
    const notes = Array.from(racine.querySelectorAll("[data-fx-note]"));
    let ouvert = null; // { mot, creux, fond, note, hauteur, anims }
    let minuterie = 0, largeur = 0;

    const page = (mot) => mot.closest("[data-fx-page]") ?? mot.closest("p,div");

    /** premier caractère situé sous la ligne du mot, en parcourant le paragraphe */
    const couper = (mot) => {
      const bloc = mot.closest("p,li,blockquote,div");
      const b = mot.getClientRects(), bas = b[b.length - 1].bottom - 2;
      const w = document.createTreeWalker(bloc, NodeFilter.SHOW_TEXT);
      const plage = document.createRange();
      while (w.nextNode()) {
        const t = w.currentNode;
        if (!(mot.compareDocumentPosition(t) & Node.DOCUMENT_POSITION_FOLLOWING) || mot.contains(t)) continue;
        for (const m of t.data.matchAll(/\S+/g)) {
          plage.setStart(t, m.index);
          plage.setEnd(t, m.index + m[0].length);
          const q = plage.getClientRects()[0];
          if (q && q.top >= bas) return { bloc, t, i: m.index };
        }
      }
      return { bloc, t: null, i: 0 };
    };

    const creer = (mot) => {
      const p = page(mot);
      const creux = document.createElement("span"), fond = document.createElement("span"), vue = document.createElement("span"), note = document.createElement("span"), ergot = document.createElement("i");
      creux.className = "fx-tiroir";
      fond.className = "fx-tiroir-fond";
      vue.className = "fx-tiroir-vue";
      note.className = "fx-tiroir-note";
      note.setAttribute("role", "note");
      ergot.className = "fx-tiroir-ergot";
      const source = notes[mots.indexOf(mot)];
      note.append(...Array.from(source?.childNodes ?? [], (n) => n.cloneNode(true)));
      vue.append(note);
      fond.append(ergot, vue);
      creux.append(fond);
      const { bloc, t, i } = couper(mot);
      if (t) (i ? t.splitText(i) : t).before(creux);
      else bloc.append(creux);
      const P = p.getBoundingClientRect(), z = P.width / p.offsetWidth || 1, M = mot.getBoundingClientRect(), C = creux.getBoundingClientRect();
      const gauche = (C.left - P.left) / z;
      creux.style.setProperty("--fx-gauche", gauche.toFixed(2));
      creux.style.setProperty("--fx-large", p.clientWidth);
      creux.style.setProperty("--fx-mot", ((M.left + M.width / 2 - P.left) / z).toFixed(1));
      creux.style.setProperty("--fx-prof", String(r.profondeur));
      creux.style.setProperty("--fx-air", `${r.air}px`);
      return { mot, creux, note, bloc, ergot, hauteur: note.offsetHeight + MARGE * 2, anims: [] };
    };
    const retirer = (o) => {
      if (!o) return;
      o.anims.forEach((a) => a.cancel());
      o.creux.remove();
      o.bloc.normalize();
      for (const e of o.bloc.querySelectorAll("*")) e.normalize();
    };

    const ouvrir = (mot, net) => {
      if (ouvert?.mot === mot && !ouvert.ferme) return;
      let de = 0;
      if (ouvert) { if (ouvert.mot === mot) de = ouvert.creux.offsetHeight; else ouvert.mot.setAttribute("aria-expanded", "false"); retirer(ouvert); }
      const o = (ouvert = creer(mot));
      mot.setAttribute("aria-expanded", "true");
      o.creux.style.height = `${o.hauteur}px`;
      if (net || ctx.mouvementReduit()) return;
      const d = r.duree, courbe = "cubic-bezier(.22,.9,.28,1)";
      o.anims = [
        o.creux.animate([{ height: `${de}px` }, { height: `${o.hauteur}px` }], { duration: d, easing: courbe }),
        // la note est posée au fond : elle monte à peine pendant que la feuille se retire
        o.note.animate([{ opacity: 0, transform: "translateY(-7px)" }, { opacity: 1, transform: "none" }], { duration: d * 0.8, delay: d * 0.16, easing: "ease-out", fill: "backwards" }),
      ];
      if (!de) o.anims.push(o.ergot.animate([{ transform: "scaleY(0)" }, { transform: "scaleY(1)" }], { duration: d * 0.45, easing: "ease-out" }));
    };
    const fermer = (net) => {
      const o = ouvert;
      if (!o || o.ferme) return;
      o.mot.setAttribute("aria-expanded", "false");
      const finir = () => { retirer(o); if (ouvert === o) ouvert = null; };
      if (net || ctx.mouvementReduit()) return finir();
      o.ferme = true;
      const h = o.creux.offsetHeight, d = r.duree * 0.62;
      o.anims.forEach((a) => a.cancel());
      o.creux.style.height = "0";
      const a = o.creux.animate([{ height: `${h}px` }, { height: "0px" }], { duration: d, easing: "cubic-bezier(.5,0,.3,1)" });
      o.anims = [
        a,
        o.ergot.animate([{ transform: "scaleY(1)" }, { transform: "scaleY(1)", offset: 0.55 }, { transform: "scaleY(0)" }], { duration: d }),
        o.note.animate([{ opacity: 1 }, { opacity: 0 }], { duration: d * 0.7, fill: "forwards" }),
      ];
      a.onfinish = finir;
    };

    const ecoute = new AbortController();
    const o = { signal: ecoute.signal };
    racine.addEventListener("click", (e) => {
      const m = mots.find((x) => x.contains(e.target));
      if (!m) return;
      clearTimeout(minuterie);
      if (ouvert?.mot === m && !ouvert.ferme) fermer(); else ouvrir(m);
    }, o);
    racine.addEventListener("keydown", (e) => {
      if (e.key !== "Escape" || !ouvert || ouvert.ferme) return;
      ouvert.mot.focus();
      fermer();
    }, o);
    racine.addEventListener("fx-entrouvert-repos", () => {
      if (mots[0]) { fermer(true); ouvrir(mots[0], true); }
    }, o);

    // si la largeur change, la ligne du mot aussi : la coupe est refaite au bon endroit
    const recouper = () => {
      if (!ouvert || ouvert.ferme) return;
      const m = ouvert.mot;
      retirer(ouvert);
      ouvert = null;
      ouvrir(m, true);
    };
    const veille = new ResizeObserver(() => {
      const l = mots[0] ? page(mots[0]).clientWidth : 0;
      if (l !== largeur) { largeur = l; recouper(); }
    });
    if (mots[0]) { largeur = page(mots[0]).clientWidth; veille.observe(page(mots[0])); }
    mots.forEach((m) => m.setAttribute("aria-expanded", "false"));
    document.fonts?.ready.then(() => { if (!ecoute.signal.aborted) recouper(); });

    return {
      regler(n) {
        r = { ...r, ...n };
        if ("air" in n || "profondeur" in n) recouper();
      },
      /* referme, laisse voir la phrase entière, puis rouvre */
      rejouer() {
        clearTimeout(minuterie);
        const m = mots[0];
        if (!m) return;
        if (ctx.mouvementReduit()) { ouvrir(m, true); return; }
        const attendre = ouvert && !ouvert.ferme ? r.duree * 0.62 + 420 : 260;
        fermer();
        minuterie = setTimeout(() => ouvrir(m), attendre);
      },
      detruire() {
        clearTimeout(minuterie);
        ecoute.abort();
        veille.disconnect();
        retirer(ouvert);
        ouvert = null;
        mots.forEach((m) => m.removeAttribute("aria-expanded"));
        racine.classList.remove("fx-entrouvert");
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
