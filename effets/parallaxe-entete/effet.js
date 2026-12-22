/**
 * parallaxe-entete : au défilement, les plans d'une bannière glissent à des vitesses différentes.
 */

const CSS = `
.fx-parallaxe [data-fx-entete]{position:relative;overflow:hidden}
.fx-parallaxe [data-fx-couche]{transform:translate3d(0,calc(var(--fx-para-y,0)*var(--fx-para-k,0)*var(--fx-para-p,.6)*1px),0)
 scale(calc(1 + var(--fx-para-t,0)*var(--fx-para-z,.06)))}
.fx-parallaxe [data-fx-entete]{opacity:calc(1 - var(--fx-para-t,0)*var(--fx-para-v,.35))}
[data-fx-reduit] .fx-parallaxe [data-fx-couche],[data-fx-reduit].fx-parallaxe [data-fx-couche]{transform:none!important}
[data-fx-reduit] .fx-parallaxe [data-fx-entete],[data-fx-reduit].fx-parallaxe [data-fx-entete]{opacity:1}
`;

export const effet = {
  id: "parallaxe-entete",
  version: 1,
  nom: "En-tête en profondeur",
  famille: "relief 3D",
  resume: "La bannière prend de la profondeur quand la page défile.",
  role: "Donner de l'ampleur à l'en-tête d'une page longue : le fond s'attarde, le premier plan part avec le texte.",
  usages: ["Fiche d'un jeu ou d'un projet", "Page d'une collection", "En-tête d'article"],
  origine: "sHADEX",
  themes: ["sombre", "clair"],
  cibles: ["[data-fx-defil]", "[data-fx-entete]", "[data-fx-couche] (valeur : lenteur de 0 à 1)"],
  parametres: [
    {"cle": "profondeur", "nom": "Profondeur", "type": "plage", "min": 0, "max": 1, "pas": 0.05, "defaut": 0.6},
    {"cle": "zoom", "nom": "Agrandissement au défilement", "type": "plage", "min": 0, "max": 0.2, "pas": 0.01, "defaut": 0.06},
    {"cle": "voile", "nom": "Estompage de l'en-tête", "type": "plage", "min": 0, "max": 0.8, "pas": 0.05, "defaut": 0.35},
    {"cle": "demo", "nom": "Durée de la démonstration", "type": "plage", "min": 0.8, "max": 3, "pas": 0.1, "defaut": 1.6, "unite": "s"},
  ],
  cout: {"repos": "Aucun calcul.", "actif": "Une variable CSS par image pendant le défilement seulement.", "gpu": "Quelques calques composés (transform et opacity). Faible."},
  mouvementReduit: "La bannière défile d'un bloc, sans profondeur.",
  swift: {"piste": "SwiftUI : dans le ScrollView, chaque plan reçoit .visualEffect { vue, proxy in vue.offset(y: max(0, -proxy.frame(in: .scrollView).minY) * lenteur) }, le tout dans un .clipped().", "fichier": "swiftui.swift"},
  textes: {
    en: {"nom": "Layered header", "resume": "The banner gains depth as the page scrolls.", "role": "Give the header of a long page some breadth: the background lingers, the foreground leaves with the text.", "usages": ["Game or project page", "Collection page", "Article header"], "cout": {"repos": "No work.", "actif": "One CSS variable per frame while scrolling only.", "gpu": "A few composited layers (transform and opacity). Low."}, "mouvementReduit": "The banner scrolls as a single block, without depth.", "parametres": {"profondeur": "Depth", "zoom": "Zoom while scrolling", "voile": "Header fade", "demo": "Demo duration"}},
    es: {"nom": "Cabecera con profundidad", "resume": "El banner gana profundidad al desplazar la página.", "role": "Dar amplitud a la cabecera de una página larga: el fondo se rezaga y el primer plano se va con el texto.", "usages": ["Ficha de un juego o proyecto", "Página de una colección", "Cabecera de artículo"], "cout": {"repos": "Sin cálculo.", "actif": "Una variable CSS por fotograma, solo durante el desplazamiento.", "gpu": "Unas pocas capas compuestas (transform y opacity). Bajo."}, "mouvementReduit": "El banner se desplaza en bloque, sin profundidad.", "parametres": {"profondeur": "Profundidad", "zoom": "Ampliación al desplazar", "voile": "Atenuación de la cabecera", "demo": "Duración de la demostración"}},
    it: {"nom": "Intestazione in profondità", "resume": "Il banner acquista profondità quando la pagina scorre.", "role": "Dare respiro all'intestazione di una pagina lunga: lo sfondo indugia, il primo piano se ne va col testo.", "usages": ["Scheda di un gioco o progetto", "Pagina di una raccolta", "Intestazione di un articolo"], "cout": {"repos": "Nessun calcolo.", "actif": "Una variabile CSS per fotogramma, solo durante lo scorrimento.", "gpu": "Pochi livelli composti (transform e opacity). Basso."}, "mouvementReduit": "Il banner scorre in un blocco, senza profondità.", "parametres": {"profondeur": "Profondità", "zoom": "Ingrandimento allo scorrimento", "voile": "Dissolvenza dell'intestazione", "demo": "Durata della dimostrazione"}},
  },
  vue: {
    html: `<div class="vg-para-zone" data-fx-defil tabindex="0"><div class="vg-para-ban" data-fx-entete>
<svg data-fx-couche="0.9" viewBox="0 0 200 100" preserveAspectRatio="xMidYMid slice"><circle class="vg-para-astre" cx="142" cy="32" r="13"/></svg>
<svg data-fx-couche="0.65" viewBox="0 0 200 100" preserveAspectRatio="xMidYMax slice"><path class="vg-para-1" d="M0 68L34 42L58 60L96 30L138 64L168 46L200 66V100H0Z"/></svg>
<svg data-fx-couche="0.4" viewBox="0 0 200 100" preserveAspectRatio="xMidYMax slice"><path class="vg-para-2" d="M0 78C30 58 52 62 78 76S138 62 164 68S190 76 200 72V100H0Z"/></svg>
<svg data-fx-couche="0.1" viewBox="0 0 200 100" preserveAspectRatio="xMidYMax slice"><path class="vg-para-3" d="M0 90C40 76 70 94 108 88S172 80 200 88V100H0Z"/></svg>
</div><div class="vg-para-texte">${["t", "", "", "c", "", "", "c"].map((c) => `<i class="${c}"></i>`).join("")}</div></div>`,
    css: `.vg-parallaxe-entete .vg-para-zone{width:78%;height:82%;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:none;border-radius:12px;background:var(--surface);box-shadow:0 0 0 1px var(--border)}
.vg-parallaxe-entete .vg-para-ban{height:64%;background:color-mix(in srgb,var(--accent-fill) 16%,var(--surface-raised))}
.vg-parallaxe-entete .vg-para-ban svg{position:absolute;inset:0;width:100%;height:100%}
.vg-parallaxe-entete .vg-para-astre{fill:color-mix(in srgb,var(--accent-fill) 35%,#fff)}
.vg-parallaxe-entete .vg-para-1{fill:color-mix(in srgb,var(--accent-fill) 34%,var(--surface-raised))}
.vg-parallaxe-entete .vg-para-2{fill:color-mix(in srgb,var(--accent-fill) 52%,var(--surface))}
.vg-parallaxe-entete .vg-para-3{fill:var(--surface)}
.vg-parallaxe-entete .vg-para-texte{position:relative;padding:12px 16px 20px}
.vg-parallaxe-entete .vg-para-texte i{display:block;height:7px;margin-bottom:11px;border-radius:4px;background:var(--control-strong)}
.vg-parallaxe-entete .vg-para-texte i.t{width:46%;height:11px;background:var(--text-muted)}
.vg-parallaxe-entete .vg-para-texte i.c{width:62%}
.vg-parallaxe-entete.grande .vg-para-zone{width:min(78%,460px)}
.vg-parallaxe-entete.grande .vg-para-texte{padding:22px 28px 36px}
.vg-parallaxe-entete.grande .vg-para-texte i{height:10px;margin-bottom:20px}
.vg-parallaxe-entete.grande .vg-para-texte i.t{height:18px}`,
    force: { profondeur: 0.9, zoom: 0.12 },
  },

  monter(racine, reglages, ctx) {
    const liberer = injecter("fx-parallaxe-entete-css", CSS);
    racine.classList.add("fx-parallaxe");
    let r = { ...reglages };
    let frame = 0;
    let demo = 0;
    const zone = racine.querySelector("[data-fx-defil]");
    const entete = zone?.querySelector("[data-fx-entete]");
    const couches = Array.from(entete?.querySelectorAll("[data-fx-couche]") ?? []);
    couches.forEach((c) => c.style.setProperty("--fx-para-k", String(Number(c.dataset.fxCouche) || 0)));

    const apply = () => {
      frame = 0;
      if (!entete) return;
      const t0 = performance.now();
      const h = entete.offsetHeight || 1;
      const y = ctx.mouvementReduit() ? 0 : Math.min(zone.scrollTop, h);
      entete.style.setProperty("--fx-para-y", y.toFixed(1));
      entete.style.setProperty("--fx-para-t", (y / h).toFixed(3));
      ctx.compter(performance.now() - t0);
    };
    const onScroll = () => {
      if (frame === 0) frame = requestAnimationFrame(apply);
    };
    const arreter = () => {
      cancelAnimationFrame(demo);
      demo = 0;
    };
    zone?.addEventListener("scroll", onScroll, { passive: true });
    zone?.addEventListener("wheel", arreter, { passive: true });
    zone?.addEventListener("pointerdown", arreter);

    // démonstration : un aller et retour, une fois
    const jouer = () => {
      arreter();
      if (!zone || ctx.mouvementReduit()) return;
      const course = Math.min(zone.scrollHeight - zone.clientHeight, entete?.offsetHeight ?? 0);
      const debut = performance.now();
      const pas = (t) => {
        const p = Math.min(1, Math.max(0, (t - debut) / (r.demo * 1000)));
        zone.scrollTop = course * (1 - Math.cos(p * 2 * Math.PI)) / 2;
        demo = p < 1 ? requestAnimationFrame(pas) : 0;
      };
      demo = requestAnimationFrame(pas);
    };
    const appliquer = () => {
      racine.style.setProperty("--fx-para-p", String(r.profondeur));
      racine.style.setProperty("--fx-para-z", String(r.zoom));
      racine.style.setProperty("--fx-para-v", String(r.voile));
      apply();
    };
    appliquer();
    return {
      regler(n) {
        r = { ...r, ...n };
        appliquer();
      },
      rejouer: jouer,
      detruire() {
        arreter();
        cancelAnimationFrame(frame);
        zone?.removeEventListener("scroll", onScroll);
        zone?.removeEventListener("wheel", arreter);
        zone?.removeEventListener("pointerdown", arreter);
        entete?.style.removeProperty("--fx-para-y");
        entete?.style.removeProperty("--fx-para-t");
        couches.forEach((c) => c.style.removeProperty("--fx-para-k"));
        racine.classList.remove("fx-parallaxe");
        for (const k of ["p", "z", "v"]) racine.style.removeProperty(`--fx-para-${k}`);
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
