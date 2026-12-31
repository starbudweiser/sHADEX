# sHADEX : guide d'utilisation

Version 1.1.0. macOS 15 ou plus, Apple Silicon. DESKTOP MAC TOOLKIT.

sHADEX sert à essayer des effets d'interface, à les régler et à les reprendre dans vos projets.

## Installer

Téléchargez le zip de la dernière version, décompressez-le et glissez sHADEX dans Applications. L'appli est notarisée et vérifie elle-même les mises à jour.

## L'Atelier

![La fenêtre principale](img/atelier-fr.png)

- À gauche, les 102 effets rangés par thèmes repliables : Texte, Données, Flou, Transition, Lumière, Relief 3D, Particules, Matière, Retour visuel, Photos, Laboratoire.
- Au-dessus de la liste, le champ de recherche (⌘F) accepte un nom d'effet ou un besoin écrit en toutes lettres, par exemple « on ne voit pas que la liste continue ». L'étoile garde un effet dans vos favoris, affichés dès que vous cliquez dans le champ vide.
- Au centre, la scène où l'effet tourne en direct.
- À droite, les réglages (appliqués et enregistrés aussitôt), puis la fiche : rôle, coût au repos et en action, carte graphique, mouvement réduit.
- Sous la scène, le champ « Demander à l'IA » ouvre la feuille « Utiliser dans… » avec votre phrase.

Boutons : Par défaut, Rejouer, Utiliser dans…, Exporter le code, et Ma photo… pour les effets photo.

Pour le flou et la profondeur derrière les panneaux, un clic sur la scène ouvre ou ferme le panneau. Les cinq nuages de pixels ont un bouton image dans la scène, pour partir de votre image ou de votre icône. En thème sable, un effet prévu pour le sombre seulement porte une lune.

![La recherche par besoin](img/recherche-fr.png)

## Le Catalogue

![Le Catalogue](img/catalogue-fr.png)

Survolez une vignette pour voir jouer l'effet, cliquez pour ouvrir sa fiche.

![La fiche](img/fiche-fr.png)

La barre du haut de la fiche se glisse pour changer sa hauteur. Vous pouvez choisir son arrivée (Profondeur, Glissement simple, Sans), la réduire ou la fermer.

## L'Ordonnance

![L'Ordonnance](img/ordonnance-fr.png)

Déposez une capture de votre appli, choisissez son projet si vous voulez que l'agent lise aussi le code, puis cliquez sur Analyser. Il ne modifie rien. Comptez une à deux minutes.

- À gauche, une reproduction simplifiée de l'écran, où les effets proposés tournent pour de vrai. « Avant » et « Après » basculent de l'un à l'autre, les numéros renvoient à la liste.
- À droite, chaque problème repéré, l'effet qui le règle, et les animations à retirer si le code en contient. Décochez ce que vous ne voulez pas.
- La charge de mouvement estime ce qui bouge sans qu'on l'ait demandé.

« Poser les effets cochés » prépare la demande pour l'agent, avec le même accord que d'habitude. Certains effets n'ont pas d'aperçu sur la reproduction : « Voir dans l'Atelier » les ouvre. La dernière ordonnance est conservée.

Sans agent, copiez la consigne, donnez-la à une autre IA avec la capture et collez sa réponse. « Voir un exemple » montre une ordonnance toute faite.

## La Signature

![La Signature](img/signature-fr.png)

Quatre curseurs (tempo, souplesse, chaleur, ampleur) accordent les effets d'une appli entre eux. Six effets jouent au centre pour en juger. Partez d'un des quatre modèles, réglez, puis enregistrez sous un nom.

« Emporter » donne la signature en CSS, en SwiftUI ou en consigne pour une IA. « Utiliser dans… » la confie à l'agent. Vos réglages de l'Atelier ne changent pas.

## Ma photo

![Ma photo](img/photo-fr.png)

1. Choisissez une image (réduite à 1 600 px pour l'essai).
2. Cliquez sur Analyser : Claude Code ou Codex lit une copie de l'image et indique les zones à animer. Comptez une à deux minutes.
3. Sans agent, copiez la consigne, donnez-la à une autre IA avec l'image, collez sa réponse et cliquez sur Appliquer.

Si la photo ne convient pas à l'effet, l'appli dit pourquoi. Ce que l'agent lit passe par son fournisseur.

## Ajouter un effet dans une appli

![La demande](img/utiliser-fr.png)

1. Utiliser dans…, puis choisissez l'appli, ou « Ajouter une appli… » et désignez le dossier du projet.
2. Indiquez pour quoi faire.
3. « Confier à l'agent », ou « Copier la demande ».

![La proposition](img/accord-fr.png)

L'agent (Claude Code, sinon Codex) travaille sur une copie temporaire du projet, sans les dépendances ni les dossiers de construction, dans la limite de 500 Mo et 20 000 fichiers. Vous voyez les fichiers concernés avant tout changement.

- Appliquer écrit les fichiers et garde les originaux. Si un fichier a changé depuis la copie, rien n'est écrit.
- « Annuler les changements » les rétablit tant que le message est affiché, sauf si un fichier a été retouché. Les originaux restent dans `~/Library/Application Support/sHADEX/annulations/`.

## Exporter le code

![Exporter](img/exporter-fr.png)

Vos réglages sont repris dans le code. Quatre formats :

- SwiftUI : un composant à coller, son essai et, pour quelques effets, un fichier Metal. macOS 15 et iOS 18 ou plus. Les dix effets photo n'existent qu'en version web ; l'appli l'indique et donne une piste.
- React : un composant TypeScript, un exemple et le module de l'effet, sans bibliothèque à ajouter.
- Web : le module, ses dépendances et une page d'exemple.
- Pour une IA : les consignes et tout le code, en un seul texte.

« Enregistrer… » écrit un fichier, ou un dossier neuf quand il y en a plusieurs. Les images de démonstration ne sont pas incluses. Les commentaires du code sont en français.

## Ligne de commande et agents

Dans Réglages : « Installer » place `shadex` dans `~/.local/bin`, « Connecter » branche Claude Code ou Codex en MCP, « Copier » donne la configuration d'un autre agent.

| Commande | Outil MCP | Effet |
|---|---|---|
| `shadex list` | `shadex_list` | liste les effets |
| `shadex find <besoin>` | `shadex_find` | trouve les effets qui répondent à un besoin |
| `shadex show <id>` | `shadex_get` | fiche, réglages, code |
| `shadex set <id> cle=valeur` | `shadex_set` | règle un effet |
| `shadex preview <id> [image.png]` | `shadex_screenshot` | capture de la fenêtre |
| `shadex apply <id> <appli> [but]` | `shadex_apply` | ajoute l'effet, avec accord |
| `shadex apps` | `shadex_apps` | applis déclarées |
| `shadex mcp` | | lance le serveur MCP |

L'appli démarre en arrière-plan si besoin. Elle n'écoute que sur ce Mac, avec un jeton renouvelé à chaque lancement. Une demande venue d'un agent extérieur attend toujours votre accord.

## Réglages

![Réglages](img/reglages-fr.png)

- Thème (comme le Mac, sombre, sable) et langue (français, anglais, espagnol, italien).
- Police très lisible, texte jusqu'à 150 %, interface de 90 à 150 % (⌥+, ⌥−, ⌥0).
- Animations de sHADEX (logo, cascade, flou, grain, listes, arrivée de la fiche), chacune désactivable.
- « Demander mon accord avant chaque changement », activé par défaut. Coupé, vos demandes faites dans la fenêtre s'appliquent directement.
- « Installer les mises à jour automatiquement », désactivé par défaut.

Les photos et les nuages animés s'arrêtent quand la fenêtre est inactive, et le mouvement réduit de macOS est respecté.

## Licence

Code sous licence MIT : github.com/starbudweiser/sHADEX. Les images de démonstration, générées avec FLUX et LTX, gardent les licences de ces modèles. Soutien facultatif : github.com/sponsors/starbudweiser.
