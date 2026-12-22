/**
 * bouton-en-panneau : le bouton s'agrandit jusqu'à devenir le panneau qu'il ouvre, puis s'y replie.
 * Méthode FLIP : le panneau est déjà à sa place, on le ramène sur le bouton par transform puis on
 * le relâche. Une teinte de la couleur du bouton s'efface en route.
 * Contrat : dev/docs/CONTRAT_EFFET.md.
 */

const CSS = `
.fx-flip [data-fx-bouton]{cursor:pointer}
.fx-flip [data-fx-panneau]{visibility:hidden;transform-origin:0 0;z-index:2}
.fx-flip [data-fx-panneau].fx-flip-vu{visibility:visible;cursor:pointer}
.fx-flip [data-fx-bouton].fx-flip-parti{visibility:hidden}
.fx-flip [data-fx-teinte]{opacity:0;pointer-events:none}
`;

export const effet = {
  id: "bouton-en-panneau",
  version: 1,
  nom: "Bouton qui devient panneau",
  famille: "transition",
  resume: "Le bouton grandit et devient le panneau qu'il ouvre, puis s'y replie.",
  role: "Montrer d'où vient un panneau et où il retourne : l'œil suit une seule forme du début à la fin.",
  usages: ["Bouton « Nouveau » qui ouvre un formulaire", "Filtre qui se déplie", "Détail rapide d'un élément"],
  origine: "sHADEX",
  themes: ["sombre", "clair"],
  cibles: ["[data-fx-bouton]", "[data-fx-panneau]", "[data-fx-teinte] (facultatif)", "[data-fx-contenu] (facultatif)"],
  parametres: [
    { cle: "duree", nom: "Durée", type: "plage", min: 250, max: 700, pas: 10, defaut: 420, unite: "ms" },
    { cle: "rebond", nom: "Rebond", type: "plage", min: 0, max: 1, pas: 0.05, defaut: 0.2 },
    { cle: "arrondi", nom: "Arrondi du panneau", type: "plage", min: 6, max: 32, pas: 1, defaut: 16, unite: "px" },
  ],
  cout: {
    repos: "Aucun calcul.",
    actif: "Quatre mesures à l'ouverture, puis des animations transform et opacity.",
    gpu: "Composition d'un calque pendant le mouvement. Faible.",
  },
  mouvementReduit: "Le panneau apparaît et disparaît d'un coup.",
  swift: {
    piste: "SwiftUI : @Namespace et .matchedGeometryEffect(id: \"panneau\", in: ns) sur le fond du bouton et celui du panneau, bascule dans withAnimation(.spring(duration: 0.42, bounce: 0.12)) ; le contenu en .transition(.opacity).",
    fichier: "swiftui.swift",
  },
  textes: {
    en: {
      nom: "Button into panel",
      resume: "The button grows into the panel it opens, then folds back into it.",
      role: "Show where a panel comes from and where it goes: the eye follows one shape from start to end.",
      usages: ["A “New” button opening a form", "A filter unfolding", "Quick view of an item"],
      cout: { repos: "No computation.", actif: "Four measurements on opening, then transform and opacity animations.", gpu: "One layer composited during the motion. Low." },
      mouvementReduit: "The panel appears and disappears at once.",
      parametres: { duree: "Duration", rebond: "Bounce", arrondi: "Panel corner radius" },
    },
    es: {
      nom: "Botón que se vuelve panel",
      resume: "El botón crece hasta ser el panel que abre y luego se repliega en él.",
      role: "Mostrar de dónde sale un panel y adónde vuelve: la mirada sigue una sola forma de principio a fin.",
      usages: ["Botón «Nuevo» que abre un formulario", "Filtro que se despliega", "Vista rápida de un elemento"],
      cout: { repos: "Ningún cálculo.", actif: "Cuatro medidas al abrir y después animaciones de transform y opacity.", gpu: "Composición de una capa durante el movimiento. Baja." },
      mouvementReduit: "El panel aparece y desaparece de golpe.",
      parametres: { duree: "Duración", rebond: "Rebote", arrondi: "Redondeo del panel" },
    },
    it: {
      nom: "Pulsante che diventa pannello",
      resume: "Il pulsante cresce fino a diventare il pannello che apre, poi vi si richiude.",
      role: "Mostrare da dove arriva un pannello e dove torna: l'occhio segue una sola forma dall'inizio alla fine.",
      usages: ["Pulsante «Nuovo» che apre un modulo", "Filtro che si dispiega", "Anteprima rapida di un elemento"],
      cout: { repos: "Nessun calcolo.", actif: "Quattro misure all'apertura, poi animazioni di transform e opacity.", gpu: "Composizione di un livello durante il movimento. Bassa." },
      mouvementReduit: "Il pannello appare e scompare di colpo.",
      parametres: { duree: "Durata", rebond: "Rimbalzo", arrondi: "Arrotondamento del pannello" },
    },
  },
  vue: {
    html: `<button class="bp-bouton" type="button" data-fx-bouton aria-expanded="false"><i></i></button><div class="bp-panneau" data-fx-panneau><div class="bp-contenu" data-fx-contenu><i class="bp-titre"></i><i></i><i></i><i></i></div><div class="bp-teinte" data-fx-teinte></div></div>`,
    css: `
.vg-bouton-en-panneau .bp-bouton{display:flex;align-items:center;justify-content:center;width:108px;height:38px;padding:0;border:0;border-radius:10px;background:var(--accent-fill)}
.vg-bouton-en-panneau .bp-bouton i{display:block;width:48px;height:6px;border-radius:3px;background:var(--bg);opacity:.85}
.vg-bouton-en-panneau .bp-panneau{position:absolute;inset:0;margin:auto;width:68%;height:74%;background:var(--surface-raised);box-shadow:0 0 0 1px var(--border-strong),0 14px 34px rgba(0,0,0,.22);overflow:hidden;border-radius:16px}
.vg-bouton-en-panneau .bp-contenu{padding:18px;display:flex;flex-direction:column;gap:11px}
.vg-bouton-en-panneau .bp-contenu i{display:block;height:8px;border-radius:4px;background:var(--control-strong)}
.vg-bouton-en-panneau .bp-contenu i:last-child{width:58%}
.vg-bouton-en-panneau .bp-contenu .bp-titre{height:12px;width:44%;background:var(--text-muted);margin-bottom:6px}
.vg-bouton-en-panneau .bp-teinte{position:absolute;inset:0;background:var(--accent-fill)}
.vg-bouton-en-panneau.grande .bp-bouton{width:180px;height:56px;border-radius:14px}
.vg-bouton-en-panneau.grande .bp-bouton i{width:80px;height:9px;border-radius:5px}
.vg-bouton-en-panneau.grande .bp-panneau{width:min(68%,400px)}
.vg-bouton-en-panneau.grande .bp-contenu{padding:30px;gap:18px}
.vg-bouton-en-panneau.grande .bp-contenu i{height:12px;border-radius:6px}
.vg-bouton-en-panneau.grande .bp-contenu .bp-titre{height:18px}`,
    force: { duree: 560, rebond: 0.35 },
  },

  monter(racine, reglages, ctx) {
    const liberer = injecter("fx-bouton-en-panneau-css", CSS);
    racine.classList.add("fx-flip");
    let r = { ...reglages };
    const bouton = racine.querySelector("[data-fx-bouton]");
    const panneau = racine.querySelector("[data-fx-panneau]");
    const teinte = panneau?.querySelector("[data-fx-teinte]");
    const contenu = panneau?.querySelector("[data-fx-contenu]");
    let ouvert = false;
    let anims = [];
    let minuterie = 0;

    const stopper = () => {
      anims.forEach((a) => a.cancel());
      anims = [];
    };
    const ranger = () => {
      stopper();
      panneau.classList.toggle("fx-flip-vu", ouvert);
      bouton.classList.toggle("fx-flip-parti", ouvert);
      bouton.setAttribute("aria-expanded", String(ouvert));
    };
    const basculer = (oui) => {
      if (!bouton || !panneau || oui === ouvert) return;
      stopper();
      ouvert = oui;
      if (ctx.mouvementReduit()) return ranger();
      panneau.classList.add("fx-flip-vu");
      bouton.classList.add("fx-flip-parti");
      bouton.setAttribute("aria-expanded", String(ouvert));
      /* mesures de mise en page : elles ignorent les transform en cours */
      const sx = bouton.offsetWidth / panneau.offsetWidth;
      const sy = bouton.offsetHeight / panneau.offsetHeight;
      const dx = bouton.offsetLeft - panneau.offsetLeft;
      const dy = bouton.offsetTop - panneau.offsetTop;
      const rayon = parseFloat(getComputedStyle(bouton).borderTopLeftRadius) || 0;
      const petit = { transform: `translate(${dx}px,${dy}px) scale(${sx},${sy})`, borderRadius: `${rayon / sx}px / ${rayon / sy}px` };
      const grand = { transform: "translate(0px,0px) scale(1,1)", borderRadius: `${r.arrondi}px / ${r.arrondi}px` };
      const duree = oui ? r.duree : r.duree * 0.8;
      const courbe = oui ? `cubic-bezier(.3,${(1 + r.rebond * 0.35).toFixed(2)},.3,1)` : "cubic-bezier(.4,0,.2,1)";
      const opt = { duration: duree, fill: "both" };
      const forme = panneau.animate(oui ? [petit, grand] : [grand, petit], { ...opt, easing: courbe });
      anims = [forme];
      if (teinte) anims.push(teinte.animate(oui ? [{ opacity: 1 }, { opacity: 0, offset: 0.55 }, { opacity: 0 }] : [{ opacity: 0 }, { opacity: 0, offset: 0.4 }, { opacity: 1 }], opt));
      if (contenu) anims.push(contenu.animate(oui ? [{ opacity: 0 }, { opacity: 0, offset: 0.4 }, { opacity: 1 }] : [{ opacity: 1 }, { opacity: 0, offset: 0.35 }, { opacity: 0 }], opt));
      forme.onfinish = ranger;
    };
    const annuler = () => {
      clearTimeout(minuterie);
      minuterie = 0;
    };
    const onClick = (e) => {
      const t = e.target instanceof Element ? e.target : null;
      annuler();
      if (t?.closest("[data-fx-bouton]")) basculer(true);
      else if (ouvert) basculer(false);
    };
    const onKey = (e) => {
      if (e.key === "Escape" && ouvert) {
        annuler();
        basculer(false);
      }
    };
    racine.addEventListener("click", onClick);
    racine.addEventListener("keydown", onKey);

    const appliquer = () => {
      if (panneau) panneau.style.borderRadius = `${r.arrondi}px`;
    };
    appliquer();

    return {
      regler(n) {
        r = { ...r, ...n };
        appliquer();
      },
      /* démonstration : ouvre, laisse voir, referme */
      rejouer() {
        if (minuterie) return;
        const retour = () => {
          minuterie = 0;
          basculer(false);
        };
        basculer(true);
        minuterie = setTimeout(retour, r.duree + 900);
      },
      detruire() {
        annuler();
        racine.removeEventListener("click", onClick);
        racine.removeEventListener("keydown", onKey);
        ouvert = false;
        if (bouton && panneau) ranger();
        panneau?.style.removeProperty("border-radius");
        racine.classList.remove("fx-flip");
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
