# sHADEX : architecture proposée (à valider)

## Modules
| Module | Rôle |
|---|---|
| `effets/<id>/` | Source unique d'un effet : `effet.js` (fiche, paramètres, montage) et `swiftui.swift` |
| `labo/` | Scène de test et moteur (monter, régler, mesurer) |
| `interface/` | Vues Atelier et Catalogue, feuilles, textes en 4 langues |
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
- **Demander à l'IA** : la zone de dialogue lance l'agent déjà installé (Claude Code, Codex) dans le dossier de l'appli cible. Aucune clé d'API. L'agent propose, vous appliquez ou refusez.

## Commandes et outils MCP
| CLI | MCP | Effet |
|---|---|---|
| `shadex list` | `shadex_list` | Liste des effets |
| `shadex show <id>` | `shadex_get` | Fiche, paramètres, code |
| `shadex set <id> cle=valeur` | `shadex_set` | Règle un effet |
| `shadex preview <id>` | `shadex_screenshot` | Capture de la scène |
| `shadex apply <id> <appli>` | `shadex_apply` | Prépare l'ajout ; accord demandé dans la fenêtre |
| `shadex apps` | `shadex_apps` | Applis cibles |

## Accord
La lecture est libre. Toute écriture dans un autre projet attend « Appliquer », avec une copie des fichiers pour annuler.

## Ordre de fabrication
1. Fenêtre Mac, Atelier et Catalogue, les 8 effets, réglages enregistrés.
2. CLI et MCP.
3. Zone IA, accord, annulation.
4. SwiftUI par effet, mesures CPU, nouveaux effets.

Dès la version 1 : 4 langues, mise à jour automatique, À propos, police très lisible, taille du texte et de l'interface.
