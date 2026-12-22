/* Écrans détaillés Flat Mat : décore la maquette commune selon l'état choisi. */
await import("./maquettes.js");

const $ = (s, r = document) => r.querySelector(s);
const fen = $(".fen"), dlg = $(".utiliser");
const el = (h) => { const t = document.createElement("template"); t.innerHTML = h.trim(); return t.content.firstChild; };
const vue = (v) => $(`.bascule [data-v="${v}"]`).click();

const echange = (corps) => el(`<div class="echange"><div class="demande">Ajoute « Flou derrière les panneaux » à Appli A, sur la fenêtre de confirmation.</div>${corps}</div>`);
const feuilleReglages = () => el(`<div class="voile"><div class="feuille"><h2>Réglages de sHADEX</h2>
<div class="groupe">
<div class="ligne"><span>Thème</span><select><option>Comme le Mac</option></select></div>
<div class="ligne"><span>Langue</span><select><option>Français</option><option>English</option><option>Español</option><option>Italiano</option></select></div>
<div class="ligne"><span>Police très lisible</span><span class="inter" style="background:var(--control-strong);transform:scaleX(-1)"></span></div>
<div class="ligne"><span>Taille du texte</span><select><option>100 %</option></select></div>
<div class="ligne"><span>Taille de l'interface<small>⌥+ / ⌥− / ⌥0</small></span><select><option>100 %</option></select></div></div>
<div class="groupe">
<div class="ligne"><span>Claude Code<small>Trouvé sur ce Mac</small></span><button class="b">Retirer</button></div>
<div class="ligne"><span>Codex<small>Trouvé sur ce Mac</small></span><button class="b pri">Connecter</button></div>
<div class="ligne"><span>Commande shadex<small>~/.local/bin/shadex</small></span><button class="b">Installer</button></div>
<div class="ligne"><span>Demander mon accord avant chaque changement</span><span class="inter"></span></div></div>
<div class="groupe">
<div class="ligne"><span>Installer les mises à jour automatiquement</span><span class="inter"></span></div>
<div class="ligne"><span>sHADEX 1.0.0</span><button class="b">Vérifier</button></div></div>
<div class="pied"><button class="b pri" data-fermer>Terminé</button></div></div></div>`);

const ECRANS = [
  ["Atelier", "Fenêtre par défaut, 1160 × 720.", () => vue("A")],
  ["Catalogue", "Toutes les vignettes en direct.", () => vue("B")],
  ["Fiche", "Catalogue : un clic fait monter la fiche et ses réglages.", () => { vue("B"); document.querySelectorAll(".vig")[3].click(); }],
  ["Fenêtre réduite", "Taille minimale, 900 × 560 : la scène perd sa barre latérale.", () => { vue("A"); fen.classList.add("reduit"); window.dispatchEvent(new Event("resize")); }],
  ["Utiliser dans…", "La demande composée : copier, ou confier à l'agent.", () => { vue("A"); [...fen.querySelectorAll("button")].find((b) => b.textContent === "Utiliser dans…").click(); }],
  ["Agent au travail", "Toute attente a une barre et un bloc coloré ; on peut arrêter.", () => { vue("A"); fen.append(echange(`<div class="bloc attente"><b>L'agent lit Appli A…</b><p>Étape 2 sur 4 : repérer la fenêtre de confirmation.</p><div class="barre"><i></i></div></div><div class="pied"><button class="b" data-fermer>Arrêter</button></div>`)); }],
  ["Accord", "Aucun fichier d'un autre projet n'est modifié sans votre accord.", () => { vue("A"); fen.append(echange(`<div class="bloc"><b>2 fichiers à modifier dans Appli A</b><p>Rien n'est encore changé. Une copie des fichiers est gardée pour annuler.</p><ul class="fichiers"><li>src/fx/flou.css · nouveau</li><li>src/Confirmation.tsx · 6 lignes ajoutées</li></ul></div><div class="pied"><button class="b" data-fermer>Refuser</button><button class="b pri" data-fermer>Appliquer</button></div>`)); }],
  ["Erreur", "Aucun agent trouvé : quoi faire, sans excuses.", () => { vue("A"); fen.append(echange(`<div class="bloc erreur"><b>Aucun agent sur ce Mac</b><p>Installez Claude Code ou Codex, puis branchez-le dans les réglages. La demande reste copiable.</p></div><div class="pied"><button class="b" data-fermer>Copier la demande</button><button class="b pri" data-reglages>Ouvrir les réglages</button></div>`)); }],
  ["Réglages", "Feuille : apparence, agents et MCP, mises à jour.", () => { vue("A"); fen.append(feuilleReglages()); }],
  ["Menu", "Menu de l'appli dans la barre de macOS (dessiné ici).", () => { vue("A"); fen.append(el(`<div class="menu"><div>À propos de sHADEX</div><div>Rechercher les mises à jour…</div><hr><div class="on">Réglages…<span>⌘,</span></div><div>Brancher un agent…</div><hr><div>Masquer sHADEX<span>⌘H</span></div><div>Quitter sHADEX<span>⌘Q</span></div></div>`)); }],
];

let courant = 0;
/* la maquette commune redessine son bandeau à chaque changement : on le rhabille */
function habiller() {
  $(".etat", fen)?.replaceWith(el(`<button class="b" data-reglages>Réglages</button>`));
  $(".legende").textContent = ECRANS[courant][1];
}
fen.addEventListener("rendu", habiller);
function montrer(i) {
  courant = i;
  if (dlg.open) dlg.close();
  fen.classList.remove("reduit");
  ECRANS[i][2]();
  habiller();
  document.querySelectorAll(".etats button").forEach((b, j) => b.classList.toggle("on", j === i));
}

ECRANS.forEach(([nom], i) => {
  const b = el(`<button>${nom}</button>`);
  b.onclick = () => montrer(i);
  $(".etats").append(b);
});
fen.addEventListener("click", (e) => {
  if (e.target.closest("[data-reglages]")) montrer(ECRANS.findIndex((x) => x[0] === "Réglages"));
  else if (e.target.closest("[data-fermer]")) montrer(0);
});
$('[data-u="confier"]').onclick = () => montrer(ECRANS.findIndex((x) => x[0] === "Agent au travail"));
document.querySelectorAll('[data-k="theme"] button').forEach((b) => b.addEventListener("click", () => montrer(courant)));
$('[data-k="design"] button').click();
montrer(0);
