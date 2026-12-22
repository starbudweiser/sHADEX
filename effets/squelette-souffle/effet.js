/**
 * squelette-souffle : le squelette de chargement respire doucement, puis laisse place au contenu.
 */

const CSS = `
.fx-souffle [data-fx-squelette]{position:relative}
.fx-souffle [data-fx-os]{transition:opacity .4s ease}
.fx-souffle [data-fx-contenu]{opacity:0;transform:translateY(4px);transition:opacity .45s ease,transform .5s cubic-bezier(.2,.9,.25,1)}
.fx-souffle [data-fx-etat="attente"] [data-fx-os]{animation:fx-souffle var(--fx-souffle-p,1.9s) ease-in-out infinite;
 animation-delay:calc(var(--fx-souffle-i,0)*var(--fx-souffle-d,110ms))}
.fx-souffle [data-fx-etat="pret"] [data-fx-os]{opacity:0}
.fx-souffle [data-fx-etat="pret"] [data-fx-contenu]{opacity:1;transform:none}
@keyframes fx-souffle{50%{opacity:var(--fx-souffle-c,.45)}}
[data-fx-reduit] .fx-souffle [data-fx-os],[data-fx-reduit].fx-souffle [data-fx-os],
[data-fx-reduit] .fx-souffle [data-fx-contenu],[data-fx-reduit].fx-souffle [data-fx-contenu]{animation:none!important;transition:none!important;transform:none}
`;

export const effet = {
  id: "squelette-souffle",
  version: 1,
  nom: "Squelette qui respire",
  famille: "transition",
  resume: "Le squelette respire pendant le chargement, puis le contenu prend sa place.",
  role: "Faire patienter sans roue qui tourne : la forme du contenu est déjà là et respire lentement. Tout s'arrête à l'arrivée des données.",
  usages: ["Chargement d'une fiche", "Liste en attente du réseau", "Ouverture d'un tableau de bord"],
  origine: "sHADEX",
  themes: ["sombre", "clair"],
  cibles: ["[data-fx-squelette] (data-fx-etat : attente ou pret)", "[data-fx-os]", "[data-fx-contenu]"],
  parametres: [
    {"cle": "periode", "nom": "Durée d'une respiration", "type": "plage", "min": 1, "max": 3.5, "pas": 0.1, "defaut": 1.9, "unite": "s"},
    {"cle": "creux", "nom": "Opacité au creux", "type": "plage", "min": 0.2, "max": 0.8, "pas": 0.05, "defaut": 0.45},
    {"cle": "decalage", "nom": "Décalage entre les lignes", "type": "plage", "min": 0, "max": 250, "pas": 10, "defaut": 110, "unite": "ms"},
    {"cle": "demo", "nom": "Durée de la démonstration", "type": "plage", "min": 1.5, "max": 8, "pas": 0.5, "defaut": 3.2, "unite": "s"},
  ],
  cout: {"repos": "Aucun calcul.", "actif": "Pendant l'attente seulement : une animation d'opacité par ligne.", "gpu": "Opacité composée, très faible."},
  mouvementReduit: "Le squelette reste fixe et le contenu le remplace d'un coup.",
  swift: {"piste": "SwiftUI : .redacted(reason: .placeholder) sur la vraie vue, puis .phaseAnimator([1.0, 0.45]) { vue, o in vue.opacity(o) } animation: { _ in .easeInOut(duration: 0.95) }, retiré dès que les données arrivent.", "fichier": "swiftui.swift"},
  textes: {
    en: {"nom": "Breathing skeleton", "resume": "The skeleton breathes while loading, then the content takes its place.", "role": "Make the wait bearable without a spinner: the shape of the content is already there, breathing slowly. It all stops when the data arrives.", "usages": ["Loading a record", "List waiting on the network", "Opening a dashboard"], "cout": {"repos": "No work.", "actif": "Only while waiting: one opacity animation per line.", "gpu": "Composited opacity, very low."}, "mouvementReduit": "The skeleton stays still and the content replaces it at once.", "parametres": {"periode": "Breath duration", "creux": "Lowest opacity", "decalage": "Delay between lines", "demo": "Demo duration"}},
    es: {"nom": "Esqueleto que respira", "resume": "El esqueleto respira durante la carga y luego el contenido ocupa su lugar.", "role": "Hacer llevadera la espera sin ruedas giratorias: la forma del contenido ya está y respira despacio. Todo se detiene al llegar los datos.", "usages": ["Carga de una ficha", "Lista pendiente de la red", "Apertura de un panel"], "cout": {"repos": "Sin cálculo.", "actif": "Solo durante la espera: una animación de opacidad por línea.", "gpu": "Opacidad compuesta, muy bajo."}, "mouvementReduit": "El esqueleto queda fijo y el contenido lo sustituye de golpe.", "parametres": {"periode": "Duración de una respiración", "creux": "Opacidad mínima", "decalage": "Desfase entre líneas", "demo": "Duración de la demostración"}},
    it: {"nom": "Scheletro che respira", "resume": "Lo scheletro respira durante il caricamento, poi il contenuto ne prende il posto.", "role": "Far aspettare senza rotelline: la forma del contenuto c'è già e respira lentamente. Tutto si ferma all'arrivo dei dati.", "usages": ["Caricamento di una scheda", "Elenco in attesa della rete", "Apertura di un cruscotto"], "cout": {"repos": "Nessun calcolo.", "actif": "Solo durante l'attesa: un'animazione di opacità per riga.", "gpu": "Opacità composta, molto bassa."}, "mouvementReduit": "Lo scheletro resta fermo e il contenuto lo sostituisce subito.", "parametres": {"periode": "Durata di un respiro", "creux": "Opacità minima", "decalage": "Sfasamento tra le righe", "demo": "Durata della dimostrazione"}},
  },
  vue: {
    html: `<div class="vg-souffle-carte" data-fx-squelette>${[0, 1].map((c) => `<div class="vg-souffle-plan" ${c ? "data-fx-contenu" : ""}>${["rond", "a", "b", "c", "d"].map((n) => `<i class="vg-souffle-${n}" ${c ? "" : "data-fx-os"}></i>`).join("")}</div>`).join("")}</div>`,
    css: `.vg-squelette-souffle .vg-souffle-carte{position:relative;width:200px;height:112px;border-radius:14px;background:var(--surface);box-shadow:0 0 0 1px var(--border);zoom:1}
.vg-squelette-souffle .vg-souffle-plan{position:absolute;inset:0}
.vg-squelette-souffle .vg-souffle-plan i{position:absolute;display:block;height:8px;border-radius:4px;background:var(--control-strong)}
.vg-squelette-souffle .vg-souffle-plan .vg-souffle-rond{left:16px;top:16px;width:34px;height:34px;border-radius:50%}
.vg-squelette-souffle .vg-souffle-a{left:62px;top:22px;width:96px}.vg-squelette-souffle .vg-souffle-b{left:62px;top:38px;width:60px}
.vg-squelette-souffle .vg-souffle-c{left:16px;top:68px;width:168px}.vg-squelette-souffle .vg-souffle-d{left:16px;top:86px;width:120px}
.vg-squelette-souffle [data-fx-contenu] i{background:var(--text-muted)}
.vg-squelette-souffle [data-fx-contenu] .vg-souffle-rond{background:var(--accent-fill)}
.vg-squelette-souffle [data-fx-contenu] .vg-souffle-a{background:var(--text-strong)}
.vg-squelette-souffle.grande .vg-souffle-carte{zoom:1.9}`,
    force: { creux: 0.3, periode: 1.5 },
  },

  monter(racine, reglages) {
    const liberer = injecter("fx-squelette-souffle-css", CSS);
    racine.classList.add("fx-souffle");
    let r = { ...reglages };
    const blocs = Array.from(racine.querySelectorAll("[data-fx-squelette]"));
    const os = Array.from(racine.querySelectorAll("[data-fx-os]"));
    os.forEach((o, i) => o.style.setProperty("--fx-souffle-i", String(i)));
    let timer = 0;
    const appliquer = () => {
      racine.style.setProperty("--fx-souffle-p", `${r.periode}s`);
      racine.style.setProperty("--fx-souffle-c", String(r.creux));
      racine.style.setProperty("--fx-souffle-d", `${r.decalage}ms`);
    };
    const jouer = () => {
      clearTimeout(timer);
      blocs.forEach((b) => (b.dataset.fxEtat = "attente"));
      timer = setTimeout(() => blocs.forEach((b) => (b.dataset.fxEtat = "pret")), r.demo * 1000);
    };
    appliquer();
    return {
      regler(n) {
        r = { ...r, ...n };
        appliquer();
      },
      rejouer: jouer,
      detruire() {
        clearTimeout(timer);
        blocs.forEach((b) => b.removeAttribute("data-fx-etat"));
        os.forEach((o) => o.style.removeProperty("--fx-souffle-i"));
        racine.classList.remove("fx-souffle");
        for (const k of ["p", "c", "d"]) racine.style.removeProperty(`--fx-souffle-${k}`);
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
