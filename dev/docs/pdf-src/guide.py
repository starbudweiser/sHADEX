"""sHADEX, document « Guide d'utilisation » (FR | EN)."""
from socle_pdf import *

# points numérotés de la capture principale, en % (à revoir si la fenêtre change)
MARQUES = [(11, 38), (48, 47), (84, 16), (84, 33), (84, 62), (38, 96)]

d = Doc("guide", ("Guide d'utilisation", "User guide"), "cover-guide.jpg")
d.cover(("Essayer un effet, le régler, puis le reprendre dans votre propre projet.",
         "Try an effect, tune it, then bring it into your own project."))
d.toc()

# 1 -----------------------------------------------------------------------------------------------------------------------------
S1 = ("Atelier", "Workshop")
d.opener("1", ("L'Atelier", "The Workshop"),
         ("La liste des effets, la scène d'essai et les réglages, dans une seule fenêtre.",
          "The effect list, the test stage and the settings, in one window."),
         "start.jpg", S1)

d.add(title(S1, ("La fenêtre principale", "The main window")) +
      shot_marked("atelier", MARQUES,
          [("Les effets, rangés par thèmes repliables. Un clic sur un thème l'ouvre, un clic sur un effet le charge.",
            "The effects, sorted into folding themes. Click a theme to open it, click an effect to load it."),
           ("La scène : l'effet tourne en direct.", "The stage: the effect runs live."),
           ("Les réglages de l'effet. Chaque changement est appliqué aussitôt et enregistré.",
            "The effect's settings. Each change applies at once and is saved."),
           ("Par défaut, Rejouer, Utiliser dans…, Exporter le code. Les effets photo ajoutent Ma photo….",
            "Default, Replay, Use in…, Export code. Photo effects add My photo…."),
           ("La fiche : à quoi sert l'effet, ce qu'il coûte au repos et en action, et ce qu'il devient en mouvement réduit.",
            "The details: what the effect is for, what it costs idle and running, and what it does with reduced motion."),
           ("La demande à l'IA. Envoyer ouvre la feuille « Utiliser dans… » avec votre phrase.",
            "Ask the AI. Send opens the “Use in…” sheet with your sentence.")]),
      S1)

d.add(title(S1, ("Chercher par besoin", "Search by need")) +
      shot("recherche", ("Décrivez le problème dans le champ de recherche (⌘F). Un nom d'effet marche aussi.",
                         "Describe the problem in the search field (⌘F). An effect name works too.")) +
      bullets([("L'étoile garde un effet dans vos favoris, affichés dès que vous cliquez dans le champ vide.",
                "The star keeps an effect in your favorites, shown as soon as you click the empty field."),
               ("Si rien ne convient, <b>Demander à l'IA</b> confie le besoin à votre agent.",
                "If nothing fits, <b>Ask the AI</b> hands the need to your agent.")]),
      S1)

d.add(title(S1, ("Les 102 effets", "The 102 effects")) +
      table((["Thème", "Nombre", "Exemples"], ["Theme", "Count", "Examples"]),
          [(["Texte", "3", "Encre qui sèche, Texte entrouvert"], ["Text", "3", "Drying ink, Parted text"]),
           (["Données", "6", "Chiffre et son histoire, Tri en profondeur"], ["Data", "6", "Number with its history, Depth sorting"]),
           (["Flou", "5", "Mise au point, Buée de discrétion"], ["Blur", "5", "Pull focus, Privacy mist"]),
           (["Transition", "14", "Cube de pages, Liste déroulante"], ["Transition", "14", "Page cube, Drop-down list"]),
           (["Lumière", "15", "Lumière du voisin, Bords de défilement"], ["Light", "15", "Neighbour's light, Scroll edges"]),
           (["Relief 3D", "8", "Lamelles réversibles, Éventail de cartes"], ["3D relief", "8", "Reversible slats, Card fan"]),
           (["Particules", "6", "Braise sur le bouton, cinq nuages de pixels"], ["Particles", "6", "Embers on the button, five pixel clouds"]),
           (["Matière", "3", "Grain mat, Progression liquide"], ["Material", "3", "Matte grain, Liquid progress"]),
           (["Retour visuel", "18", "Sélection fusionnée, Maintenir pour confirmer"], ["Feedback", "18", "Fused selection, Hold to confirm"]),
           (["Photos", "10", "Lac vivant, Pluie fine"], ["Photos", "10", "Living lake, Light rain"]),
           (["Laboratoire", "14", "Fil de l'agent, Densité vivante"], ["Lab", "14", "The agent's thread, Living density"])]) +
      bullets([("Les effets du Laboratoire sont des essais. En thème sable, une lune signale un effet prévu pour le sombre seulement.",
                "Lab effects are experiments. In the sand theme, a moon marks an effect made for dark only."),
               ("Les cinq nuages de pixels ont un bouton image dans la scène, pour partir de votre image ou de votre icône.",
                "The five pixel clouds have an image button on the stage, to start from your own picture or icon.")]),
      S1)

# 2 -----------------------------------------------------------------------------------------------------------------------------
S2 = ("Catalogue", "Catalog")
d.opener("2", ("Le Catalogue", "The Catalog"),
         ("Tous les effets en vignettes vivantes, et une fiche qui monte quand vous en choisissez un.",
          "Every effect as a live thumbnail, and a panel that rises when you pick one."),
         "catalog.jpg", S2, right=True)

d.add(title(S2, ("Parcourir", "Browse")) +
      shot("catalogue", ("Survolez une vignette pour voir jouer l'effet, cliquez pour le régler. Les quatre vues sont dans le bandeau.",
                         "Hover a thumbnail to play the effect, click to adjust it. The four views sit in the top bar.")),
      S2)

d.add(title(S2, ("La fiche", "The detail panel")) +
      shot("fiche", ("L'effet en grand, ses réglages et sa fiche. La grille reste visible au-dessus.",
                     "The effect at full size, its settings and its details. The grid stays visible above.")) +
      bullets([("Glissez la barre du haut pour changer la hauteur.", "Drag the panel's top bar to change its height."),
               ("Arrivée : Profondeur, Glissement simple ou Sans.", "Entrance: Depth, Simple slide or None."),
               ("Réduire ne garde que la barre ; Fermer la retire.", "Collapse keeps only the bar; Close removes it.")]),
      S2)

# 3 -----------------------------------------------------------------------------------------------------------------------------
SO = ("Ordonnance et Signature", "Checkup and Signature")
d.opener("3", ("Votre appli entière", "Your whole app"),
         ("L'Ordonnance dit où un effet aiderait. La Signature accorde les effets entre eux.",
          "Checkup shows where an effect would help. Signature tunes the effects to each other."),
         "why.jpg", SO, right=True)

d.add(title(SO, ("L'Ordonnance", "Checkup")) +
      shot("ordonnance", ("Une ordonnance d'exemple : les numéros de l'écran renvoient à la liste.",
                          "A sample checkup: the numbers on the screen match the list.")) +
      steps([("Déposez une capture de votre appli. Choisissez aussi son projet si l'agent doit lire le code.",
              "Drop a screenshot of your app. Also pick its project if the agent should read the code."),
             ("<b>Analyser</b> : comptez une à deux minutes. L'agent ne modifie rien.",
              "<b>Analyze</b>: allow one to two minutes. The agent changes nothing."),
             ("Comparez <b>Avant</b> et <b>Après</b>, décochez ce que vous ne voulez pas, puis <b>Poser les effets cochés</b>.",
              "Compare <b>Before</b> and <b>After</b>, uncheck what you do not want, then <b>Add the checked effects</b>.")]),
      SO)

d.add(title(SO, ("La Signature", "Signature")) +
      shot("signature", ("Quatre curseurs, et six effets qui les suivent en direct.",
                         "Four sliders, and six effects that follow them live.")) +
      bullets([("Tempo, souplesse, chaleur, ampleur. Partez d'un des quatre modèles, puis enregistrez sous un nom.",
                "Tempo, springiness, warmth, range. Start from one of the four presets, then save under a name."),
               ("<b>Emporter</b> donne la signature en CSS, en SwiftUI ou en consigne pour une IA.",
                "<b>Take it with you</b> gives the signature as CSS, SwiftUI or a prompt for an AI."),
               ("Vos réglages de l'Atelier ne changent pas.", "Your Workshop settings do not change.")]),
      SO)

# 4 -----------------------------------------------------------------------------------------------------------------------------
S3 = ("Photos", "Photos")
d.opener("4", ("Vos photos", "Your photos"),
         ("Dix effets donnent vie à une image. Avec Ma photo…, vous les essayez sur la vôtre.",
          "Ten effects bring a picture to life. With My photo… you try them on your own."),
         "photo.jpg", S3)

d.add(title(S3, ("Ma photo", "My photo")) +
      shot("photo", ("La feuille « Ma photo… » : choisir l'image, obtenir les zones à animer, puis appliquer.",
                     "The “My photo…” sheet: pick the picture, get the zones to animate, then apply.")) +
      steps([("<b>Choisissez une image.</b> Elle est réduite à 1 600 px pour l'essai.", "<b>Pick a picture.</b> It is scaled down to 1,600 px for the test."),
             ("<b>Analyser</b> : votre agent (Claude Code ou Codex) lit une copie de l'image et répond avec les zones à animer. Comptez une à deux minutes.",
              "<b>Analyse</b>: your agent (Claude Code or Codex) reads a copy of the picture and answers with the zones to animate. Allow one to two minutes."),
             ("Sans agent, <b>Copier la consigne</b>, donnez-la à une autre IA avec l'image, collez sa réponse puis <b>Appliquer</b>.",
              "Without an agent, <b>Copy prompt</b>, give it to another AI with the picture, paste the answer, then <b>Apply</b>."),
             ("Si la photo ne s'y prête pas, l'appli dit pourquoi.", "If the picture does not suit the effect, the app says why.")]),
      S3)

# 5 -----------------------------------------------------------------------------------------------------------------------------
S4 = ("Utiliser dans", "Use in")
d.opener("5", ("Dans votre appli", "Into your app"),
         ("Confiez l'ajout à un agent. Il travaille sur une copie, et vous décidez.",
          "Hand the work to an agent. It works on a copy, and you decide."),
         "apply.jpg", S4, right=True)

d.add(title(S4, ("Composer la demande", "Write the request")) +
      shot("utiliser", ("La demande reprend l'effet, l'appli choisie, votre but et les réglages en cours.",
                        "The request includes the effect, the chosen app, your goal and the current settings.")) +
      steps([("Ouvrez <b>Utiliser dans…</b> puis choisissez l'appli, ou <b>Ajouter une appli…</b> et désignez le dossier de son projet.",
              "Open <b>Use in…</b> and choose the app, or <b>Add an app…</b> and point to its project folder."),
             ("Dites pour quoi faire.", "Say what it is for."),
             ("<b>Confier à l'agent</b>, ou <b>Copier la demande</b> pour la coller ailleurs.", "<b>Send to agent</b>, or <b>Copy request</b> to paste it elsewhere.")]),
      S4)

d.add(title(S4, ("Accepter ou refuser", "Accept or reject")) +
      shot("accord", ("La liste des fichiers à modifier, avant tout changement. Exemple avec une appli d'essai.",
                      "The list of files to change, before anything changes. Example with a test app.")) +
      bullets([("L'agent travaille sur une copie temporaire du projet, sans les dépendances ni les dossiers de construction. Limite : 500 Mo et 20 000 fichiers.",
                "The agent works on a temporary copy of the project, without dependencies or build folders. Limit: 500 MB and 20,000 files."),
               ("<b>Appliquer</b> écrit les fichiers et garde les originaux. Si un fichier a changé entre-temps, rien n'est écrit.",
                "<b>Apply</b> writes the files and keeps the originals. If a file changed in the meantime, nothing is written."),
               ("<b>Annuler les changements</b> les rétablit tant que ce message est affiché, sauf si vous avez retouché un des fichiers. Les originaux restent dans le dossier annulations de l'appli.",
                "<b>Undo changes</b> restores them while that message is on screen, unless you edited one of the files. The originals stay in the app's annulations folder.")]),
      S4)

# 6 -----------------------------------------------------------------------------------------------------------------------------
S5 = ("Code et agents", "Code and agents")
d.opener("6", ("Code et agents", "Code and agents"),
         ("Exporter le code, ou laisser un agent piloter sHADEX.",
          "Export the code, or let an agent drive sHADEX."),
         "agents.jpg", S5)

d.add(title(S5, ("Exporter le code", "Export the code")) +
      shot("exporter", ("SwiftUI, React, Web, ou un texte complet pour une IA. Vos réglages sont déjà dedans.",
                        "SwiftUI, React, Web, or one full text for an AI. Your settings are already in it.")) +
      bullets([("SwiftUI : 92 effets, pour macOS 15 et iOS 18 ou plus. Les dix effets photo n'existent qu'en version web.",
                "SwiftUI: 92 effects, for macOS 15 and iOS 18 or later. The ten photo effects are web only."),
               ("<b>Enregistrer…</b> écrit un fichier, ou un dossier neuf quand il y en a plusieurs.",
                "<b>Save…</b> writes one file, or a new folder when there are several."),
               ("Les images de démonstration ne sont pas incluses. Les commentaires du code sont en français.",
                "The demo pictures are not included. The comments in the code are in French.")]),
      S5)

d.add(title(S5, ("Ligne de commande et MCP", "Command line and MCP")) +
      text(["Dans Réglages, <b>Installer</b> place la commande <b>shadex</b> dans ~/.local/bin. <b>Connecter</b> branche Claude Code ou Codex en MCP ; <b>Copier</b> donne la configuration pour un autre agent."],
           ["In Settings, <b>Install</b> puts the <b>shadex</b> command in ~/.local/bin. <b>Connect</b> wires up Claude Code or Codex over MCP; <b>Copy</b> gives the configuration for another agent."], tags=True) +
      table((["Commande", "Outil MCP", "Effet"], ["Command", "MCP tool", "What it does"]),
          [(["shadex list", "shadex_list", "Liste les effets"], ["shadex list", "shadex_list", "Lists the effects"]),
           (["shadex find besoin", "shadex_find", "Trouve les effets utiles à un besoin"], ["shadex find need", "shadex_find", "Finds effects for a need"]),
           (["shadex show id", "shadex_get", "Fiche, réglages, code"], ["shadex show id", "shadex_get", "Details, settings, code"]),
           (["shadex set id clé=valeur", "shadex_set", "Règle un effet"], ["shadex set id key=value", "shadex_set", "Adjusts an effect"]),
           (["shadex preview id", "shadex_screenshot", "Capture de la fenêtre"], ["shadex preview id", "shadex_screenshot", "Captures the window"]),
           (["shadex apply id appli", "shadex_apply", "Ajoute l'effet, avec accord"], ["shadex apply id app", "shadex_apply", "Adds the effect, with approval"]),
           (["shadex apps", "shadex_apps", "Applis déclarées"], ["shadex apps", "shadex_apps", "Declared apps"])]) +
      note(("L'appli démarre en arrière-plan si besoin. Elle n'écoute que sur ce Mac (127.0.0.1), avec un jeton renouvelé à chaque lancement. Une demande venue d'un agent extérieur attend toujours votre accord.",
            "The app starts in the background if needed. It only listens on this Mac (127.0.0.1), with a new token at each launch. A request from an outside agent always waits for your approval.")),
      S5)

# 7 -----------------------------------------------------------------------------------------------------------------------------
S6 = ("Réglages", "Settings")
d.opener("7", ("Réglages", "Settings"),
         ("Thème, langue, lisibilité, agents et mises à jour.", "Theme, language, legibility, agents and updates."),
         "settings.jpg", S6, right=True)

d.add(title(S6, ("La feuille des réglages", "The settings sheet")) +
      shot("reglages", ("Bouton Réglages en haut à droite, ou ⌘ virgule.", "Settings button at the top right, or ⌘ comma."), width="78%"),
      S6)

d.add(title(S6, ("Ce que vous pouvez changer", "What you can change")) +
      bullets([("Thème : comme le Mac, sombre ou sable. Langue : français, anglais, espagnol ou italien.",
                "Theme: match the Mac, dark or sand. Language: French, English, Spanish or Italian."),
               ("Police très lisible, taille du texte jusqu'à 150 %, taille de l'interface de 90 à 150 % (⌥+, ⌥−, ⌥0).",
                "Highly legible font, text size up to 150%, interface size from 90 to 150% (⌥+, ⌥−, ⌥0)."),
               ("Les effets que sHADEX s'applique à lui-même se coupent un par un : logo, cascade, flou, grain, listes, arrivée de la fiche.",
                "The effects sHADEX applies to itself can be turned off one by one: logo, cascade, blur, grain, lists, panel entrance."),
               ("Demander mon accord avant chaque changement : activé par défaut. Coupé, vos demandes faites dans la fenêtre s'appliquent directement.",
                "Ask me before every change: on by default. Off, the requests you make in the window apply directly."),
               ("Installer les mises à jour automatiquement : désactivé par défaut. Vérifier lance la recherche.",
                "Install updates automatically: off by default. Check looks for one."),
               ("Les photos et les nuages animés se mettent en pause quand la fenêtre est inactive. Le mouvement réduit de macOS est respecté.",
                "Animated photos and clouds pause when the window is inactive. The macOS reduced-motion setting is respected.")]),
      S6)

d.chapter("8", ("Licence et soutien", "License and support"))
d.add(title(("Licence et soutien", "License and support"), ("Libre et gratuit", "Free and open source")) +
      identity("sHADEX fait partie du DESKTOP MAC TOOLKIT.", "sHADEX is part of the DESKTOP MAC TOOLKIT.") +
      text(["Le code est publié sous <b>licence MIT</b>, sans garantie, sur <b>github.com/starbudweiser/sHADEX</b>. Les images de démonstration, générées avec FLUX et LTX, gardent les licences de ces modèles.",
            "Il faut macOS 15 ou plus récent et un Mac Apple Silicon. Téléchargez le zip de la dernière version et glissez sHADEX dans Applications."],
           ["The code is released under the <b>MIT license</b>, without warranty, at <b>github.com/starbudweiser/sHADEX</b>. The demo pictures, generated with FLUX and LTX, keep those models' licenses.",
            "It needs macOS 15 or later and an Apple silicon Mac. Download the zip from the latest release and drag sHADEX into Applications."], tags=True) +
      note(("<b>♥ Soutenir le projet</b> : facultatif, aucune fonction bloquée. github.com/sponsors/starbudweiser",
            "<b>♥ Support the project</b>: optional, no feature is locked. github.com/sponsors/starbudweiser")),
      ("Licence", "License"))
