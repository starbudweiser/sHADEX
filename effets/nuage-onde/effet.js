/** nuage-onde : Une onde circulaire traverse l'image, depuis le centre ou le curseur. Moteur commun dans labo/nuage.js. */
import { monterNuage, PARAMETRES, TEXTES_PARAMETRES, VUE } from "../../labo/nuage.js";

export const effet = {
  id: "nuage-onde",
  version: 1,
  nom: "Onde de pixels",
  famille: "particules",
  resume: "Une onde circulaire traverse l'image, depuis le centre ou le curseur.",
  role: "Signaler qu'on écoute, qu'on cherche ou qu'on synchronise.",
  usages: ["Assistant à l'écoute", "Recherche en cours", "Synchronisation"],
  origine: "sHADEX",
  themes: ["sombre", "clair"],
  icone: `<circle cx="7" cy="8" r="1.2"/><circle cx="12" cy="5" r="1.2"/><circle cx="17" cy="8" r="1.2"/><circle cx="5" cy="14" r="1.2"/><circle cx="12" cy="11" r="1.2"/><circle cx="19" cy="14" r="1.2"/><circle cx="9" cy="18" r="1.2"/><circle cx="15" cy="18" r="1.2"/>`,
  cibles: ["un conteneur vide"],
  parametres: PARAMETRES,
  cout: {"repos": "Aucun calcul : une image de points fixe.", "actif": "30 images par seconde au plus, seulement visible et fenêtre active.", "gpu": "Calcul sur le processeur, sur 640 px de large au plus."},
  mouvementReduit: "Les points restent immobiles.",
  swift: { piste: "SwiftUI : TimelineView et Canvas, points tirés de l'image (alpha ou couleur de fond), ou shader Metal pour plus de 20 000 points.", fichier: "swiftui.swift" },
  textes: {
    en: { nom: "Pixel ripple", resume: "A circular wave crosses the image, from the centre or the cursor.", role: "Signal listening, searching or syncing.", usages: ["Listening assistant", "Search running", "Syncing"], cout: {"repos": "No computation: a still picture of points.", "actif": "30 frames per second at most, only while visible and the window is active.", "gpu": "Computed on the processor, 640 px wide at most."}, mouvementReduit: "The points stay still.", parametres: TEXTES_PARAMETRES.en },
    es: { nom: "Onda de píxeles", resume: "Una onda circular cruza la imagen, desde el centro o el cursor.", role: "Indicar que se escucha, se busca o se sincroniza.", usages: ["Asistente a la escucha", "Búsqueda en curso", "Sincronización"], cout: {"repos": "Ningún cálculo: una imagen fija de puntos.", "actif": "30 imágenes por segundo como máximo, solo visible y con la ventana activa.", "gpu": "Calculado en el procesador, 640 px de ancho como máximo."}, mouvementReduit: "Los puntos quedan quietos.", parametres: TEXTES_PARAMETRES.es },
    it: { nom: "Onda di pixel", resume: "Un'onda circolare attraversa l'immagine, dal centro o dal cursore.", role: "Segnalare ascolto, ricerca o sincronizzazione.", usages: ["Assistente in ascolto", "Ricerca in corso", "Sincronizzazione"], cout: {"repos": "Nessun calcolo: un'immagine fissa di punti.", "actif": "30 immagini al secondo al massimo, solo se visibile e con finestra attiva.", "gpu": "Calcolato sul processore, 640 px di larghezza al massimo."}, mouvementReduit: "I punti restano fermi.", parametres: TEXTES_PARAMETRES.it },
  },
  vue: { html: VUE.html, css: VUE.css("nuage-onde") },
  monter: (racine, reglages, ctx) => monterNuage(racine, reglages, ctx, "onde", 0.6),
};
