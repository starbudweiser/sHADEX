/**
 * verre-depoli — un petit panneau flottant laisse deviner, très adouci, ce qu'il recouvre.
 * Cas réservé : une palette d'outils ou de lecture posée sur une image, une vidéo ou une
 * carte. Il glisse de quelques pixels vers le curseur, puis revient.
 */

const CSS = `
.fx-verre [data-fx-panneau]{
 background:color-mix(in srgb,var(--surface-raised) var(--fx-verre-teinte,55%),transparent);
 -webkit-backdrop-filter:blur(var(--fx-verre-flou,20px)) saturate(var(--fx-verre-sat,1.4));
 backdrop-filter:blur(var(--fx-verre-flou,20px)) saturate(var(--fx-verre-sat,1.4));
 box-shadow:inset 0 1px 0 rgba(255,255,255,.16),0 0 0 1px color-mix(in srgb,var(--border) 70%,transparent),0 14px 34px rgba(0,0,0,.2);
 translate:var(--fx-verre-x,0px) var(--fx-verre-y,0px);
 transition:translate .6s cubic-bezier(.2,.8,.2,1)}
.fx-verre.fx-verre-joue [data-fx-panneau]{animation:fx-verre-arrive .6s cubic-bezier(.2,.85,.25,1) backwards}
@keyframes fx-verre-arrive{from{opacity:0;transform:translateY(10px) scale(.98)}}
[data-fx-reduit] .fx-verre [data-fx-panneau],[data-fx-reduit].fx-verre [data-fx-panneau]{animation:none!important;transition:none!important;translate:none!important}
@media (prefers-reduced-transparency:reduce){.fx-verre [data-fx-panneau]{background:var(--surface-raised);-webkit-backdrop-filter:none;backdrop-filter:none}}
`;

export const effet = {
  id: "verre-depoli",
  version: 1,
  nom: "Verre dépoli flottant",
  famille: "flou",
  resume: "Un panneau flottant laisse deviner, adouci, ce qu'il recouvre.",
  role: "Réservé à un seul cas : une petite palette flottante posée sur un contenu visuel (photo, vidéo, carte) qu'on doit continuer à situer. Jamais pour un panneau de texte, une fenêtre entière ou un fond uni.",
  usages: ["Palette d'outils sur une photo", "Commandes de lecture sur une vidéo", "Légende posée sur une carte"],
  origine: "sHADEX",
  themes: ["sombre", "clair"],
  cibles: ["[data-fx-panneau]"],
  parametres: [
    { cle: "flou", nom: "Flou", type: "plage", min: 6, max: 40, pas: 1, defaut: 20, unite: "px" },
    { cle: "teinte", nom: "Teinte du verre", type: "plage", min: 30, max: 85, pas: 1, defaut: 55, unite: "%" },
    { cle: "saturation", nom: "Saturation", type: "plage", min: 1, max: 2, pas: 0.05, defaut: 1.4 },
    { cle: "derive", nom: "Glissement au curseur", type: "plage", min: 0, max: 24, pas: 1, defaut: 8, unite: "px" },
  ],
  cout: {
    repos: "Aucun calcul tant que rien ne bouge sous le panneau.",
    actif: "Le flou de la zone couverte est recalculé quand le panneau ou le contenu bouge.",
    gpu: "Proportionnel à la surface : faible sur une petite palette, élevé en plein écran ou sur une vidéo large.",
  },
  mouvementReduit: "Le panneau reste en place et apparaît sans animation.",
  swift: {
    piste: "SwiftUI : .background(.ultraThinMaterial, in: RoundedRectangle(cornerRadius: 16)) avec un .strokeBorder blanc à 12 % ; sous macOS 26, préférer .glassEffect(). Respecter accessibilityReduceTransparency avec un fond plein.",
    fichier: "swiftui.swift",
  },
  textes: {
    en: { nom: "Floating frosted glass", resume: "A floating panel lets you make out, softened, what it covers.", role: "Reserved for one case: a small floating palette over visual content (photo, video, map) that you still need to keep your bearings in. Never for a text panel, a whole window or a plain background.", usages: ["Tool palette over a photo", "Playback controls over a video", "Legend over a map"], cout: { repos: "No computation while nothing moves under the panel.", actif: "The blur of the covered area is recomputed when the panel or content moves.", gpu: "Grows with area: low for a small palette, high full screen or over a wide video." }, mouvementReduit: "The panel stays put and appears without animation.", parametres: { flou: "Blur", teinte: "Glass tint", saturation: "Saturation", derive: "Cursor drift" } },
    es: { nom: "Vidrio esmerilado flotante", resume: "Un panel flotante deja entrever, suavizado, lo que cubre.", role: "Reservado a un solo caso: una pequeña paleta flotante sobre un contenido visual (foto, vídeo, mapa) en el que hay que seguir orientándose. Nunca para un panel de texto, una ventana entera o un fondo liso.", usages: ["Paleta de herramientas sobre una foto", "Controles de reproducción sobre un vídeo", "Leyenda sobre un mapa"], cout: { repos: "Ningún cálculo mientras nada se mueve debajo.", actif: "El desenfoque se recalcula cuando se mueve el panel o el contenido.", gpu: "Crece con la superficie: bajo en una paleta pequeña, alto a pantalla completa." }, mouvementReduit: "El panel no se mueve y aparece sin animación.", parametres: { flou: "Desenfoque", teinte: "Tinte del vidrio", saturation: "Saturación", derive: "Deslizamiento con el cursor" } },
    it: { nom: "Vetro smerigliato sospeso", resume: "Un pannello sospeso lascia intravedere, ammorbidito, ciò che copre.", role: "Riservato a un solo caso: una piccola tavolozza sospesa su un contenuto visivo (foto, video, mappa) in cui bisogna continuare a orientarsi. Mai per un pannello di testo, un'intera finestra o uno sfondo uniforme.", usages: ["Tavolozza strumenti su una foto", "Comandi di riproduzione su un video", "Legenda su una mappa"], cout: { repos: "Nessun calcolo finché nulla si muove sotto il pannello.", actif: "La sfocatura viene ricalcolata quando il pannello o il contenuto si muovono.", gpu: "Cresce con la superficie: basso su una piccola tavolozza, alto a schermo intero." }, mouvementReduit: "Il pannello resta fermo e appare senza animazione.", parametres: { flou: "Sfocatura", teinte: "Tinta del vetro", saturation: "Saturazione", derive: "Scorrimento col cursore" } },
  },
  vue: {
    html: `<div class="vue-image" data-fx-fond><i></i><i></i><i></i></div><div class="vue-palette" data-fx-panneau><b></b><b></b><b></b></div>`,
    css: `.vg-verre-depoli .vue-image{position:absolute;inset:12px;border-radius:12px;overflow:hidden;background:var(--surface)}
.vg-verre-depoli .vue-image i{position:absolute;border-radius:50%}
.vg-verre-depoli .vue-image i:nth-child(1){width:46%;aspect-ratio:1;left:10%;top:20%;background:var(--accent-fill)}
.vg-verre-depoli .vue-image i:nth-child(2){width:34%;aspect-ratio:1;right:14%;top:8%;background:var(--action)}
.vg-verre-depoli .vue-image i:nth-child(3){width:52%;height:22%;right:6%;bottom:14%;border-radius:99px;background:var(--success)}
.vg-verre-depoli .vue-palette{position:relative;width:58%;height:34%;border-radius:16px;display:flex;align-items:center;justify-content:center;gap:14px}
.vg-verre-depoli .vue-palette b{width:22px;height:22px;border-radius:50%;background:var(--text-strong);opacity:.7}
.vg-verre-depoli.grande .vue-image{inset:28px;border-radius:18px}
.vg-verre-depoli.grande .vue-palette{width:min(52%,320px);height:96px;border-radius:24px;gap:30px}
.vg-verre-depoli.grande .vue-palette b{width:36px;height:36px}`,
    force: { flou: 16, teinte: 45, derive: 18 },
  },

  monter(racine, reglages, ctx) {
    const liberer = injecter("fx-verre-depoli-css", CSS);
    racine.classList.add("fx-verre");
    let r = { ...reglages };
    let frame = 0, event = null;

    const retour = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      racine.style.removeProperty("--fx-verre-x");
      racine.style.removeProperty("--fx-verre-y");
    };
    const calculer = () => {
      frame = 0;
      if (!event || ctx.mouvementReduit()) return;
      const t0 = performance.now();
      const b = racine.getBoundingClientRect();
      racine.style.setProperty("--fx-verre-x", `${(((event.clientX - b.left) / b.width - 0.5) * 2 * r.derive).toFixed(1)}px`);
      racine.style.setProperty("--fx-verre-y", `${(((event.clientY - b.top) / b.height - 0.5) * 2 * r.derive).toFixed(1)}px`);
      ctx.compter(performance.now() - t0);
    };
    const onMove = (e) => {
      event = e;
      if (frame === 0) frame = requestAnimationFrame(calculer);
    };
    const rejouer = () => {
      racine.classList.remove("fx-verre-joue");
      void racine.offsetWidth;
      racine.classList.add("fx-verre-joue");
    };
    racine.addEventListener("pointermove", onMove, { passive: true });
    racine.addEventListener("pointerleave", retour);
    window.addEventListener("blur", retour);

    const appliquer = () => {
      racine.style.setProperty("--fx-verre-flou", `${r.flou}px`);
      racine.style.setProperty("--fx-verre-teinte", `${r.teinte}%`);
      racine.style.setProperty("--fx-verre-sat", String(r.saturation));
    };
    appliquer();
    rejouer();

    return {
      regler(n) { r = { ...r, ...n }; appliquer(); },
      rejouer,
      detruire() {
        retour();
        racine.removeEventListener("pointermove", onMove);
        racine.removeEventListener("pointerleave", retour);
        window.removeEventListener("blur", retour);
        racine.classList.remove("fx-verre", "fx-verre-joue");
        for (const k of ["flou", "teinte", "sat"]) racine.style.removeProperty(`--fx-verre-${k}`);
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
