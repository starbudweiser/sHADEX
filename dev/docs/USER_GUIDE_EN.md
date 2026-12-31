# sHADEX: user guide

Version 1.0.1. macOS 15 or later, Apple silicon. DESKTOP MAC TOOLKIT.

sHADEX lets you try interface effects, tune them and reuse them in your projects.

## Install

Download the zip from the latest release, unzip it and drag sHADEX into Applications. The app is notarized and checks for updates by itself.

## The Workshop

![Main window](img/atelier-en.png)

- On the left, the 102 effects in folding themes: Text, Data, Blur, Transition, Light, 3D relief, Particles, Material, Feedback, Photos, Lab.
- Above the list, the search field (⌘F) takes an effect name or a need in plain words, such as "you can't tell the list continues". The star keeps an effect in your favorites, shown when you click the empty field.
- In the middle, the stage where the effect runs live.
- On the right, the settings (applied and saved at once), then the details: purpose, cost idle and running, graphics, reduced motion.
- Below the stage, the "Ask the AI" field opens the "Use in…" sheet with your sentence.

Buttons: Default, Replay, Use in…, Export code, plus My photo… for photo effects.

For blur and depth behind panels, click the stage to open or close the panel. The five pixel clouds have an image button on the stage, so you can start from your own picture or icon. In the sand theme, an effect made for dark only shows a moon.

![Search by need](img/recherche-en.png)

## The Catalog

![Catalog](img/catalogue-en.png)

Hover a thumbnail to play the effect, click it to open its panel.

![Detail panel](img/fiche-en.png)

Drag the panel's top bar to change its height. You can pick how it enters (Depth, Simple slide, None), collapse it or close it.

## The Checkup

![Checkup](img/ordonnance-en.png)

Drop a screenshot of your app, pick its project if you want the agent to read the code too, then click Analyze. It changes nothing. Allow one to two minutes.

- On the left, a simplified copy of the screen where the suggested effects really run. "Before" and "After" switch between the two, and the numbers match the list.
- On the right, each problem found, the effect that solves it, and the animations to remove if the code has any. Uncheck what you don't want.
- Motion load estimates what moves without being asked.

"Add the checked effects" prepares the request for the agent, with the usual approval. Some effects have no preview on the copy: "See in the Workshop" opens them. The last checkup is kept.

Without an agent, copy the prompt, give it to another AI with the screenshot and paste its answer. "See an example" shows a ready-made checkup.

## The Signature

![Signature](img/signature-en.png)

Four sliders (tempo, springiness, warmth, range) tune the effects of an app together. Six effects play in the middle so you can judge. Start from one of the four presets, adjust, then save under a name.

"Take it with you" gives the signature as CSS, SwiftUI or a prompt for an AI. "Use in…" hands it to the agent. Your Workshop settings stay as they are.

## My photo

![My photo](img/photo-en.png)

1. Pick a picture (scaled down to 1,600 px for the test).
2. Click Analyze: Claude Code or Codex reads a copy of the picture and says which zones to animate. Allow one to two minutes.
3. Without an agent, copy the prompt, give it to another AI with the picture, paste the answer and click Apply.

If the picture does not suit the effect, the app says why. What the agent reads goes through its provider.

## Add an effect to an app

![The request](img/utiliser-en.png)

1. Use in…, then choose the app, or "Add an app…" and point to the project folder.
2. Say what it is for.
3. "Send to agent", or "Copy request".

![The proposal](img/accord-en.png)

The agent (Claude Code, otherwise Codex) works on a temporary copy of the project, without dependencies or build folders, up to 500 MB and 20,000 files. You see the affected files before anything changes.

- Apply writes the files and keeps the originals. If a file changed since the copy, nothing is written.
- "Undo changes" restores them while the message is on screen, unless a file was edited since. The originals stay in `~/Library/Application Support/sHADEX/annulations/`.

## Export the code

![Export](img/exporter-en.png)

Your settings are included in the code. Four formats:

- SwiftUI: a component to paste, its demo and, for a few effects, a Metal file. macOS 15 and iOS 18 or later. The ten photo effects only exist in the web version; the app says so and gives a lead, in French.
- React: a TypeScript component, an example and the effect module, with no library to add.
- Web: the module, what it depends on and an example page.
- For an AI: the instructions and all the code, in a single text.

"Save…" writes one file, or a new folder when there are several. The demo pictures are not included. Code comments are in French.

## Command line and agents

In Settings, "Install" puts `shadex` in `~/.local/bin`, "Connect" wires up Claude Code or Codex over MCP, and "Copy" gives the configuration for another agent.

| Command | MCP tool | What it does |
|---|---|---|
| `shadex list` | `shadex_list` | lists the effects |
| `shadex find <need>` | `shadex_find` | finds the effects that answer a need |
| `shadex show <id>` | `shadex_get` | details, settings, code |
| `shadex set <id> key=value` | `shadex_set` | adjusts an effect |
| `shadex preview <id> [image.png]` | `shadex_screenshot` | captures the window |
| `shadex apply <id> <app> [goal]` | `shadex_apply` | adds the effect, with approval |
| `shadex apps` | `shadex_apps` | declared apps |
| `shadex mcp` | | starts the MCP server |

The app starts in the background if needed. It only listens on this Mac, with a new token at each launch. A request from an outside agent always waits for your approval.

## Settings

![Settings](img/reglages-en.png)

- Theme (match the Mac, dark, sand) and language (French, English, Spanish, Italian).
- Highly legible font, text up to 150%, interface from 90 to 150% (⌥+, ⌥−, ⌥0).
- sHADEX's own animations (logo, cascade, blur, grain, lists, panel entrance), each can be turned off.
- "Ask me before every change", on by default. Off, the requests you make in the window apply directly.
- "Install updates automatically", off by default.

Animated photos and clouds stop when the window is inactive, and the macOS reduced-motion setting is respected.

## License

Code under the MIT license: github.com/starbudweiser/sHADEX. The demo pictures, generated with FLUX and LTX, keep those models' licenses. Optional support: github.com/sponsors/starbudweiser.
