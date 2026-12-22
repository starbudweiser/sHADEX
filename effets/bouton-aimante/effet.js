/**
 * bouton-aimante : le bouton dérive de quelques pixels vers le curseur, puis reprend sa place.
 */

const CSS = `
.fx-aimant [data-fx-bouton]{translate:var(--fx-aimant-x,0px) var(--fx-aimant-y,0px);
 transition:translate var(--fx-aimant-r,.5s) cubic-bezier(.22,1.3,.36,1),scale .15s ease}
.fx-aimant [data-fx-bouton] [data-fx-libelle]{translate:calc(var(--fx-aimant-x,0px)*var(--fx-aimant-k,.35)) calc(var(--fx-aimant-y,0px)*var(--fx-aimant-k,.35));
 transition:translate var(--fx-aimant-r,.5s) cubic-bezier(.22,1.3,.36,1)}
.fx-aimant.fx-aimant-vif [data-fx-bouton],.fx-aimant.fx-aimant-vif [data-fx-libelle]{transition:translate .18s ease-out,scale .15s ease}
.fx-aimant [data-fx-bouton]:active{scale:.97}
[data-fx-reduit] .fx-aimant [data-fx-bouton],[data-fx-reduit].fx-aimant [data-fx-bouton],
[data-fx-reduit] .fx-aimant [data-fx-libelle],[data-fx-reduit].fx-aimant [data-fx-libelle]{translate:none!important;scale:none;transition:none!important}
`;

export const effet = {
  id: "bouton-aimante",
  version: 1,
  nom: "Bouton aimanté",
  famille: "retour",
  resume: "Le bouton vient de quelques pixels vers le curseur.",
  role: "Signaler que le bouton principal attend le clic, avant même de le toucher. Un seul par écran.",
  usages: ["Action principale d'une page d'accueil", "Bouton « Lancer »", "Bouton flottant"],
  origine: "sHADEX",
  themes: ["sombre", "clair"],
  cibles: ["[data-fx-bouton]", "[data-fx-libelle] (facultatif)"],
  parametres: [
    {"cle": "derive", "nom": "Dérive maximale", "type": "plage", "min": 0, "max": 14, "pas": 0.5, "defaut": 6, "unite": "px"},
    {"cle": "portee", "nom": "Portée autour du bouton", "type": "plage", "min": 0, "max": 140, "pas": 5, "defaut": 60, "unite": "px"},
    {"cle": "relief", "nom": "Avance du libellé", "type": "plage", "min": 0, "max": 0.8, "pas": 0.05, "defaut": 0.35, "unite": "×"},
    {"cle": "retour", "nom": "Durée du retour", "type": "plage", "min": 0.2, "max": 0.7, "pas": 0.05, "defaut": 0.5, "unite": "s"},
  ],
  cout: {"repos": "Aucun calcul.", "actif": "Une mesure et deux variables CSS par image, seulement quand le curseur bouge.", "gpu": "Un calque déplacé par transform. Très faible."},
  mouvementReduit: "Le bouton reste en place.",
  swift: {"piste": "SwiftUI : .onContinuousHover sur une zone plus large que le bouton (.contentShape avec .padding), puis .offset sur le bouton, animé par .spring(response: 0.35, dampingFraction: 0.7). Sur iPadOS, .hoverEffect(.lift) suffit.", "fichier": "swiftui.swift"},
  textes: {
    en: {"nom": "Magnetic button", "resume": "The button drifts a few pixels toward the cursor.", "role": "Hint that the main button is waiting for the click, before it is even touched. One per screen.", "usages": ["Main action of a home page", "Launch button", "Floating button"], "cout": {"repos": "No work.", "actif": "One measurement and two CSS variables per frame, only while the cursor moves.", "gpu": "One layer moved with transform. Very low."}, "mouvementReduit": "The button stays put.", "parametres": {"derive": "Maximum drift", "portee": "Reach around the button", "relief": "Label lead", "retour": "Return duration"}},
    es: {"nom": "Botón imantado", "resume": "El botón se desplaza unos píxeles hacia el cursor.", "role": "Indicar que el botón principal espera el clic antes incluso de tocarlo. Uno por pantalla.", "usages": ["Acción principal de una portada", "Botón de lanzar", "Botón flotante"], "cout": {"repos": "Sin cálculo.", "actif": "Una medida y dos variables CSS por fotograma, solo cuando el cursor se mueve.", "gpu": "Una capa desplazada con transform. Muy bajo."}, "mouvementReduit": "El botón se queda en su sitio.", "parametres": {"derive": "Desplazamiento máximo", "portee": "Alcance alrededor del botón", "relief": "Adelanto del texto", "retour": "Duración del regreso"}},
    it: {"nom": "Pulsante magnetico", "resume": "Il pulsante si sposta di pochi pixel verso il cursore.", "role": "Segnalare che il pulsante principale aspetta il clic, ancora prima di toccarlo. Uno per schermata.", "usages": ["Azione principale di una pagina iniziale", "Pulsante di avvio", "Pulsante fluttuante"], "cout": {"repos": "Nessun calcolo.", "actif": "Una misura e due variabili CSS per fotogramma, solo quando il cursore si muove.", "gpu": "Un livello spostato con transform. Molto basso."}, "mouvementReduit": "Il pulsante resta al suo posto.", "parametres": {"derive": "Spostamento massimo", "portee": "Raggio intorno al pulsante", "relief": "Anticipo del testo", "retour": "Durata del ritorno"}},
  },
  vue: {
    html: `<button class="vg-aimant-b" type="button" data-fx-bouton data-fx-carte aria-label="Action"><span data-fx-libelle></span></button>`,
    css: `.vg-bouton-aimante .vg-aimant-b{display:flex;align-items:center;justify-content:center;width:132px;height:44px;padding:0;border:0;border-radius:22px;background:var(--action);cursor:pointer}
.vg-bouton-aimante .vg-aimant-b span{display:block;width:52px;height:8px;border-radius:4px;background:var(--on-action,#fff);opacity:.85}
.vg-bouton-aimante.grande .vg-aimant-b{width:240px;height:76px;border-radius:38px}
.vg-bouton-aimante.grande .vg-aimant-b span{width:96px;height:12px;border-radius:6px}`,
    force: { derive: 14, portee: 140, relief: 0.5 },
    viser: [1.15, -0.25],
  },

  monter(racine, reglages, ctx) {
    const liberer = injecter("fx-bouton-aimante-css", CSS);
    racine.classList.add("fx-aimant");
    let r = { ...reglages };
    let event = null;
    let frame = 0;
    const timers = new Set();
    const boutons = Array.from(racine.querySelectorAll("[data-fx-bouton]"));

    const poser = (b, x, y) => {
      b.style.setProperty("--fx-aimant-x", `${x.toFixed(1)}px`);
      b.style.setProperty("--fx-aimant-y", `${y.toFixed(1)}px`);
    };
    const lacher = () => {
      racine.classList.remove("fx-aimant-vif");
      boutons.forEach((b) => poser(b, 0, 0));
    };
    const arreter = () => {
      timers.forEach(clearTimeout);
      timers.clear();
    };
    const appliquerPointeur = () => {
      frame = 0;
      if (!event || ctx.mouvementReduit()) return lacher();
      const t0 = performance.now();
      for (const b of boutons) {
        const box = b.getBoundingClientRect();
        // centre au repos : la boîte mesurée contient déjà la dérive en cours
        const [ox, oy] = getComputedStyle(b).translate.split(" ").map((v) => parseFloat(v) || 0).concat(0);
        const dx = event.clientX - (box.left + box.width / 2 - ox);
        const dy = event.clientY - (box.top + box.height / 2 - oy);
        const loin = Math.hypot(Math.max(Math.abs(dx) - box.width / 2, 0), Math.max(Math.abs(dy) - box.height / 2, 0));
        const force = loin === 0 ? 1 : Math.max(0, 1 - loin / Math.max(r.portee, 1));
        const borne = (v, demi) => Math.max(-1, Math.min(1, v / demi)) * r.derive * force;
        racine.classList.add("fx-aimant-vif");
        poser(b, borne(dx, box.width / 2), borne(dy, box.height / 2));
      }
      ctx.compter(performance.now() - t0);
    };
    const onMove = (e) => {
      arreter();
      event = e;
      if (frame === 0) frame = requestAnimationFrame(appliquerPointeur);
    };
    const onLeave = () => {
      event = null;
      cancelAnimationFrame(frame);
      frame = 0;
      lacher();
    };
    racine.addEventListener("pointermove", onMove, { passive: true });
    racine.addEventListener("pointerleave", onLeave);
    window.addEventListener("blur", onLeave);

    const jouer = () => {
      arreter();
      onLeave();
      if (ctx.mouvementReduit()) return;
      [[1, -0.8], [-1, 0.6], [0.7, 0.9], [0, 0]].forEach(([x, y], i) =>
        timers.add(setTimeout(() => boutons.forEach((b) => poser(b, x * r.derive, y * r.derive)), i * 420)));
    };
    const appliquer = () => {
      racine.style.setProperty("--fx-aimant-r", `${r.retour}s`);
      racine.style.setProperty("--fx-aimant-k", String(r.relief));
    };
    appliquer();
    return {
      regler(n) {
        r = { ...r, ...n };
        appliquer();
      },
      rejouer: jouer,
      detruire() {
        arreter();
        racine.removeEventListener("pointermove", onMove);
        racine.removeEventListener("pointerleave", onLeave);
        window.removeEventListener("blur", onLeave);
        onLeave();
        boutons.forEach((b) => {
          b.style.removeProperty("--fx-aimant-x");
          b.style.removeProperty("--fx-aimant-y");
        });
        racine.classList.remove("fx-aimant");
        racine.style.removeProperty("--fx-aimant-r");
        racine.style.removeProperty("--fx-aimant-k");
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
