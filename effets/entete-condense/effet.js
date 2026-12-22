/**
 * entete-condense : l'en-tête collé en haut se réduit en douceur quand on fait défiler.
 * La course vaut exactement la hauteur perdue : le contenu reste au ras de l'en-tête.
 * Uniquement transform et opacity.
 * Contrat : dev/docs/CONTRAT_EFFET.md.
 */

const CSS = `
.fx-condense [data-fx-defile]{position:relative}
.fx-condense [data-fx-entete]{position:sticky;top:0;z-index:2;pointer-events:none}
.fx-condense [data-fx-entete-fond],.fx-condense [data-fx-entete-contenu]{transform-origin:0 0;transition:transform var(--fx-condense-lissage,160ms) ease-out}
.fx-condense [data-fx-entete-fond]{position:absolute;inset:0;transform:scaleY(var(--fx-condense-k,1))}
.fx-condense [data-fx-entete-fond]::after{content:"";position:absolute;left:0;right:0;top:100%;height:14px;background:linear-gradient(rgba(0,0,0,var(--fx-condense-ombre,.25)),rgba(0,0,0,0));opacity:var(--fx-condense-p,0);transition:opacity var(--fx-condense-lissage,160ms) ease-out}
.fx-condense [data-fx-entete-contenu]{position:relative;pointer-events:auto;transform:scale(var(--fx-condense-k,1))}
.fx-condense [data-fx-entete-detail]{opacity:calc(1 - var(--fx-condense-p,0));transition:opacity var(--fx-condense-lissage,160ms) ease-out}
[data-fx-reduit] .fx-condense [data-fx-entete] *,[data-fx-reduit] .fx-condense [data-fx-entete] *::after,
.fx-condense[data-fx-reduit] [data-fx-entete] *,.fx-condense[data-fx-reduit] [data-fx-entete] *::after{transition:none}
`;

const image = (n) => new URL(`../../labo/illustrations/${n}.jpg`, import.meta.url).href;

export const effet = {
  id: "entete-condense",
  version: 1,
  nom: "En-tête condensé",
  famille: "transition",
  resume: "L'en-tête se réduit en douceur quand on fait défiler.",
  role: "Rendre de la place au contenu tout en gardant le titre sous les yeux.",
  usages: ["Fiche d'un élément", "Page de réglages longue", "Liste avec titre et filtres"],
  origine: "sHADEX",
  themes: ["sombre", "clair"],
  cibles: ["[data-fx-defile]", "[data-fx-entete] (premier enfant de la zone)", "[data-fx-entete-fond]", "[data-fx-entete-contenu]", "[data-fx-entete-detail]"],
  icone: `<rect x="3" y="3" width="18" height="6" rx="1.5"/><path d="M5 13h14M5 17h14M5 21h9"/>`,
  parametres: [
    { cle: "reduction", nom: "Réduction de l'en-tête", type: "plage", min: 0.15, max: 0.5, pas: 0.01, defaut: 0.38 },
    { cle: "ombre", nom: "Ombre sous l'en-tête", type: "plage", min: 0, max: 0.5, pas: 0.02, defaut: 0.24 },
    { cle: "lissage", nom: "Douceur", type: "plage", min: 0, max: 400, pas: 10, defaut: 160, unite: "ms" },
  ],
  cout: {
    repos: "Aucun calcul.",
    actif: "Une lecture du défilement par image, deux transforms et deux opacités.",
    gpu: "Composition de l'en-tête pendant le défilement. Très faible.",
  },
  mouvementReduit: "L'en-tête passe d'un coup de la grande à la petite taille.",
  swift: {
    piste: "SwiftUI : .onScrollGeometryChange pour obtenir une progression p de 0 à 1, puis un en-tête en .safeAreaInset(edge: .top) avec .scaleEffect(1 - 0.38 * p, anchor: .topLeading) et .opacity(1 - p) sur le sous-titre.",
    fichier: "swiftui.swift",
  },
  textes: {
    en: {
      nom: "Condensing header",
      resume: "The header shrinks gently as you scroll.",
      role: "Give room back to the content while keeping the title in sight.",
      usages: ["Item detail page", "Long settings page", "List with title and filters"],
      cout: { repos: "No computation.", actif: "One scroll read per frame, two transforms and two opacities.", gpu: "Header compositing while scrolling. Very low." },
      mouvementReduit: "The header switches at once from large to small.",
      parametres: { reduction: "Header shrink", ombre: "Shadow under header", lissage: "Smoothness" },
    },
    es: {
      nom: "Cabecera compacta",
      resume: "La cabecera se reduce con suavidad al desplazarse.",
      role: "Devolver espacio al contenido sin perder de vista el título.",
      usages: ["Ficha de un elemento", "Página de ajustes larga", "Lista con título y filtros"],
      cout: { repos: "Ningún cálculo.", actif: "Una lectura del desplazamiento por fotograma, dos transform y dos opacidades.", gpu: "Composición de la cabecera al desplazar. Muy baja." },
      mouvementReduit: "La cabecera pasa de golpe de grande a pequeña.",
      parametres: { reduction: "Reducción de la cabecera", ombre: "Sombra bajo la cabecera", lissage: "Suavidad" },
    },
    it: {
      nom: "Intestazione compatta",
      resume: "L'intestazione si riduce dolcemente mentre si scorre.",
      role: "Restituire spazio al contenuto tenendo il titolo sotto gli occhi.",
      usages: ["Scheda di un elemento", "Pagina di impostazioni lunga", "Elenco con titolo e filtri"],
      cout: { repos: "Nessun calcolo.", actif: "Una lettura dello scorrimento per fotogramma, due transform e due opacità.", gpu: "Composizione dell'intestazione durante lo scorrimento. Molto bassa." },
      mouvementReduit: "L'intestazione passa di colpo da grande a piccola.",
      parametres: { reduction: "Riduzione dell'intestazione", ombre: "Ombra sotto l'intestazione", lissage: "Morbidezza" },
    },
  },
  vue: {
    html: `<div class="ec-carte"><div class="ec-zone" data-fx-defile tabindex="0"><div class="ec-tete" data-fx-entete><div class="ec-fond" data-fx-entete-fond></div><div class="ec-contenu" data-fx-entete-contenu><img src="${image("montagne")}" alt=""><span><i></i><i data-fx-entete-detail></i></span></div></div>${[82, 64, 90, 72, 86, 58, 78, 68].map((l) => `<p><i style="width:${l}%"></i></p>`).join("")}</div></div>`,
    css: `
.vg-entete-condense .ec-carte{width:80%;border-radius:12px;overflow:hidden;background:var(--surface);box-shadow:0 0 0 1px var(--border)}
.vg-entete-condense .ec-zone{height:156px;overflow-y:auto;scrollbar-width:none}
.vg-entete-condense .ec-fond{background:var(--surface-raised);border-bottom:1px solid var(--border)}
.vg-entete-condense .ec-contenu{display:flex;align-items:center;gap:10px;height:66px;padding:0 10px}
.vg-entete-condense .ec-contenu img{width:66px;height:46px;object-fit:cover;border-radius:7px}
.vg-entete-condense .ec-contenu span{flex:1;display:flex;flex-direction:column;gap:9px}
.vg-entete-condense .ec-contenu i{height:10px;width:66%;border-radius:5px;background:var(--text-strong)}
.vg-entete-condense .ec-contenu i+i{height:6px;width:44%;background:var(--text-muted)}
.vg-entete-condense .ec-zone p{margin:0;padding:11px 12px;border-bottom:1px solid var(--border)}
.vg-entete-condense .ec-zone p i{display:block;height:6px;border-radius:3px;background:var(--text-muted);opacity:.65}
.vg-entete-condense.grande .ec-carte{width:min(80%,460px)}
.vg-entete-condense.grande .ec-zone{height:330px}
.vg-entete-condense.grande .ec-contenu{height:128px;gap:20px;padding:0 20px}
.vg-entete-condense.grande .ec-contenu img{width:132px;height:90px}
.vg-entete-condense.grande .ec-contenu i{height:18px;border-radius:9px}
.vg-entete-condense.grande .ec-contenu i+i{height:10px}
.vg-entete-condense.grande .ec-zone p{padding:20px}
.vg-entete-condense.grande .ec-zone p i{height:10px;border-radius:5px}`,
    repos: (racine) => {
      const z = racine.querySelector("[data-fx-defile]");
      requestAnimationFrame(() => { z.scrollTop = 48; });
    },
    force: { reduction: 0.44, ombre: 0.4 },
  },

  monter(racine, reglages, ctx) {
    const liberer = injecter("fx-entete-condense-css", CSS);
    racine.classList.add("fx-condense");
    let r = { ...reglages };
    const zone = racine.querySelector("[data-fx-defile]");
    const tete = racine.querySelector("[data-fx-entete]");
    let image = 0;

    const mesurer = () => {
      image = 0;
      if (!zone || !tete) return;
      const course = tete.offsetHeight * r.reduction;
      let p = course > 0 ? Math.min(1, Math.max(0, zone.scrollTop / course)) : 0;
      if (ctx.mouvementReduit()) p = p > 0.5 ? 1 : 0;
      racine.style.setProperty("--fx-condense-p", String(p));
      racine.style.setProperty("--fx-condense-k", String(1 - p * r.reduction));
    };
    const demander = () => {
      if (!image) image = requestAnimationFrame(mesurer);
    };
    zone?.addEventListener("scroll", demander, { passive: true });
    const veille = new ResizeObserver(demander);
    if (tete) veille.observe(tete);
    const appliquer = () => {
      racine.style.setProperty("--fx-condense-ombre", String(r.ombre));
      racine.style.setProperty("--fx-condense-lissage", `${r.lissage}ms`);
      mesurer();
    };
    appliquer();
    return {
      regler(n) {
        r = { ...r, ...n };
        appliquer();
      },
      rejouer() {
        if (!zone || !tete) return;
        const course = tete.offsetHeight * r.reduction;
        const suite = zone.scrollTop >= course ? 0 : course * 1.6;
        zone.scrollTo({ top: suite, behavior: ctx.mouvementReduit() ? "auto" : "smooth" });
      },
      detruire() {
        cancelAnimationFrame(image);
        veille.disconnect();
        zone?.removeEventListener("scroll", demander);
        racine.classList.remove("fx-condense");
        for (const k of ["--fx-condense-p", "--fx-condense-k", "--fx-condense-ombre", "--fx-condense-lissage"]) racine.style.removeProperty(k);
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
