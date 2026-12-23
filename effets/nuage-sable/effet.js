/** nuage-sable : L'image s'égrène par le haut, tombe, puis se reforme. Moteur commun dans labo/nuage.js. */
import { monterNuage, PARAMETRES, TEXTES_PARAMETRES, VUE } from "../../labo/nuage.js";

export const effet = {
  id: "nuage-sable",
  version: 1,
  nom: "Sable de pixels",
  famille: "particules",
  resume: "L'image s'égrène par le haut, tombe, puis se reforme.",
  role: "Montrer qu'un élément part, et qu'on peut encore le reprendre.",
  usages: ["Suppression annulable", "Archivage", "Vidage d'un cache"],
  origine: "sHADEX",
  themes: ["sombre", "clair"],
  icone: `<circle cx="7" cy="8" r="1.2"/><circle cx="12" cy="5" r="1.2"/><circle cx="17" cy="8" r="1.2"/><circle cx="5" cy="14" r="1.2"/><circle cx="12" cy="11" r="1.2"/><circle cx="19" cy="14" r="1.2"/><circle cx="9" cy="18" r="1.2"/><circle cx="15" cy="18" r="1.2"/>`,
  cibles: ["un conteneur vide"],
  parametres: PARAMETRES,
  cout: {"repos": "Aucun calcul : une image de points fixe.", "actif": "30 images par seconde au plus, seulement visible et fenêtre active.", "gpu": "Calcul sur le processeur, sur 640 px de large au plus."},
  mouvementReduit: "Les points restent immobiles.",
  swift: { piste: "SwiftUI : TimelineView et Canvas, points tirés de l'image (alpha ou couleur de fond), ou shader Metal pour plus de 20 000 points.", fichier: "swiftui.swift" },
  textes: {
    en: { nom: "Pixel sand", resume: "The image crumbles from the top, falls, then rebuilds.", role: "Show an item leaving, and that it can still be recovered.", usages: ["Undoable delete", "Archiving", "Clearing a cache"], cout: {"repos": "No computation: a still picture of points.", "actif": "30 frames per second at most, only while visible and the window is active.", "gpu": "Computed on the processor, 640 px wide at most."}, mouvementReduit: "The points stay still.", parametres: TEXTES_PARAMETRES.en },
    es: { nom: "Arena de píxeles", resume: "La imagen se desgrana desde arriba, cae y se recompone.", role: "Mostrar que un elemento se va y aún se puede recuperar.", usages: ["Borrado reversible", "Archivado", "Vaciar una caché"], cout: {"repos": "Ningún cálculo: una imagen fija de puntos.", "actif": "30 imágenes por segundo como máximo, solo visible y con la ventana activa.", "gpu": "Calculado en el procesador, 640 px de ancho como máximo."}, mouvementReduit: "Los puntos quedan quietos.", parametres: TEXTES_PARAMETRES.es },
    it: { nom: "Sabbia di pixel", resume: "L'immagine si sgrana dall'alto, cade e si ricompone.", role: "Mostrare che un elemento se ne va e si può ancora riprendere.", usages: ["Eliminazione annullabile", "Archiviazione", "Svuotare una cache"], cout: {"repos": "Nessun calcolo: un'immagine fissa di punti.", "actif": "30 immagini al secondo al massimo, solo se visibile e con finestra attiva.", "gpu": "Calcolato sul processore, 640 px di larghezza al massimo."}, mouvementReduit: "I punti restano fermi.", parametres: TEXTES_PARAMETRES.it },
  },
  vue: { html: VUE.html, css: VUE.css("nuage-sable") },
  monter: (racine, reglages, ctx) => monterNuage(racine, reglages, ctx, "sable", 0.3),
};
