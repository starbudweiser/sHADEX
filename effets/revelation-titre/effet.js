/**
 * revelation-titre : des barres de titre se découvrent derrière un masque, de gauche à droite,
 * l'une après l'autre. Jouée une fois, puis immobile.
 * Contrat : dev/docs/CONTRAT_EFFET.md.
 */

const CSS = `
.fx-revel.fx-revel-joue [data-fx-titre]{
 animation:fx-revel-in var(--fx-revel-duree,.6s) cubic-bezier(.65,0,.2,1) backwards;
 animation-delay:calc(var(--fx-revel-i,0) * var(--fx-revel-ecart,90ms))}
@keyframes fx-revel-in{from{clip-path:inset(0 100% 0 0);transform:translate(calc(var(--fx-revel-glisse,12px) * -1),0)}
 to{clip-path:inset(0 0 0 0);transform:none}}
[data-fx-reduit] .fx-revel [data-fx-titre],[data-fx-reduit].fx-revel [data-fx-titre]{animation:none!important}
`;

export const effet = {
  id: "revelation-titre",
  version: 1,
  nom: "Titre révélé par un masque",
  famille: "transition",
  resume: "Les lignes d'un titre se découvrent derrière un masque, l'une après l'autre.",
  role: "Donner un temps à un titre à l'ouverture d'une page ou d'une section, sans le faire voler ni rebondir.",
  usages: ["En-tête de page", "Titre d'une section qui arrive", "Écran d'accueil"],
  origine: "sHADEX",
  themes: ["sombre", "clair"],
  cibles: ["[data-fx-titre]"],
  parametres: [
    { cle: "duree", nom: "Durée", type: "plage", min: 0.25, max: 0.7, pas: 0.05, defaut: 0.6, unite: "s" },
    { cle: "ecart", nom: "Écart entre les lignes", type: "plage", min: 0, max: 200, pas: 10, defaut: 90, unite: "ms" },
    { cle: "glisse", nom: "Glissement", type: "plage", min: 0, max: 32, pas: 1, defaut: 12, unite: "px" },
  ],
  cout: {
    repos: "Aucun calcul.",
    actif: "Une animation CSS par ligne (clip-path et transform), une seule fois.",
    gpu: "Composition pendant la révélation seulement. Très faible.",
  },
  mouvementReduit: "Le titre est affiché d'emblée.",
  swift: {
    piste: "SwiftUI : .mask(alignment: .leading) { Rectangle().scaleEffect(x: vu ? 1 : 0, anchor: .leading) } avec .animation(.timingCurve(0.65, 0, 0.2, 1, duration: 0.6).delay(Double(i) * 0.09), value: vu) et un .offset(x: vu ? 0 : -12).",
    fichier: "swiftui.swift",
  },
  textes: {
    en: {
      nom: "Masked title reveal",
      resume: "Title lines are uncovered behind a mask, one after the other.",
      role: "Give a title its moment when a page or section opens, without making it fly or bounce.",
      usages: ["Page header", "Title of an incoming section", "Welcome screen"],
      cout: { repos: "No computation.", actif: "One CSS animation per line (clip-path and transform), played once.", gpu: "Compositing during the reveal only. Very low." },
      mouvementReduit: "The title is shown right away.",
      parametres: { duree: "Duration", ecart: "Gap between lines", glisse: "Slide" },
    },
    es: {
      nom: "Título revelado por máscara",
      resume: "Las líneas de un título se descubren tras una máscara, una tras otra.",
      role: "Dar su momento a un título al abrir una página o una sección, sin hacerlo volar ni rebotar.",
      usages: ["Encabezado de página", "Título de una sección que llega", "Pantalla de bienvenida"],
      cout: { repos: "Ningún cálculo.", actif: "Una animación CSS por línea (clip-path y transform), una sola vez.", gpu: "Composición solo durante la revelación. Muy baja." },
      mouvementReduit: "El título aparece de inmediato.",
      parametres: { duree: "Duración", ecart: "Separación entre líneas", glisse: "Deslizamiento" },
    },
    it: {
      nom: "Titolo rivelato da una maschera",
      resume: "Le righe di un titolo si scoprono dietro una maschera, una dopo l'altra.",
      role: "Dare il suo momento a un titolo all'apertura di una pagina o di una sezione, senza farlo volare o rimbalzare.",
      usages: ["Intestazione di pagina", "Titolo di una sezione in arrivo", "Schermata di benvenuto"],
      cout: { repos: "Nessun calcolo.", actif: "Un'animazione CSS per riga (clip-path e transform), una sola volta.", gpu: "Composizione solo durante la rivelazione. Molto bassa." },
      mouvementReduit: "Il titolo compare subito.",
      parametres: { duree: "Durata", ecart: "Distanza tra le righe", glisse: "Scorrimento" },
    },
  },
  vue: {
    html: `<div class="rt-bloc"><i class="rt-a" data-fx-titre></i><i class="rt-b" data-fx-titre></i><i class="rt-c" data-fx-titre></i></div>`,
    css: `
.vg-revelation-titre .rt-bloc{width:70%;display:flex;flex-direction:column}
.vg-revelation-titre i{display:block;border-radius:5px}
.vg-revelation-titre .rt-a{height:26px;width:100%;background:var(--text-strong)}
.vg-revelation-titre .rt-b{height:26px;width:66%;margin-top:9px;background:var(--text-strong)}
.vg-revelation-titre .rt-c{height:9px;width:82%;margin-top:18px;background:var(--text-muted);opacity:.6}
.vg-revelation-titre.grande .rt-bloc{width:min(70%,400px)}
.vg-revelation-titre.grande .rt-a,.vg-revelation-titre.grande .rt-b{height:52px;border-radius:8px}
.vg-revelation-titre.grande .rt-b{margin-top:16px}
.vg-revelation-titre.grande .rt-c{height:14px;margin-top:32px}`,
    force: { duree: 0.7, ecart: 130, glisse: 16 },
  },

  monter(racine, reglages, ctx) {
    const liberer = injecter("fx-revelation-titre-css", CSS);
    racine.classList.add("fx-revel");
    let r = { ...reglages };
    const lignes = () => Array.from(racine.querySelectorAll("[data-fx-titre]"));
    const jouer = () => {
      racine.classList.remove("fx-revel-joue");
      if (ctx.mouvementReduit()) return;
      lignes().forEach((el, i) => el.style.setProperty("--fx-revel-i", String(i)));
      void racine.offsetWidth;
      racine.classList.add("fx-revel-joue");
    };
    const appliquer = () => {
      racine.style.setProperty("--fx-revel-duree", `${r.duree}s`);
      racine.style.setProperty("--fx-revel-ecart", `${r.ecart}ms`);
      racine.style.setProperty("--fx-revel-glisse", `${r.glisse}px`);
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
        racine.classList.remove("fx-revel", "fx-revel-joue");
        lignes().forEach((el) => el.style.removeProperty("--fx-revel-i"));
        for (const k of ["--fx-revel-duree", "--fx-revel-ecart", "--fx-revel-glisse"]) racine.style.removeProperty(k);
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
