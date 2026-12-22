/**
 * bords-de-defilement : une ombre discrète en haut ou en bas tant que le contenu continue de ce côté.
 * Deux calques posés sur la zone qui défile ; seule leur opacité change.
 * Contrat : dev/docs/CONTRAT_EFFET.md.
 */

const CSS = `
.fx-bords-cadre{position:relative}
.fx-bords [data-fx-defile]{position:relative}
.fx-bords-ombre{position:absolute;height:var(--fx-bords-hauteur,22px);pointer-events:none;opacity:0;z-index:2;transition:opacity .18s ease;
 background:linear-gradient(var(--fx-bords-sens),rgba(0,0,0,var(--fx-bords-force,.28)),rgba(0,0,0,0));border:0 solid var(--border-strong)}
.fx-bords-haut{--fx-bords-sens:to bottom;border-top-width:1px}
.fx-bords-bas{--fx-bords-sens:to top;border-bottom-width:1px}
[data-fx-reduit] .fx-bords-ombre{transition:none}
`;

const image = (n) => new URL(`../../labo/illustrations/${n}.jpg`, import.meta.url).href;

export const effet = {
  id: "bords-de-defilement",
  version: 1,
  nom: "Bords de défilement",
  famille: "lumière",
  resume: "Une ombre discrète en haut ou en bas quand le contenu continue.",
  role: "Dire qu'il reste quelque chose à voir, et de quel côté, sans barre de défilement visible.",
  usages: ["Liste dans un panneau", "Menu long", "Contenu d'une boîte de dialogue"],
  origine: "sHADEX",
  themes: ["sombre", "clair"],
  cibles: ["[data-fx-defile] (zone qui défile, dans un parent)"],
  icone: `<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M4 8h16M4 16h16"/>`,
  parametres: [
    { cle: "hauteur", nom: "Hauteur de l'ombre", type: "plage", min: 8, max: 48, pas: 1, defaut: 22, unite: "px" },
    { cle: "force", nom: "Intensité", type: "plage", min: 0.08, max: 0.6, pas: 0.02, defaut: 0.28 },
    { cle: "distance", nom: "Course avant pleine ombre", type: "plage", min: 4, max: 80, pas: 2, defaut: 24, unite: "px" },
  ],
  cout: {
    repos: "Aucun calcul.",
    actif: "Trois mesures par image pendant le défilement.",
    gpu: "Opacité de deux calques. Très faible.",
  },
  mouvementReduit: "Les ombres apparaissent sans fondu et le rejeu saute à la position.",
  swift: {
    piste: "SwiftUI : .onScrollGeometryChange pour lire le décalage et la hauteur restante, puis deux LinearGradient en .overlay(alignment: .top) et .bottom avec .allowsHitTesting(false) et une opacité liée à ces valeurs.",
    fichier: "swiftui.swift",
  },
  textes: {
    en: {
      nom: "Scroll edges",
      resume: "A soft shadow at the top or bottom when the content carries on.",
      role: "Say there is more to see, and on which side, without a visible scrollbar.",
      usages: ["List in a panel", "Long menu", "Dialog content"],
      cout: { repos: "No computation.", actif: "Three measurements per frame while scrolling.", gpu: "Opacity of two layers. Very low." },
      mouvementReduit: "Shadows appear with no fade and replay jumps to the position.",
      parametres: { hauteur: "Shadow height", force: "Strength", distance: "Travel to full shadow" },
    },
    es: {
      nom: "Bordes de desplazamiento",
      resume: "Una sombra discreta arriba o abajo cuando el contenido continúa.",
      role: "Indicar que queda algo por ver, y en qué lado, sin barra de desplazamiento visible.",
      usages: ["Lista en un panel", "Menú largo", "Contenido de un cuadro de diálogo"],
      cout: { repos: "Ningún cálculo.", actif: "Tres medidas por fotograma al desplazar.", gpu: "Opacidad de dos capas. Muy baja." },
      mouvementReduit: "Las sombras aparecen sin fundido y la repetición salta a la posición.",
      parametres: { hauteur: "Altura de la sombra", force: "Intensidad", distance: "Recorrido hasta la sombra completa" },
    },
    it: {
      nom: "Bordi di scorrimento",
      resume: "Un'ombra discreta in alto o in basso quando il contenuto continua.",
      role: "Dire che c'è altro da vedere, e da che parte, senza barra di scorrimento visibile.",
      usages: ["Elenco in un pannello", "Menu lungo", "Contenuto di una finestra di dialogo"],
      cout: { repos: "Nessun calcolo.", actif: "Tre misure per fotogramma durante lo scorrimento.", gpu: "Opacità di due livelli. Molto bassa." },
      mouvementReduit: "Le ombre compaiono senza dissolvenza e la ripetizione salta alla posizione.",
      parametres: { hauteur: "Altezza dell'ombra", force: "Intensità", distance: "Corsa fino all'ombra piena" },
    },
  },
  vue: {
    html: `<div class="bd-carte"><div class="bd-liste" data-fx-defile tabindex="0">${["montagne", "ville", "foret", "interieur", "objet", "abstrait"].map((n) => `<div><img src="${image(n)}" alt=""><span><i></i><i></i></span></div>`).join("")}</div></div>`,
    css: `
.vg-bords-de-defilement .bd-carte{width:78%;border-radius:12px;overflow:hidden;background:var(--surface);box-shadow:0 0 0 1px var(--border)}
.vg-bords-de-defilement .bd-liste{height:148px;overflow-y:auto;scrollbar-width:none}
.vg-bords-de-defilement .bd-liste>div{display:flex;align-items:center;gap:10px;padding:8px 10px;border-bottom:1px solid var(--border)}
.vg-bords-de-defilement .bd-liste img{width:44px;height:32px;object-fit:cover;border-radius:5px}
.vg-bords-de-defilement .bd-liste span{flex:1;display:flex;flex-direction:column;gap:6px}
.vg-bords-de-defilement .bd-liste i{height:6px;width:70%;border-radius:3px;background:var(--text-strong)}
.vg-bords-de-defilement .bd-liste i+i{width:44%;background:var(--text-muted);opacity:.65}
.vg-bords-de-defilement.grande .bd-carte{width:min(80%,440px)}
.vg-bords-de-defilement.grande .bd-liste{height:320px}
.vg-bords-de-defilement.grande .bd-liste>div{gap:16px;padding:14px 18px}
.vg-bords-de-defilement.grande .bd-liste img{width:84px;height:60px}
.vg-bords-de-defilement.grande .bd-liste i{height:10px;border-radius:5px}`,
    repos: (racine) => {
      const z = racine.querySelector("[data-fx-defile]");
      requestAnimationFrame(() => { z.scrollTop = (z.scrollHeight - z.clientHeight) * 0.45; });
    },
    force: { force: 0.45, hauteur: 30 },
  },

  monter(racine, reglages, ctx) {
    const liberer = injecter("fx-bords-de-defilement-css", CSS);
    racine.classList.add("fx-bords");
    let r = { ...reglages };
    const zone = racine.querySelector("[data-fx-defile]");
    const cadre = zone?.parentElement;
    const [haut, bas] = ["haut", "bas"].map((c) => {
      const d = document.createElement("div");
      d.className = `fx-bords-ombre fx-bords-${c}`;
      d.setAttribute("aria-hidden", "true");
      cadre?.appendChild(d);
      return d;
    });
    cadre?.classList.add("fx-bords-cadre");
    let image = 0;

    const mesurer = () => {
      image = 0;
      if (!zone) return;
      const reste = zone.scrollHeight - zone.clientHeight - zone.scrollTop;
      for (const d of [haut, bas]) {
        d.style.left = `${zone.offsetLeft}px`;
        d.style.width = `${zone.offsetWidth}px`;
      }
      haut.style.top = `${zone.offsetTop}px`;
      bas.style.top = `${zone.offsetTop + zone.offsetHeight - r.hauteur}px`;
      haut.style.opacity = String(Math.min(1, Math.max(0, zone.scrollTop / r.distance)));
      /* un reste inférieur au pixel vient des arrondis : on est au bout */
      bas.style.opacity = String(reste < 1 ? 0 : Math.min(1, reste / r.distance));
    };
    const demander = () => {
      if (!image) image = requestAnimationFrame(mesurer);
    };
    zone?.addEventListener("scroll", demander, { passive: true });
    const tailles = new ResizeObserver(demander);
    const contenu = new MutationObserver(demander);
    if (zone) {
      tailles.observe(zone);
      contenu.observe(zone, { childList: true, subtree: true });
    }
    const appliquer = () => {
      racine.style.setProperty("--fx-bords-hauteur", `${r.hauteur}px`);
      racine.style.setProperty("--fx-bords-force", String(r.force));
      mesurer();
    };
    appliquer();
    return {
      regler(n) {
        r = { ...r, ...n };
        appliquer();
      },
      rejouer() {
        if (!zone) return;
        const course = zone.scrollHeight - zone.clientHeight;
        const suite = zone.scrollTop >= course - 2 ? 0 : Math.min(course, zone.scrollTop + course * 0.55);
        zone.scrollTo({ top: suite, behavior: ctx.mouvementReduit() ? "auto" : "smooth" });
      },
      detruire() {
        cancelAnimationFrame(image);
        tailles.disconnect();
        contenu.disconnect();
        zone?.removeEventListener("scroll", demander);
        haut.remove();
        bas.remove();
        cadre?.classList.remove("fx-bords-cadre");
        racine.classList.remove("fx-bords");
        racine.style.removeProperty("--fx-bords-hauteur");
        racine.style.removeProperty("--fx-bords-force");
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
