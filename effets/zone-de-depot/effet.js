/**
 * zone-de-depot : la cible s'éveille à mesure qu'un fichier approche, puis l'accueille.
 * Rien n'est lu ni envoyé. Entrée ou Espace sur la zone montrent le dépôt.
 */

const CSS = `
.fx-depot{--fx-depot-p:0}
.fx-depot [data-fx-depot]{transform:scale(calc(1 + var(--fx-depot-p)*var(--fx-depot-g,.04)));background:color-mix(in srgb,var(--accent-fill) calc(var(--fx-depot-p)*var(--fx-depot-t,12%)),var(--surface));transition:transform .25s cubic-bezier(.2,.8,.2,1),background-color .25s ease}
.fx-depot [data-fx-depot]:focus-visible{outline:2px solid var(--accent-fill);outline-offset:4px}
.fx-depot [data-fx-bord]{opacity:var(--fx-depot-p);transition:opacity .25s ease}
.fx-depot [data-fx-fleche]{transform:translateY(calc(var(--fx-depot-p)*-5px));transition:transform .35s cubic-bezier(.2,.8,.2,1),opacity .25s ease}
.fx-depot [data-fx-recu]{opacity:0;transform:translateY(-10px);transform-origin:50% 50%;transition:opacity .25s ease,transform .4s cubic-bezier(.2,.8,.2,1)}
.fx-depot.fx-depot-recu [data-fx-fleche]{opacity:0}
.fx-depot.fx-depot-recu [data-fx-recu]{opacity:1;transform:none}
[data-fx-reduit] .fx-depot [data-fx-depot],[data-fx-reduit] .fx-depot [data-fx-fleche],[data-fx-reduit] .fx-depot [data-fx-recu]{transform:none!important;transition:none!important}
`;

export const effet = {
  id: "zone-de-depot",
  version: 1,
  nom: "Zone de dépôt",
  famille: "retour",
  resume: "La cible s'anime quand un fichier s'approche.",
  role: "Montrer où déposer et que le fichier sera accepté, avant de le lâcher.",
  usages: ["Import de fichiers", "Pièce jointe", "Photo de profil"],
  origine: "sHADEX",
  themes: ["sombre", "clair"],
  cibles: ["[data-fx-depot]"],
  icone: "<rect x=\"3\" y=\"3\" width=\"18\" height=\"18\" rx=\"4\" stroke-dasharray=\"3 3\"/><path d=\"M12 8v8M9 13l3 3 3-3\"/>",
  parametres: [
    {"cle": "portee", "nom": "Distance d'éveil", "type": "plage", "min": 0, "max": 240, "pas": 10, "defaut": 120, "unite": "px"},
    {"cle": "grossir", "nom": "Grossissement", "type": "plage", "min": 0, "max": 0.1, "pas": 0.01, "defaut": 0.04, "unite": "×"},
    {"cle": "teinte", "nom": "Teinte du fond", "type": "plage", "min": 0, "max": 30, "pas": 2, "defaut": 12, "unite": "%"},
  ],
  cout: {"repos": "Aucun calcul.", "actif": "Un calcul de distance à chaque survol de fichier.", "gpu": "Très faible."},
  mouvementReduit: "La teinte et le contour changent, sans grossissement ni mouvement.",
  swift: { piste: "SwiftUI : .dropDestination(for: URL.self, action:isTargeted:) pour le survol ; pour l'approche, un second dropDestination plus large autour de la cible et .onDrop avec DropDelegate.dropUpdated(info:) pour la distance. Prévoir .fileImporter pour le clavier.", fichier: "swiftui.swift" },
  textes: {
    en: {"nom": "Drop zone", "resume": "The target comes alive as a file gets close.", "role": "Show where to drop and that the file will be accepted, before letting go.", "usages": ["Importing files", "Attachment", "Profile picture"], "cout": {"repos": "No work.", "actif": "A distance computation on each file drag event.", "gpu": "Very low."}, "mouvementReduit": "Tint and outline change, with no growth or movement.", "parametres": {"portee": "Wake distance", "grossir": "Growth", "teinte": "Background tint"}},
    es: {"nom": "Zona para soltar", "resume": "El destino se anima cuando se acerca un archivo.", "role": "Mostrar dónde soltar y que el archivo se aceptará, antes de dejarlo.", "usages": ["Importar archivos", "Adjunto", "Foto de perfil"], "cout": {"repos": "Sin cálculo.", "actif": "Un cálculo de distancia en cada evento de arrastre.", "gpu": "Muy bajo."}, "mouvementReduit": "Cambian el tono y el contorno, sin crecer ni moverse.", "parametres": {"portee": "Distancia de activación", "grossir": "Crecimiento", "teinte": "Tono del fondo"}},
    it: {"nom": "Zona di rilascio", "resume": "Il bersaglio si anima quando un file si avvicina.", "role": "Mostrare dove rilasciare e che il file sarà accettato, prima di lasciarlo.", "usages": ["Importazione di file", "Allegato", "Foto del profilo"], "cout": {"repos": "Nessun calcolo.", "actif": "Un calcolo di distanza a ogni evento di trascinamento.", "gpu": "Molto basso."}, "mouvementReduit": "Cambiano tinta e contorno, senza ingrandimento né movimento.", "parametres": {"portee": "Distanza di attivazione", "grossir": "Ingrandimento", "teinte": "Tinta dello sfondo"}},
  },
  vue: {
    html: `<div class="vz-zone" data-fx-depot role="button" tabindex="0" aria-label="Déposer un fichier"><svg class="vz-cadre" aria-hidden="true"><rect class="vz-pointille" x="1" y="1" rx="17"/><rect data-fx-bord x="1" y="1" rx="17"/></svg>
<svg class="vz-signe" viewBox="0 0 48 48" aria-hidden="true"><path d="M10 31v6a3 3 0 0 0 3 3h22a3 3 0 0 0 3-3v-6"/><path data-fx-fleche d="M24 8v22M16 22l8 8 8-8"/><g data-fx-recu><path d="M17 8h10l6 6v18H17zM27 8v6h6"/><path d="M21 24l3 3 5-6"/></g></svg><i></i></div>`,
    css: `.vg-zone-de-depot .vz-zone{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;width:66%;max-width:360px;height:124px;border-radius:18px;cursor:pointer}
.vg-zone-de-depot .vz-cadre{position:absolute;inset:0;width:100%;height:100%;overflow:visible;pointer-events:none}
.vg-zone-de-depot .vz-cadre rect{width:calc(100% - 2px);height:calc(100% - 2px);fill:none;stroke-width:1.5}
.vg-zone-de-depot .vz-pointille{stroke:var(--control-strong);stroke-dasharray:6 6}.vg-zone-de-depot [data-fx-bord]{stroke:var(--accent-fill)}
.vg-zone-de-depot .vz-signe{width:52px;height:52px;fill:none;stroke:var(--text-strong);stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.vg-zone-de-depot i{width:44%;height:7px;border-radius:4px;background:var(--text-muted);opacity:.5}
.vg-zone-de-depot.grande .vz-zone{height:240px;gap:22px}.vg-zone-de-depot.grande .vz-signe{width:96px;height:96px}.vg-zone-de-depot.grande i{height:11px;border-radius:6px}`,
    repos: (racine) => { if (!racine.classList.contains("grande")) racine.style.setProperty("--fx-depot-p", "0.75"); },
    force: { grossir: 0.06, teinte: 18 },
  },

  monter(racine, reglages) {
    const liberer = injecter("fx-depot-css", CSS);
    racine.classList.add("fx-depot");
    let r = { ...reglages };
    let minuteurs = [];
    const zone = racine.querySelector("[data-fx-depot]");
    const ecoute = new AbortController();
    const opt = { signal: ecoute.signal };
    const proximite = (p) => racine.style.setProperty("--fx-depot-p", p.toFixed(2));
    const stop = () => { minuteurs.forEach(clearTimeout); minuteurs = []; };
    const plusTard = (t, f) => minuteurs.push(setTimeout(f, t));
    const repos = () => { stop(); proximite(0); racine.classList.remove("fx-depot-recu"); };
    const distance = (e) => {
      const b = zone.getBoundingClientRect();
      return Math.hypot(Math.max(b.left - e.clientX, 0, e.clientX - b.right), Math.max(b.top - e.clientY, 0, e.clientY - b.bottom));
    };
    const recevoir = () => {
      stop();
      proximite(0);
      racine.classList.add("fx-depot-recu");
      plusTard(1600, () => racine.classList.remove("fx-depot-recu"));
    };
    const fichier = (e) => e.dataTransfer?.types.includes("Files");
    racine.addEventListener("dragover", (e) => {
      if (!fichier(e)) return;
      e.preventDefault();
      stop();
      racine.classList.remove("fx-depot-recu");
      const d = distance(e);
      e.dataTransfer.dropEffect = d === 0 ? "copy" : "none";
      // à distance, la cible s'éveille à demi ; au-dessus, pleinement
      proximite(d === 0 ? 1 : 0.6 * Math.max(0, 1 - d / Math.max(1, r.portee)));
      // filet si le glissement s'interrompt sans « dragleave »
      plusTard(400, () => proximite(0));
    }, opt);
    racine.addEventListener("dragleave", (e) => { if (!racine.contains(e.relatedTarget)) repos(); }, opt);
    racine.addEventListener("drop", (e) => {
      if (!fichier(e)) return;
      e.preventDefault();
      if (distance(e) === 0) recevoir();
      else repos();
    }, opt);
    const rejouer = () => {
      repos();
      plusTard(100, () => proximite(0.35));
      plusTard(450, () => proximite(1));
      plusTard(1000, recevoir);
    };
    zone.addEventListener("click", rejouer, opt);
    zone.addEventListener("keydown", (e) => {
      if (e.key !== "Enter" && e.key !== " ") return;
      e.preventDefault();
      if (!e.repeat) rejouer();
    }, opt);
    const appliquer = () => {
      racine.style.setProperty("--fx-depot-g", String(r.grossir));
      racine.style.setProperty("--fx-depot-t", `${r.teinte}%`);
    };
    appliquer();
    return {
      regler(n) { r = { ...r, ...n }; appliquer(); },
      rejouer,
      detruire() {
        ecoute.abort();
        stop();
        racine.classList.remove("fx-depot", "fx-depot-recu");
        for (const k of ["p", "g", "t"]) racine.style.removeProperty(`--fx-depot-${k}`);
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
