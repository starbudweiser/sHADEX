/**
 * tri-en-profondeur : pendant un tri, les lignes qui montent passent devant, celles qui descendent passent derrière.
 * Chaque croisement a donc un dessus et un dessous. Elles roulent aussi dans deux couloirs, les montantes à droite,
 * les descendantes à gauche : la lettre de l'une et la valeur de l'autre dépassent toujours, l'œil ne les perd pas.
 * Le DOM reste dans l'ordre d'origine pendant le mouvement, puis prend l'ordre trié (lecture d'écran juste).
 */

const CSS = `
.fx-tri [data-fx-rang]{position:relative;will-change:auto;transform:translate(var(--fx-tri-x,0),var(--fx-tri-y,0)) scale(var(--fx-tri-e,1))}
.fx-tri [data-fx-rang]::before{content:"";position:absolute;inset:0;z-index:-1;border-radius:inherit;box-shadow:0 calc(var(--fx-tri-o,16px)*.55) var(--fx-tri-o,16px) calc(var(--fx-tri-o,16px)*-.3) rgb(0 0 0/.75);opacity:var(--fx-tri-h,0);pointer-events:none}
[data-theme="light"] .fx-tri [data-fx-rang]::before{box-shadow:0 calc(var(--fx-tri-o,16px)*.5) var(--fx-tri-o,16px) calc(var(--fx-tri-o,16px)*-.3) rgb(70 48 12/.55)}
.fx-tri [data-fx-rang]::after{content:"";position:absolute;inset:0;border-radius:inherit;background:var(--fx-tri-v,var(--bg));opacity:var(--fx-tri-n,0);pointer-events:none}
.fx-tri [data-fx-tri]:focus-visible{outline:2px solid var(--action);outline-offset:2px}
`;
const SAISIE = 0.22; // au repos : les montantes ont décollé et franchi cette part d'une ligne
const borner = (a) => Math.max(0, Math.min(1, a));
const passe = (a, b, x) => { const t = borner((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const doux = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

export const effet = {
  id: "tri-en-profondeur",
  version: 1,
  nom: "Tri en profondeur",
  famille: "données",
  resume: "Pendant un tri, ce qui monte passe devant, ce qui descend passe derrière.",
  role: "Suivre chaque ligne des yeux quand l'ordre change, au lieu de tout relire après coup.",
  usages: ["Tableau triable", "Classement", "Liste de fichiers"],
  origine: "sHADEX",
  themes: ["sombre", "clair"],
  cibles: ["[data-fx-rang] (data-cle, data-valeur)", "[data-fx-tri]"],
  icone: '<rect x="3" y="9" width="12" height="4" rx="1.3" opacity=".45"/><rect x="6" y="4" width="15" height="4" rx="1.3"/><path d="M6 17h7M18.5 20.5v-8M16 15l2.5-2.5L21 15"/>',
  parametres: [
    { cle: "duree", nom: "Durée du trajet", type: "plage", min: 0.35, max: 1.2, pas: 0.05, defaut: 0.7, unite: "s" },
    { cle: "relief", nom: "Écart de profondeur", type: "plage", min: 0, max: 2, pas: 0.1, defaut: 1 },
    { cle: "couloir", nom: "Écart des couloirs", type: "plage", min: 0, max: 0.8, pas: 0.05, defaut: 0.4 },
    { cle: "decalage", nom: "Décalage entre lignes", type: "plage", min: 0, max: 0.12, pas: 0.01, defaut: 0.06, unite: "s" },
  ],
  cout: { repos: "Aucun calcul.", actif: "Position, échelle et ombre de chaque ligne pendant le tri seulement.", gpu: "Faible : transformations et opacité." },
  mouvementReduit: "Les lignes prennent leur nouvel ordre d'un coup.",
  swift: { piste: "SwiftUI : garder les lignes dans un ZStack et animer .offset(y:) avec withAnimation(.smooth(duration: 0.7).delay(rang * 0.06)). .zIndex vaut 1 si la ligne monte, -1 si elle descend ; .scaleEffect et .shadow passent par un PhaseAnimator qui culmine à mi-trajet. Une List native ne laisse pas choisir le dessus et le dessous.", fichier: "swiftui.swift" },
  textes: {
    en: { nom: "Depth sorting", resume: "During a sort, rows going up pass in front and rows going down pass behind.", role: "Follow each row with your eyes as the order changes, instead of reading everything again afterwards.", usages: ["Sortable table", "Leaderboard", "File list"], cout: { repos: "No work.", actif: "Position, scale and shadow of each row, during the sort only.", gpu: "Low: transforms and opacity." }, mouvementReduit: "Rows take their new order at once.", parametres: { duree: "Travel time", relief: "Depth gap", couloir: "Lane offset", decalage: "Delay between rows" } },
    es: { nom: "Orden en profundidad", resume: "Al ordenar, lo que sube pasa por delante y lo que baja pasa por detrás.", role: "Seguir cada fila con la mirada cuando cambia el orden, en vez de releerlo todo después.", usages: ["Tabla ordenable", "Clasificación", "Lista de archivos"], cout: { repos: "Sin cálculo.", actif: "Posición, escala y sombra de cada fila, solo mientras se ordena.", gpu: "Bajo: transformaciones y opacidad." }, mouvementReduit: "Las filas toman su nuevo orden de golpe.", parametres: { duree: "Duración del trayecto", relief: "Diferencia de profundidad", couloir: "Separación de los carriles", decalage: "Desfase entre filas" } },
    it: { nom: "Ordinamento in profondità", resume: "Durante l'ordinamento, chi sale passa davanti e chi scende passa dietro.", role: "Seguire ogni riga con gli occhi quando l'ordine cambia, invece di rileggere tutto dopo.", usages: ["Tabella ordinabile", "Classifica", "Elenco di file"], cout: { repos: "Nessun calcolo.", actif: "Posizione, scala e ombra di ogni riga, solo durante l'ordinamento.", gpu: "Basso: trasformazioni e opacità." }, mouvementReduit: "Le righe prendono il nuovo ordine di colpo.", parametres: { duree: "Durata del tragitto", relief: "Scarto di profondità", couloir: "Distanza tra le corsie", decalage: "Ritardo tra le righe" } },
  },
  vue: {
    html: `<div class="tp-table"><div class="tp-tete">${[["cle", "A-Z"], ["valeur", "0-9"]].map(([c, t]) => `<button type="button" data-fx-tri="${c}">${t}<svg viewBox="0 0 10 10" aria-hidden="true"><path d="M2.5 4l2.5 2.6L7.5 4"/></svg></button>`).join("")}</div>
<div class="tp-corps" role="list">${[["A", 52], ["B", 71], ["C", 27], ["D", 84], ["E", 15], ["F", 63], ["G", 38]].map(([c, v], i) => `<div class="tp-rang" role="listitem" data-fx-rang data-cle="${c}" data-valeur="${v}" style="--t:var(--tp${i + 1})"><b>${c}</b><span><i style="width:${v}%"></i></span><em>${v}</em></div>`).join("")}</div></div>`,
    css: `.vg-tri-en-profondeur:not(.grande) .tp-table{pointer-events:none}
.vg-tri-en-profondeur{--u:1;--tp1:#c08a5a;--tp2:#a9a07a;--tp3:#9b7f8c;--tp4:#d09a4e;--tp5:#8c8a84;--tp6:#93a283;--tp7:#b3746a}
[data-theme="light"] .vg-tri-en-profondeur{--tp1:#b27843;--tp2:#8d8455;--tp3:#8a6879;--tp4:#bd7f2b;--tp5:#7d786c;--tp6:#74855f;--tp7:#a45a4e}
.vg-tri-en-profondeur.grande{--u:2.14}
.vg-tri-en-profondeur .tp-table{width:calc(212px*var(--u))}
.vg-tri-en-profondeur .tp-tete{display:flex;justify-content:space-between;padding:0 calc(3px*var(--u)) calc(4px*var(--u))}
.vg-tri-en-profondeur .tp-tete button{display:flex;align-items:center;gap:calc(1px + 1px*var(--u));border:0;background:none;padding:calc(1px*var(--u)) calc(5px*var(--u));border-radius:calc(4px*var(--u));font:650 calc(6px + 4px*var(--u))/1.3 var(--font-sans);color:var(--text-muted);cursor:pointer}
.vg-tri-en-profondeur .tp-tete svg{width:calc(4px + 6px*var(--u));height:calc(4px + 6px*var(--u));fill:none;stroke:var(--action);stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round;opacity:0;transition:transform .3s ease,opacity .2s ease}
[data-theme="light"] .vg-tri-en-profondeur .tp-tete svg{stroke:var(--action-pressed)}
.vg-tri-en-profondeur .tp-tete [aria-pressed=true]{color:var(--text-strong)}.vg-tri-en-profondeur .tp-tete [aria-pressed=true] svg{opacity:1}
.vg-tri-en-profondeur .tp-tete [data-sens=haut] svg{transform:rotate(180deg)}
.vg-tri-en-profondeur .tp-corps{position:relative;isolation:isolate;display:flex;flex-direction:column;gap:calc(2.6px*var(--u));--fx-tri-o:calc(13px*var(--u))}
.vg-tri-en-profondeur .tp-rang{box-sizing:border-box;display:flex;align-items:center;gap:calc(8px*var(--u));height:calc(18px*var(--u));padding:0 calc(9px*var(--u));border-radius:calc(5px*var(--u));background:var(--surface-raised);box-shadow:inset 0 0 0 1px var(--border)}
.vg-tri-en-profondeur .tp-rang b{width:1.1em;font-size:calc(4.5px + 5.5px*var(--u));font-weight:700;color:var(--t)}
.vg-tri-en-profondeur .tp-rang span{flex:1;height:calc(6px*var(--u));border-radius:99px;background:color-mix(in srgb,var(--text) 8%,transparent)}
.vg-tri-en-profondeur .tp-rang span i{display:block;height:100%;border-radius:99px;background:var(--t)}
.vg-tri-en-profondeur .tp-rang em{width:1.4em;text-align:right;font-style:normal;font-size:calc(4.5px + 5.5px*var(--u));font-weight:600;font-variant-numeric:tabular-nums;color:var(--text-strong)}`,
    repos: (racine) => racine.dispatchEvent(new CustomEvent("fx-tri-repos")),
    force: { relief: 1.4 },
  },

  monter(racine, reglages, ctx) {
    const liberer = injecter("fx-tri-css", CSS);
    racine.classList.add("fx-tri");
    let r = { ...reglages };
    const origine = Array.from(racine.querySelectorAll("[data-fx-rang]"));
    const corps = origine[0].parentNode;
    const entetes = Array.from(racine.querySelectorAll("[data-fx-tri]"));
    let ordre = [...origine]; // ordre du DOM
    let critere = "cle", sens = 1; // 1 : croissant
    let vols = null, image = 0, fige = false;
    const profondeurs = new Map(); // pour reprendre sans saut un tri interrompu

    const pasLigne = () => ordre[1].offsetTop - ordre[0].offsetTop;
    const marquer = () => entetes.forEach((e) => {
      const oui = e.dataset.fxTri === critere;
      e.setAttribute("aria-pressed", String(oui));
      e.dataset.sens = oui && sens === -1 ? "bas" : "haut";
    });
    const nettoyer = (e) => {
      for (const k of ["x", "y", "e", "h", "n", "v"]) e.style.removeProperty(`--fx-tri-${k}`);
      e.style.removeProperty("z-index");
    };
    const poser = () => {
      const focus = document.activeElement;
      ordre = vols.map((v) => v.e);
      ordre.forEach((e) => { corps.appendChild(e); nettoyer(e); });
      if (ordre.includes(focus)) focus.focus({ preventScroll: true });
      vols = null;
      profondeurs.clear();
    };
    /** habille une ligne selon sa profondeur : 1 devant et à droite, -1 derrière et à gauche */
    const habiller = (e, y, d) => {
      profondeurs.set(e, d);
      const s = e.style, r1 = d * r.relief;
      s.setProperty("--fx-tri-x", `${(d * r.couloir * e.offsetHeight).toFixed(2)}px`);
      s.setProperty("--fx-tri-y", `${y.toFixed(2)}px`);
      s.setProperty("--fx-tri-e", (1 + (d > 0 ? 0.03 : 0.036) * r1).toFixed(4));
      s.setProperty("--fx-tri-h", borner(r1).toFixed(3));
      s.setProperty("--fx-tri-v", d > 0 ? "#fff" : "var(--bg)"); // devant : plus près de la lumière
      s.setProperty("--fx-tri-n", (d > 0 ? 0.045 * Math.min(1.2, r1) : 0.3 * Math.min(1.2, -r1)).toFixed(3));
    };
    /** place chaque ligne à l'instant t (en secondes) ; rend vrai s'il reste du chemin */
    const placer = (t) => {
      let reste = false;
      for (const v of vols) {
        const p = borner((t - v.retard) / r.duree);
        if (p < 1) reste = true;
        // la ligne se déboîte d'abord, roule dans son couloir, puis se rabat à sa place
        const env = passe(0, 0.24, p) * (1 - passe(0.7, 1, p)) * Math.min(1, 0.6 + v.saut * 0.14);
        const suite = v.sens && Math.sign(v.reste) === v.sens; // déjà dans le bon couloir : elle y reste jusqu'à son départ
        const garde = Math.abs(v.reste) * (1 - borner((suite ? t - v.retard - r.duree * 0.24 : t) / 0.2));
        const d = suite ? v.sens * Math.max(env, garde) : v.sens * env + Math.sign(v.reste) * garde;
        habiller(v.e, v.de + (v.a - v.de) * doux(p) - v.base, d);
      }
      return reste;
    };
    const arreter = () => { cancelAnimationFrame(image); image = 0; };
    const courir = (depuis = 0) => {
      arreter();
      let t0 = 0;
      const pas = (t) => {
        const debut = performance.now();
        t0 ||= t;
        const reste = placer(depuis + (t - t0) / 1000);
        if (!reste) { image = 0; poser(); }
        else image = requestAnimationFrame(pas);
        ctx.compter(performance.now() - debut);
      };
      image = requestAnimationFrame(pas);
    };
    const preparer = (c, s) => {
      critere = c;
      sens = s;
      marquer();
      const pas = pasLigne();
      const ici = new Map(ordre.map((e, i) => [e, i * pas + (parseFloat(e.style.getPropertyValue("--fx-tri-y")) || 0)]));
      const voulu = [...ordre].sort((a, b) => sens * (c === "cle" ? a.dataset.cle.localeCompare(b.dataset.cle) : a.dataset.valeur - b.dataset.valeur));
      vols = voulu.map((e, i) => {
        const base = ordre.indexOf(e) * pas, de = ici.get(e), a = i * pas, saut = Math.abs(a - de) / pas;
        return { e, base, de, a, saut, sens: Math.sign(Math.round(de - a)), retard: 0, reste: profondeurs.get(e) ?? 0 };
      });
      // la première place se remplit d'abord : les départs s'échelonnent selon l'arrivée
      vols.forEach((v, i) => {
        nettoyer(v.e);
        v.retard = v.saut ? i * r.decalage : 0;
        v.e.style.zIndex = String(v.sens > 0 ? 60 + Math.round(v.saut * 5) : v.sens < 0 ? 40 - Math.round(v.saut * 5) : 50);
      });
    };
    const trier = (c, s) => {
      fige = false;
      preparer(c, s);
      if (ctx.mouvementReduit()) { arreter(); return poser(); }
      placer(0);
      courir();
    };
    const reprendre = () => { if (fige) trier(critere, sens); };
    /** repos : le tri vient de partir. Les montantes ont décollé, les autres se sont rangées ; tout reste lisible */
    const saisir = () => {
      preparer("valeur", -1);
      const pas = pasLigne();
      for (const v of vols) habiller(v.e, v.sens > 0 ? -SAISIE * pas : 0, v.sens * (v.sens > 0 ? 1 : 0.8));
      vols = null;
      fige = true;
    };

    const ecoute = new AbortController();
    const o = { signal: ecoute.signal };
    entetes.forEach((e) => e.addEventListener("click", () => {
      const c = e.dataset.fxTri;
      // un critère nouveau part du plus utile : alphabétique, ou la plus grande valeur
      trier(c, c === critere ? -sens : c === "cle" ? 1 : -1);
    }, o));
    corps.addEventListener("pointerenter", reprendre, o);
    racine.addEventListener("fx-tri-repos", () => {
      if (ctx.mouvementReduit() || !corps.offsetHeight) return trier("valeur", -1);
      saisir();
    }, o);
    marquer();

    return {
      regler(p) { r = { ...r, ...p }; if (fige) { origine.forEach(nettoyer); profondeurs.clear(); saisir(); } },
      rejouer() {
        if (fige) return reprendre(); // la démonstration poursuit le tri montré au repos
        trier(critere === "valeur" ? "cle" : "valeur", critere === "valeur" ? 1 : -1);
      },
      detruire() {
        ecoute.abort();
        arreter();
        vols = null;
        origine.forEach((e) => { nettoyer(e); corps.appendChild(e); });
        entetes.forEach((e) => { e.removeAttribute("aria-pressed"); e.removeAttribute("data-sens"); });
        racine.classList.remove("fx-tri");
        liberer();
      },
    };
  },
};

/** feuille de style partagée entre les instances, retirée avec la dernière */
function injecter(id, css) {
  let s = document.getElementById(id);
  if (!s) {
    s = document.createElement("style");
    s.id = id;
    s.textContent = css;
    document.head.appendChild(s);
  }
  s.dataset.n = String((Number(s.dataset.n) || 0) + 1);
  return () => {
    s.dataset.n = String(Number(s.dataset.n) - 1);
    if (Number(s.dataset.n) <= 0) s.remove();
  };
}
