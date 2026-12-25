"""sHADEX, document « Guide d'utilisation » (FR | EN)."""
from socle_pdf import *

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
      shot_marked("atelier", [(11, 27), (48, 47), (84, 16), (84, 39), (84, 62), (38, 96)],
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

d.add(title(S1, ("Les 62 effets", "The 62 effects")) +
      table((["Thème", "Nombre", "Exemples"], ["Theme", "Count", "Examples"]),
          [(["Flou", "4", "Flou derrière les panneaux, Mise au point"], ["Blur", "4", "Blur behind panels and three others"]),
           (["Transition", "12", "Fondu en bruit doux, Cube de pages"], ["Transition", "12", "Soft noise dissolve, page cube"]),
           (["Lumière", "6", "Aurore boréale, Lumière sous le curseur"], ["Light", "6", "Northern lights, Light under the cursor"]),
           (["Relief 3D", "5", "Cartes en relief, Éventail de cartes"], ["3D relief", "5", "Tilting cards, card fan"]),
           (["Particules", "6", "Braise sur le bouton, cinq nuages de pixels"], ["Particles", "6", "Embers on the button, five pixel clouds"]),
           (["Matière", "2", "Grain mat, Progression liquide"], ["Material", "2", "Matte grain, liquid progress"]),
           (["Retour visuel", "13", "Encre de sélection, Maintenir pour confirmer"], ["Feedback", "13", "Selection ink, hold to confirm"]),
           (["Photos", "10", "Lac vivant, Pluie fine"], ["Photos", "10", "Living lake, Light rain"]),
           (["Laboratoire", "4", "Intention devinée, Densité vivante"], ["Lab", "4", "Ideas still being tried out"])]) +
      bullets([("Les effets du Laboratoire sont des essais.", "Lab effects are experiments."),
               ("En thème sable, un effet prévu pour le sombre seulement porte une lune.",
                "In the sand theme, an effect made for dark only shows a moon."),
               ("Pour le flou et la profondeur derrière les panneaux, un clic sur la scène ouvre ou ferme le panneau.",
                "For blur and depth behind panels, click the stage to open or close the panel."),
               ("Les cinq nuages de pixels ont un bouton image dans la scène, pour les construire à partir de votre image ou de votre icône.",
                "The five pixel clouds have an image button on the stage, to build them from your own picture or icon.")]),
      S1)

# 2 -----------------------------------------------------------------------------------------------------------------------------
S2 = ("Catalogue", "Catalog")
d.opener("2", ("Le Catalogue", "The Catalog"),
         ("Tous les effets en vignettes vivantes, et une fiche qui monte quand vous en choisissez un.",
          "Every effect as a live thumbnail, and a panel that rises when you pick one."),
         "catalog.jpg", S2, right=True)

d.add(title(S2, ("Parcourir", "Browse")) +
      shot("catalogue", ("Survolez une vignette pour voir jouer l'effet, cliquez pour le régler. L'interrupteur Atelier / Catalogue est dans le bandeau.",
                         "Hover a thumbnail to play the effect, click to adjust it. The Workshop / Catalog switch sits in the top bar.")),
      S2)

d.add(title(S2, ("La fiche", "The detail panel")) +
      shot("fiche", ("L'effet en grand, ses réglages et sa fiche. La grille reste visible au-dessus.",
                     "The effect at full size, its settings and its details. The grid stays visible above.")) +
      bullets([("Glissez la barre du haut pour changer la hauteur.", "Drag the panel's top bar to change its height."),
               ("Arrivée : Profondeur, Glissement simple ou Sans.", "Entrance: Depth, Simple slide or None."),
               ("Réduire ne garde que la barre ; Fermer la retire.", "Collapse keeps only the bar; Close removes it.")]),
      S2)

# 3 -----------------------------------------------------------------------------------------------------------------------------
S3 = ("Photos", "Photos")
d.opener("3", ("Vos photos", "Your photos"),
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

# 4 -----------------------------------------------------------------------------------------------------------------------------
S4 = ("Utiliser dans", "Use in")
d.opener("4", ("Dans votre appli", "Into your app"),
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

# 5 -----------------------------------------------------------------------------------------------------------------------------
S5 = ("Code et agents", "Code and agents")
d.opener("5", ("Code et agents", "Code and agents"),
         ("Exporter le code, ou laisser un agent piloter sHADEX.",
          "Export the code, or let an agent drive sHADEX."),
         "agents.jpg", S5)

d.add(title(S5, ("Exporter le code", "Export the code")) +
      shot("exporter", ("Deux formats : pour une IA (consignes et code) ou pour un éditeur (code seul).",
                        "Two formats: for an AI (instructions and code) or for a code editor (code only).")) +
      bullets([("Le module de l'effet, les modules partagés dont il a besoin et une page d'exemple.",
                "The effect module, the shared modules it needs and an example page."),
               ("Les images de démonstration ne suivent pas : remplacez « votre-image.jpg » par la vôtre.",
                "The demo pictures are not included: replace “votre-image.jpg” with yours."),
               ("La ligne SwiftUI / Metal est une piste, pas du code. Elle reste en français.",
                "The SwiftUI / Metal line is a lead, not code. It is written in French.")]),
      S5)

d.add(title(S5, ("Ligne de commande et MCP", "Command line and MCP")) +
      text(["Dans Réglages, <b>Installer</b> place la commande <b>shadex</b> dans ~/.local/bin. <b>Connecter</b> branche Claude Code ou Codex en MCP ; <b>Copier</b> donne la configuration pour un autre agent."],
           ["In Settings, <b>Install</b> puts the <b>shadex</b> command in ~/.local/bin. <b>Connect</b> wires up Claude Code or Codex over MCP; <b>Copy</b> gives the configuration for another agent."], tags=True) +
      table((["Commande", "Outil MCP", "Effet"], ["Command", "MCP tool", "What it does"]),
          [(["shadex list", "shadex_list", "Liste les effets"], ["shadex list", "shadex_list", "Lists the effects"]),
           (["shadex show id", "shadex_get", "Fiche, réglages, code"], ["shadex show id", "shadex_get", "Details, settings, code"]),
           (["shadex set id clé=valeur", "shadex_set", "Règle un effet"], ["shadex set id key=value", "shadex_set", "Adjusts an effect"]),
           (["shadex preview id", "shadex_screenshot", "Capture de la fenêtre"], ["shadex preview id", "shadex_screenshot", "Captures the window"]),
           (["shadex apply id appli", "shadex_apply", "Ajoute l'effet, avec accord"], ["shadex apply id app", "shadex_apply", "Adds the effect, with approval"]),
           (["shadex apps", "shadex_apps", "Applis déclarées"], ["shadex apps", "shadex_apps", "Declared apps"])]) +
      note(("L'appli démarre en arrière-plan si besoin. Elle n'écoute que sur ce Mac (127.0.0.1), avec un jeton renouvelé à chaque lancement. Une demande venue d'un agent extérieur attend toujours votre accord.",
            "The app starts in the background if needed. It only listens on this Mac (127.0.0.1), with a new token at each launch. A request from an outside agent always waits for your approval.")),
      S5)

# 6 -----------------------------------------------------------------------------------------------------------------------------
S6 = ("Réglages", "Settings")
d.opener("6", ("Réglages", "Settings"),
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

d.chapter("7", ("Licence et soutien", "License and support"))
d.add(title(("Licence et soutien", "License and support"), ("Libre et gratuit", "Free and open source")) +
      identity("sHADEX fait partie du DESKTOP MAC TOOLKIT.", "sHADEX is part of the DESKTOP MAC TOOLKIT.") +
      text(["Le code est publié sous <b>licence MIT</b>, sans garantie, sur <b>github.com/starbudweiser/sHADEX</b>. Les images de démonstration, générées avec FLUX et LTX, gardent les licences de ces modèles.",
            "Il faut macOS 15 ou plus récent et un Mac Apple Silicon. Téléchargez le zip de la dernière version et glissez sHADEX dans Applications."],
           ["The code is released under the <b>MIT license</b>, without warranty, at <b>github.com/starbudweiser/sHADEX</b>. The demo pictures, generated with FLUX and LTX, keep those models' licenses.",
            "It needs macOS 15 or later and an Apple silicon Mac. Download the zip from the latest release and drag sHADEX into Applications."], tags=True) +
      note(("<b>♥ Soutenir le projet</b> : facultatif, aucune fonction bloquée. github.com/sponsors/starbudweiser",
            "<b>♥ Support the project</b>: optional, no feature is locked. github.com/sponsors/starbudweiser")),
      ("Licence", "License"))
