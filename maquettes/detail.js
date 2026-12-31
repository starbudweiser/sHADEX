/* La maquette affiche l'interface de l'appli elle-même : elle ne peut plus s'en écarter.
   Cette page joue la coque (applis, agents, version) et place l'interface dans chaque état. */
const prefs = { vue: "A", theme: "dark", langue: "fr", sel: "flou-arriere-plan" };
window.sxMaquette = {
  postMessage: async ({ cmd, args }) => {
    if (cmd === "pref") prefs[args.cle] = args.valeur;
    return cmd === "etat"
      ? { prefs: { ...prefs }, version: "1.1.0", applis: [{ nom: "Appli A", dossier: "/a" }], agents: [{ id: "claude", nom: "Claude Code", trouve: true }, { id: "codex", nom: "Codex", trouve: false }] }
      : {};
  },
};
const cadre = document.querySelector(".cadre"), iframe = cadre.querySelector("iframe"), outils = document.querySelector(".outils");
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
const demande = "Ajoute « Flou derrière les panneaux » à Appli A, sur la fenêtre de confirmation.";
const agent = (s, a) => s.w.sx.agent({ demande, appli: "Appli A", ...a });
const ECRANS = {
  "Besoin": { faire: (s) => { const i = s.d.querySelector(".cherche input"); i.value = "on ne voit pas que la liste continue"; i.dispatchEvent(new Event("input")); } },
  "Code": { faire: (s) => [...s.d.querySelectorAll("button")].find((b) => b.textContent === "Exporter le code").click() },
  "Ordonnance": { vue: "O" },
  "Ordonnance, exemple": { vue: "O", faire: (s) => [...s.d.querySelectorAll("button")].find((b) => b.textContent === "Voir un exemple").click() },
  "Signature": { vue: "S" },
  "Atelier": {},
  "Catalogue": { vue: "B" },
  "Fiche": { vue: "B", faire: (s) => s.d.querySelectorAll(".vig")[3].click() },
  "Fenêtre réduite": { taille: [900, 560] },
  "Utiliser dans…": { faire: (s) => [...s.d.querySelectorAll("button")].find((b) => b.textContent === "Utiliser dans…").click() },
  "Photos": { faire: (s) => [...s.d.querySelectorAll(".liste button")].find((b) => b.textContent.includes("Lac")).click() },
  "Ma photo…": { faire: async (s) => { [...s.d.querySelectorAll(".liste button")].find((b) => b.textContent.includes("Lac")).click(); await new Promise((r) => setTimeout(r, 300)); [...s.d.querySelectorAll("button")].find((b) => b.textContent === "Ma photo…").click(); } },
  "Agent au travail": { faire: (s) => agent(s, { phase: "attente", etape: "Read Confirmation.tsx" }) },
  "Accord": { faire: (s) => agent(s, { phase: "accord", fichiers: [{ chemin: "src/fx/flou.css", nouveau: true }, { chemin: "src/Confirmation.tsx", plus: 6, moins: 0 }] }) },
  "Erreur": { faire: (s) => agent(s, { phase: "sansAgent" }) },
  "Réglages": { faire: (s) => s.w.sx.ouvrirReglages() },
  "Menu": { menu: true },
};
let courant = "Atelier";

async function montrer(nom) {
  courant = nom;
  const e = ECRANS[nom];
  prefs.vue = e.vue ?? "A"; prefs.sel = "flou-arriere-plan";
  const [l, h] = e.taille ?? [1280, 800];
  cadre.style.width = `${l}px`; cadre.style.height = `${h}px`;
  cadre.style.zoom = Math.min(1, (window.innerWidth - 24) / l);
  cadre.querySelector(".menu")?.remove();
  for (const b of outils.children) b.classList.toggle("on", b.textContent === nom || b.dataset.theme === prefs.theme);
  await new Promise((r) => { iframe.onload = r; iframe.src = `../interface/index.html?${Date.now()}`; });
  const s = { w: iframe.contentWindow, d: iframe.contentDocument };
  while (!s.w.sx || !s.d.querySelector(".bandeau")) await attendre(50);
  await attendre(100);
  e.faire?.(s);
  if (e.menu) cadre.insertAdjacentHTML("beforeend", `<div class="menu"><div>À propos de sHADEX</div><div>Rechercher les mises à jour…</div><hr><div class="on">Réglages…<span>⌘,</span></div><hr><div>Masquer sHADEX<span>⌘H</span></div><div>Quitter sHADEX<span>⌘Q</span></div></div>`);
}
for (const nom of Object.keys(ECRANS)) {
  const b = document.createElement("button");
  b.textContent = nom;
  b.onclick = () => montrer(nom);
  outils.append(b);
}
for (const [theme, nom] of [["dark", "☾ Sombre"], ["light", "☀︎ Sable"]]) {
  const b = document.createElement("button");
  b.textContent = nom; b.dataset.theme = theme;
  b.onclick = () => { prefs.theme = theme; montrer(courant); };
  outils.append(b);
}
montrer(decodeURIComponent(location.hash.slice(1)) in ECRANS ? decodeURIComponent(location.hash.slice(1)) : "✦ Besoin");
