/** nuage-vortex : Les points arrivent en spirale, forment l'image, puis repartent. Moteur commun dans labo/nuage.js. */
import { monterNuage, PARAMETRES, TEXTES_PARAMETRES, VUE } from "../../labo/nuage.js";

export const effet = {
  id: "nuage-vortex",
  version: 1,
  nom: "Assemblage en vortex",
  famille: "particules",
  resume: "Les points arrivent en spirale, forment l'image, puis repartent.",
  role: "Annoncer l'arrivée d'un contenu ou la fin d'un calcul.",
  usages: ["Lancement de l'appli", "Résultat prêt", "Changement de projet"],
  origine: "sHADEX",
  themes: ["sombre", "clair"],
  icone: `<circle cx="7" cy="8" r="1.2"/><circle cx="12" cy="5" r="1.2"/><circle cx="17" cy="8" r="1.2"/><circle cx="5" cy="14" r="1.2"/><circle cx="12" cy="11" r="1.2"/><circle cx="19" cy="14" r="1.2"/><circle cx="9" cy="18" r="1.2"/><circle cx="15" cy="18" r="1.2"/>`,
  cibles: ["un conteneur vide"],
  parametres: PARAMETRES,
  cout: {"repos": "Aucun calcul : une image de points fixe.", "actif": "30 images par seconde au plus, seulement visible et fenêtre active.", "gpu": "Calcul sur le processeur, sur 640 px de large au plus."},
  mouvementReduit: "Les points restent immobiles.",
  swift: { piste: "SwiftUI : TimelineView et Canvas, points tirés de l'image (alpha ou couleur de fond), ou shader Metal pour plus de 20 000 points.", fichier: "swiftui.swift" },
  textes: {
    en: { nom: "Vortex assembly", resume: "Points spiral in, form the image, then leave.", role: "Announce incoming content or a finished computation.", usages: ["App launch", "Result ready", "Project switch"], cout: {"repos": "No computation: a still picture of points.", "actif": "30 frames per second at most, only while visible and the window is active.", "gpu": "Computed on the processor, 640 px wide at most."}, mouvementReduit: "The points stay still.", parametres: TEXTES_PARAMETRES.en },
    es: { nom: "Montaje en vórtice", resume: "Los puntos llegan en espiral, forman la imagen y se van.", role: "Anunciar un contenido que llega o un cálculo terminado.", usages: ["Inicio de la app", "Resultado listo", "Cambio de proyecto"], cout: {"repos": "Ningún cálculo: una imagen fija de puntos.", "actif": "30 imágenes por segundo como máximo, solo visible y con la ventana activa.", "gpu": "Calculado en el procesador, 640 px de ancho como máximo."}, mouvementReduit: "Los puntos quedan quietos.", parametres: TEXTES_PARAMETRES.es },
    it: { nom: "Assemblaggio a vortice", resume: "I punti arrivano a spirale, formano l'immagine e ripartono.", role: "Annunciare un contenuto in arrivo o un calcolo finito.", usages: ["Avvio dell'app", "Risultato pronto", "Cambio di progetto"], cout: {"repos": "Nessun calcolo: un'immagine fissa di punti.", "actif": "30 immagini al secondo al massimo, solo se visibile e con finestra attiva.", "gpu": "Calcolato sul processore, 640 px di larghezza al massimo."}, mouvementReduit: "I punti restano fermi.", parametres: TEXTES_PARAMETRES.it },
  },
  vue: { html: VUE.html, css: VUE.css("nuage-vortex") },
  monter: (racine, reglages, ctx) => monterNuage(racine, reglages, ctx, "vortex", 3.0),
};
