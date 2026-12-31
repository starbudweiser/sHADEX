# Écrire un effet

Un effet = un seul fichier `effets/<id>/effet.js`, autonome (aucune dépendance), qui exporte `effet`. Modèles : `effets/relief-cartes/effet.js` (curseur), `effets/entree-cascade/effet.js` (entrée).

```js
export const effet = {
  id, version: 1, nom, famille, resume, role, usages: [], origine: "sHADEX", themes: ["sombre","clair"], cibles: [],
  parametres: [{ cle, nom, type: "plage"|"couleur"|"interrupteur", min, max, pas, defaut, unite }],   // 2 à 5
  cout: { repos, actif, gpu }, mouvementReduit, swift: { piste, fichier: "swiftui.swift" },
  textes: { en: { nom, resume, role, usages, cout: {repos,actif,gpu}, mouvementReduit, parametres: {cle: nom} }, es: {…}, it: {…} },
  vue: { html, css, repos?(racine), jouer?(racine), force?: {}, viser?: [x, y] },
  monter(racine, reglages, ctx) → { regler(partiel), rejouer?(), detruire() }
};
// ctx = { mouvementReduit: () => bool, theme: () => "sombre"|"clair", compter: (ms) => void }
```
`famille` : "flou", "transition", "shader", "lumière", "relief 3D", "particules", "matière", "texte", "données" ou "retour".

## La vue (ce que l'utilisateur voit)
- UN seul objet, grand et lisible, qui montre le comportement de l'effet. Pas de fausse interface (ni menu, ni barre).
- La même `vue` sert en vignette (environ 260 × 190 px) et en grand (environ 600 × 400 px). `racine` est un `div.vg.vg-<id>` (plus `.grande` en grand) qui remplit la case et centre son contenu en flex ; `racine` porte elle-même les classes posées par `monter`.
- `html` : contenu de `racine`. `css` : injectée une fois, sélecteurs préfixés `.vg-<id>`, tailles en plus grand sous `.vg-<id>.grande`. Couleurs par les variables Socle : --bg --surface --surface-raised --control --control-strong --border --text --text-strong --text-muted --accent-fill --action --success. Textes dans l'objet : aucun (des barres en aplat à la place), sauf un chiffre, ou quand l'effet porte sur du texte : `data-mot="cle"` dans le html et `vue.mots = { fr: { cle }, en, es, it }`, posés avant `monter`.
- `repos(racine)` : état montré sans interaction. `jouer(racine)` : ce qui se passe au survol de la vignette et sur « Rejouer ». Sans `jouer`, `rejouer()` de l'instance est appelé. `force` : réglages accentués pour la vignette seulement. `viser` : [x, y] en fractions, position du curseur simulé sur `[data-fx-carte]`.
- `monter` écoute sur `racine` et vise ses éléments par `data-fx-*`.

## Qualité exigée
- Discret, doux, élégant : jamais tape-à-l'œil, rien qui clignote. Mouvements amortis, 150 à 700 ms, joués une fois.
- Rien ne tourne au repos (ni rAF, ni timer, ni animation infinie), sauf un indicateur d'attente, qui s'arrête dès la fin de l'attente.
- transform et opacity de préférence ; canvas ou WebGL seulement si indispensable, libéré dans `detruire`.
- `prefers-reduced-motion` : suivre `ctx.mouvementReduit()` et `[data-fx-reduit]`.
- `detruire()` retire tout : écouteurs, timers, classes, variables, canvas, style (compteur `injecter`, voir les modèles). Deux instances du même effet coexistent.
- Lisible en sombre et en sable.
- `swift.piste` : une vraie indication SwiftUI/Metal. Français d'abord, sans tiret cadratin ; traductions naturelles.

## Shaders et icône
- Shader : jamais de `getContext("webgl")` dans l'effet. Importer `import { dessiner } from "../../labo/gl.js";` (lire ce fichier) et dessiner dans un `<canvas>` 2D posé par l'effet, seulement quand quelque chose change (montage, réglage, redimensionnement via ResizeObserver, curseur, « Rejouer »), avec un rAF qui s'arrête dès que le mouvement est fini. Taille du canvas plafonnée à 700 px de large (mise à l'échelle par CSS).
- `icone` : champ de la fiche, contenu d'un SVG 24 × 24 au trait (`<path …/>`, `<rect …/>`, `<circle …/>`), couleur héritée, explicite à 16 px.
- L'état de repos doit déjà montrer l'effet (vignette parlante sans survol).

## Règle de sélection (Stéphan, 22/12/2026)
Un effet n'entre au catalogue que s'il sert l'interface : son apparence, son utilisation, la lisibilité ou l'ergonomie. Pas de démonstration technique (objets 3D sur un sol, matières spectaculaires, simulations). La `vue` montre l'effet sur un élément d'interface reconnaissable (liste, champ, bouton, carte, en-tête, panneau).

## Laboratoire
Effets rarement vus, utiles à l'interface : ajouter `labo: true` à la fiche. La `vue` doit faire comprendre l'idée sans lire la fiche : `jouer(racine)` rejoue un scénario complet (curseur ou défilement simulés), `repos` montre déjà un état parlant.

## Section Photos
Effets appliqués à une photo ou une illustration : `photo: true`. Le shader lit la photo par `sampler2D` (voir labo/gl.js). Ils peuvent tourner en boucle, mais SEULEMENT quand l'image est visible (IntersectionObserver), la fenêtre active (document.hidden), et pendant le survol en vignette ; en grand, boucle à 30 images/s au plus, interrupteur « Animer » dans les paramètres ; mouvement réduit : image fixe. Canvas plafonné à 900 px.

## Banc d'essai (sans fenêtre)
`node dev/tools/banc.mjs <id> [<id>…]` contrôle la fiche, les traductions, l'arrêt au repos et `detruire()`, puis capture une planche (repos et 5 instants, sombre et sable, vignettes, mouvement réduit). `--plein <ms>` donne une image en grand, `--souris "0.2,0.5 0.8,0.5" [--clic]` passe un vrai curseur.

## Noms propres à chaque effet
Dans le Catalogue, tous les effets vivent dans la même page : une variable CSS, une classe, une `@property` ou un `@keyframes` porte toujours un nom propre à l'effet (`--fx-<effet>-…`). Une `@property` est globale : un nom court comme `--fx-o` change la valeur par défaut chez tous les autres.
