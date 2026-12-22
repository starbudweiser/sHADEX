# Décrire une photo pour l'animer

Les effets de la section Photos ne connaissent aucune image. Ils reçoivent une photo et une **scène** : un JSON qui dit où se trouvent l'eau, le ciel, le feuillage, la lumière. `labo/photo.js` en tire les masques, et tout pixel hors zone garde la valeur exacte de la photo (la lumière ambiante et la flamme de bougie éclairent l'image entière ; la vapeur monte au-dessus de sa zone).

```js
effet.monter(racine, { ...reglages, image: "blob:…", scene: { version: 1, zones: […] } }, ctx);
instance.regler({ image, scene });   // change de photo sans remonter
instance.etat();                     // { actif, alertes } : l'effet s'applique-t-il, et ce qui a été écarté
instance.masques();                  // canvas des masques, pour montrer les zones (null avant la première image animée)
```

Sans `image` ni `scene`, l'effet montre son exemple (`effet.exemples`). `effet.zones` indique les types attendus. Depuis `labo/photo.js`, `normaliserScene(json)` nettoie une réponse d'IA et `convient(scene, effet.zones.requises)` dit si l'effet est possible. L'image doit être locale, en `blob:`, en `data:`, ou servie par la même origine : sinon le navigateur interdit de la lire et la photo reste fixe.

## Le schéma

Coordonnées de 0 à 1, origine en haut à gauche : `x = pixel / largeur`, `y = pixel / hauteur`. Trois ou quatre décimales.

| Champ | Rôle |
|---|---|
| `type` | obligatoire, voir ci-dessous |
| `points` | obligatoire, contour fermé `[[x, y], …]`, 3 points au moins, dans l'ordre du tracé, sans croisement |
| `intensite` | 0 à 1, défaut 1. Baisser pour une zone douteuse ou secondaire |
| `adouci` | largeur du fondu, en fraction de la largeur de l'image. Facultatif, chaque effet a sa valeur |
| `horizon` | `eau` et `sol` : hauteur `y` de l'horizon, là où le plan disparaîtrait à l'infini. Toujours au-dessus de la berge la plus lointaine, ou du bout de la rue. `ciel` : hauteur `y` où le ciel rejoint l'horizon réel, même caché par un relief ; les nuages y sont presque immobiles |
| `distance` | `plan` : éloignement du relief, de 0 (premier plan) à 1 (le plus lointain). Obligatoire |
| `pied` | `feuillage`, `herbe` : hauteur `y` où la plante est tenue (sol, pot, attache). Le mouvement y est nul et grandit vers le haut. À donner pour une plante isolée, à omettre pour un champ ou la cime d'un arbre |
| `hauteur` | `chaud` : hauteur du panache de vapeur, en fraction de la hauteur de l'image. Par défaut, d'après la largeur de la source |
| `axe` | `filet` : ligne centrale, de la source vers l'impact, 5 à 15 points. Obligatoire. `flamme` : deux points, la mèche puis la pointe. Par défaut, le bas et le haut du contour |
| `impact` | `liquide` : point de chute `[x, y]`. Par défaut, la fin de l'axe du filet |

| Type | Ce qu'il faut entourer | Effets |
|---|---|---|
| `eau` | plan d'eau vu en perspective : lac, mer calme, bassin | eau-lac |
| `liquide` | volume de liquide vu à travers un récipient | eau-verre, vin-verse |
| `surface` | dessus du liquide, l'ellipse visible dans le récipient | eau-verre, vin-verse |
| `filet` | jet de liquide qui tombe | vin-verse |
| `caustique` | filets de lumière projetés par l'eau ou le verre sur une surface | eau-verre |
| `reflet` | ligne claire fixe qui passe **devant** le filet (bord du verre), 16 px de haut au plus pour 1024 de large | vin-verse |
| `fenetre` | ouverture par laquelle entre le jour | lumiere-ambiante |
| `lumiere` | endroits où tombe la lumière (mur, sol, meubles), en gros : le jour pour lumiere-ambiante, la bougie pour flamme-bougie | lumiere-ambiante, flamme-bougie |
| `feuillage` | feuilles : cime d'arbre, buisson, plante en pot ; pour lumiere-ambiante, feuilles floues vues par la fenêtre, un polygone par carreau | vent-feuillage, lumiere-ambiante |
| `herbe` | tiges souples : hautes herbes, blé, roseaux, fleurs des champs | vent-feuillage |
| `flamme` | bougie, ampoule, lampe : la source seulement, le halo est ajouté | flamme-bougie, lumiere-ambiante |
| `ciel` | tout le ciel visible, nuages compris, en un seul polygone si possible | ciel-nuages, brume |
| `plan` | un relief et tout ce qui est dessous, jusqu'au bas de l'image (les plans se recouvrent, le plus proche l'emporte) | brume, ciel-nuages (ombres au sol) |
| `chaud` | surface d'où sort la vapeur : dessus du café, de la soupe, du plat | vapeur |
| `sol` | sol mouillé, flaque, eau calme : une surface horizontale qui reflète | pluie |
| `pluie` | endroits où l'on voit tomber la pluie : l'image entière en extérieur, l'ouverture seulement depuis une fenêtre | pluie |
| `cache` | objet opaque devant une zone : barque, main, tige, pied de table. Il est retiré de toutes les zones | tous |

| Effet | Il lui faut |
|---|---|
| eau-lac | `eau` |
| eau-verre | `liquide` ou `caustique` |
| vin-verse | `filet` |
| lumiere-ambiante | `fenetre`, `lumiere` ou `flamme` |
| ciel-nuages | `ciel` ; `plan` pour les ombres au sol |
| vent-feuillage | `feuillage` ou `herbe` ; `cache` sur les troncs |
| vapeur | `chaud`, quatre au plus |
| flamme-bougie | `flamme`, quatre au plus ; `lumiere` conseillé |
| pluie | `sol` ou `pluie`, les deux de préférence |
| brume | `plan`, au moins deux |

## Précision attendue

- `eau`, `filet`, `surface`, `feuillage`, `reflet` : 2 px au plus pour une image de 1024 px de large. En cas de doute, rester **à l'intérieur** : un liseré immobile de 2 px ne se voit pas, un morceau de berge qui ondule se voit tout de suite.
- `liquide` : rentrer de 8 à 12 px par rapport à la paroi. Le verre et ses reflets de bord doivent rester dehors.
- `caustique` : 10 px de marge autour des filets de lumière, sans mordre sur l'objet qui les projette. Si une limite nette entre ombre et soleil traverse la zone, la couvrir d'un `cache` fin (5 px de part et d'autre) : les filets y restent accrochés et la limite ne bave pas.
- `fenetre`, `lumiere`, `flamme` : 10 à 20 px suffisent, les bords sont très fondus.
- `ciel` : 2 px au plus le long des reliefs et des toits, en restant dans le ciel. Le ciel est prolongé derrière les reliefs : un nuage passe derrière eux sans trace. Antennes, fils et branches fines devant le ciel : un `cache` s'ils sont peu nombreux, sinon refuser.
- `feuillage`, `herbe` pour vent-feuillage : 10 px suffisent, contour un peu large, car le mouvement s'éteint dans une bande de 20 px autour. Le `cache` du tronc et des grosses branches, lui, se trace à 3 px près. (Pour lumiere-ambiante, garder les 2 px.) Le tri entre la plante et ce qu'on voit derrière est fait par `labo/matiere.js`, d'après la couleur, la clarté et la forme : inutile de contourner chaque trou de ciel. En revanche, laisser hors de la zone un objet roux, doré ou vert vif (toit de tuiles, meule, voiture), ou le couvrir d'un `cache`.
- `chaud` : 5 px, à l'intérieur du récipient. Un objet qui passe devant la vapeur (anse, cuillère, main) : un `cache` à 2 px.
- `flamme` pour flamme-bougie : contour à 3 px, mais surtout `axe` à 2 px : la mèche doit tomber sur la vraie mèche, elle sert de point fixe.
- `sol` : 3 px, sans mordre sur les bordures de trottoir, les roues ou les pieds. Un polygone par niveau (chaussée, puis chaque trottoir). `pluie` : aucune précision nécessaire, sauf au bord d'un auvent (5 px).
- `plan` : 2 à 3 px le long de la crête, qui découpe la brume. Les bords cachés par un plan plus proche n'ont pas d'importance. Quatre à huit plans, avec des `distance` espacées d'au moins 0,08 ; le ciel n'est pas un plan.
- Un point à chaque changement de direction : 30 à 45 points pour une berge découpée, 20 à 40 pour un filet, 4 pour un carreau, 40 à 130 pour une crête boisée.
- Zone coupée par le cadre : poser les points exactement sur 0 ou 1. L'effet continue alors jusqu'au bord.

## Consigne à donner à l'IA

> Tu regardes une photo de {largeur} × {hauteur} px. Décris les zones qui peuvent s'animer de façon réaliste, en JSON, sans aucun texte autour :
> `{"version":1,"effets":[{"id":"eau-lac","confiance":0.9,"raison":"…"}],"refus":[{"id":"vin-verse","raison":"…"}],"zones":[{"type":"eau","points":[[x,y],…],"horizon":0.62}]}`
>
> 1. Coordonnées de 0 à 1, origine en haut à gauche, 4 décimales. Types permis : eau, liquide, surface, filet, caustique, reflet, fenetre, lumiere, feuillage, herbe, flamme, ciel, plan, chaud, sol, pluie, cache.
> 2. Avant de tracer un contour, agrandis la zone (recadrage × 3 ou × 4, avec une grille graduée) et relève les coordonnées sur l'agrandissement. Ne les estime jamais sur l'image entière.
> 3. Suis le bord réel à 2 px près, en restant à l'intérieur de la matière. Tout ce qui est solide reste dehors : berge, rochers, herbes, paroi du verre, goulot, montants de fenêtre.
> 4. Un objet devant la zone : ajoute une zone `cache`. Le bord d'un verre qui passe devant un filet : une zone `reflet`.
> 5. Eau, sol et ciel : donne `horizon`. Filet : donne `axe`, de la source vers l'impact. Flamme : donne `axe`, la mèche puis la pointe. Plan : donne `distance`, de 0 (tout près) à 1 (le plus loin), et descends le polygone jusqu'au bas de l'image. Plante isolée : donne `pied`.
> 6. Dessine tes polygones sur la photo, regarde le résultat, corrige, et recommence jusqu'à ce qu'aucun ne déborde.
> 7. Ne propose un effet que si la photo le montre vraiment. Dans le doute, refuse et explique pourquoi en une phrase.

`effets` et `refus` servent à l'interface ; les effets ne lisent que `zones`.

## Quand refuser

- **eau-lac** : cascade, torrent, vagues qui déferlent, vue du dessus, eau sous 5 % de la hauteur, berge cachée par trop d'herbes ou de branches pour être suivie. Un miroir parfait passe très bien, avec une intensité basse.
- **eau-verre** : liquide opaque ou mousseux, glaçons, récipient tenu à la main, volume de moins de 80 px de large. Sans caustique visible, ne pas en inventer.
- **vin-verse** : filet de moins de 10 px de large, flou de mouvement, gouttes séparées, éclaboussures en l'air, filet uni sans aucun reflet (rien ne montrerait le mouvement). Le filet est détaché du décor et ondule sur ses bords, sauf à la sortie du goulot et au point de chute.
- **lumiere-ambiante** : flash direct, ciel seul, photo de nuit sans lampe visible, image déjà très contrastée avec des blancs brûlés partout.
- **ciel-nuages** : ciel uniforme (bleu pur ou gris sans relief, rien ne montrerait le mouvement), ciel sous 15 % de l'image, reflet du ciel dans l'eau bien visible (il resterait fixe), soleil dans le cadre, nombreux fils ou branches devant.
- **vent-feuillage** : plante artificielle ou taillée au cordeau, feuillage flou d'arrière-plan seul, fleurs coupées dans un vase, photo d'intérieur sans ouverture, personne ou animal devant les herbes sans `cache` possible.
- **vapeur** : plat froid, boisson glacée, vapeur déjà visible sur la photo (elle resterait figée derrière la nouvelle), fond presque blanc au-dessus de la source (la vapeur ne s'y verrait pas), source de moins de 60 px de large.
- **flamme-bougie** : flamme de moins de 25 px de haut, ampoule électrique (prendre lumiere-ambiante), feu de cheminée ou gerbe de flammes, flamme derrière un verre gravé, objet net à moins d'une demi-flamme de la mèche.
- **pluie** : plein soleil avec des ombres nettes, sol sec, neige, intérieur sans fenêtre. Sans sol mouillé visible, `pluie` seule convient si le ciel est couvert.
- **brume** : scène d'intérieur, un seul plan, plein soleil de midi, plans impossibles à séparer (forêt dense vue de près), brume épaisse déjà présente.
- **ciel-nuages** : ciel voilé ou couvert, sans nuage nettement détaché.
- **Tous** : dessin au trait ou capture d'écran, texte ou visage dans la zone à animer, image de moins de 600 px de large.
