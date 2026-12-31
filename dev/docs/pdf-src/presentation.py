"""sHADEX, document « Présentation » (FR | EN)."""
from socle_pdf import *

d = Doc("presentation", ("Présentation", "Overview"), "cover-presentation.jpg")
d.cover(("Essayer, régler et réutiliser des effets d'interface, sur votre Mac.",
         "Try, tune and reuse interface effects on your Mac."))
d.toc()

A = ("Présentation", "Overview")
d.opener("1", ("Pourquoi sHADEX", "Why sHADEX"),
         ("Un effet se juge en mouvement, avec ses réglages et ce qu'il coûte. sHADEX les montre ensemble.",
          "You judge an effect in motion, with its settings and its cost. sHADEX shows them together."),
         "why.jpg", A)

d.add(title(A, ("Ce que fait sHADEX", "What sHADEX does")) +
      cards([("102 effets en direct", "Texte, données, flou, transitions, lumière, relief 3D, particules, matière, retours visuels, photos animées et essais de laboratoire.",
              "102 live effects", "Text, data, blur, transitions, light, 3D relief, particles, materials, feedback, animated photos and lab experiments."),
             ("Une recherche par besoin", "Écrivez « on supprime par erreur » : sHADEX propose les effets qui règlent ce problème, avec leur rôle et leur coût.",
              "Search by need", "Type “people delete by mistake” and sHADEX lists the effects that fix it, with their purpose and cost."),
             ("Ajout sous contrôle", "Un agent installé sur votre Mac, Claude Code ou Codex, prépare l'ajout dans une copie de votre projet. Vous acceptez ou refusez.",
              "Additions you control", "An agent on your Mac, Claude Code or Codex, prepares the change on a copy of your project. You accept or reject it."),
             ("Ou le code, tout simplement", "SwiftUI, React ou Web, avec vos réglages et un exemple. Aucune clé d'API à saisir dans sHADEX.",
              "Or just the code", "SwiftUI, React or Web, with your settings and an example. No API key to enter in sHADEX.")]),
      A)

d.add(title(("Atelier", "Workshop"), ("Essayer et régler", "Try and tune")) +
      shot("atelier", ("Les effets à gauche, la scène au centre, les réglages et la fiche à droite.",
                       "Effects on the left, the stage in the middle, settings and details on the right.")),
      A)

d.add(title(("Catalogue", "Catalog"), ("Tout voir d'un coup", "See everything")) +
      shot("catalogue", ("Les vignettes s'animent au survol.", "Thumbnails animate on hover.")),
      A)

d.add(title(("Ordonnance", "Checkup"), ("Où un effet aiderait", "Where an effect would help")) +
      shot("ordonnance", ("À partir d'une capture, l'agent repère les problèmes et propose un effet pour chacun.",
                          "From a screenshot, the agent spots the problems and suggests an effect for each.")),
      A)

d.add(title(("Signature", "Signature"), ("Un même mouvement partout", "The same motion everywhere")) +
      shot("signature", ("Tempo, souplesse, chaleur et ampleur accordent tous les effets d'une appli.",
                         "Tempo, springiness, warmth and range tune every effect in an app.")),
      A)

F = ("Fonctionnement", "How it works")
d.opener("2", ("Comment ça marche", "How it works"),
         ("Choisir, régler, puis confier ou copier.", "Pick, tune, then hand over or copy."),
         "how.jpg", F, right=True)

d.add(title(F, ("En quatre étapes", "In four steps")) +
      steps([("<b>Choisir</b> un effet dans l'Atelier ou le Catalogue.", "<b>Pick</b> an effect in the Workshop or the Catalog."),
             ("<b>Régler</b> : la scène suit chaque changement.", "<b>Tune</b> it: the stage follows every change."),
             ("<b>Utiliser dans…</b> : désignez votre projet et dites pour quoi faire.", "<b>Use in…</b>: point to your project and say what it is for."),
             ("<b>Lire la liste des fichiers</b>, puis Appliquer ou Refuser.", "<b>Read the list of files</b>, then Apply or Reject.")]) +
      shot("accord", ("La proposition, avant tout changement.", "The proposal, before anything changes.")),
      F)

B = ("En bref", "At a glance")
d.opener("3", ("En bref", "At a glance"),
         ("La fiche technique et les limites.", "Specs and limits."), "brief.jpg", B)

d.add(title(B, ("Fiche technique", "Facts")) +
      table((["Sujet", "Détail"], ["Topic", "Detail"]),
            [(["Version", "1.1.0, licence MIT"], ["Version", "1.1.0, MIT license"]),
             (["Système", "macOS 15 ou plus, Apple Silicon"], ["System", "macOS 15 or later, Apple silicon"]),
             (["Langues", "français, anglais, espagnol, italien"], ["Languages", "French, English, Spanish, Italian"]),
             (["Pilotage", "commande shadex et serveur MCP"], ["Control", "shadex command and MCP server"]),
             (["Thèmes", "sombre ou sable"], ["Themes", "dark or sand"])]) +
      h3(("À savoir", "Good to know")) +
      bullets([("92 effets existent en SwiftUI. Les dix effets photo n'existent qu'en version web.",
                "92 effects come in SwiftUI. The ten photo effects are web only."),
               ("L'ajout automatique, l'Ordonnance et l'analyse de photo demandent Claude Code ou Codex ; ce que l'agent lit passe par son fournisseur.",
                "Automatic additions, Checkup and photo analysis need Claude Code or Codex; what the agent reads goes through its provider."),
               ("Les images de démonstration ne sont pas couvertes par la licence MIT.", "The demo pictures are not covered by the MIT license.")]),
      B)

d.chapter("4", ("Licence et soutien", "License and support"))
d.add(title(("Licence et soutien", "License and support"), ("Libre et gratuit", "Free and open source")) +
      identity("sHADEX fait partie du DESKTOP MAC TOOLKIT.", "sHADEX is part of the DESKTOP MAC TOOLKIT.") +
      text(["Code sous <b>licence MIT</b> sur <b>github.com/starbudweiser/sHADEX</b>."],
           ["Code under the <b>MIT license</b> at <b>github.com/starbudweiser/sHADEX</b>."], tags=True) +
      note(("<b>♥ Soutenir le projet</b> : github.com/sponsors/starbudweiser", "<b>♥ Support the project</b>: github.com/sponsors/starbudweiser")) +
      stats([("102", ("effets", "effects")), ("10", ("effets photo", "photo effects")), ("4", ("langues", "languages")), ("1.1.0", ("version décrite ici", "version described here"))]),
      ("Licence", "License"))
