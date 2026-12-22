/**
 * reflet-inclinaison — la carte penche à peine vers le curseur et un reflet mat glisse
 * à l'opposé, comme sur une surface satinée. Au départ, tout revient à plat.
 * Rien ne tourne au repos ; transform et opacity uniquement.
 */

const CSS = `
.fx-reflet [data-fx-carte]{position:relative;
 transform:perspective(900px) rotateX(var(--fx-reflet-rx,0deg)) rotateY(var(--fx-reflet-ry,0deg));
 transition:transform var(--fx-reflet-duree,.5s) cubic-bezier(.2,.8,.2,1)}
.fx-reflet .fx-reflet-cache{position:absolute;inset:0;border-radius:inherit;overflow:hidden;pointer-events:none}
.fx-reflet .fx-reflet-lustre{position:absolute;left:-50%;top:-50%;width:200%;height:200%;opacity:0;
 background:radial-gradient(closest-side,rgba(255,255,255,var(--fx-reflet-force,.14)),rgba(255,255,255,calc(var(--fx-reflet-force,.14) * .4)) calc(var(--fx-reflet-taille,70%) * .55),transparent var(--fx-reflet-taille,70%));
 transform:translate3d(var(--fx-reflet-x,0%),var(--fx-reflet-y,-14%),0);
 transition:transform var(--fx-reflet-duree,.5s) cubic-bezier(.2,.8,.2,1),opacity var(--fx-reflet-duree,.5s) ease}
.fx-reflet [data-fx-carte].fx-reflet-vif .fx-reflet-lustre{opacity:1}
[data-fx-reduit] .fx-reflet [data-fx-carte],[data-fx-reduit].fx-reflet [data-fx-carte]{transform:none!important;transition:none!important}
[data-fx-reduit] .fx-reflet .fx-reflet-cache,[data-fx-reduit].fx-reflet .fx-reflet-cache{display:none}
`;

export const effet = {
  id: "reflet-inclinaison",
  version: 1,
  nom: "Reflet satiné",
  famille: "lumière",
  resume: "La carte penche à peine et un reflet mat glisse sur sa surface.",
  role: "Donner une matière satinée à une carte mise en avant. Le reflet reste large et faible : on le sent plus qu'on ne le voit.",
  usages: ["Carte de licence ou d'abonnement", "Jaquette mise en avant", "Carte de profil"],
  origine: "sHADEX",
  themes: ["sombre", "clair"],
  cibles: ["[data-fx-carte]"],
  parametres: [
    { cle: "angle", nom: "Inclinaison maximale", type: "plage", min: 0, max: 10, pas: 0.5, defaut: 4, unite: "°" },
    { cle: "force", nom: "Force du reflet", type: "plage", min: 0.02, max: 0.4, pas: 0.01, defaut: 0.14 },
    { cle: "taille", nom: "Étendue du reflet", type: "plage", min: 35, max: 100, pas: 5, defaut: 70, unite: "%" },
    { cle: "duree", nom: "Amorti", type: "plage", min: 0.15, max: 0.7, pas: 0.05, defaut: 0.5, unite: "s" },
  ],
  cout: {
    repos: "Aucun calcul.",
    actif: "Quatre variables CSS par image sur la carte survolée.",
    gpu: "Deux calques composés (carte et reflet). Faible.",
  },
  mouvementReduit: "La carte reste à plat et sans reflet.",
  swift: {
    piste: "SwiftUI : .onContinuousHover pour la position, .rotation3DEffect de quelques degrés, et un RadialGradient blanc à faible opacité en .overlay, décalé à l'opposé du curseur avec .blendMode(.plusLighter), le tout dans .clipShape. Animer avec .spring(response: 0.45, dampingFraction: 0.9).",
    fichier: "swiftui.swift",
  },
  textes: {
    en: { nom: "Satin sheen", resume: "The card tilts slightly and a matte sheen glides across it.", role: "Give a featured card a satin finish. The sheen stays wide and faint: you feel it more than you see it.", usages: ["License or subscription card", "Featured cover art", "Profile card"], cout: { repos: "No computation.", actif: "Four CSS variables per frame on the hovered card.", gpu: "Two composited layers (card and sheen). Low." }, mouvementReduit: "The card stays flat, with no sheen.", parametres: { angle: "Maximum tilt", force: "Sheen strength", taille: "Sheen spread", duree: "Damping" } },
    es: { nom: "Reflejo satinado", resume: "La tarjeta se inclina apenas y un reflejo mate se desliza por ella.", role: "Dar un acabado satinado a una tarjeta destacada. El reflejo es amplio y tenue: se percibe más de lo que se ve.", usages: ["Tarjeta de licencia o suscripción", "Carátula destacada", "Tarjeta de perfil"], cout: { repos: "Ningún cálculo.", actif: "Cuatro variables CSS por fotograma en la tarjeta apuntada.", gpu: "Dos capas compuestas (tarjeta y reflejo). Bajo." }, mouvementReduit: "La tarjeta queda plana y sin reflejo.", parametres: { angle: "Inclinación máxima", force: "Intensidad del reflejo", taille: "Amplitud del reflejo", duree: "Amortiguación" } },
    it: { nom: "Riflesso satinato", resume: "La scheda si inclina appena e un riflesso opaco scorre sulla superficie.", role: "Dare una finitura satinata a una scheda in evidenza. Il riflesso è ampio e tenue: si percepisce più di quanto si veda.", usages: ["Scheda di licenza o abbonamento", "Copertina in evidenza", "Scheda profilo"], cout: { repos: "Nessun calcolo.", actif: "Quattro variabili CSS per fotogramma sulla scheda puntata.", gpu: "Due livelli composti (scheda e riflesso). Basso." }, mouvementReduit: "La scheda resta piatta e senza riflesso.", parametres: { angle: "Inclinazione massima", force: "Intensità del riflesso", taille: "Ampiezza del riflesso", duree: "Smorzamento" } },
  },
  vue: {
    html: `<article class="vue-plaque" data-fx-carte><i></i><b></b><b></b></article>`,
    css: `.vg-reflet-inclinaison .vue-plaque{width:66%;aspect-ratio:8/5;border-radius:14px;padding:16px;display:flex;flex-direction:column;justify-content:flex-end;gap:7px;background:linear-gradient(150deg,var(--control-strong),var(--surface-raised) 65%);box-shadow:0 0 0 1px var(--border),0 12px 28px rgba(0,0,0,.22)}
.vg-reflet-inclinaison .vue-plaque i{width:30px;height:22px;border-radius:5px;background:var(--accent-fill);margin-bottom:auto}
.vg-reflet-inclinaison .vue-plaque b{height:7px;width:58%;border-radius:4px;background:var(--text-muted);opacity:.55}
.vg-reflet-inclinaison .vue-plaque b:last-child{width:34%}
.vg-reflet-inclinaison.grande .vue-plaque{width:min(62%,370px);padding:28px;border-radius:20px;gap:11px}
.vg-reflet-inclinaison.grande .vue-plaque i{width:50px;height:36px;border-radius:8px}
.vg-reflet-inclinaison.grande .vue-plaque b{height:10px;border-radius:5px}`,
    force: { angle: 8, force: 0.24 },
    viser: [0.28, 0.24],
  },

  monter(racine, reglages, ctx) {
    const liberer = injecter("fx-reflet-inclinaison-css", CSS);
    racine.classList.add("fx-reflet");
    let r = { ...reglages };
    let frame = 0, demo = 0, event = null, active = null;
    const ajoutes = new Set();

    const preparer = (carte) => {
      if (carte.querySelector(":scope > .fx-reflet-cache")) return;
      const cache = document.createElement("span");
      cache.className = "fx-reflet-cache";
      cache.setAttribute("aria-hidden", "true");
      cache.innerHTML = `<span class="fx-reflet-lustre"></span>`;
      carte.appendChild(cache);
      ajoutes.add(cache);
    };
    const poser = (carte, nx, ny) => {
      carte.classList.add("fx-reflet-vif");
      carte.style.setProperty("--fx-reflet-rx", `${(-ny * r.angle).toFixed(2)}deg`);
      carte.style.setProperty("--fx-reflet-ry", `${(nx * r.angle).toFixed(2)}deg`);
      carte.style.setProperty("--fx-reflet-x", `${(-nx * 36).toFixed(1)}%`);
      carte.style.setProperty("--fx-reflet-y", `${(-ny * 36).toFixed(1)}%`);
    };
    const reposer = (carte) => {
      carte.classList.remove("fx-reflet-vif");
      for (const k of ["rx", "ry", "x", "y"]) carte.style.removeProperty(`--fx-reflet-${k}`);
    };
    const quitter = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      event = null;
      if (active) reposer(active);
      active = null;
    };
    const appliquer1 = () => {
      frame = 0;
      if (!event || ctx.mouvementReduit()) return;
      const t0 = performance.now();
      const carte = event.target instanceof Element ? event.target.closest("[data-fx-carte]") : null;
      if (active && active !== carte) reposer(active);
      active = carte && racine.contains(carte) ? carte : null;
      if (active) {
        preparer(active);
        const b = active.getBoundingClientRect();
        const borne = (v) => Math.max(-0.5, Math.min(0.5, v));
        poser(active, borne((event.clientX - b.left) / b.width - 0.5), borne((event.clientY - b.top) / b.height - 0.5));
      }
      ctx.compter(performance.now() - t0);
    };
    const onMove = (e) => {
      cancelAnimationFrame(demo);
      event = e;
      if (frame === 0) frame = requestAnimationFrame(appliquer1);
    };
    const rejouer = () => {
      cancelAnimationFrame(demo);
      const carte = racine.querySelector("[data-fx-carte]");
      if (!carte || ctx.mouvementReduit()) return;
      preparer(carte);
      active = carte;
      let debut = 0;
      const pas = (t) => {
        debut ||= t;
        const p = Math.min(1, (t - debut) / 1300);
        const q = p * p * (3 - 2 * p);
        poser(carte, -0.4 + 0.8 * q, -0.3 * Math.cos(q * Math.PI * 2) * 0.6);
        if (p < 1) demo = requestAnimationFrame(pas);
        else reposer(carte);
      };
      demo = requestAnimationFrame(pas);
    };
    const onLeave = () => { cancelAnimationFrame(demo); quitter(); };
    racine.addEventListener("pointermove", onMove, { passive: true });
    racine.addEventListener("pointerleave", onLeave);
    window.addEventListener("blur", onLeave);

    const appliquer = () => {
      racine.style.setProperty("--fx-reflet-force", String(r.force));
      racine.style.setProperty("--fx-reflet-taille", `${r.taille}%`);
      racine.style.setProperty("--fx-reflet-duree", `${r.duree}s`);
    };
    appliquer();
    racine.querySelectorAll("[data-fx-carte]").forEach(preparer);

    return {
      regler(n) { r = { ...r, ...n }; appliquer(); },
      rejouer,
      detruire() {
        onLeave();
        racine.removeEventListener("pointermove", onMove);
        racine.removeEventListener("pointerleave", onLeave);
        window.removeEventListener("blur", onLeave);
        ajoutes.forEach((n) => n.remove());
        racine.classList.remove("fx-reflet");
        for (const k of ["force", "taille", "duree"]) racine.style.removeProperty(`--fx-reflet-${k}`);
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
