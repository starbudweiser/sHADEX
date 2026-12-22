/**
 * sillage-changements : une valeur qui change garde l'ancienne et le sens (hausse, baisse)
 * à côté d'elle, jusqu'à ce que le curseur ou le clavier passe dessus.
 * Cibles : [data-fx-valeur] (contenu texte). Facultatif : [data-fx-cellule] (zone de survol),
 * [data-fx-ligne] (le focus d'une ligne acquitte ses valeurs), data-fx-cle="…" pour suivre une
 * valeur dont le nœud est recréé à chaque rendu.
 * La trace vit dans des attributs et un ::before : le texte de la valeur n'est jamais modifié.
 * Ni rAF ni minuterie : un MutationObserver. Contrat : dev/docs/CONTRAT_EFFET.md.
 */

const CSS = `
.fx-sillage [data-fx-valeur]{position:relative}
.fx-sillage [data-fx-valeur]::before{content:attr(data-fx-sillage);position:absolute;right:100%;top:50%;margin-right:.7em;transform:translate(4px,-50%);white-space:nowrap;font-size:var(--fx-sillage-taille,.75em);font-weight:500;font-variant-numeric:tabular-nums;color:var(--text-muted);pointer-events:none;opacity:0;transition:opacity var(--fx-sillage-duree,500ms) ease .2s,transform var(--fx-sillage-duree,500ms) ease .2s}
.fx-sillage [data-fx-valeur].fx-sillage-trace::before{opacity:var(--fx-sillage-force,.9);transform:translate(0,-50%);transition-duration:.22s;transition-delay:0s}
.fx-sillage [data-fx-valeur][data-fx-sens="hausse"]::before{color:color-mix(in srgb,var(--fx-sillage-hausse,#3a9d68) 80%,var(--text-strong))}
.fx-sillage [data-fx-valeur][data-fx-sens="baisse"]::before{color:color-mix(in srgb,var(--fx-sillage-baisse,#cf6a4c) 80%,var(--text-strong))}
[data-fx-reduit] .fx-sillage [data-fx-valeur]::before,.fx-sillage[data-fx-reduit] [data-fx-valeur]::before{transition:none;transform:translate(0,-50%)}
`;

const VIDE = /^(|-|–|—|…|\.\.\.|n\/a)$/i;

/**
 * Lit un nombre affiché (1 234,5 € ; $1,234.50 ; −3 % ; (12) ; 1,2 Go). Rend null pour tout le
 * reste : texte, date, heure, version, plage.
 */
export function lireNombre(texte, langue = "fr") {
  let s = String(texte).replace(/[\s\u00a0\u202f']/g, "").replace(/\u2212/g, "-");
  const m = s.match(/^(\()?([^\d()+\-.,]{0,4})([+-])?([^\d()+\-.,]{0,4})(\d+(?:[.,]\d+)*)([^\d]{0,8}?)(\))?$/);
  if (!m || !!m[1] !== !!m[7] || /[:/\-]/.test(m[2] + m[4])) return null;
  const [, par, , signe, , brut, unite] = m;
  if (/^[:\-]/.test(unite)) return null;
  const virgules = brut.split(",").length - 1;
  const points = brut.split(".").length - 1;
  const anglais = /^en/i.test(langue);
  let n = brut;
  if (virgules && points) {
    const decimale = brut.lastIndexOf(",") > brut.lastIndexOf(".") ? "," : ".";
    if (brut.split(decimale).length > 2) return null;
    n = brut.split(decimale === "," ? "." : ",").join("").replace(",", ".");
  } else if (virgules || points) {
    const sep = virgules ? "," : ".";
    const groupes = brut.split(sep);
    const milliers = groupes.slice(1).every((g) => g.length === 3) && groupes[0] !== "0" &&
      (groupes.length > 2 || (sep === "," ? anglais : !anglais && !/^en|^fr/i.test(langue)));
    if (groupes.length > 2 && !milliers) return null;
    n = milliers ? groupes.join("") : brut.replace(",", ".");
  }
  const mult = unite.match(/^(k|K|M|Md|G|T)(?=$|o|B|€|\$)/)?.[1];
  const echelle = { k: 1e3, K: 1e3, M: 1e6, Md: 1e9, G: 1e9, T: 1e12 }[mult] ?? 1;
  return Number(n) * echelle * (signe === "-" || par ? -1 : 1);
}

/** "hausse", "baisse", "change" (non numérique) ou null si la valeur est la même */
export function sens(avant, apres, langue) {
  if (avant === apres) return null;
  const a = lireNombre(avant, langue);
  const b = lireNombre(apres, langue);
  if (a === null || b === null) return "change";
  return a === b ? null : b > a ? "hausse" : "baisse";
}

const SIGNES = { hausse: "▲", baisse: "▼", change: "•" };
const MOTS = { hausse: "en hausse", baisse: "en baisse", change: "modifié" };

export const effet = {
  id: "sillage-changements",
  version: 1,
  labo: true,
  nom: "Sillage des changements",
  famille: "retour",
  resume: "Une valeur qui change garde l'ancienne et le sens, jusqu'à ce qu'on la regarde.",
  role: "Montrer ce qui a bougé dans un tableau pendant qu'on regardait ailleurs, sans alerte ni clignotement.",
  usages: ["Tableau de suivi en direct", "Cours, stocks, scores", "Valeurs recalculées après un réglage"],
  origine: "sHADEX",
  themes: ["sombre", "clair"],
  cibles: ["[data-fx-valeur]", "[data-fx-cellule]", "[data-fx-ligne]", "data-fx-cle"],
  icone: `<path d="M4 9l3-4 3 4"/><path d="M7 5v11"/><path d="M13 12h7M13 17h4"/>`,
  parametres: [
    { cle: "force", nom: "Présence de la trace", type: "plage", min: 0.3, max: 1, pas: 0.05, defaut: 0.9 },
    { cle: "duree", nom: "Effacement", type: "plage", min: 150, max: 700, pas: 10, defaut: 500, unite: "ms" },
    { cle: "hausse", nom: "Couleur de hausse", type: "couleur", defaut: "#3a9d68" },
    { cle: "baisse", nom: "Couleur de baisse", type: "couleur", defaut: "#cf6a4c" },
    { cle: "ancienne", nom: "Afficher l'ancienne valeur", type: "interrupteur", defaut: true },
  ],
  cout: {
    repos: "Aucun calcul.",
    actif: "Une comparaison par valeur modifiée, puis un fondu.",
    gpu: "Composition pendant le fondu. Très faible.",
  },
  mouvementReduit: "La trace apparaît et disparaît sans glissement ni fondu.",
  swift: {
    piste: "SwiftUI : .onChange(of: valeur) { avant, apres in } mémorise la première valeur non vue ; un .overlay(alignment: .leading) affiche la flèche et l'ancienne valeur, retiré par .onHover ou @FocusState avec withAnimation(.easeOut(duration: 0.5)).",
    fichier: "swiftui.swift",
  },
  textes: {
    en: {
      nom: "Change wake",
      resume: "A changed value keeps the old one and its direction until you look at it.",
      role: "Show what moved in a table while you were looking elsewhere, with no alert and no blinking.",
      usages: ["Live monitoring table", "Prices, stock, scores", "Values recomputed after a setting"],
      cout: { repos: "No computation.", actif: "One comparison per changed value, then a fade.", gpu: "Compositing during the fade. Very low." },
      mouvementReduit: "The trace appears and disappears with no slide or fade.",
      parametres: { force: "Trace presence", duree: "Fade out", hausse: "Rise colour", baisse: "Fall colour", ancienne: "Show old value" },
    },
    es: {
      nom: "Estela de cambios",
      resume: "Un valor que cambia conserva el anterior y el sentido hasta que lo miras.",
      role: "Mostrar lo que se movió en una tabla mientras mirabas otra cosa, sin alertas ni parpadeos.",
      usages: ["Tabla de seguimiento en directo", "Precios, existencias, marcadores", "Valores recalculados tras un ajuste"],
      cout: { repos: "Ningún cálculo.", actif: "Una comparación por valor modificado y un fundido.", gpu: "Composición durante el fundido. Muy baja." },
      mouvementReduit: "La estela aparece y desaparece sin deslizamiento ni fundido.",
      parametres: { force: "Presencia de la estela", duree: "Desvanecimiento", hausse: "Color de subida", baisse: "Color de bajada", ancienne: "Mostrar el valor anterior" },
    },
    it: {
      nom: "Scia dei cambiamenti",
      resume: "Un valore che cambia conserva il precedente e la direzione finché non lo guardi.",
      role: "Mostrare cosa si è mosso in una tabella mentre guardavi altrove, senza avvisi né lampeggi.",
      usages: ["Tabella di monitoraggio in diretta", "Prezzi, scorte, punteggi", "Valori ricalcolati dopo un'impostazione"],
      cout: { repos: "Nessun calcolo.", actif: "Un confronto per valore modificato, poi una dissolvenza.", gpu: "Composizione durante la dissolvenza. Molto bassa." },
      mouvementReduit: "La scia compare e scompare senza scorrimento né dissolvenza.",
      parametres: { force: "Presenza della scia", duree: "Scomparsa", hausse: "Colore di aumento", baisse: "Colore di calo", ancienne: "Mostra il valore precedente" },
    },
  },
  vue: {
    html: `<div class="sg-table">${[128, 64, 42].map((n) => `<div class="sg-ligne" data-fx-ligne tabindex="0"><i></i><span data-fx-cellule><b data-fx-valeur>${n}</b></span></div>`).join("")}</div><svg class="sg-curseur" viewBox="0 0 16 22" aria-hidden="true"><path d="M1 1v17l4.500-4 3 7 3-1.300-3-6.700h6z"/></svg>`,
    css: `
.vg-sillage-changements .sg-table{width:80%;border-radius:11px;background:var(--surface);box-shadow:0 0 0 1px var(--border)}
.vg-sillage-changements .sg-ligne{display:flex;align-items:center;justify-content:space-between;padding:13px 16px;font-size:17px;font-variant-numeric:tabular-nums;color:var(--text-strong)}
.vg-sillage-changements .sg-ligne+.sg-ligne{border-top:1px solid var(--border)}
.vg-sillage-changements .sg-ligne:focus-visible{outline:2px solid var(--accent-fill);outline-offset:-2px}
.vg-sillage-changements .sg-ligne>i{width:34%;height:7px;border-radius:4px;background:var(--text-muted);opacity:.6}
.vg-sillage-changements .sg-ligne span{min-width:3em;text-align:right}
.vg-sillage-changements .sg-curseur{position:absolute;left:0;top:0;width:13px;height:18px;fill:var(--text-strong);stroke:var(--bg);pointer-events:none;opacity:0}
.vg-sillage-changements.grande .sg-table{width:min(76%,440px);border-radius:14px}
.vg-sillage-changements.grande .sg-ligne{padding:24px 28px;font-size:28px}
.vg-sillage-changements.grande .sg-ligne>i{height:11px;border-radius:6px}`,
    repos: (racine) => changer(racine, [146, 51, 42]),
    jouer: (racine) => scenario(racine),
    force: { force: 1 },
  },

  monter(racine, reglages) {
    const liberer = injecter("fx-sillage-changements-css", CSS);
    racine.classList.add("fx-sillage");
    let r = { ...reglages };
    const etats = new WeakMap();
    const parCle = new Map();
    const descriptions = new WeakMap();
    const langue = () => racine.closest("[lang]")?.getAttribute("lang") || "fr";
    const valeurs = (zone = racine) => Array.from(zone.querySelectorAll("[data-fx-valeur]"));

    const retirerDescription = (el) => {
      if (!descriptions.has(el)) return;
      const d = descriptions.get(el);
      if (d === null) el.removeAttribute("aria-description");
      else el.setAttribute("aria-description", d);
      descriptions.delete(el);
    };
    const dessiner = (el, etat) => {
      const s = etat.origine === null ? null : sens(etat.origine, etat.dernier, langue());
      if (!s) {
        etat.origine = null;
        el.classList.remove("fx-sillage-trace");
        retirerDescription(el);
        return;
      }
      el.setAttribute("data-fx-sens", s);
      el.setAttribute("data-fx-sillage", r.ancienne ? `${SIGNES[s]} ${etat.origine}` : SIGNES[s]);
      if (!descriptions.has(el)) descriptions.set(el, el.getAttribute("aria-description"));
      el.setAttribute("aria-description", `${MOTS[s]}, avant : ${etat.origine}`);
      el.classList.add("fx-sillage-trace");
    };
    /* "origine" reste la première valeur non vue : plusieurs changements se cumulent */
    const relever = (el) => {
      const texte = el.textContent.trim();
      const cle = el.getAttribute("data-fx-cle");
      let etat = etats.get(el) ?? (cle !== null ? parCle.get(cle) : undefined);
      const nouveau = !etats.has(el);
      if (!etat) etat = { dernier: null, origine: null };
      etats.set(el, etat);
      if (cle !== null) parCle.set(cle, etat);
      if (VIDE.test(texte)) return; // chargement : on garde la dernière vraie valeur
      if (etat.dernier === texte) {
        if (nouveau) dessiner(el, etat);
        return;
      }
      if (etat.dernier !== null && etat.origine === null && sens(etat.dernier, texte, langue())) etat.origine = etat.dernier;
      etat.dernier = texte;
      dessiner(el, etat);
    };
    const acquitter = (el) => {
      const etat = etats.get(el);
      if (!etat || etat.origine === null) return;
      etat.origine = null;
      el.classList.remove("fx-sillage-trace");
      retirerDescription(el);
    };
    const vises = (cible) => {
      if (!(cible instanceof Element)) return [];
      const v = cible.closest("[data-fx-valeur]");
      if (v) return [v];
      const c = cible.closest("[data-fx-cellule]");
      return c && racine.contains(c) ? valeurs(c) : [];
    };
    const onSurvol = (e) => vises(e.target).forEach(acquitter);
    const onFocus = (e) => {
      const ligne = e.target.closest?.("[data-fx-ligne]");
      (ligne && racine.contains(ligne) ? valeurs(ligne) : vises(e.target)).forEach(acquitter);
    };
    racine.addEventListener("pointerover", onSurvol);
    racine.addEventListener("focusin", onFocus);
    const veille = new MutationObserver((lots) => {
      const touchees = new Set();
      for (const lot of lots) {
        const n = lot.target instanceof Element ? lot.target : lot.target.parentElement;
        const v = n?.closest("[data-fx-valeur]");
        if (v) touchees.add(v);
        for (const a of lot.addedNodes) {
          if (!(a instanceof Element)) continue;
          if (a.matches("[data-fx-valeur]")) touchees.add(a);
          valeurs(a).forEach((x) => touchees.add(x));
        }
      }
      touchees.forEach((el) => { if (el.isConnected) relever(el); });
    });
    valeurs().forEach(relever);
    veille.observe(racine, { childList: true, characterData: true, subtree: true });
    const appliquer = () => {
      racine.style.setProperty("--fx-sillage-force", String(r.force));
      racine.style.setProperty("--fx-sillage-duree", `${r.duree}ms`);
      racine.style.setProperty("--fx-sillage-hausse", r.hausse);
      racine.style.setProperty("--fx-sillage-baisse", r.baisse);
    };
    appliquer();
    return {
      regler(n) {
        r = { ...r, ...n };
        appliquer();
        if ("ancienne" in n) valeurs().forEach((el) => { const e = etats.get(el); if (e && e.origine !== null) dessiner(el, e); });
      },
      rejouer() {
        /* sans scénario : remontre les traces encore présentes */
        const l = valeurs().filter((el) => el.classList.contains("fx-sillage-trace"));
        l.forEach((el) => el.classList.remove("fx-sillage-trace"));
        void racine.offsetWidth;
        l.forEach((el) => el.classList.add("fx-sillage-trace"));
      },
      detruire() {
        veille.disconnect();
        racine.removeEventListener("pointerover", onSurvol);
        racine.removeEventListener("focusin", onFocus);
        valeurs().forEach((el) => {
          el.classList.remove("fx-sillage-trace");
          el.removeAttribute("data-fx-sens");
          el.removeAttribute("data-fx-sillage");
          retirerDescription(el);
        });
        parCle.clear();
        racine.classList.remove("fx-sillage");
        for (const k of ["force", "duree", "hausse", "baisse"]) racine.style.removeProperty(`--fx-sillage-${k}`);
        liberer();
      },
    };
  },
};

function changer(racine, nombres) {
  racine.querySelectorAll("[data-fx-valeur]").forEach((el, i) => {
    if (nombres[i] !== undefined && el.textContent !== String(nombres[i])) el.textContent = nombres[i];
  });
}

const scenes = new WeakMap();

/** démonstration : les valeurs changent, puis un curseur simulé va en lire une, qui s'efface */
function scenario(racine) {
  scenes.get(racine)?.forEach(clearTimeout);
  const curseur = racine.querySelector(".sg-curseur");
  const lues = racine.querySelectorAll("[data-fx-valeur]");
  if (!curseur || !lues.length) return;
  const reduit = !!racine.closest("[data-fx-reduit]");
  const boite = racine.getBoundingClientRect();
  const b = lues[0].getBoundingClientRect();
  const aller = (x, y, ms) => {
    curseur.style.transition = reduit ? "none" : `transform ${ms}ms cubic-bezier(.3,.7,.2,1),opacity 200ms`;
    curseur.style.transform = `translate(${x}px,${y}px)`;
  };
  curseur.style.opacity = "0";
  aller(boite.width * 0.5, boite.height * 0.92, 0);
  const suite = [
    [200, () => changer(racine, [119, 77, 42])],
    [900, () => changer(racine, [137, 77, 39])],
    [1900, () => { curseur.style.opacity = "1"; aller(b.left - boite.left + b.width / 2, b.top - boite.top + b.height / 2, 650); }],
    [2600, () => lues[0].dispatchEvent(new PointerEvent("pointerover", { bubbles: true }))],
    [3600, () => (curseur.style.opacity = "0")],
  ];
  scenes.set(racine, suite.map(([ms, f]) => setTimeout(() => { if (racine.isConnected) f(); }, ms)));
}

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
