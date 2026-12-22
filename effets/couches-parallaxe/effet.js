/**
 * couches-parallaxe : les couches d'une carte se séparent en profondeur sous le curseur.
 * Uniquement des transform sur des calques preserve-3d ; la zone sensible, elle, reste à plat.
 * Contrat : dev/docs/CONTRAT_EFFET.md.
 */

const CSS = `
.fx-couches [data-fx-carte]{position:relative;perspective:var(--fx-cp-p,850px);cursor:pointer}
.fx-couches [data-fx-carte]>*{position:absolute;inset:0;transform-style:preserve-3d;transform:rotateX(var(--fx-cp-rx,7deg)) rotateY(var(--fx-cp-ry,-13deg));transition:transform var(--fx-cp-d,.5s) cubic-bezier(.22,.9,.28,1)}
.fx-couches [data-fx-carte]>*>*{transition:transform var(--fx-cp-d,.5s) cubic-bezier(.22,.9,.28,1)}
.fx-couches [data-fx-carte]>*>*:nth-child(1){transform:translateZ(0)}
.fx-couches [data-fx-carte]>*>*:nth-child(2){transform:translateZ(var(--fx-cp-e,10px))}
.fx-couches [data-fx-carte]>*>*:nth-child(3){transform:translateZ(calc(var(--fx-cp-e,10px)*1.9))}
.fx-couches [data-fx-carte]>*>*:nth-child(4){transform:translateZ(calc(var(--fx-cp-e,10px)*2.7))}
.fx-couches.fx-couches-plat [data-fx-carte]>*,.fx-couches.fx-couches-plat [data-fx-carte]>*>*,
[data-fx-reduit] .fx-couches [data-fx-carte]>*,[data-fx-reduit] .fx-couches [data-fx-carte]>*>*{transform:none!important;transition:none!important}
`;

export const effet = {
  id: "couches-parallaxe",
  version: 1,
  nom: "Couches en profondeur",
  famille: "relief 3D",
  resume: "Les couches de la carte se séparent en profondeur sous le curseur.",
  role: "Montrer qu'une carte est faite de plusieurs plans, et donner du poids à un élément mis en avant.",
  usages: ["Carte d'un projet mis en avant", "Aperçu d'une composition à calques", "Jaquette d'un jeu"],
  origine: "sHADEX",
  themes: ["sombre", "clair"],
  cibles: ["[data-fx-carte]"],
  icone: "<path d=\"M12 3l9 5-9 5-9-5z\"/><path d=\"M3 12l9 5 9-5\"/><path d=\"M3 16l9 5 9-5\"/>",
  parametres: [{"cle": "ecart", "nom": "Écart des couches", "type": "plage", "min": 8, "max": 60, "pas": 1, "defaut": 30, "unite": "px"}, {"cle": "angle", "nom": "Inclinaison", "type": "plage", "min": 0, "max": 24, "pas": 1, "defaut": 14, "unite": "°"}, {"cle": "perspective", "nom": "Perspective", "type": "plage", "min": 400, "max": 1800, "pas": 50, "defaut": 850, "unite": "px"}, {"cle": "duree", "nom": "Durée du mouvement", "type": "plage", "min": 150, "max": 700, "pas": 10, "defaut": 500, "unite": "ms"}],
  cout: {"repos": "Aucun calcul.", "actif": "Une mesure et trois variables CSS par image sur la carte survolée.", "gpu": "Quatre calques composés par carte. Faible."},
  mouvementReduit: "La carte reste à plat, couches jointes.",
  swift: {"piste": "SwiftUI : ZStack de couches, chacune avec .offset proportionnel à sa profondeur, le tout sous .rotation3DEffect ; position par .onContinuousHover, retour en .spring(response: 0.45, dampingFraction: 0.8).", "fichier": "swiftui.swift"},
  textes: {"en": {"nom": "Layers in depth", "resume": "The card's layers pull apart in depth under the cursor.", "role": "Show that a card is made of several planes, and give weight to a featured element.", "usages": ["Featured project card", "Preview of a layered composition", "Game cover"], "cout": {"repos": "No computation.", "actif": "One measurement and three CSS variables per frame on the hovered card.", "gpu": "Four composited layers per card. Low."}, "mouvementReduit": "The card stays flat with its layers together.", "parametres": {"ecart": "Layer gap", "angle": "Tilt", "perspective": "Perspective", "duree": "Motion duration"}}, "es": {"nom": "Capas en profundidad", "resume": "Las capas de la tarjeta se separan en profundidad bajo el cursor.", "role": "Mostrar que una tarjeta tiene varios planos y dar peso a un elemento destacado.", "usages": ["Tarjeta de un proyecto destacado", "Vista previa de una composición por capas", "Carátula de un juego"], "cout": {"repos": "Ningún cálculo.", "actif": "Una medida y tres variables CSS por fotograma en la tarjeta señalada.", "gpu": "Cuatro capas compuestas por tarjeta. Bajo."}, "mouvementReduit": "La tarjeta queda plana, con las capas juntas.", "parametres": {"ecart": "Separación de capas", "angle": "Inclinación", "perspective": "Perspectiva", "duree": "Duración del movimiento"}}, "it": {"nom": "Livelli in profondità", "resume": "I livelli della scheda si separano in profondità sotto il cursore.", "role": "Mostrare che una scheda è fatta di più piani e dare peso a un elemento in evidenza.", "usages": ["Scheda di un progetto in evidenza", "Anteprima di una composizione a livelli", "Copertina di un gioco"], "cout": {"repos": "Nessun calcolo.", "actif": "Una misura e tre variabili CSS per fotogramma sulla scheda puntata.", "gpu": "Quattro livelli composti per scheda. Basso."}, "mouvementReduit": "La scheda resta piatta, con i livelli uniti.", "parametres": {"ecart": "Distanza tra i livelli", "angle": "Inclinazione", "perspective": "Prospettiva", "duree": "Durata del movimento"}}},
  vue: {
    html: `<div class="cp-zone" data-fx-carte><div class="cp-pile"><div class="cp-c cp-fond"><img src="../labo/illustrations/montagne.jpg" alt=""></div><div class="cp-c cp-loin"><img src="../labo/illustrations/foret.jpg" alt=""></div><div class="cp-c cp-pres"><img src="../labo/illustrations/objet.jpg" alt=""></div><div class="cp-c cp-texte"><i></i><i></i></div></div></div>`,
    css: `
.vg-couches-parallaxe .cp-zone{width:190px;height:140px}
.vg-couches-parallaxe .cp-c{position:absolute;inset:0;border-radius:12px}
.vg-couches-parallaxe img{width:100%;height:100%;object-fit:cover;border-radius:inherit;display:block}
.vg-couches-parallaxe .cp-fond{box-shadow:0 18px 30px rgba(0,0,0,.32)}
.vg-couches-parallaxe .cp-loin{inset:11% 40% 34% 7%;box-shadow:0 10px 22px rgba(0,0,0,.4),0 0 0 1px rgba(255,255,255,.22)}
.vg-couches-parallaxe .cp-pres{inset:34% 7% 14% 54%;box-shadow:0 14px 26px rgba(0,0,0,.45),0 0 0 1px rgba(255,255,255,.28)}
.vg-couches-parallaxe .cp-texte{display:flex;flex-direction:column;justify-content:flex-end;gap:6px;padding:12px}
.vg-couches-parallaxe .cp-texte i{height:6px;width:42%;border-radius:3px;background:#fff;box-shadow:0 2px 6px rgba(0,0,0,.6)}
.vg-couches-parallaxe .cp-texte i+i{width:28%;opacity:.7}
.vg-couches-parallaxe.grande .cp-zone{width:420px;height:290px}
.vg-couches-parallaxe.grande .cp-c{border-radius:20px}
.vg-couches-parallaxe.grande .cp-texte{padding:24px;gap:10px}
.vg-couches-parallaxe.grande .cp-texte i{height:11px;border-radius:6px}`,
    force: {"ecart": 38, "angle": 18},
    viser: [0.82, 0.22],
  },

  monter(racine, reglages, ctx) {
    const liberer = injecter("fx-couches-parallaxe-css", CSS);
    racine.classList.add("fx-couches");
    let r = { ...reglages };
    const zone = racine.querySelector("[data-fx-carte]");
    let frame = 0;
    let minuterie = 0;
    let point = null;

    const poser = (nx, ny, ouvert) => {
      racine.classList.toggle("fx-couches-plat", ctx.mouvementReduit());
      racine.style.setProperty("--fx-cp-rx", `${(ouvert ? -ny * r.angle : r.angle * 0.5).toFixed(2)}deg`);
      racine.style.setProperty("--fx-cp-ry", `${(ouvert ? nx * r.angle : -r.angle * 0.9).toFixed(2)}deg`);
      racine.style.setProperty("--fx-cp-e", `${(ouvert ? r.ecart : r.ecart * 0.35).toFixed(1)}px`);
    };
    const repos = () => {
      cancelAnimationFrame(frame);
      clearTimeout(minuterie);
      frame = 0;
      poser(0, 0, false);
    };
    const appliquer = () => {
      frame = 0;
      if (!point || !zone) return;
      const t0 = performance.now();
      const b = zone.getBoundingClientRect();
      const borne = (v) => Math.max(-1, Math.min(1, v));
      poser(borne(((point.x - b.left) / b.width - 0.5) * 2), borne(((point.y - b.top) / b.height - 0.5) * 2), true);
      ctx.compter(performance.now() - t0);
    };
    const bouge = (e) => {
      clearTimeout(minuterie);
      point = { x: e.clientX, y: e.clientY };
      frame ||= requestAnimationFrame(appliquer);
    };
    zone?.addEventListener("pointermove", bouge, { passive: true });
    zone?.addEventListener("pointerleave", repos);

    const regler = () => {
      racine.style.setProperty("--fx-cp-p", `${r.perspective}px`);
      racine.style.setProperty("--fx-cp-d", `${r.duree}ms`);
      repos();
    };
    regler();

    return {
      regler(n) {
        r = { ...r, ...n };
        regler();
      },
      rejouer() {
        repos();
        if (ctx.mouvementReduit()) return;
        poser(0.7, -0.5, true);
        minuterie = setTimeout(repos, r.duree + 700);
      },
      detruire() {
        repos();
        zone?.removeEventListener("pointermove", bouge);
        zone?.removeEventListener("pointerleave", repos);
        racine.classList.remove("fx-couches", "fx-couches-plat");
        for (const k of ["p", "d", "rx", "ry", "e"]) racine.style.removeProperty(`--fx-cp-${k}`);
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
