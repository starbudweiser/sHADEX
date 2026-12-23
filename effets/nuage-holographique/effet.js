/** nuage-holographique : L'image devient un relief de points qui pivote sous un balayage lumineux. Moteur commun dans labo/nuage.js. */
import { monterNuage, PARAMETRES, TEXTES_PARAMETRES, VUE } from "../../labo/nuage.js";

export const effet = {
  id: "nuage-holographique",
  version: 1,
  nom: "Nuage holographique",
  famille: "particules",
  resume: "L'image devient un relief de points qui pivote sous un balayage lumineux.",
  role: "Donner de la présence à un logo ou à une icône pendant une attente.",
  usages: ["Écran d'attente", "Page « À propos »", "Aperçu d'un élément en préparation"],
  origine: "sHADEX",
  themes: ["sombre", "clair"],
  icone: `<circle cx="7" cy="8" r="1.2"/><circle cx="12" cy="5" r="1.2"/><circle cx="17" cy="8" r="1.2"/><circle cx="5" cy="14" r="1.2"/><circle cx="12" cy="11" r="1.2"/><circle cx="19" cy="14" r="1.2"/><circle cx="9" cy="18" r="1.2"/><circle cx="15" cy="18" r="1.2"/>`,
  cibles: ["un conteneur vide"],
  parametres: PARAMETRES,
  cout: {"repos": "Aucun calcul : une image de points fixe.", "actif": "30 images par seconde au plus, seulement visible et fenêtre active.", "gpu": "Calcul sur le processeur, sur 640 px de large au plus."},
  mouvementReduit: "Les points restent immobiles.",
  swift: { piste: "SwiftUI : TimelineView et Canvas, points tirés de l'image (alpha ou couleur de fond), ou shader Metal pour plus de 20 000 points.", fichier: "swiftui.swift" },
  textes: {
    en: { nom: "Holographic cloud", resume: "The image becomes a turning relief of points under a sweep of light.", role: "Give a logo or icon some presence during a wait.", usages: ["Waiting screen", "About page", "Preview of an item being prepared"], cout: {"repos": "No computation: a still picture of points.", "actif": "30 frames per second at most, only while visible and the window is active.", "gpu": "Computed on the processor, 640 px wide at most."}, mouvementReduit: "The points stay still.", parametres: TEXTES_PARAMETRES.en },
    es: { nom: "Nube holográfica", resume: "La imagen se vuelve un relieve de puntos que gira bajo un barrido de luz.", role: "Dar presencia a un logotipo o icono durante una espera.", usages: ["Pantalla de espera", "Página Acerca de", "Vista previa en preparación"], cout: {"repos": "Ningún cálculo: una imagen fija de puntos.", "actif": "30 imágenes por segundo como máximo, solo visible y con la ventana activa.", "gpu": "Calculado en el procesador, 640 px de ancho como máximo."}, mouvementReduit: "Los puntos quedan quietos.", parametres: TEXTES_PARAMETRES.es },
    it: { nom: "Nube olografica", resume: "L'immagine diventa un rilievo di punti che ruota sotto una passata di luce.", role: "Dare presenza a un logo o a un'icona durante un'attesa.", usages: ["Schermata di attesa", "Pagina Informazioni", "Anteprima in preparazione"], cout: {"repos": "Nessun calcolo: un'immagine fissa di punti.", "actif": "30 immagini al secondo al massimo, solo se visibile e con finestra attiva.", "gpu": "Calcolato sul processore, 640 px di larghezza al massimo."}, mouvementReduit: "I punti restano fermi.", parametres: TEXTES_PARAMETRES.it },
  },
  vue: { html: VUE.html, css: VUE.css("nuage-holographique") },
  monter: (racine, reglages, ctx) => monterNuage(racine, reglages, ctx, "hologramme", 1.3),
};
