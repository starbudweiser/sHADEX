/**
 * mise-au-point : le contenu arrive flou, très légèrement agrandi, puis devient net.
 * Jouée une fois ; aucun filtre ne reste en place ensuite.
 * Contrat : dev/docs/CONTRAT_EFFET.md.
 */

const CSS = `
.fx-net.fx-net-joue [data-fx-net]{
 animation:fx-net-in var(--fx-net-duree,.52s) cubic-bezier(.22,.7,.2,1) backwards;
 animation-delay:calc(var(--fx-net-i,0) * var(--fx-net-ecart,60ms))}
@keyframes fx-net-in{from{opacity:0;filter:blur(var(--fx-net-flou,10px));transform:scale(var(--fx-net-echelle,1.03))}
 to{opacity:1;filter:blur(0);transform:none}}
[data-fx-reduit] .fx-net [data-fx-net],[data-fx-reduit].fx-net [data-fx-net]{animation:none!important}
`;

export const effet = {
  id: "mise-au-point",
  version: 1,
  nom: "Mise au point",
  famille: "flou",
  resume: "Le contenu arrive flou puis devient net, comme une optique qui se règle.",
  role: "Faire apparaître un contenu qui vient d'être chargé en douceur, sans le déplacer.",
  usages: ["Image ou aperçu chargé", "Résultat d'un calcul", "Fiche qui s'ouvre"],
  origine: "sHADEX",
  themes: ["sombre", "clair"],
  cibles: ["[data-fx-net]"],
  parametres: [
    { cle: "flou", nom: "Flou de départ", type: "plage", min: 2, max: 24, pas: 1, defaut: 10, unite: "px" },
    { cle: "duree", nom: "Durée", type: "plage", min: 0.2, max: 0.7, pas: 0.02, defaut: 0.52, unite: "s" },
    { cle: "echelle", nom: "Agrandissement de départ", type: "plage", min: 1, max: 1.1, pas: 0.005, defaut: 1.03 },
    { cle: "ecart", nom: "Écart entre les éléments", type: "plage", min: 0, max: 150, pas: 5, defaut: 60, unite: "ms" },
  ],
  cout: {
    repos: "Aucun calcul.",
    actif: "Une animation CSS par élément (filter, opacity, transform), une seule fois.",
    gpu: "Flou recalculé pendant l'arrivée. Modéré sur de grandes surfaces, nul ensuite.",
  },
  mouvementReduit: "Le contenu est net d'emblée.",
  swift: {
    piste: "SwiftUI : .blur(radius: net ? 0 : 10).opacity(net ? 1 : 0).scaleEffect(net ? 1 : 1.03) avec .animation(.easeOut(duration: 0.52).delay(Double(i) * 0.06), value: net) dans .onAppear, ou .transition(.blurReplace) sous macOS 14.",
    fichier: "swiftui.swift",
  },
  textes: {
    en: {
      nom: "Pull focus",
      resume: "Content arrives blurred, then turns sharp, like a lens being set.",
      role: "Bring in freshly loaded content gently, without moving it.",
      usages: ["Loaded picture or preview", "Result of a computation", "A sheet opening"],
      cout: { repos: "No computation.", actif: "One CSS animation per element (filter, opacity, transform), played once.", gpu: "Blur recomputed during the arrival. Moderate on large areas, none afterwards." },
      mouvementReduit: "Content is sharp right away.",
      parametres: { flou: "Starting blur", duree: "Duration", echelle: "Starting scale", ecart: "Gap between elements" },
    },
    es: {
      nom: "Enfoque",
      resume: "El contenido llega borroso y luego se vuelve nítido, como un objetivo que se ajusta.",
      role: "Hacer aparecer con suavidad un contenido recién cargado, sin desplazarlo.",
      usages: ["Imagen o vista previa cargada", "Resultado de un cálculo", "Ficha que se abre"],
      cout: { repos: "Ningún cálculo.", actif: "Una animación CSS por elemento (filter, opacity, transform), una sola vez.", gpu: "Desenfoque recalculado durante la llegada. Moderado en superficies grandes, nulo después." },
      mouvementReduit: "El contenido aparece nítido de inmediato.",
      parametres: { flou: "Desenfoque inicial", duree: "Duración", echelle: "Ampliación inicial", ecart: "Separación entre elementos" },
    },
    it: {
      nom: "Messa a fuoco",
      resume: "Il contenuto arriva sfocato e poi diventa nitido, come un obiettivo che si regola.",
      role: "Far comparire con dolcezza un contenuto appena caricato, senza spostarlo.",
      usages: ["Immagine o anteprima caricata", "Risultato di un calcolo", "Scheda che si apre"],
      cout: { repos: "Nessun calcolo.", actif: "Un'animazione CSS per elemento (filter, opacity, transform), una sola volta.", gpu: "Sfocatura ricalcolata durante l'arrivo. Moderata su grandi superfici, nulla dopo." },
      mouvementReduit: "Il contenuto è subito nitido.",
      parametres: { flou: "Sfocatura iniziale", duree: "Durata", echelle: "Ingrandimento iniziale", ecart: "Distanza tra gli elementi" },
    },
  },
  vue: {
    html: `<div class="mp-carte"><div class="mp-image" data-fx-net><i class="mp-soleil"></i><i class="mp-mont"></i></div><i class="mp-l" data-fx-net></i><i class="mp-l court" data-fx-net></i></div>`,
    css: `
.vg-mise-au-point .mp-carte{width:62%;padding:10px;border-radius:14px;background:var(--surface-raised);box-shadow:0 0 0 1px var(--border)}
.vg-mise-au-point .mp-image{position:relative;overflow:hidden;aspect-ratio:2/1;border-radius:8px;background:var(--control-strong)}
.vg-mise-au-point .mp-soleil{position:absolute;right:18%;top:18%;width:16%;aspect-ratio:1;border-radius:50%;background:var(--accent-fill)}
.vg-mise-au-point .mp-mont{position:absolute;inset:38% 8% 0;clip-path:polygon(0 100%,32% 12%,52% 60%,70% 32%,100% 100%);background:var(--text-muted)}
.vg-mise-au-point .mp-l{display:block;height:8px;width:74%;margin:11px 4px 0;border-radius:4px;background:var(--control-strong)}
.vg-mise-au-point .mp-l.court{width:46%;margin:8px 4px 2px}
.vg-mise-au-point.grande .mp-carte{width:min(64%,380px);padding:16px;border-radius:18px}
.vg-mise-au-point.grande .mp-image{border-radius:12px}
.vg-mise-au-point.grande .mp-l{height:12px;margin:18px 6px 0;border-radius:6px}
.vg-mise-au-point.grande .mp-l.court{margin:12px 6px 4px}`,
    force: { flou: 14, duree: 0.7, echelle: 1.05, ecart: 90 },
  },

  monter(racine, reglages, ctx) {
    const liberer = injecter("fx-mise-au-point-css", CSS);
    racine.classList.add("fx-net");
    let r = { ...reglages };
    const elements = () => Array.from(racine.querySelectorAll("[data-fx-net]"));
    const jouer = () => {
      racine.classList.remove("fx-net-joue");
      if (ctx.mouvementReduit()) return;
      elements().forEach((el, i) => el.style.setProperty("--fx-net-i", String(Math.min(i, 5))));
      void racine.offsetWidth;
      racine.classList.add("fx-net-joue");
    };
    const appliquer = () => {
      racine.style.setProperty("--fx-net-flou", `${r.flou}px`);
      racine.style.setProperty("--fx-net-duree", `${r.duree}s`);
      racine.style.setProperty("--fx-net-echelle", String(r.echelle));
      racine.style.setProperty("--fx-net-ecart", `${r.ecart}ms`);
    };
    appliquer();
    jouer();
    return {
      regler(n) {
        r = { ...r, ...n };
        appliquer();
      },
      rejouer: jouer,
      detruire() {
        racine.classList.remove("fx-net", "fx-net-joue");
        elements().forEach((el) => el.style.removeProperty("--fx-net-i"));
        for (const k of ["--fx-net-flou", "--fx-net-duree", "--fx-net-echelle", "--fx-net-ecart"]) racine.style.removeProperty(k);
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
