# sHADEX : architecture

## Modules
| Module | Rôle |
|---|---|
| `effets/<id>/` | Source unique d'un effet : `effet.js` (fiche, paramètres, montage), `swiftui.swift` et parfois `swiftui.metal` (contrat : `CONTRAT_SWIFTUI.md`) |
| `labo/` | Scène de test et moteur (monter, régler, mesurer) |
| `interface/app.js` | Vues Atelier et Catalogue, feuilles, conversation avec l'agent |
| `interface/recherche.js` | Besoin écrit → effets (mots de la fiche, table de besoins en 4 langues), sans réseau |
| `interface/export.js` | Code SwiftUI, React, Web ou demande pour une IA, réglages repris (repères `// sx:cle`) |
| `interface/ordonnance.js` | Analyse d'une capture : consigne, réponse JSON contrôlée, écran assaini par liste blanche, effets posés dessus (`POSES`) |
| `interface/signature.js` | Quatre curseurs → réglages de chaque effet selon la nature de ses paramètres |
| `interface/i18n.js`, `outils.js` | Textes en 4 langues, petits outils partagés |
| `mac/Sources/` | Fenêtre Swift, WKWebView, menus, réglages, mises à jour, serveur local, agents |
| `mac/cli/shadex` | Ligne de commande et serveur MCP (`shadex mcp`) |

Les fichiers web sont embarqués dans l'appli et servis par un schéma `shadex://` (les modules ne se chargent pas en `file://`). Aucun accès au réseau, sauf la recherche de mises à jour.

## Données
`~/Library/Application Support/sHADEX/`
- `reglages.json` : préférences de l'appli.
- `effets.json` : réglages enregistrés par effet.
- `applis.json` : applis cibles (nom, dossier du projet), ajoutées par vous.
- `controle.json` : port et jeton tirés à chaque lancement, lisibles par vous seul.
- `annulations/` : copies des fichiers avant chaque modification.

## Flux
- **Essayer** : interface → moteur → effet. Réglage appliqué en direct puis enregistré.
- **Piloter** : agent → `shadex mcp` → `127.0.0.1` avec jeton → appli. L'appli démarre en arrière-plan si besoin.
- **Ordonnance** : capture (et projet, en lecture seule) → agent → JSON → `valider()`. Rien de la réponse n'est exécuté : balises, styles et attributs hors liste sont retirés.
- **Demander à l'IA** : la zone de dialogue lance l'agent déjà installé (Claude Code, Codex) dans le dossier de l'appli cible. Aucune clé d'API. L'agent propose, vous appliquez ou refusez.

## Commandes et outils MCP
| CLI | MCP | Effet |
|---|---|---|
| `shadex list` | `shadex_list` | Liste des effets |
| `shadex find <besoin>` | `shadex_find` | Effets qui répondent à un besoin |
| `shadex show <id>` | `shadex_get` | Fiche, paramètres, code |
| `shadex set <id> cle=valeur` | `shadex_set` | Règle un effet |
| `shadex preview <id>` | `shadex_screenshot` | Capture de la scène |
| `shadex apply <id> <appli>` | `shadex_apply` | Prépare l'ajout ; accord demandé dans la fenêtre |
| `shadex apps` | `shadex_apps` | Applis cibles |

## Accord
La lecture est libre. Toute écriture dans un autre projet attend « Appliquer », avec une copie des fichiers pour annuler.

## Contrôles
| Commande | Vérifie |
|---|---|
| `node dev/tools/banc.mjs <id>` | un effet web : contrat, planche sombre, sable et vignette |
| `dev/tools/banc_swift.sh <id>` | un effet SwiftUI : compile Mac et iPhone, planche |
| `node dev/tools/banc_export_swift.mjs` | tous les exports SwiftUI ensemble, réglages changés |
| `node dev/tools/banc_vues.mjs` | les vues dans 4 langues, 2 thèmes, 2 tailles : erreurs, textes tronqués |
| `python3 dev/tools/collisions.py` | noms partagés entre effets |
