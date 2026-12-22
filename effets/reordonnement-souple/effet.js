/**
 * reordonnement-souple : on glisse une ligne, les autres s'écartent en douceur.
 * Clavier : Alt + flèches, ou Espace pour saisir, flèches, Espace pour poser, Échap pour annuler.
 */

const CSS = `
.fx-ordre [data-fx-rang]{touch-action:none;cursor:grab;user-select:none;-webkit-user-select:none;transition:transform var(--fx-ordre-d,.26s) cubic-bezier(.2,.8,.2,1),box-shadow .2s ease}
.fx-ordre [data-fx-rang]:focus-visible{outline:2px solid var(--accent-fill);outline-offset:2px}
.fx-ordre [data-fx-rang][data-fx-pris]{z-index:2;cursor:grabbing;transform:scale(var(--fx-ordre-l,1.03));box-shadow:0 0 0 1px var(--border),0 10px 24px rgb(0 0 0/var(--fx-ordre-o,.22))}
.fx-ordre [data-fx-rang][data-fx-glisse]{transition:box-shadow .2s ease}
[data-fx-reduit] .fx-ordre [data-fx-rang]{transition:none!important}
`;

export const effet = {
  id: "reordonnement-souple",
  version: 1,
  nom: "Réordonnement souple",
  famille: "transition",
  resume: "Les lignes s'écartent en douceur devant celle qu'on déplace.",
  role: "Montrer en continu où la ligne tombera, sans saut ni trait d'insertion.",
  usages: ["Liste de tâches", "Ordre des calques", "Favoris d'une barre latérale"],
  origine: "sHADEX",
  themes: ["sombre", "clair"],
  cibles: ["[data-fx-rang]"],
  icone: "<path d=\"M4 6h16M4 18h16\"/><rect x=\"6\" y=\"10\" width=\"14\" height=\"4\" rx=\"1.5\"/>",
  parametres: [
    {"cle": "duree", "nom": "Durée de l'écartement", "type": "plage", "min": 0.15, "max": 0.6, "pas": 0.01, "defaut": 0.26, "unite": "s"},
    {"cle": "levee", "nom": "Grossissement de la ligne prise", "type": "plage", "min": 1, "max": 1.08, "pas": 0.01, "defaut": 1.03, "unite": "×"},
    {"cle": "ombre", "nom": "Ombre sous la ligne prise", "type": "interrupteur", "defaut": true},
  ],
  cout: {"repos": "Aucun calcul.", "actif": "Des transitions de position sur les lignes, et un suivi du pointeur pendant le glissement.", "gpu": "Très faible."},
  mouvementReduit: "Les lignes changent de place sans glissement animé.",
  swift: { piste: "SwiftUI : List avec .onMove, ou pour un rendu sur mesure DragGesture avec .offset, .zIndex et .animation(.spring(duration: 0.26, bounce: 0.1), value: ordre). Ajouter les actions clavier et accessibilityAction « Monter » et « Descendre ».", fichier: "swiftui.swift" },
  textes: {
    en: {"nom": "Fluid reordering", "resume": "Rows move apart softly around the one you drag.", "role": "Show all along where the row will land, with no jump or insertion line.", "usages": ["Task list", "Layer order", "Sidebar favourites"], "cout": {"repos": "No work.", "actif": "Position transitions on rows, and pointer tracking while dragging.", "gpu": "Very low."}, "mouvementReduit": "Rows change places with no animated slide.", "parametres": {"duree": "Spread duration", "levee": "Lifted row scale", "ombre": "Shadow under the lifted row"}},
    es: {"nom": "Reordenación fluida", "resume": "Las filas se apartan con suavidad ante la que se arrastra.", "role": "Mostrar en todo momento dónde caerá la fila, sin saltos ni línea de inserción.", "usages": ["Lista de tareas", "Orden de capas", "Favoritos de la barra lateral"], "cout": {"repos": "Sin cálculo.", "actif": "Transiciones de posición en las filas y seguimiento del puntero al arrastrar.", "gpu": "Muy bajo."}, "mouvementReduit": "Las filas cambian de sitio sin deslizamiento animado.", "parametres": {"duree": "Duración del desplazamiento", "levee": "Ampliación de la fila cogida", "ombre": "Sombra bajo la fila cogida"}},
    it: {"nom": "Riordino morbido", "resume": "Le righe si scostano dolcemente davanti a quella trascinata.", "role": "Mostrare sempre dove cadrà la riga, senza salti né linee di inserimento.", "usages": ["Elenco di attività", "Ordine dei livelli", "Preferiti della barra laterale"], "cout": {"repos": "Nessun calcolo.", "actif": "Transizioni di posizione sulle righe e inseguimento del puntatore durante il trascinamento.", "gpu": "Molto basso."}, "mouvementReduit": "Le righe cambiano posto senza scorrimento animato.", "parametres": {"duree": "Durata dello scostamento", "levee": "Ingrandimento della riga presa", "ombre": "Ombra sotto la riga presa"}},
  },
  vue: {
    html: `<div class="vr-liste" role="list"><div class="vr-rang" role="listitem" tabindex="0" data-fx-rang aria-label="Ligne 1"><em></em><s>1</s><b style="width:52%"></b></div><div class="vr-rang" role="listitem" tabindex="0" data-fx-rang aria-label="Ligne 2"><em></em><s>2</s><b style="width:38%"></b></div><div class="vr-rang" role="listitem" tabindex="0" data-fx-rang aria-label="Ligne 3"><em></em><s>3</s><b style="width:60%"></b></div></div>`,
    css: `.vg-reordonnement-souple .vr-liste{display:flex;flex-direction:column;gap:8px;width:76%;max-width:420px}
.vg-reordonnement-souple .vr-rang{position:relative;display:flex;align-items:center;gap:12px;height:40px;padding:0 14px;border-radius:11px;background:var(--surface-raised)}
.vg-reordonnement-souple em{width:10px;height:14px;background:radial-gradient(circle,var(--text-muted) 1.4px,transparent 1.8px) 0 0/5px 5px}
.vg-reordonnement-souple s{text-decoration:none;color:var(--text-muted);font-variant-numeric:tabular-nums;font-size:14px;width:1ch}
.vg-reordonnement-souple b{height:8px;border-radius:4px;background:var(--text-muted);opacity:.5}
.vg-reordonnement-souple.grande .vr-liste{gap:14px}.vg-reordonnement-souple.grande .vr-rang{height:68px;gap:20px;padding:0 24px;border-radius:16px}
.vg-reordonnement-souple.grande s{font-size:20px}.vg-reordonnement-souple.grande b{height:12px}`,
    repos: (racine) => {
      if (racine.classList.contains("grande")) return;
      const l = racine.querySelectorAll("[data-fx-rang]");
      l[0].setAttribute("data-fx-pris", "");
      l[0].style.transform = "translate(10px, 9px) scale(var(--fx-ordre-l,1.03))";
    },
    force: { levee: 1.05, duree: 0.4 },
  },

  monter(racine, reglages, ctx) {
    const liberer = injecter("fx-ordre-css", CSS);
    racine.classList.add("fx-ordre");
    let r = { ...reglages };
    let prise = null, minuteurs = [];
    const rangs = Array.from(racine.querySelectorAll("[data-fx-rang]"));
    const liste = rangs[0].parentNode;
    let ordre = [...rangs];
    const ecoute = new AbortController();
    const opt = { signal: ecoute.signal };

    // place les lignes selon « cible », sans toucher au DOM tant que la ligne n'est pas posée
    const disposer = (el, cible) => {
      const pas = ordre[1].offsetTop - ordre[0].offsetTop;
      const de = ordre.indexOf(el);
      ordre.forEach((x, i) => {
        if (x === el) return;
        const d = de < cible && i > de && i <= cible ? -pas : de > cible && i >= cible && i < de ? pas : 0;
        x.style.transform = d ? `translateY(${d}px)` : "";
      });
    };
    // inscrit le nouvel ordre et fait glisser chaque ligne depuis sa position visible
    const inscrire = (nouvel) => {
      const avant = new Map(rangs.map((x) => [x, x.getBoundingClientRect().top]));
      const focus = document.activeElement;
      for (const x of rangs) { x.setAttribute("data-fx-glisse", ""); x.style.transform = ""; }
      ordre = nouvel;
      ordre.forEach((x) => liste.appendChild(x));
      if (rangs.includes(focus)) focus.focus({ preventScroll: true });
      const reduit = ctx.mouvementReduit();
      for (const x of rangs) {
        const d = avant.get(x) - x.getBoundingClientRect().top;
        x.removeAttribute("data-fx-glisse");
        if (d && !reduit) x.animate([{ transform: `translateY(${d}px)` }, { transform: getComputedStyle(x).transform }], { duration: r.duree * 1000, easing: "cubic-bezier(.2,.8,.2,1)" });
      }
    };
    const deplacer = (el, cible) => {
      const n = ordre.filter((x) => x !== el);
      n.splice(cible, 0, el);
      inscrire(n);
    };
    const nettoyer = () => {
      for (const x of rangs) {
        x.removeAttribute("data-fx-pris");
        x.removeAttribute("data-fx-glisse");
        x.removeAttribute("aria-grabbed");
        x.style.transform = "";
      }
    };
    const poser = (valider) => {
      if (!prise) return;
      const { el, cible, depart } = prise;
      prise = null;
      el.removeAttribute("data-fx-pris");
      el.removeAttribute("aria-grabbed");
      el.removeAttribute("data-fx-glisse");
      if (depart !== undefined) { if (!valider) deplacer(el, depart); }
      else deplacer(el, valider ? cible : ordre.indexOf(el));
    };
    const stop = () => { minuteurs.forEach(clearTimeout); minuteurs = []; };

    for (const el of rangs) {
      el.addEventListener("pointerdown", (e) => {
        if (e.button !== 0) return;
        stop();
        poser(true);
        nettoyer();
        el.setPointerCapture(e.pointerId);
        el.setAttribute("data-fx-pris", "");
        el.setAttribute("data-fx-glisse", "");
        prise = { el, y: e.clientY, cible: ordre.indexOf(el), pointeur: e.pointerId };
      }, opt);
      el.addEventListener("pointermove", (e) => {
        if (!prise || prise.el !== el || prise.pointeur !== e.pointerId) return;
        const pas = ordre[1].offsetTop - ordre[0].offsetTop;
        const de = ordre.indexOf(el);
        const dy = Math.max(-de * pas - 10, Math.min((ordre.length - 1 - de) * pas + 10, e.clientY - prise.y));
        el.style.transform = `translateY(${dy}px) scale(var(--fx-ordre-l,1.03))`;
        prise.cible = Math.max(0, Math.min(ordre.length - 1, de + Math.round(dy / pas)));
        disposer(el, prise.cible);
      }, opt);
      el.addEventListener("pointerup", () => { if (prise?.pointeur !== undefined) poser(true); }, opt);
      el.addEventListener("pointercancel", () => poser(false), opt);
      el.addEventListener("keydown", (e) => {
        const sens = e.key === "ArrowUp" ? -1 : e.key === "ArrowDown" ? 1 : 0;
        const i = ordre.indexOf(el);
        if (e.key === " " || e.key === "Enter") {
          e.preventDefault();
          if (e.repeat) return;
          if (prise) return poser(true);
          stop();
          nettoyer();
          el.setAttribute("data-fx-pris", "");
          el.setAttribute("aria-grabbed", "true");
          prise = { el, depart: i };
        } else if (e.key === "Escape" && prise) {
          e.preventDefault();
          e.stopPropagation();
          poser(false);
        } else if (sens) {
          e.preventDefault();
          const j = Math.max(0, Math.min(ordre.length - 1, i + sens));
          if (prise?.el === el || e.altKey) deplacer(el, j);
          else ordre[j].focus();
        }
      }, opt);
      el.addEventListener("blur", () => { if (prise?.el === el && prise.depart !== undefined && el.isConnected) requestAnimationFrame(() => { if (document.activeElement !== el && prise?.el === el) poser(true); }); }, opt);
    }
    const appliquer = () => {
      racine.style.setProperty("--fx-ordre-d", `${r.duree}s`);
      racine.style.setProperty("--fx-ordre-l", String(r.levee));
      racine.style.setProperty("--fx-ordre-o", r.ombre ? ".22" : "0");
    };
    appliquer();
    return {
      regler(n) { r = { ...r, ...n }; appliquer(); },
      rejouer() {
        stop();
        poser(false);
        nettoyer();
        const el = ordre[0];
        el.setAttribute("data-fx-pris", "");
        minuteurs.push(setTimeout(() => disposer(el, 1), 250));
        minuteurs.push(setTimeout(() => disposer(el, 2), 600));
        minuteurs.push(setTimeout(() => { el.removeAttribute("data-fx-pris"); deplacer(el, 2); }, 1000));
        const pas = () => ordre[1].offsetTop - ordre[0].offsetTop;
        minuteurs.push(setTimeout(() => { el.style.transform = `translateY(${pas()}px) scale(var(--fx-ordre-l,1.03))`; }, 250));
        minuteurs.push(setTimeout(() => { el.style.transform = `translateY(${2 * pas()}px) scale(var(--fx-ordre-l,1.03))`; }, 600));
      },
      detruire() {
        ecoute.abort();
        stop();
        prise = null;
        nettoyer();
        rangs.forEach((x) => { x.getAnimations().forEach((a) => a.cancel()); liste.appendChild(x); });
        racine.classList.remove("fx-ordre");
        for (const k of ["d", "l", "o"]) racine.style.removeProperty(`--fx-ordre-${k}`);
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
