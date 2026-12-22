/**
 * progression-liquide : une barre dont la surface ondule pendant l'attente, puis se fige à plat.
 */

const CSS = `
.fx-liquide [data-fx-barre]{position:relative;overflow:hidden;isolation:isolate}
.fx-liquide .fx-liquide-plein{position:absolute;inset:0;overflow:hidden;transform:translateX(calc((var(--fx-liquide-v,0) - 1)*100%));
 transition:transform .5s cubic-bezier(.25,.8,.3,1)}
.fx-liquide .fx-liquide-corps{position:absolute;inset:0;border-radius:0 6px 6px 0;background:var(--accent-fill,#6b5ce0);
 transform:translateY(0);transition:transform .6s cubic-bezier(.3,.7,.2,1)}
.fx-liquide .fx-liquide-onde{position:absolute;left:0;bottom:100%;height:calc(var(--fx-liquide-a,3px)*2);
 width:calc(100% + var(--fx-liquide-l,70px));transform-origin:50% 100%;transform:scaleY(0);transition:transform .6s cubic-bezier(.3,.7,.2,1)}
.fx-liquide .fx-liquide-onde i{display:block;width:100%;height:calc(100% + 1px);background:var(--accent-fill,#6b5ce0);
 -webkit-mask:var(--fx-liquide-m) 0 0/var(--fx-liquide-l,70px) 100% repeat-x;mask:var(--fx-liquide-m) 0 0/var(--fx-liquide-l,70px) 100% repeat-x}
.fx-liquide [data-fx-barre][data-fx-attente] .fx-liquide-corps{transform:translateY(calc(var(--fx-liquide-a,3px)*2));border-radius:0 0 6px 0}
.fx-liquide [data-fx-barre][data-fx-attente] .fx-liquide-onde{transform:translateY(calc(var(--fx-liquide-a,3px)*2)) scaleY(1)}
.fx-liquide [data-fx-barre][data-fx-attente] .fx-liquide-onde i{animation:fx-liquide-flux var(--fx-liquide-p,1.9s) linear infinite}
@keyframes fx-liquide-flux{from{transform:translateX(calc(var(--fx-liquide-l,70px)*-1))}to{transform:translateX(0)}}
[data-fx-reduit] .fx-liquide .fx-liquide-onde,[data-fx-reduit].fx-liquide .fx-liquide-onde{display:none}
[data-fx-reduit] .fx-liquide .fx-liquide-corps,[data-fx-reduit].fx-liquide .fx-liquide-corps{transform:none!important;transition:none}
[data-fx-reduit] .fx-liquide .fx-liquide-plein,[data-fx-reduit].fx-liquide .fx-liquide-plein{transition:none}
`;

export const effet = {
  id: "progression-liquide",
  version: 1,
  nom: "Progression liquide",
  famille: "matière",
  resume: "La surface de la barre ondule doucement tant qu'on attend.",
  role: "Dire qu'un travail est en cours même quand le pourcentage n'avance pas. L'onde s'aplatit et s'arrête dès que c'est fini.",
  usages: ["Export ou téléversement", "Installation de mods", "Calcul long"],
  origine: "sHADEX",
  themes: ["sombre", "clair"],
  cibles: ["[data-fx-barre] (data-fx-valeur de 0 à 1, data-fx-attente pendant le travail)"],
  parametres: [
    {"cle": "amplitude", "nom": "Hauteur de l'onde", "type": "plage", "min": 1, "max": 8, "pas": 0.5, "defaut": 3, "unite": "px"},
    {"cle": "longueur", "nom": "Longueur de l'onde", "type": "plage", "min": 30, "max": 160, "pas": 5, "defaut": 70, "unite": "px"},
    {"cle": "periode", "nom": "Période", "type": "plage", "min": 0.8, "max": 4, "pas": 0.1, "defaut": 1.9, "unite": "s"},
    {"cle": "demo", "nom": "Durée de la démonstration", "type": "plage", "min": 1.5, "max": 8, "pas": 0.5, "defaut": 3.5, "unite": "s"},
  ],
  cout: {"repos": "Aucun calcul.", "actif": "Pendant l'attente seulement : une translation CSS sur la vague.", "gpu": "Un calque composé tant que l'attente dure. Très faible."},
  mouvementReduit: "La barre avance sans onde : surface plate.",
  swift: {"piste": "SwiftUI : une Shape « vague » (sinus) avec animatableData pour la phase, pilotée par TimelineView(.animation, paused: !enAttente), masquée par une Capsule. L'amplitude revient à 0 par withAnimation à la fin. Un colorEffect Metal est inutile ici.", "fichier": "swiftui.swift"},
  textes: {
    en: {"nom": "Liquid progress", "resume": "The bar's surface ripples gently while you wait.", "role": "Show that work is under way even when the percentage does not move. The wave flattens and stops as soon as it is done.", "usages": ["Export or upload", "Mod installation", "Long computation"], "cout": {"repos": "No work.", "actif": "Only while waiting: one CSS translation on the wave.", "gpu": "One composited layer for as long as the wait lasts. Very low."}, "mouvementReduit": "The bar advances with a flat surface, no wave.", "parametres": {"amplitude": "Wave height", "longueur": "Wave length", "periode": "Period", "demo": "Demo duration"}},
    es: {"nom": "Progreso líquido", "resume": "La superficie de la barra ondula suavemente mientras se espera.", "role": "Indicar que hay un trabajo en curso aunque el porcentaje no avance. La onda se aplana y se detiene al terminar.", "usages": ["Exportación o subida", "Instalación de mods", "Cálculo largo"], "cout": {"repos": "Sin cálculo.", "actif": "Solo durante la espera: una traslación CSS de la onda.", "gpu": "Una capa compuesta mientras dura la espera. Muy bajo."}, "mouvementReduit": "La barra avanza con la superficie plana, sin onda.", "parametres": {"amplitude": "Altura de la onda", "longueur": "Longitud de la onda", "periode": "Periodo", "demo": "Duración de la demostración"}},
    it: {"nom": "Avanzamento liquido", "resume": "La superficie della barra ondeggia piano durante l'attesa.", "role": "Far capire che il lavoro è in corso anche quando la percentuale non avanza. L'onda si appiattisce e si ferma appena finito.", "usages": ["Esportazione o caricamento", "Installazione di mod", "Calcolo lungo"], "cout": {"repos": "Nessun calcolo.", "actif": "Solo durante l'attesa: una traslazione CSS dell'onda.", "gpu": "Un livello composto finché dura l'attesa. Molto basso."}, "mouvementReduit": "La barra avanza con la superficie piatta, senza onda.", "parametres": {"amplitude": "Altezza dell'onda", "longueur": "Lunghezza dell'onda", "periode": "Periodo", "demo": "Durata della dimostrazione"}},
  },
  vue: {
    html: `<div class="vg-liquide-barre" data-fx-barre data-fx-valeur="0.55" role="progressbar" aria-valuemin="0" aria-valuemax="100"></div>`,
    css: `.vg-progression-liquide .vg-liquide-barre{width:76%;height:30px;border-radius:10px;background:var(--control)}
.vg-progression-liquide.grande .vg-liquide-barre{width:min(76%,440px);height:56px;border-radius:16px}`,
    force: { amplitude: 4, longueur: 60 },
  },

  monter(racine, reglages, ctx) {
    const liberer = injecter("fx-progression-liquide-css", CSS);
    racine.classList.add("fx-liquide");
    let r = { ...reglages };
    const barres = Array.from(racine.querySelectorAll("[data-fx-barre]"));
    const timers = new Set();
    const lire = (b) => {
      const v = Math.min(1, Math.max(0, Number(b.dataset.fxValeur) || 0));
      b.style.setProperty("--fx-liquide-v", String(v));
      b.setAttribute("aria-valuenow", String(Math.round(v * 100)));
    };
    for (const b of barres) {
      b.insertAdjacentHTML("beforeend", `<span class="fx-liquide-plein" aria-hidden="true"><span class="fx-liquide-onde"><i></i></span><span class="fx-liquide-corps"></span></span>`);
      lire(b);
    }
    // l'appli pilote la barre par ses seuls attributs
    const veille = new MutationObserver((l) => l.forEach((m) => lire(m.target)));
    barres.forEach((b) => veille.observe(b, { attributes: true, attributeFilter: ["data-fx-valeur"] }));
    const onde = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 10' preserveAspectRatio='none'%3E%3Cpath d='M0 5C18 0 32 0 50 5S82 10 100 5V10H0Z'/%3E%3C/svg%3E")`;
    const appliquer = () => {
      racine.style.setProperty("--fx-liquide-m", onde);
      racine.style.setProperty("--fx-liquide-a", `${r.amplitude}px`);
      racine.style.setProperty("--fx-liquide-l", `${r.longueur}px`);
      racine.style.setProperty("--fx-liquide-p", `${r.periode}s`);
    };
    const arreter = () => {
      timers.forEach(clearTimeout);
      timers.clear();
    };
    const plus = (f, ms) => timers.add(setTimeout(f, ms));
    const jouer = () => {
      arreter();
      const paliers = [[0, 0.08], [0.18, 0.34], [0.42, 0.55], [0.68, 0.81], [0.88, 1]];
      for (const b of barres) {
        b.setAttribute("data-fx-attente", "");
        for (const [t, v] of paliers) plus(() => (b.dataset.fxValeur = String(v)), t * r.demo * 1000);
        plus(() => b.removeAttribute("data-fx-attente"), r.demo * 1000 + (ctx.mouvementReduit() ? 0 : 450));
      }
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
        veille.disconnect();
        barres.forEach((b) => {
          b.querySelector(".fx-liquide-plein")?.remove();
          b.removeAttribute("data-fx-attente");
          b.style.removeProperty("--fx-liquide-v");
        });
        racine.classList.remove("fx-liquide");
        for (const k of ["m", "a", "l", "p"]) racine.style.removeProperty(`--fx-liquide-${k}`);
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
