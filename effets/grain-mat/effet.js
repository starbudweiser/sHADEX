/**
 * grain-mat — un grain très fin et immobile sur les surfaces, comme du papier mat.
 * Repris de mORTEX 3.1.3 (FxLayer.tsx et fx.css, data-fx="grain").
 * La texture est calculée une fois (carré de bruit) puis répétée par la feuille de style.
 * Contrat commun : voir README.md du labo.
 */

const CSS = `
.fx-grain [data-fx-surface]{background-image:var(--fx-grain);background-size:var(--fx-grain-taille,180px) var(--fx-grain-taille,180px)}
`;

const cache = new Map();

function texture(force, taille, clair) {
  const key = `${force}|${taille}|${clair}`;
  if (cache.has(key)) return cache.get(key);
  if (cache.size >= 8) cache.delete(cache.keys().next().value); // un curseur glissé crée une image par cran
  const canvas = document.createElement("canvas");
  canvas.width = taille;
  canvas.height = taille;
  const c2 = canvas.getContext("2d");
  const image = c2.createImageData(taille, taille);
  for (let i = 0; i < image.data.length; i += 4) {
    const v = Math.random();
    const shade = v > 0.5 ? 255 : 0;
    image.data[i] = shade;
    image.data[i + 1] = shade;
    image.data[i + 2] = shade;
    image.data[i + 3] = Math.round(Math.abs(v - 0.5) * 2 * force * (clair ? 1.33 : 1));
  }
  c2.putImageData(image, 0, 0);
  const url = `url(${canvas.toDataURL("image/png")})`;
  cache.set(key, url);
  return url;
}

export const effet = {
  id: "grain-mat",
  version: 1,
  nom: "Grain mat",
  famille: "matière",
  resume: "Un grain très fin et immobile sur les surfaces, comme du papier mat.",
  role: "Ôter l'aspect « écran » des grands aplats sombres (jamais en mode clair), sans rien animer. À peine visible, il se sent plus qu'il ne se voit.",
  usages: ["Fonds et barres latérales", "Cartes et panneaux", "Pages de lecture"],
  origine: "sHADEX",
  themes: ["sombre"],
  cibles: ["[data-fx-surface]"],
  parametres: [
    { cle: "force", nom: "Force du grain", type: "plage", min: 0, max: 40, pas: 1, defaut: 9 },
    { cle: "taille", nom: "Taille du motif", type: "plage", min: 64, max: 400, pas: 4, defaut: 180, unite: "px" },
  ],
  cout: {
    repos: "Aucun calcul : une image fixe répétée.",
    actif: "Calcul unique de la texture au montage (180 × 180 px, moins de 5 ms).",
    gpu: "Une couche d'image de plus par surface. Négligeable.",
  },
  mouvementReduit: "Inchangé : rien ne bouge.",
  swift: {
    piste: "SwiftUI : une image de bruit (PNG 180 px en tuile) posée par .background(Image(\"grain\").resizable(resizingMode: .tile).opacity(0.04)). Ou, macOS 14+, un .colorEffect de bruit dans un shader Metal, calculé une fois via .drawingGroup().",
    fichier: "swiftui.swift",
  },

  monter(racine, reglages, ctx) {
    const liberer = injecter("fx-grain-mat-css", CSS);
    racine.classList.add("fx-grain");
    let r = { ...reglages };
    let theme = ctx.theme();
    const appliquer = () => {
      const t0 = performance.now();
      // règle : jamais de grain en mode clair
      racine.style.setProperty("--fx-grain", theme === "clair" ? "none" : texture(r.force, r.taille, false));
      racine.style.setProperty("--fx-grain-taille", `${r.taille}px`);
      ctx.compter(performance.now() - t0);
    };
    appliquer();
    return {
      regler(n) {
        r = { ...r, ...n };
        theme = ctx.theme();
        appliquer();
      },
      detruire() {
        racine.classList.remove("fx-grain");
        racine.style.removeProperty("--fx-grain");
        racine.style.removeProperty("--fx-grain-taille");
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
