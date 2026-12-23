"""Écrit les cinq fiches « nuage-… » qui partagent labo/nuage.js."""
import json, os
ICONE = '<circle cx="7" cy="8" r="1.2"/><circle cx="12" cy="5" r="1.2"/><circle cx="17" cy="8" r="1.2"/><circle cx="5" cy="14" r="1.2"/><circle cx="12" cy="11" r="1.2"/><circle cx="19" cy="14" r="1.2"/><circle cx="9" cy="18" r="1.2"/><circle cx="15" cy="18" r="1.2"/>'
F = [
 ("nuage-holographique", "hologramme", 1.3, {
  "fr": ("Nuage holographique", "L'image devient un relief de points qui pivote sous un balayage lumineux.", "Donner de la présence à un logo ou à une icône pendant une attente.", ["Écran d'attente", "Page « À propos »", "Aperçu d'un élément en préparation"]),
  "en": ("Holographic cloud", "The image becomes a turning relief of points under a sweep of light.", "Give a logo or icon some presence during a wait.", ["Waiting screen", "About page", "Preview of an item being prepared"]),
  "es": ("Nube holográfica", "La imagen se vuelve un relieve de puntos que gira bajo un barrido de luz.", "Dar presencia a un logotipo o icono durante una espera.", ["Pantalla de espera", "Página Acerca de", "Vista previa en preparación"]),
  "it": ("Nube olografica", "L'immagine diventa un rilievo di punti che ruota sotto una passata di luce.", "Dare presenza a un logo o a un'icona durante un'attesa.", ["Schermata di attesa", "Pagina Informazioni", "Anteprima in preparazione"])}),
 ("nuage-essaim", "essaim", 0.0, {
  "fr": ("Essaim de pixels", "Les points s'écartent du curseur puis reprennent leur place.", "Rendre un visuel d'accueil vivant sans gêner la lecture.", ["Écran d'accueil", "État vide", "En-tête d'une page produit"]),
  "en": ("Pixel swarm", "Points move away from the cursor, then settle back.", "Make a welcome visual feel alive without hindering reading.", ["Welcome screen", "Empty state", "Product page header"]),
  "es": ("Enjambre de píxeles", "Los puntos se apartan del cursor y vuelven a su sitio.", "Dar vida a una imagen de bienvenida sin estorbar la lectura.", ["Pantalla de bienvenida", "Estado vacío", "Cabecera de producto"]),
  "it": ("Sciame di pixel", "I punti si scansano dal cursore e tornano al loro posto.", "Rendere viva un'immagine di benvenuto senza disturbare la lettura.", ["Schermata di benvenuto", "Stato vuoto", "Testata di prodotto"])}),
 ("nuage-vortex", "vortex", 3.0, {
  "fr": ("Assemblage en vortex", "Les points arrivent en spirale, forment l'image, puis repartent.", "Annoncer l'arrivée d'un contenu ou la fin d'un calcul.", ["Lancement de l'appli", "Résultat prêt", "Changement de projet"]),
  "en": ("Vortex assembly", "Points spiral in, form the image, then leave.", "Announce incoming content or a finished computation.", ["App launch", "Result ready", "Project switch"]),
  "es": ("Montaje en vórtice", "Los puntos llegan en espiral, forman la imagen y se van.", "Anunciar un contenido que llega o un cálculo terminado.", ["Inicio de la app", "Resultado listo", "Cambio de proyecto"]),
  "it": ("Assemblaggio a vortice", "I punti arrivano a spirale, formano l'immagine e ripartono.", "Annunciare un contenuto in arrivo o un calcolo finito.", ["Avvio dell'app", "Risultato pronto", "Cambio di progetto"])}),
 ("nuage-sable", "sable", 0.3, {
  "fr": ("Sable de pixels", "L'image s'égrène par le haut, tombe, puis se reforme.", "Montrer qu'un élément part, et qu'on peut encore le reprendre.", ["Suppression annulable", "Archivage", "Vidage d'un cache"]),
  "en": ("Pixel sand", "The image crumbles from the top, falls, then rebuilds.", "Show an item leaving, and that it can still be recovered.", ["Undoable delete", "Archiving", "Clearing a cache"]),
  "es": ("Arena de píxeles", "La imagen se desgrana desde arriba, cae y se recompone.", "Mostrar que un elemento se va y aún se puede recuperar.", ["Borrado reversible", "Archivado", "Vaciar una caché"]),
  "it": ("Sabbia di pixel", "L'immagine si sgrana dall'alto, cade e si ricompone.", "Mostrare che un elemento se ne va e si può ancora riprendere.", ["Eliminazione annullabile", "Archiviazione", "Svuotare una cache"])}),
 ("nuage-onde", "onde", 0.6, {
  "fr": ("Onde de pixels", "Une onde circulaire traverse l'image, depuis le centre ou le curseur.", "Signaler qu'on écoute, qu'on cherche ou qu'on synchronise.", ["Assistant à l'écoute", "Recherche en cours", "Synchronisation"]),
  "en": ("Pixel ripple", "A circular wave crosses the image, from the centre or the cursor.", "Signal listening, searching or syncing.", ["Listening assistant", "Search running", "Syncing"]),
  "es": ("Onda de píxeles", "Una onda circular cruza la imagen, desde el centro o el cursor.", "Indicar que se escucha, se busca o se sincroniza.", ["Asistente a la escucha", "Búsqueda en curso", "Sincronización"]),
  "it": ("Onda di pixel", "Un'onda circolare attraversa l'immagine, dal centro o dal cursore.", "Segnalare ascolto, ricerca o sincronizzazione.", ["Assistente in ascolto", "Ricerca in corso", "Sincronizzazione"])}),
]
COUT = {
 "fr": ({"repos": "Aucun calcul : une image de points fixe.", "actif": "30 images par seconde au plus, seulement visible et fenêtre active.", "gpu": "Calcul sur le processeur, sur 640 px de large au plus."}, "Les points restent immobiles."),
 "en": ({"repos": "No computation: a still picture of points.", "actif": "30 frames per second at most, only while visible and the window is active.", "gpu": "Computed on the processor, 640 px wide at most."}, "The points stay still."),
 "es": ({"repos": "Ningún cálculo: una imagen fija de puntos.", "actif": "30 imágenes por segundo como máximo, solo visible y con la ventana activa.", "gpu": "Calculado en el procesador, 640 px de ancho como máximo."}, "Los puntos quedan quietos."),
 "it": ({"repos": "Nessun calcolo: un'immagine fissa di punti.", "actif": "30 immagini al secondo al massimo, solo se visibile e con finestra attiva.", "gpu": "Calcolato sul processore, 640 px di larghezza al massimo."}, "I punti restano fermi."),
}
j = lambda v: json.dumps(v, ensure_ascii=False)
for ident, mvt, pose, t in F:
    nom, resume, role, usages = t["fr"]
    textes = ",\n    ".join(f'{l}: {{ nom: {j(t[l][0])}, resume: {j(t[l][1])}, role: {j(t[l][2])}, usages: {j(t[l][3])}, cout: {j(COUT[l][0])}, mouvementReduit: {j(COUT[l][1])}, parametres: TEXTES_PARAMETRES.{l} }}' for l in ("en", "es", "it"))
    os.makedirs(f"effets/{ident}", exist_ok=True)
    open(f"effets/{ident}/effet.js", "w").write(f'''/** {ident} : {resume} Moteur commun dans labo/nuage.js. */
import {{ monterNuage, PARAMETRES, TEXTES_PARAMETRES, VUE }} from "../../labo/nuage.js";

export const effet = {{
  id: "{ident}",
  version: 1,
  nom: {j(nom)},
  famille: "particules",
  resume: {j(resume)},
  role: {j(role)},
  usages: {j(usages)},
  origine: "sHADEX",
  themes: ["sombre", "clair"],
  icone: `{ICONE}`,
  cibles: ["un conteneur vide"],
  parametres: PARAMETRES,
  cout: {j(COUT["fr"][0])},
  mouvementReduit: {j(COUT["fr"][1])},
  swift: {{ piste: "SwiftUI : TimelineView et Canvas, points tirés de l'image (alpha ou couleur de fond), ou shader Metal pour plus de 20 000 points.", fichier: "swiftui.swift" }},
  textes: {{
    {textes},
  }},
  vue: {{ html: VUE.html, css: VUE.css("{ident}") }},
  monter: (racine, reglages, ctx) => monterNuage(racine, reglages, ctx, "{mvt}", {pose}),
}};
''')
