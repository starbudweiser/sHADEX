/** nuage-essaim : Les points s'écartent du curseur puis reprennent leur place. Moteur commun dans labo/nuage.js. */
import { monterNuage, PARAMETRES, TEXTES_PARAMETRES, VUE } from "../../labo/nuage.js";

export const effet = {
  id: "nuage-essaim",
  version: 1,
  nom: "Essaim de pixels",
  famille: "particules",
  resume: "Les points s'écartent du curseur puis reprennent leur place.",
  role: "Rendre un visuel d'accueil vivant sans gêner la lecture.",
  usages: ["Écran d'accueil", "État vide", "En-tête d'une page produit"],
  origine: "sHADEX",
  themes: ["sombre", "clair"],
  icone: `<circle cx="7" cy="8" r="1.2"/><circle cx="12" cy="5" r="1.2"/><circle cx="17" cy="8" r="1.2"/><circle cx="5" cy="14" r="1.2"/><circle cx="12" cy="11" r="1.2"/><circle cx="19" cy="14" r="1.2"/><circle cx="9" cy="18" r="1.2"/><circle cx="15" cy="18" r="1.2"/>`,
  cibles: ["un conteneur vide"],
  parametres: PARAMETRES,
  cout: {"repos": "Aucun calcul : une image de points fixe.", "actif": "30 images par seconde au plus, seulement visible et fenêtre active.", "gpu": "Calcul sur le processeur, sur 640 px de large au plus."},
  mouvementReduit: "Les points restent immobiles.",
  swift: { piste: "SwiftUI : TimelineView et Canvas, points tirés de l'image (alpha ou couleur de fond), ou shader Metal pour plus de 20 000 points.", fichier: "swiftui.swift" },
  textes: {
    en: { nom: "Pixel swarm", resume: "Points move away from the cursor, then settle back.", role: "Make a welcome visual feel alive without hindering reading.", usages: ["Welcome screen", "Empty state", "Product page header"], cout: {"repos": "No computation: a still picture of points.", "actif": "30 frames per second at most, only while visible and the window is active.", "gpu": "Computed on the processor, 640 px wide at most."}, mouvementReduit: "The points stay still.", parametres: TEXTES_PARAMETRES.en },
    es: { nom: "Enjambre de píxeles", resume: "Los puntos se apartan del cursor y vuelven a su sitio.", role: "Dar vida a una imagen de bienvenida sin estorbar la lectura.", usages: ["Pantalla de bienvenida", "Estado vacío", "Cabecera de producto"], cout: {"repos": "Ningún cálculo: una imagen fija de puntos.", "actif": "30 imágenes por segundo como máximo, solo visible y con la ventana activa.", "gpu": "Calculado en el procesador, 640 px de ancho como máximo."}, mouvementReduit: "Los puntos quedan quietos.", parametres: TEXTES_PARAMETRES.es },
    it: { nom: "Sciame di pixel", resume: "I punti si scansano dal cursore e tornano al loro posto.", role: "Rendere viva un'immagine di benvenuto senza disturbare la lettura.", usages: ["Schermata di benvenuto", "Stato vuoto", "Testata di prodotto"], cout: {"repos": "Nessun calcolo: un'immagine fissa di punti.", "actif": "30 immagini al secondo al massimo, solo se visibile e con finestra attiva.", "gpu": "Calcolato sul processore, 640 px di larghezza al massimo."}, mouvementReduit: "I punti restano fermi.", parametres: TEXTES_PARAMETRES.it },
  },
  vue: { html: VUE.html, css: VUE.css("nuage-essaim") },
  monter: (racine, reglages, ctx) => monterNuage(racine, reglages, ctx, "essaim", 0.0),
};
