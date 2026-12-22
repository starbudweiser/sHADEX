/**
 * coche-dessinee : le cercle puis le trait de la coche se dessinent, une seule fois.
 */

const CSS = `
.fx-coche [data-fx-coche] .fx-coche-rond,.fx-coche [data-fx-coche] .fx-coche-trait{
 fill:none;stroke:var(--success,#3fa86b);stroke-width:var(--fx-coche-ep,4.5px);stroke-linecap:round;stroke-linejoin:round}
.fx-coche [data-fx-coche] .fx-coche-rond{opacity:.45}
.fx-coche.fx-coche-nu [data-fx-coche] .fx-coche-rond{display:none}
.fx-coche [data-fx-coche] .fx-coche-halo{fill:var(--success,#3fa86b);opacity:0;transform-origin:50% 50%}
.fx-coche.fx-coche-halo-on [data-fx-coche] .fx-coche-halo{opacity:.12}
.fx-coche.fx-coche-joue [data-fx-coche] .fx-coche-rond{animation:fx-coche-rond var(--fx-coche-d,.42s) cubic-bezier(.45,.05,.25,1) backwards}
.fx-coche.fx-coche-joue [data-fx-coche] .fx-coche-trait{animation:fx-coche-trait var(--fx-coche-d,.42s) cubic-bezier(.5,0,.2,1) calc(var(--fx-coche-d,.42s)*.55) backwards}
.fx-coche.fx-coche-joue [data-fx-coche] .fx-coche-halo{animation:fx-coche-halo .5s cubic-bezier(.2,.9,.25,1) calc(var(--fx-coche-d,.42s)*1.25) backwards}
@keyframes fx-coche-rond{from{stroke-dasharray:1 2;stroke-dashoffset:1;opacity:0}12%{opacity:.45}to{stroke-dasharray:1 2;stroke-dashoffset:0}}
@keyframes fx-coche-trait{from{stroke-dasharray:1 2;stroke-dashoffset:1;opacity:0}8%{opacity:1}to{stroke-dasharray:1 2;stroke-dashoffset:0}}
@keyframes fx-coche-halo{from{opacity:0;transform:scale(.7)}}
[data-fx-reduit] .fx-coche [data-fx-coche] *,[data-fx-reduit].fx-coche [data-fx-coche] *{animation:none!important}
`;

export const effet = {
  id: "coche-dessinee",
  version: 1,
  nom: "Coche dessinée",
  famille: "retour",
  resume: "À la validation, le trait de la coche se dessine.",
  role: "Confirmer qu'une action a abouti sans fenêtre ni message : le geste de cocher se voit, puis tout reste immobile.",
  usages: ["Enregistrement réussi", "Étape d'un assistant terminée", "Tâche cochée"],
  origine: "sHADEX",
  themes: ["sombre", "clair"],
  cibles: ["[data-fx-coche]"],
  parametres: [
    {"cle": "duree", "nom": "Durée du tracé", "type": "plage", "min": 0.15, "max": 0.7, "pas": 0.01, "defaut": 0.42, "unite": "s"},
    {"cle": "epaisseur", "nom": "Épaisseur du trait", "type": "plage", "min": 2, "max": 9, "pas": 0.5, "defaut": 4.5, "unite": "px"},
    {"cle": "cercle", "nom": "Cercle autour", "type": "interrupteur", "defaut": true},
    {"cle": "halo", "nom": "Halo à la fin", "type": "interrupteur", "defaut": true},
  ],
  cout: {"repos": "Aucun calcul.", "actif": "Deux à trois transitions CSS, moins d'une seconde.", "gpu": "Négligeable : un petit SVG repeint pendant le tracé."},
  mouvementReduit: "La coche apparaît déjà tracée, sans mouvement.",
  swift: {"piste": "SwiftUI : une Shape pour la coche et un Circle, chacun avec .trim(from: 0, to: avance).stroke(style: StrokeStyle(lineWidth: 4.5, lineCap: .round, lineJoin: .round)), animés par withAnimation(.easeOut(duration: 0.42)). Sur macOS 14, .symbolEffect(.appear) sur « checkmark.circle » donne une version plus sobre.", "fichier": "swiftui.swift"},
  textes: {
    en: {"nom": "Drawn checkmark", "resume": "On success, the checkmark stroke draws itself.", "role": "Confirm that an action worked without a dialog or a message: you see the tick being made, then everything stays still.", "usages": ["Successful save", "Completed wizard step", "Ticked task"], "cout": {"repos": "No work.", "actif": "Two or three CSS transitions, under a second.", "gpu": "Negligible: a small SVG repainted while drawing."}, "mouvementReduit": "The checkmark appears already drawn, with no motion.", "parametres": {"duree": "Drawing time", "epaisseur": "Stroke width", "cercle": "Surrounding circle", "halo": "Closing halo"}},
    es: {"nom": "Marca dibujada", "resume": "Al validar, el trazo de la marca se dibuja.", "role": "Confirmar que una acción ha salido bien sin ventana ni mensaje: se ve el gesto de marcar y luego todo queda quieto.", "usages": ["Guardado correcto", "Paso de un asistente terminado", "Tarea marcada"], "cout": {"repos": "Sin cálculo.", "actif": "Dos o tres transiciones CSS, menos de un segundo.", "gpu": "Insignificante: un SVG pequeño que se repinta durante el trazo."}, "mouvementReduit": "La marca aparece ya trazada, sin movimiento.", "parametres": {"duree": "Duración del trazo", "epaisseur": "Grosor del trazo", "cercle": "Círculo alrededor", "halo": "Halo final"}},
    it: {"nom": "Spunta disegnata", "resume": "Alla conferma, il tratto della spunta si disegna.", "role": "Confermare che un'azione è riuscita senza finestre né messaggi: si vede il gesto della spunta, poi tutto resta fermo.", "usages": ["Salvataggio riuscito", "Passaggio di una procedura completato", "Attività spuntata"], "cout": {"repos": "Nessun calcolo.", "actif": "Due o tre transizioni CSS, meno di un secondo.", "gpu": "Trascurabile: un piccolo SVG ridisegnato durante il tratto."}, "mouvementReduit": "La spunta appare già tracciata, senza movimento.", "parametres": {"duree": "Durata del tratto", "epaisseur": "Spessore del tratto", "cercle": "Cerchio intorno", "halo": "Alone finale"}},
  },
  vue: {
    html: `<div class="vg-coche-boite" data-fx-coche></div>`,
    css: `.vg-coche-dessinee .vg-coche-boite{width:92px;height:92px}.vg-coche-dessinee.grande .vg-coche-boite{width:180px;height:180px}`,
    force: { epaisseur: 5 },
  },

  monter(racine, reglages, ctx) {
    const liberer = injecter("fx-coche-dessinee-css", CSS);
    racine.classList.add("fx-coche");
    let r = { ...reglages };
    const boites = Array.from(racine.querySelectorAll("[data-fx-coche]"));
    for (const b of boites) {
      b.innerHTML = `<svg viewBox="0 0 100 100" width="100%" height="100%" aria-hidden="true" style="display:block;overflow:visible">
<circle class="fx-coche-halo" cx="50" cy="50" r="44"/>
<circle class="fx-coche-rond" cx="50" cy="50" r="44" pathLength="1" transform="rotate(-90 50 50)"/>
<path class="fx-coche-trait" d="M29 52 L44 66 L72 36" pathLength="1"/></svg>`;
    }
    const appliquer = () => {
      racine.style.setProperty("--fx-coche-d", `${r.duree}s`);
      const l = boites[0]?.getBoundingClientRect().width || 100;
      racine.style.setProperty("--fx-coche-ep", `${((r.epaisseur * 100) / l).toFixed(2)}px`);
      racine.classList.toggle("fx-coche-nu", !r.cercle);
      racine.classList.toggle("fx-coche-halo-on", !!r.halo);
    };
    const jouer = () => {
      racine.classList.remove("fx-coche-joue");
      if (ctx.mouvementReduit()) return;
      void racine.offsetWidth;
      racine.classList.add("fx-coche-joue");
    };
    appliquer();
    return {
      regler(n) {
        r = { ...r, ...n };
        appliquer();
      },
      rejouer: jouer,
      detruire() {
        racine.classList.remove("fx-coche", "fx-coche-joue", "fx-coche-nu", "fx-coche-halo-on");
        racine.style.removeProperty("--fx-coche-d");
        racine.style.removeProperty("--fx-coche-ep");
        boites.forEach((b) => b.replaceChildren());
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
