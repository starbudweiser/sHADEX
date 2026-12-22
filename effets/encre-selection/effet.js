/**
 * encre-selection : au choix d'une ligne, une onde mate part du point cliqué et la remplit.
 * L'ancienne sélection s'efface en fondu. Uniquement transform et opacity.
 * Contrat : dev/docs/CONTRAT_EFFET.md.
 */

const CSS = `
.fx-encre [data-fx-ligne]{position:relative;overflow:hidden;cursor:pointer;isolation:isolate}
.fx-encre .fx-encre-onde{position:absolute;border-radius:50%;pointer-events:none;z-index:-1;
 background:var(--accent-fill);opacity:var(--fx-encre-force,.55)}
`;

export const effet = {
  id: "encre-selection",
  version: 1,
  nom: "Encre de sélection",
  famille: "retour",
  resume: "Une onde mate part du clic et remplit la ligne choisie.",
  role: "Confirmer un choix là où le geste a eu lieu, avec un aplat calme qui reste comme état de sélection.",
  usages: ["Liste de réglages", "Choix dans un menu", "Liste de fichiers ou de projets"],
  origine: "sHADEX",
  themes: ["sombre", "clair"],
  cibles: ["[data-fx-ligne]", "[aria-selected=\"true\"] pour la sélection de départ"],
  parametres: [
    { cle: "duree", nom: "Durée de l'onde", type: "plage", min: 200, max: 700, pas: 10, defaut: 440, unite: "ms" },
    { cle: "force", nom: "Intensité de l'encre", type: "plage", min: 0.15, max: 1, pas: 0.05, defaut: 0.55 },
    { cle: "sortie", nom: "Effacement de l'ancienne", type: "plage", min: 150, max: 600, pas: 10, defaut: 220, unite: "ms" },
  ],
  cout: {
    repos: "Aucun calcul.",
    actif: "Une mesure au clic, puis une animation transform et une d'opacité.",
    gpu: "Composition d'un disque pendant l'onde. Très faible.",
  },
  mouvementReduit: "La ligne choisie est remplie d'un coup.",
  swift: {
    piste: "SwiftUI : un Circle() en .background de la ligne, placé au point donné par .onTapGesture { point in }, .scaleEffect de 0 à 1 avec .animation(.easeOut(duration: 0.44)), le tout en .clipShape(RoundedRectangle(cornerRadius: 8)).",
    fichier: "swiftui.swift",
  },
  textes: {
    en: {
      nom: "Selection ink",
      resume: "A matte wave starts at the click and fills the chosen row.",
      role: "Confirm a choice where the gesture happened, with a calm flat fill that stays as the selected state.",
      usages: ["Settings list", "Menu choice", "List of files or projects"],
      cout: { repos: "No computation.", actif: "One measurement on click, then one transform animation and one opacity animation.", gpu: "One disc composited during the wave. Very low." },
      mouvementReduit: "The chosen row fills at once.",
      parametres: { duree: "Wave duration", force: "Ink strength", sortie: "Fade of the previous one" },
    },
    es: {
      nom: "Tinta de selección",
      resume: "Una onda mate parte del clic y llena la fila elegida.",
      role: "Confirmar una elección en el lugar del gesto, con un relleno plano y sereno que queda como estado seleccionado.",
      usages: ["Lista de ajustes", "Elección en un menú", "Lista de archivos o proyectos"],
      cout: { repos: "Ningún cálculo.", actif: "Una medida al hacer clic, luego una animación de transform y otra de opacidad.", gpu: "Composición de un disco durante la onda. Muy baja." },
      mouvementReduit: "La fila elegida se llena de golpe.",
      parametres: { duree: "Duración de la onda", force: "Intensidad de la tinta", sortie: "Desvanecido de la anterior" },
    },
    it: {
      nom: "Inchiostro di selezione",
      resume: "Un'onda opaca parte dal clic e riempie la riga scelta.",
      role: "Confermare una scelta nel punto del gesto, con una campitura calma che resta come stato di selezione.",
      usages: ["Elenco di impostazioni", "Scelta in un menu", "Elenco di file o progetti"],
      cout: { repos: "Nessun calcolo.", actif: "Una misura al clic, poi un'animazione di transform e una di opacità.", gpu: "Composizione di un disco durante l'onda. Molto bassa." },
      mouvementReduit: "La riga scelta si riempie di colpo.",
      parametres: { duree: "Durata dell'onda", force: "Intensità dell'inchiostro", sortie: "Dissolvenza della precedente" },
    },
  },
  vue: {
    html: `<div class="es-liste">${[62, 78, 50].map((l, i) => `<button type="button" class="es-ligne" data-fx-ligne aria-selected="${i === 0}"><i class="es-point"></i><i class="es-barre" style="width:${l}%"></i></button>`).join("")}</div>`,
    css: `
.vg-encre-selection .es-liste{width:70%;display:flex;flex-direction:column;gap:6px}
.vg-encre-selection .es-ligne{display:flex;align-items:center;gap:10px;height:40px;padding:0 12px;border:0;border-radius:9px;background:var(--surface-raised)}
.vg-encre-selection .es-point{flex:none;width:12px;height:12px;border-radius:50%;background:var(--text-muted)}
.vg-encre-selection .es-barre{display:block;height:7px;border-radius:4px;background:var(--text);opacity:.7}
.vg-encre-selection.grande .es-liste{width:min(70%,420px);gap:10px}
.vg-encre-selection.grande .es-ligne{height:68px;gap:18px;padding:0 22px;border-radius:12px}
.vg-encre-selection.grande .es-point{width:20px;height:20px}
.vg-encre-selection.grande .es-barre{height:11px;border-radius:6px}`,
    force: { duree: 650, force: 0.8 },
  },

  monter(racine, reglages, ctx) {
    const liberer = injecter("fx-encre-selection-css", CSS);
    racine.classList.add("fx-encre");
    let r = { ...reglages };
    const lignes = () => Array.from(racine.querySelectorAll("[data-fx-ligne]"));
    let choisie = null;

    const effacer = (ligne) => {
      ligne.setAttribute("aria-selected", "false");
      for (const onde of ligne.querySelectorAll(".fx-encre-onde")) {
        if (ctx.mouvementReduit()) {
          onde.remove();
          continue;
        }
        const a = onde.animate([{ opacity: getComputedStyle(onde).opacity }, { opacity: 0 }], { duration: r.sortie, easing: "ease-out", fill: "forwards" });
        a.onfinish = () => onde.remove();
      }
    };
    /* x, y : point de départ dans la ligne ; le disque couvre le coin le plus éloigné */
    const remplir = (ligne, x, y, anime) => {
      ligne.querySelectorAll(".fx-encre-onde").forEach((o) => o.remove());
      ligne.setAttribute("aria-selected", "true");
      const w = ligne.offsetWidth;
      const h = ligne.offsetHeight;
      const R = anime ? Math.hypot(Math.max(x, w - x), Math.max(y, h - y)) : Math.hypot(w, h);
      const onde = document.createElement("span");
      onde.className = "fx-encre-onde";
      onde.setAttribute("aria-hidden", "true");
      /* en pourcentages pour rester couvrant si la ligne change de largeur */
      if (anime) Object.assign(onde.style, { width: `${2 * R}px`, height: `${2 * R}px`, left: `${x - R}px`, top: `${y - R}px` });
      else Object.assign(onde.style, { inset: "0", borderRadius: "0" });
      ligne.appendChild(onde);
      choisie = ligne;
      if (anime) onde.animate([{ transform: "scale(0)" }, { transform: "scale(1)" }], { duration: r.duree, easing: "cubic-bezier(.25,.7,.25,1)" });
    };
    const choisir = (ligne, x, y) => {
      if (ligne === choisie) return;
      if (choisie) effacer(choisie);
      remplir(ligne, x, y, !ctx.mouvementReduit());
    };
    const onClick = (e) => {
      const ligne = e.target instanceof Element ? e.target.closest("[data-fx-ligne]") : null;
      if (!ligne || !racine.contains(ligne)) return;
      const b = ligne.getBoundingClientRect();
      const clavier = e.clientX === 0 && e.clientY === 0;
      choisir(ligne, clavier ? ligne.offsetWidth / 2 : e.clientX - b.left, clavier ? ligne.offsetHeight / 2 : e.clientY - b.top);
    };
    racine.addEventListener("click", onClick);

    const appliquer = () => racine.style.setProperty("--fx-encre-force", String(r.force));
    appliquer();
    const depart = lignes().find((l) => l.getAttribute("aria-selected") === "true");
    if (depart) remplir(depart, 0, 0, false);

    return {
      regler(n) {
        r = { ...r, ...n };
        appliquer();
      },
      rejouer() {
        const l = lignes();
        if (!l.length) return;
        const suivante = l[(l.indexOf(choisie) + 1) % l.length];
        choisir(suivante, suivante.offsetWidth * 0.3, suivante.offsetHeight / 2);
      },
      detruire() {
        racine.removeEventListener("click", onClick);
        racine.querySelectorAll(".fx-encre-onde").forEach((o) => o.remove());
        choisie = null;
        racine.classList.remove("fx-encre");
        racine.style.removeProperty("--fx-encre-force");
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
