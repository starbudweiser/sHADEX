# sHADEX

## About

sHADEX is a Mac app to try, tune and reuse interface effects (blur, depth, light, transitions). One hundred and two effects run live, each with its settings and a card that says what it is for and what it costs. An already installed agent (Claude Code or Codex) can add an effect to one of your projects: it works on a copy, and nothing changes until you press Apply. You can turn that confirmation off in Settings for the requests you make in the window; a request from an outside agent always asks. The `shadex` command and its MCP server give agents the same controls. No API key is needed.

## Install

Download the zip from the latest release, unzip it and drop sHADEX into your Applications folder. macOS 15 or later, Apple silicon. The app is notarized and checks for updates by itself.

## En français

- Atelier et Catalogue, thèmes sombre et sable, français, anglais, espagnol et italien.
- « Utiliser dans… » : copiez la demande ou confiez-la à l'agent. Vous acceptez ou refusez les changements, et vous pouvez les annuler. Cette demande d'accord peut être coupée dans les Réglages pour vos propres demandes ; celle d'un agent extérieur la garde toujours.
- Ligne de commande : `shadex help`. Installez-la depuis Réglages, où vous branchez aussi l'agent (MCP).
- Construire : `./build_app.sh` (version de développement : `DEV=1 ./build_app.sh`).

Dossiers : `effets/` (un module par effet), `labo/` (scène d'essai), `interface/`, `mac/`, `maquettes/`, `dev/`.

## Support / Soutenir

[♥ Support the project](https://github.com/sponsors/starbudweiser)

## Images de démonstration / Demo images
Les illustrations de `labo/illustrations/` sont générées avec FLUX (licence non commerciale) et LTX (licence LTX-2 Community) ; la licence MIT couvre le code, pas ces images.
The pictures in `labo/illustrations/` were generated with FLUX (non-commercial licence) and LTX (LTX-2 Community licence); the MIT licence covers the code, not these pictures.
