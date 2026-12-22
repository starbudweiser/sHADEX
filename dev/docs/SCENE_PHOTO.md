# Décrire une photo pour l'animer

Les effets de la section Photos ne connaissent aucune image. Ils reçoivent une photo et une **scène** : un JSON qui dit où se trouvent l'eau, le liquide, la lumière. `labo/photo.js` en tire les masques, et tout pixel hors zone garde la valeur exacte de la photo (seule la lumière ambiante agit sur l'image entière).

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
| `horizon` | `eau` : hauteur `y` de l'horizon, là où le plan d'eau disparaîtrait à l'infini. Toujours au-dessus de la berge la plus lointaine |
| `axe` | `filet` : ligne centrale, de la source vers l'impact, 5 à 15 points. Obligatoire |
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
| `lumiere` | endroits où tombe ce jour (mur, sol, meubles), en gros | lumiere-ambiante |
| `feuillage` | feuilles floues vues par la fenêtre, un polygone par carreau | lumiere-ambiante |
| `flamme` | bougie, ampoule, lampe : la source seulement, le halo est ajouté | lumiere-ambiante |
| `cache` | objet opaque devant une zone : barque, main, tige, pied de table. Il est retiré de toutes les zones | tous |

| Effet | Il lui faut |
|---|---|
| eau-lac | `eau` |
| eau-verre | `liquide` ou `caustique` |
| vin-verse | `filet` |
| lumiere-ambiante | `fenetre`, `lumiere` ou `flamme` |

## Précision attendue

- `eau`, `filet`, `surface`, `feuillage`, `reflet` : 2 px au plus pour une image de 1024 px de large. En cas de doute, rester **à l'intérieur** : un liseré immobile de 2 px ne se voit pas, un morceau de berge qui ondule se voit tout de suite.
- `liquide` : rentrer de 8 à 12 px par rapport à la paroi. Le verre et ses reflets de bord doivent rester dehors.
- `caustique` : 10 px de marge autour des filets de lumière, sans mordre sur l'objet qui les projette. Si une limite nette entre ombre et soleil traverse la zone, la couvrir d'un `cache` fin (5 px de part et d'autre) : les filets y restent accrochés et la limite ne bave pas.
- `fenetre`, `lumiere`, `flamme` : 10 à 20 px suffisent, les bords sont très fondus.
- Un point à chaque changement de direction : 30 à 45 points pour une berge découpée, 20 à 40 pour un filet, 4 pour un carreau.
- Zone coupée par le cadre : poser les points exactement sur 0 ou 1. L'effet continue alors jusqu'au bord.

## Consigne à donner à l'IA

> Tu regardes une photo de {largeur} × {hauteur} px. Décris les zones qui peuvent s'animer de façon réaliste, en JSON, sans aucun texte autour :
> `{"version":1,"effets":[{"id":"eau-lac","confiance":0.9,"raison":"…"}],"refus":[{"id":"vin-verse","raison":"…"}],"zones":[{"type":"eau","points":[[x,y],…],"horizon":0.62}]}`
>
> 1. Coordonnées de 0 à 1, origine en haut à gauche, 4 décimales. Types permis : eau, liquide, surface, filet, caustique, reflet, fenetre, lumiere, feuillage, flamme, cache.
> 2. Avant de tracer un contour, agrandis la zone (recadrage × 3 ou × 4, avec une grille graduée) et relève les coordonnées sur l'agrandissement. Ne les estime jamais sur l'image entière.
> 3. Suis le bord réel à 2 px près, en restant à l'intérieur de la matière. Tout ce qui est solide reste dehors : berge, rochers, herbes, paroi du verre, goulot, montants de fenêtre.
> 4. Un objet devant la zone : ajoute une zone `cache`. Le bord d'un verre qui passe devant un filet : une zone `reflet`.
> 5. Eau : donne `horizon`. Filet : donne `axe`, de la source vers l'impact.
> 6. Dessine tes polygones sur la photo, regarde le résultat, corrige, et recommence jusqu'à ce qu'aucun ne déborde.
> 7. Ne propose un effet que si la photo le montre vraiment. Dans le doute, refuse et explique pourquoi en une phrase.

`effets` et `refus` servent à l'interface ; les effets ne lisent que `zones`.

## Quand refuser

- **eau-lac** : cascade, torrent, vagues qui déferlent, vue du dessus, eau sous 5 % de la hauteur, berge cachée par trop d'herbes ou de branches pour être suivie. Un miroir parfait passe très bien, avec une intensité basse.
- **eau-verre** : liquide opaque ou mousseux, glaçons, récipient tenu à la main, volume de moins de 80 px de large. Sans caustique visible, ne pas en inventer.
- **vin-verse** : filet de moins de 10 px de large, flou de mouvement, gouttes séparées, éclaboussures en l'air, filet uni sans aucun reflet (rien ne montrerait le mouvement). Le contour du filet reste celui de la photo : s'il est très déchiqueté, l'arrêt se voit.
- **lumiere-ambiante** : flash direct, ciel seul, photo de nuit sans lampe visible, image déjà très contrastée avec des blancs brûlés partout.
- **Tous** : dessin au trait ou capture d'écran, texte ou visage dans la zone à animer, image de moins de 600 px de large.
