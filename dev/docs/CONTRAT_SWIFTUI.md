# Écrire la version SwiftUI d'un effet

Fichier : `effets/<id>/swiftui.swift`, avec `effets/<id>/swiftui.metal` si un shader est indispensable. sHADEX l'exporte tel quel : c'est du code que quelqu'un colle dans son projet. Modèle : `effets/flou-arriere-plan/swiftui.swift`.

## Structure
1. `import SwiftUI` seul (pas d'AppKit ni d'UIKit, sauf `#if canImport` indispensable et court).
2. En-tête de deux lignes `///` : nom de l'effet suivi de « (sHADEX) », puis ce qu'il fait.
3. Le composant réutilisable : `ViewModifier` avec une extension `View`, ou une `View` générique qui reçoit le contenu de l'utilisateur. Jamais une démo figée : on doit pouvoir y mettre ses propres vues, valeurs ou textes.
4. `// MARK: - Essai`, puis `struct Essai: View` : la démonstration, interactive, la plus proche possible de la scène web, et `#Preview { Essai() }`. Tout ce qui ne sert qu'à l'essai est sous ce repère (l'export peut le retirer) et porte un nom qui commence par `Essai`.

## Réglages
Chaque paramètre de la fiche (`parametres` dans `effet.js`) est une propriété avec sa valeur par défaut, sur UNE ligne, suivie d'un repère que l'export remplace par le réglage en cours :
```swift
var flou: Double = 1 // sx:flou
var duree: Double = 0.44 // sx:duree/1000      (paramètre en millisecondes, propriété en secondes)
var aide = true // sx:aide
var couleur = Color(red: 0.984, green: 0.749, blue: 0.141) // sx:couleur
```
Un repère par paramètre, tous présents, avec les mêmes valeurs par défaut que la fiche. Un paramètre qui n'a pas de sens en natif est omis, avec un commentaire d'une ligne en tête.

## Exigences
- Swift 6, sans avertissement, macOS 15 et iOS 18. Aucune dépendance.
- Même comportement que la version web : mêmes temps, mêmes courbes, même sens, mêmes états. Lire `effet.js` en entier avant d'écrire.
- `@Environment(\.accessibilityReduceMotion)` respecté : état final sans animation.
- Sombre et clair (`colorScheme` ou couleurs sémantiques). Accent chaud `Color(red: 0.984, green: 0.749, blue: 0.141)` par défaut, jamais de bleu.
- Rien ne tourne au repos : pas de `TimelineView(.animation)` permanent (le mettre en pause dès que rien ne bouge).
- Accessibilité : un élément actionnable est un `Button` ou porte ses traits et son libellé.
- Noms de types propres à l'effet, en français comme dans l'exemple ; aides `private` ou `fileprivate`. Fonctions Metal préfixées `shadex`.
- 60 à 180 lignes, commentaires sobres en français.
- Metal seulement si SwiftUI (Canvas, `mask`, `MeshGradient`, `visualEffect`, `TextRenderer`…) ne suffit pas.

## Contrôle
`dev/tools/banc_swift.sh <id> ["scénario"]` compile pour les deux systèmes, joue l'essai hors de l'écran (survol, clic, glisser) et enregistre `dev/work/essais/swift/<id>/planche.png`. Regarder la planche, et la comparer à la version web (`node dev/tools/banc.mjs <id>`).

Un effet qu'on ne peut pas rendre fidèlement n'a pas de fichier SwiftUI : l'appli le signale et propose la version web. Mieux vaut absent qu'approximatif.
