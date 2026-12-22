/**
 * sol-miroir : Une carte posée sur un sol laqué, dont le reflet se trouble puis s'efface.
 * Reflet en CSS : copie retournée, floutée et fondue ; seuls transform et opacity bougent.
 */

const CSS = `
.vg-sol-miroir [data-fx-carte]{width:232px;height:164px;max-width:100%;border-radius:12px;overflow:hidden;position:relative;background:var(--surface,#1c1c20);box-shadow:0 0 0 1px var(--border,#303035),0 10px 26px rgba(0,0,0,.22)}
.vg-sol-miroir.grande [data-fx-carte]{width:560px;height:390px;border-radius:16px}
.vg-sol-miroir [data-fx-carte]{background:linear-gradient(180deg,#0d0e12 0%,#23252e 66%,#111217 66.2%,#050507 100%);perspective:900px}
[data-theme="clair"] .vg-sol-miroir [data-fx-carte]{background:linear-gradient(180deg,#cfc6b6 0%,#e6dfd2 66%,#b9ae9b 66.2%,#8f8574 100%)}
.vg-sol-miroir [data-fx-objet]{position:absolute;left:24%;top:17%;width:52%;height:49%;transform-style:preserve-3d;transform:rotateY(var(--fx-sol-a,0deg))}
.vg-sol-miroir [data-fx-objet] img{display:block;width:100%;height:100%;object-fit:cover;border-radius:7px}
.vg-sol-miroir.grande [data-fx-objet] img{border-radius:12px}
.vg-sol-miroir [data-fx-objet]>img{position:relative;box-shadow:inset 0 0 0 1px rgba(255,255,255,.2)}
.vg-sol-miroir [data-fx-ombre]{position:absolute;left:-3%;right:-3%;bottom:-4px;height:8px;border-radius:50%;background:rgba(0,0,0,.75);filter:blur(4px)}
.vg-sol-miroir [data-fx-reflet]{position:absolute;left:0;top:100%;width:100%;height:100%;margin-top:1px;opacity:var(--fx-sol-o,.5);-webkit-mask-image:linear-gradient(#000,transparent var(--fx-sol-l,65%));mask-image:linear-gradient(#000,transparent var(--fx-sol-l,65%))}
.vg-sol-miroir [data-fx-reflet] img{transform:scaleY(-1);filter:blur(var(--fx-sol-f,5px))}
`;

const REPOS = [0.24, 0.56];
const DEPART = [0.76, 0.56];

export const effet = {
  id: "sol-miroir",
  version: 1,
  nom: "Sol laqué",
  famille: "lumière",
  resume: "Une carte posée sur un sol laqué, dont le reflet se trouble puis s'efface.",
  role: "Mettre en scène un élément vedette et l'ancrer au sol. Pour une couverture, un jeu, une appli mise en avant.",
  usages: ["Élément vedette", "Couverture d'un jeu", "Présentation d'une appli"],
  origine: "sHADEX",
  themes: ["sombre", "clair"],
  cibles: ["[data-fx-carte]"],
  icone: "<rect x=\"6\" y=\"3\" width=\"12\" height=\"11\" rx=\"2\"/><path d=\"M3 16h18M8 19h8M10 22h4\"/>",
  parametres: [
    { cle: "flou", nom: "Flou du reflet", type: "plage", min: 0, max: 12, pas: 0.5, defaut: 5 },
    { cle: "reflet", nom: "Force du reflet", type: "plage", min: 0.1, max: 1, pas: 0.05, defaut: 0.75 },
    { cle: "pivot", nom: "Pivot de la carte", type: "plage", min: 0, max: 30, pas: 1, defaut: 18 },
    { cle: "longueur", nom: "Longueur du reflet", type: "plage", min: 0.2, max: 1, pas: 0.05, defaut: 0.8 },
  ],
  cout: {
    repos: "Rien : aucune boucle, une image fixe.",
    actif: "Une image par rafraîchissement tant que la scène rejoint le curseur, puis arrêt.",
    gpu: "Trois calques composés, un flou fixe sur le reflet. Faible.",
  },
  mouvementReduit: "La scène reste immobile, sans suivre le curseur.",
  swift: { piste: "SwiftUI : l'Image, puis sa copie retournée avec .scaleEffect(y: -1), un .blur et un .mask en LinearGradient. .rotation3DEffect suit le curseur ; reduceMotion le fige.", fichier: "swiftui.swift" },
  textes: {
    en: {"nom": "Lacquered floor", "resume": "A card standing on a lacquered floor, its reflection blurring then fading away.", "role": "Stage a featured item and ground it. For a cover, a game or a highlighted app.", "usages": ["Featured item", "Game cover", "App showcase"], "cout": {"repos": "Nothing: no loop, one still image.", "actif": "One image per frame while catching up with the cursor, then it stops.", "gpu": "One draw per frame during motion only."}, "mouvementReduit": "The scene stays still.", "parametres": {"flou": "Reflection blur", "reflet": "Reflection strength", "pivot": "Card turn", "longueur": "Reflection length"}},
    es: {"nom": "Suelo lacado", "resume": "Una tarjeta sobre un suelo lacado, cuyo reflejo se difumina y se desvanece.", "role": "Destacar un elemento y asentarlo en el suelo. Para una portada, un juego o una app destacada.", "usages": ["Elemento destacado", "Portada de un juego", "Presentación de una app"], "cout": {"repos": "Nada: sin bucle, una imagen fija.", "actif": "Una imagen por fotograma hasta alcanzar el cursor, luego se detiene.", "gpu": "Un dibujo por fotograma solo durante el movimiento."}, "mouvementReduit": "La escena permanece fija.", "parametres": {"flou": "Desenfoque del reflejo", "reflet": "Fuerza del reflejo", "pivot": "Giro de la tarjeta", "longueur": "Longitud del reflejo"}},
    it: {"nom": "Pavimento laccato", "resume": "Una scheda su un pavimento laccato, il cui riflesso si sfoca e svanisce.", "role": "Mettere in scena un elemento in evidenza e ancorarlo a terra. Per una copertina, un gioco o un'app.", "usages": ["Elemento in evidenza", "Copertina di un gioco", "Presentazione di un'app"], "cout": {"repos": "Nulla: nessun ciclo, un'immagine fissa.", "actif": "Un'immagine per fotogramma finché raggiunge il cursore, poi si ferma.", "gpu": "Un disegno per fotogramma solo durante il movimento."}, "mouvementReduit": "La scena resta ferma.", "parametres": {"flou": "Sfocatura del riflesso", "reflet": "Intensità del riflesso", "pivot": "Rotazione della scheda", "longueur": "Lunghezza del riflesso"}},
  },
  vue: {
    html: '<div data-fx-carte><div data-fx-objet><i data-fx-ombre></i><img src="../labo/illustrations/montagne.jpg" alt="" draggable="false"><span data-fx-reflet><img src="../labo/illustrations/montagne.jpg" alt="" draggable="false"></span></div></div>',
    css: CSS,
    viser: [0.76, 0.66],
  },

  monter(racine, reglages, ctx) {
    const liberer = injecter("fx-sol-miroir-css", CSS);
    const carte = racine.querySelector("[data-fx-carte]") || racine;
    let r = { ...reglages };
    let frame = 0;
    let avant = 0;
    const pos = [...REPOS];
    let but = [...REPOS];
    const reduit = () => ctx.mouvementReduit() || !!racine.closest("[data-fx-reduit]");

    const vars = ["--fx-sol-a", "--fx-sol-o", "--fx-sol-l", "--fx-sol-f"];
    const rendre = () => {
      const t0 = performance.now();
      racine.style.setProperty("--fx-sol-a", `${((pos[0] - 0.5) * 2 * r.pivot).toFixed(2)}deg`);
      racine.style.setProperty("--fx-sol-o", String(r.reflet));
      racine.style.setProperty("--fx-sol-l", `${Math.round(r.longueur * 100)}%`);
      racine.style.setProperty("--fx-sol-f", `${r.flou}px`);
      ctx.compter(performance.now() - t0);
    };

    // amortissement exponentiel vers le but ; la boucle s'arrête à l'arrivée
    const pas = (t) => {
      const dt = avant ? Math.min(t - avant, 50) : 16;
      avant = t;
      const k = reduit() ? 1 : 1 - Math.exp(-dt / 140);
      pos[0] += (but[0] - pos[0]) * k;
      pos[1] += (but[1] - pos[1]) * k;
      const fini = Math.abs(but[0] - pos[0]) < 0.002 && Math.abs(but[1] - pos[1]) < 0.002;
      if (fini) [pos[0], pos[1]] = but;
      rendre();
      frame = fini ? 0 : requestAnimationFrame(pas);
      if (fini) avant = 0;
    };
    const demander = () => {
      if (!frame) frame = requestAnimationFrame(pas);
    };

    const onMove = (e) => {
      if (reduit()) return;
      const b = carte.getBoundingClientRect();
      if (!b.width || !b.height) return;
      const x = (e.clientX - b.left) / b.width;
      const y = 1 - (e.clientY - b.top) / b.height;
      but = [Math.min(1, Math.max(0, x)), Math.min(1, Math.max(0, y))];
      demander();
    };
    const onLeave = () => {
      but = [...REPOS];
      demander();
    };
    racine.addEventListener("pointermove", onMove, { passive: true });
    racine.addEventListener("pointerleave", onLeave);

    const taille = new ResizeObserver(demander);
    taille.observe(carte);
    const theme = new MutationObserver(demander);
    theme.observe(document.documentElement, { attributes: true });
    rendre();

    return {
      regler(n) {
        r = { ...r, ...n };
        demander();
      },
      rejouer() {
        but = [...REPOS];
        if (!reduit()) [pos[0], pos[1]] = DEPART;
        demander();
      },
      detruire() {
        cancelAnimationFrame(frame);
        taille.disconnect();
        theme.disconnect();
        racine.removeEventListener("pointermove", onMove);
        racine.removeEventListener("pointerleave", onLeave);
        for (const v of vars) racine.style.removeProperty(v);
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
