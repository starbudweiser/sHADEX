/**
 * annulation-differee : la ligne supprimée laisse place à un message « annuler » dont la barre s'écoule.
 * Le survol et le focus suspendent le décompte ; Échap ou ⌘Z annulent.
 */

const CSS = `
.fx-annul [data-fx-ligne]{transition:opacity .3s ease,transform .35s cubic-bezier(.2,.8,.2,1)}
.fx-annul [data-fx-message]{opacity:0;visibility:hidden;transform:translateY(14px);transition:opacity .25s ease,transform .35s cubic-bezier(.2,.8,.2,1),visibility 0s .35s}
.fx-annul.fx-annul-ouvert [data-fx-ligne]{opacity:0;visibility:hidden;transform:translateX(24px);transition:opacity .3s ease,transform .35s cubic-bezier(.2,.8,.2,1),visibility 0s .35s}
.fx-annul.fx-annul-ouvert [data-fx-message]{opacity:1;visibility:visible;transform:none;transition:opacity .25s ease,transform .35s cubic-bezier(.2,.8,.2,1)}
.fx-annul [data-fx-barre]{transform-origin:0 50%;transform:scaleX(1)}
.fx-annul button:focus-visible{outline:2px solid var(--accent-fill);outline-offset:2px}
[data-fx-reduit] .fx-annul [data-fx-ligne],[data-fx-reduit] .fx-annul [data-fx-message]{transform:none!important;transition:none!important}
`;

export const effet = {
  id: "annulation-differee",
  version: 1,
  nom: "Annulation différée",
  famille: "retour",
  resume: "Un message « annuler » avec une barre qui s'écoule.",
  role: "Agir tout de suite sans demander confirmation, en laissant quelques secondes pour revenir en arrière.",
  usages: ["Suppression d'un élément", "Archivage", "Envoi d'un message"],
  origine: "sHADEX",
  themes: ["sombre", "clair"],
  cibles: ["[data-fx-message]"],
  icone: "<path d=\"M9 6 5 10l4 4\"/><path d=\"M5 10h9a5 5 0 0 1 0 10h-3\"/>",
  parametres: [
    {"cle": "delai", "nom": "Délai pour annuler", "type": "plage", "min": 3, "max": 10, "pas": 0.5, "defaut": 5, "unite": "s"},
    {"cle": "barre", "nom": "Épaisseur de la barre", "type": "plage", "min": 1, "max": 6, "pas": 1, "defaut": 3, "unite": "px"},
    {"cle": "pause", "nom": "Suspendre au survol", "type": "interrupteur", "defaut": true},
  ],
  cout: {"repos": "Aucun calcul.", "actif": "Une animation de la barre le temps du délai.", "gpu": "Négligeable : une barre mise à l'échelle."},
  mouvementReduit: "Le message apparaît sans glisser ; la barre continue d'indiquer le temps restant.",
  swift: { piste: "SwiftUI : .overlay(alignment: .bottom) avec .transition(.move(edge: .bottom).combined(with: .opacity)), barre en .scaleEffect(x:anchor: .leading) animée en .linear, Task annulable et .keyboardShortcut(\"z\") sur le bouton. UndoManager pour le retour.", fichier: "swiftui.swift" },
  textes: {
    en: {"nom": "Delayed undo", "resume": "An undo message with a draining bar.", "role": "Act at once without asking, leaving a few seconds to go back.", "usages": ["Deleting an item", "Archiving", "Sending a message"], "cout": {"repos": "No work.", "actif": "A bar animation for the length of the delay.", "gpu": "Negligible: one scaled bar."}, "mouvementReduit": "The message appears without sliding; the bar still shows the time left.", "parametres": {"delai": "Time to undo", "barre": "Bar thickness", "pause": "Pause on hover"}},
    es: {"nom": "Deshacer diferido", "resume": "Un mensaje para deshacer con una barra que se consume.", "role": "Actuar de inmediato sin pedir confirmación y dejar unos segundos para volver atrás.", "usages": ["Borrar un elemento", "Archivar", "Enviar un mensaje"], "cout": {"repos": "Sin cálculo.", "actif": "Una animación de la barra mientras dura el plazo.", "gpu": "Insignificante: una barra escalada."}, "mouvementReduit": "El mensaje aparece sin deslizarse; la barra sigue indicando el tiempo restante.", "parametres": {"delai": "Plazo para deshacer", "barre": "Grosor de la barra", "pause": "Pausa al pasar el cursor"}},
    it: {"nom": "Annulla differito", "resume": "Un messaggio per annullare con una barra che si consuma.", "role": "Agire subito senza chiedere conferma, lasciando qualche secondo per tornare indietro.", "usages": ["Eliminazione di un elemento", "Archiviazione", "Invio di un messaggio"], "cout": {"repos": "Nessun calcolo.", "actif": "Un'animazione della barra per la durata del tempo.", "gpu": "Trascurabile: una barra ridimensionata."}, "mouvementReduit": "Il messaggio appare senza scorrere; la barra indica ancora il tempo rimasto.", "parametres": {"delai": "Tempo per annullare", "barre": "Spessore della barra", "pause": "Pausa al passaggio"}},
  },
  vue: {
    html: `<div class="va-zone"><div class="va-ligne" data-fx-ligne><i></i><b></b><button type="button" data-fx-supprimer aria-label="Supprimer"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12"/></svg></button></div>
<div class="va-message" data-fx-message role="status"><i></i><button type="button" data-fx-annuler aria-label="Annuler"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6 5 10l4 4M5 10h9a4.5 4.5 0 0 1 0 9h-2"/></svg></button><span data-fx-barre></span></div></div>`,
    css: `.vg-annulation-differee .va-zone{position:relative;width:82%;max-width:420px;height:52px}
.vg-annulation-differee .va-ligne,.vg-annulation-differee .va-message{position:absolute;inset:0;display:flex;align-items:center;gap:12px;padding:0 8px 0 16px;border-radius:14px;overflow:hidden}
.vg-annulation-differee .va-ligne{background:var(--surface);box-shadow:0 0 0 1px var(--border)}
.vg-annulation-differee .va-message{background:var(--surface-raised);box-shadow:0 0 0 1px var(--border),0 8px 24px rgb(0 0 0/.18)}
.vg-annulation-differee i{width:18px;height:18px;border-radius:6px;background:var(--control-strong)}
.vg-annulation-differee .va-message i{border-radius:50%}
.vg-annulation-differee .va-ligne b{width:42%;height:8px;border-radius:4px;background:var(--text-muted);opacity:.55}
.vg-annulation-differee button{margin-left:auto;display:grid;place-items:center;width:36px;height:36px;border:0;border-radius:10px;background:var(--control);color:var(--text-strong);cursor:pointer}
.vg-annulation-differee svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.vg-annulation-differee [data-fx-barre]{position:absolute;left:0;right:0;bottom:0;height:var(--fx-annul-ep,3px);background:var(--accent-fill)}
.vg-annulation-differee.grande .va-zone{height:84px}.vg-annulation-differee.grande .va-ligne,.vg-annulation-differee.grande .va-message{padding:0 16px 0 26px;gap:20px;border-radius:20px}
.vg-annulation-differee.grande i{width:30px;height:30px}.vg-annulation-differee.grande .va-ligne b{height:12px}.vg-annulation-differee.grande button{width:54px;height:54px;border-radius:14px}.vg-annulation-differee.grande svg{width:28px;height:28px}`,
    repos: (racine) => {
      if (racine.classList.contains("grande")) return;
      racine.classList.add("fx-annul-ouvert");
      racine.querySelector("[data-fx-barre]").style.transform = "scaleX(.64)";
    },
    force: { delai: 3, barre: 3 },
  },

  monter(racine, reglages) {
    const liberer = injecter("fx-annul-css", CSS);
    racine.classList.add("fx-annul");
    let r = { ...reglages };
    let anim = null, survol = false, foyer = false, demo = 0;
    const q = (s) => racine.querySelector(s);
    const barre = q("[data-fx-barre]");
    const ecoute = new AbortController();
    const opt = { signal: ecoute.signal };
    const suspendre = () => {
      if (!anim) return;
      if (r.pause && (survol || foyer)) anim.pause();
      else anim.play();
    };
    const fermer = (annule) => {
      if (anim) { anim.onfinish = null; anim.cancel(); anim = null; }
      const avaitFocus = q("[data-fx-message]").contains(document.activeElement);
      survol = foyer = false;
      racine.classList.remove("fx-annul-ouvert");
      barre.style.removeProperty("transform");
      if (annule && avaitFocus) requestAnimationFrame(() => q("[data-fx-supprimer]")?.focus({ preventScroll: true }));
    };
    const ouvrir = () => {
      clearTimeout(demo);
      fermer(false);
      racine.classList.add("fx-annul-ouvert");
      anim = barre.animate([{ transform: "scaleX(1)" }, { transform: "scaleX(0)" }], { duration: r.delai * 1000, fill: "forwards" });
      // le délai écoulé, l'action est acquise ; la ligne revient ensuite pour que la démonstration reste lisible
      anim.onfinish = () => {
        q("[data-fx-message]").dispatchEvent(new CustomEvent("fx-expire", { bubbles: true }));
        demo = setTimeout(() => fermer(false), 200);
      };
    };
    q("[data-fx-supprimer]").addEventListener("click", (e) => {
      ouvrir();
      if (e.detail === 0) requestAnimationFrame(() => q("[data-fx-annuler]")?.focus({ preventScroll: true }));
    }, opt);
    q("[data-fx-annuler]").addEventListener("click", () => fermer(true), opt);
    const message = q("[data-fx-message]");
    message.addEventListener("pointerenter", () => { survol = true; suspendre(); }, opt);
    message.addEventListener("pointerleave", () => { survol = false; suspendre(); }, opt);
    message.addEventListener("focusin", (e) => { foyer = e.target.matches(":focus-visible"); suspendre(); }, opt);
    message.addEventListener("focusout", () => { foyer = false; suspendre(); }, opt);
    racine.addEventListener("keydown", (e) => {
      const z = e.key.toLowerCase() === "z" && (e.metaKey || e.ctrlKey);
      if (racine.classList.contains("fx-annul-ouvert") && (z || e.key === "Escape")) { e.preventDefault(); fermer(true); }
    }, opt);
    const appliquer = () => racine.style.setProperty("--fx-annul-ep", `${r.barre}px`);
    appliquer();
    return {
      regler(n) { r = { ...r, ...n }; appliquer(); suspendre(); },
      rejouer: ouvrir,
      detruire() {
        ecoute.abort();
        clearTimeout(demo);
        fermer(false);
        racine.classList.remove("fx-annul");
        racine.style.removeProperty("--fx-annul-ep");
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
