/**
 * bouton-extrude : un bouton épais, à la tranche faite de lamelles empilées et éclairées, qui s'enfonce à l'appui.
 * Uniquement des transform ; rien ne bouge tant qu'on ne le touche pas.
 * Contrat : dev/docs/CONTRAT_EFFET.md.
 */

const CSS = `
.fx-extrude [data-fx-carte]{position:relative;perspective:700px;cursor:pointer;touch-action:manipulation}
.fx-extrude [data-fx-bloc]{position:absolute;inset:0;transform-style:preserve-3d;transform:rotateX(var(--fx-bx-i,38deg)) rotateZ(-4deg)}
.fx-extrude [data-fx-face],.fx-extrude .fx-bx-lame{position:absolute;inset:0;border-radius:14px;transition:transform var(--fx-bx-d,.22s) cubic-bezier(.3,.7,.3,1)}
.fx-extrude .fx-bx-lame{transform:translateZ(calc(var(--fx-bx-z,24px)*var(--fx-bx-n)));background:linear-gradient(100deg,color-mix(in srgb,var(--accent-fill) 70%,#000),color-mix(in srgb,var(--accent-fill) 52%,#000) 45%,color-mix(in srgb,var(--accent-fill) 36%,#000))}
.fx-extrude .fx-bx-socle{position:absolute;inset:0;border-radius:inherit;box-shadow:0 10px 22px 2px rgba(0,0,0,.4)}
.fx-extrude [data-fx-face]{display:flex;align-items:center;justify-content:center;transform:translateZ(var(--fx-bx-z,24px));background:radial-gradient(120% 140% at var(--fx-bx-x,28%) var(--fx-bx-y,0%),rgba(255,255,255,var(--fx-bx-r,.28)),transparent 60%),linear-gradient(180deg,color-mix(in srgb,var(--accent-fill) 92%,#fff),var(--accent-fill) 55%,color-mix(in srgb,var(--accent-fill) 88%,#000));box-shadow:inset 0 1px 0 rgba(255,255,255,.45),inset 0 -1px 0 rgba(0,0,0,.18)}
.fx-extrude [data-fx-face]>i{display:block}
.fx-extrude.fx-bx-appui [data-fx-face]{transform:translateZ(calc(var(--fx-bx-z,24px)*.22));filter:brightness(.94)}
.fx-extrude.fx-bx-appui .fx-bx-lame{transform:translateZ(calc(var(--fx-bx-z,24px)*var(--fx-bx-n)*.22))}
[data-fx-reduit] .fx-extrude [data-fx-face],[data-fx-reduit] .fx-extrude .fx-bx-lame{transition:none!important}
`;

export const effet = {
  id: "bouton-extrude",
  version: 1,
  nom: "Bouton extrudé",
  famille: "relief 3D",
  resume: "Un bouton épais, à la tranche éclairée, qui s'enfonce sous le doigt.",
  role: "Donner à l'action principale le poids d'un vrai bouton. Un seul par écran.",
  usages: ["Lancer une partie", "Démarrer un rendu", "Action unique d'un écran d'accueil"],
  origine: "sHADEX",
  themes: ["sombre", "clair"],
  cibles: ["[data-fx-carte]"],
  icone: "<rect x=\"3\" y=\"6\" width=\"18\" height=\"9\" rx=\"3\"/><path d=\"M3 12v3a3 3 0 0 0 3 3h12a3 3 0 0 0 3-3v-3\"/>",
  parametres: [{"cle": "epaisseur", "nom": "Épaisseur", "type": "plage", "min": 6, "max": 40, "pas": 1, "defaut": 24, "unite": "px"}, {"cle": "inclinaison", "nom": "Inclinaison", "type": "plage", "min": 10, "max": 50, "pas": 1, "defaut": 38, "unite": "°"}, {"cle": "duree", "nom": "Durée de l'appui", "type": "plage", "min": 150, "max": 500, "pas": 10, "defaut": 220, "unite": "ms"}, {"cle": "reflet", "nom": "Reflet sur la face", "type": "plage", "min": 0, "max": 0.6, "pas": 0.02, "defaut": 0.28}],
  cout: {"repos": "Aucun calcul.", "actif": "Des transitions de transform pendant l'appui ; deux variables CSS sous le curseur.", "gpu": "Une vingtaine de petits calques par bouton. Faible, à garder pour un bouton isolé."},
  mouvementReduit: "Le bouton garde son épaisseur et change d'état sans glissement.",
  swift: {"piste": "SwiftUI : ButtonStyle qui empile des RoundedRectangle décalés, la face descendant avec configuration.isPressed, sous un .rotation3DEffect fixe, avec .animation(.easeOut(duration: 0.22)).", "fichier": "swiftui.swift"},
  textes: {"en": {"nom": "Extruded button", "resume": "A thick button with a lit edge that sinks when pressed.", "role": "Give the main action the weight of a real button. One per screen.", "usages": ["Start a game", "Start a render", "The single action of a welcome screen"], "cout": {"repos": "No computation.", "actif": "Transform transitions during the press; two CSS variables under the cursor.", "gpu": "About twenty small layers per button. Low, keep it for a lone button."}, "mouvementReduit": "The button keeps its thickness and changes state without sliding.", "parametres": {"epaisseur": "Thickness", "inclinaison": "Tilt", "duree": "Press duration", "reflet": "Face highlight"}}, "es": {"nom": "Botón extruido", "resume": "Un botón grueso, con el canto iluminado, que se hunde al pulsarlo.", "role": "Dar a la acción principal el peso de un botón real. Solo uno por pantalla.", "usages": ["Empezar una partida", "Iniciar un render", "Acción única de una pantalla de bienvenida"], "cout": {"repos": "Ningún cálculo.", "actif": "Transiciones de transform durante la pulsación; dos variables CSS bajo el cursor.", "gpu": "Una veintena de capas pequeñas por botón. Bajo, para un botón aislado."}, "mouvementReduit": "El botón conserva su grosor y cambia de estado sin deslizarse.", "parametres": {"epaisseur": "Grosor", "inclinaison": "Inclinación", "duree": "Duración de la pulsación", "reflet": "Brillo de la cara"}}, "it": {"nom": "Pulsante estruso", "resume": "Un pulsante spesso, dal bordo illuminato, che affonda quando lo si preme.", "role": "Dare all'azione principale il peso di un pulsante vero. Uno solo per schermata.", "usages": ["Avviare una partita", "Avviare un rendering", "Azione unica di una schermata iniziale"], "cout": {"repos": "Nessun calcolo.", "actif": "Transizioni di transform durante la pressione; due variabili CSS sotto il cursore.", "gpu": "Una ventina di piccoli livelli per pulsante. Basso, da tenere per un pulsante isolato."}, "mouvementReduit": "Il pulsante conserva lo spessore e cambia stato senza scorrere.", "parametres": {"epaisseur": "Spessore", "inclinaison": "Inclinazione", "duree": "Durata della pressione", "reflet": "Riflesso sulla faccia"}}},
  vue: {
    html: `<div class="bx-bouton" data-fx-carte><div class="bx-bloc" data-fx-bloc><span class="bx-face" data-fx-face><img src="../labo/illustrations/abstrait.jpg" alt=""><i></i></span></div></div>`,
    css: `
.vg-bouton-extrude .bx-bouton{width:156px;height:54px}
.vg-bouton-extrude .bx-face{border-radius:14px;gap:10px}
.vg-bouton-extrude .bx-face img{width:30px;height:30px;object-fit:cover;border-radius:8px;box-shadow:0 0 0 1px rgba(255,255,255,.5)}
.vg-bouton-extrude .bx-face i{width:40%;height:8px;border-radius:4px;background:#fff;opacity:.92}
.vg-bouton-extrude.grande .bx-bouton{width:310px;height:108px}
.vg-bouton-extrude.grande .bx-face,.vg-bouton-extrude.grande .bx-lame{border-radius:28px}
.vg-bouton-extrude.grande .bx-face{gap:20px}
.vg-bouton-extrude.grande .bx-face img{width:60px;height:60px;border-radius:16px}
.vg-bouton-extrude.grande .bx-face i{height:15px;border-radius:8px}`,
    force: {"epaisseur": 28},
  },

  monter(racine, reglages, ctx) {
    const liberer = injecter("fx-bouton-extrude-css", CSS);
    racine.classList.add("fx-extrude");
    let r = { ...reglages };
    const bouton = racine.querySelector("[data-fx-carte]");
    const bloc = bouton.querySelector("[data-fx-bloc]");
    const face = bloc.querySelector("[data-fx-face]");
    const LAMES = 26;
    const lames = Array.from({ length: LAMES }, (_, i) => {
      const lame = document.createElement("span");
      lame.className = "fx-bx-lame bx-lame";
      lame.style.setProperty("--fx-bx-n", (i / LAMES).toFixed(4));
      if (i === 0) lame.innerHTML = `<span class="fx-bx-socle"></span>`;
      bloc.insertBefore(lame, face);
      return lame;
    });
    let minuterie = 0;
    let frame = 0;
    let point = null;

    const enfoncer = () => {
      clearTimeout(minuterie);
      racine.classList.add("fx-bx-appui");
    };
    const relacher = () => {
      clearTimeout(minuterie);
      racine.classList.remove("fx-bx-appui");
    };
    const eclairer = () => {
      frame = 0;
      if (!point) return;
      const t0 = performance.now();
      const b = bouton.getBoundingClientRect();
      racine.style.setProperty("--fx-bx-x", `${(((point.x - b.left) / b.width) * 100).toFixed(1)}%`);
      racine.style.setProperty("--fx-bx-y", `${(((point.y - b.top) / b.height) * 100).toFixed(1)}%`);
      ctx.compter(performance.now() - t0);
    };
    const bouge = (e) => {
      point = { x: e.clientX, y: e.clientY };
      if (!ctx.mouvementReduit()) frame ||= requestAnimationFrame(eclairer);
    };
    const sortir = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      racine.style.removeProperty("--fx-bx-x");
      racine.style.removeProperty("--fx-bx-y");
      relacher();
    };
    bouton.addEventListener("pointerdown", enfoncer);
    bouton.addEventListener("pointerup", relacher);
    bouton.addEventListener("pointercancel", relacher);
    bouton.addEventListener("pointermove", bouge, { passive: true });
    bouton.addEventListener("pointerleave", sortir);
    window.addEventListener("blur", relacher);

    const appliquer = () => {
      racine.style.setProperty("--fx-bx-z", `${r.epaisseur}px`);
      racine.style.setProperty("--fx-bx-i", `${r.inclinaison}deg`);
      racine.style.setProperty("--fx-bx-d", `${r.duree}ms`);
      racine.style.setProperty("--fx-bx-r", String(r.reflet));
    };
    appliquer();

    return {
      regler(n) {
        r = { ...r, ...n };
        appliquer();
      },
      rejouer() {
        enfoncer();
        minuterie = setTimeout(relacher, r.duree + 120);
      },
      detruire() {
        sortir();
        bouton.removeEventListener("pointerdown", enfoncer);
        bouton.removeEventListener("pointerup", relacher);
        bouton.removeEventListener("pointercancel", relacher);
        bouton.removeEventListener("pointermove", bouge);
        bouton.removeEventListener("pointerleave", sortir);
        window.removeEventListener("blur", relacher);
        lames.forEach((l) => l.remove());
        for (const k of ["z", "i", "d", "r"]) racine.style.removeProperty(`--fx-bx-${k}`);
        racine.classList.remove("fx-extrude");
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
