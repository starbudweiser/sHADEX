/**
 * tunnel-profondeur — des cadres imbriqués mènent au contenu ; le point de fuite suit le
 * curseur. Au repos le tunnel est légèrement décentré. transform uniquement.
 */

// point de fuite au repos, pour que la perspective se lise sans survol
const REPOS = [0.22, -0.26];

const CSS = `
.fx-tunnel [data-fx-cadre]{
 transform:translate3d(calc(var(--fx-tunnel-x,0px) * var(--fx-tunnel-z,0)),calc(var(--fx-tunnel-y,0px) * var(--fx-tunnel-z,0)),0);
 transition:transform var(--fx-tunnel-duree,.45s) cubic-bezier(.2,.8,.2,1)}
[data-fx-reduit] .fx-tunnel [data-fx-cadre],[data-fx-reduit].fx-tunnel [data-fx-cadre]{transform:none!important;transition:none!important}
`;

export const effet = {
  id: "tunnel-profondeur",
  version: 1,
  nom: "Tunnel en profondeur",
  famille: "relief 3D",
  resume: "Des cadres imbriqués ouvrent une perspective vers le contenu et suivent le curseur.",
  role: "Mettre en scène un seul élément et y conduire le regard. Le point de fuite se déplace avec le curseur.",
  usages: ["Ouverture d'un projet", "Élément mis en avant", "Écran d'accueil"],
  origine: "sHADEX",
  themes: ["sombre", "clair"],
  cibles: ["[data-fx-carte]", "[data-fx-cadre]"],
  parametres: [{"cle": "amplitude", "nom": "Amplitude de la perspective", "type": "plage", "min": 0.05, "max": 0.45, "pas": 0.01, "defaut": 0.26}, {"cle": "profondeur", "nom": "Courbe de profondeur", "type": "plage", "min": 1, "max": 2.4, "pas": 0.1, "defaut": 1.4}, {"cle": "duree", "nom": "Amorti", "type": "plage", "min": 0.15, "max": 0.7, "pas": 0.05, "defaut": 0.45, "unite": "s"}],
  cout: {"repos": "Aucun calcul.", "actif": "Deux variables CSS par image pendant que le curseur bouge.", "gpu": "Quelques calques composés. Faible."},
  mouvementReduit: "Les cadres restent centrés et immobiles.",
  swift: {"piste": "SwiftUI : ZStack d'images de plus en plus petites, chacune avec .offset proportionnel à sa profondeur d'après .onContinuousHover, puis .clipShape ; animer avec .spring(response: 0.45, dampingFraction: 0.9).", "fichier": "swiftui.swift"},
  icone: "<rect x=\"3\" y=\"4\" width=\"18\" height=\"16\" rx=\"2\"/><rect x=\"7\" y=\"7\" width=\"12\" height=\"10\" rx=\"1.5\"/><rect x=\"11\" y=\"10\" width=\"6\" height=\"4\" rx=\"1\"/>",
  textes: {"en": {"nom": "Depth tunnel", "resume": "Nested frames open a perspective toward the content and follow the cursor.", "role": "Stage a single item and draw the eye to it. The vanishing point moves with the cursor.", "usages": ["Opening of a project", "Featured item", "Welcome screen"], "cout": {"repos": "No computation.", "actif": "Two CSS variables per frame while the cursor moves.", "gpu": "A few composited layers. Low."}, "mouvementReduit": "Frames stay centred and still.", "parametres": {"amplitude": "Perspective amplitude", "profondeur": "Depth curve", "duree": "Damping"}}, "es": {"nom": "Túnel de profundidad", "resume": "Marcos anidados abren una perspectiva hacia el contenido y siguen al cursor.", "role": "Poner en escena un solo elemento y atraer la mirada. El punto de fuga se mueve con el cursor.", "usages": ["Apertura de un proyecto", "Elemento destacado", "Pantalla de bienvenida"], "cout": {"repos": "Ningún cálculo.", "actif": "Dos variables CSS por fotograma mientras se mueve el cursor.", "gpu": "Unas pocas capas compuestas. Bajo."}, "mouvementReduit": "Los marcos quedan centrados e inmóviles.", "parametres": {"amplitude": "Amplitud de la perspectiva", "profondeur": "Curva de profundidad", "duree": "Amortiguación"}}, "it": {"nom": "Tunnel di profondità", "resume": "Cornici annidate aprono una prospettiva verso il contenuto e seguono il cursore.", "role": "Mettere in scena un solo elemento e attirare lo sguardo. Il punto di fuga si sposta con il cursore.", "usages": ["Apertura di un progetto", "Elemento in evidenza", "Schermata di benvenuto"], "cout": {"repos": "Nessun calcolo.", "actif": "Due variabili CSS per fotogramma mentre si muove il cursore.", "gpu": "Alcuni livelli composti. Basso."}, "mouvementReduit": "Le cornici restano centrate e immobili.", "parametres": {"amplitude": "Ampiezza della prospettiva", "profondeur": "Curva di profondità", "duree": "Smorzamento"}}},
  vue: {
    html: '<div class="tunnel" data-fx-carte><i data-fx-cadre style="--n:0"><img src="../labo/illustrations/foret.jpg" alt=""></i><i data-fx-cadre style="--n:1"><img src="../labo/illustrations/foret.jpg" alt=""></i><i data-fx-cadre style="--n:2"><img src="../labo/illustrations/foret.jpg" alt=""></i><i data-fx-cadre style="--n:3"><img src="../labo/illustrations/foret.jpg" alt=""></i><i data-fx-cadre style="--n:4"><img src="../labo/illustrations/foret.jpg" alt=""></i><i data-fx-cadre style="--n:5"><img src="../labo/illustrations/foret.jpg" alt=""></i><span data-fx-cadre><img src="../labo/illustrations/ville.jpg" alt=""></span></div>',
    css: `.vg-tunnel-profondeur .tunnel{position:relative;width:84%;aspect-ratio:8/5;overflow:hidden;border-radius:16px;background:#0c0d11;box-shadow:0 0 0 1px var(--border),0 14px 30px rgba(0,0,0,.3)}
.vg-tunnel-profondeur .tunnel i{position:absolute;inset:calc(var(--n) * 5.6%);overflow:hidden;border-radius:calc(16px - var(--n) * 1.4px);box-shadow:0 0 0 1px rgba(255,255,255,.16),0 0 18px rgba(0,0,0,.6)}
.vg-tunnel-profondeur .tunnel img{display:block;width:100%;height:100%;object-fit:cover}
.vg-tunnel-profondeur .tunnel i::after{content:"";position:absolute;inset:0;background:rgba(6,7,10,calc(.2 + var(--n) * .11))}
.vg-tunnel-profondeur .tunnel span{position:absolute;inset:32%;overflow:hidden;border-radius:8px;box-shadow:0 0 0 1px rgba(255,255,255,.28),0 0 36px rgba(255,236,210,.28)}
.vg-tunnel-profondeur.grande .tunnel{width:min(86%,500px);border-radius:22px}
.vg-tunnel-profondeur.grande .tunnel span{border-radius:12px}`,
    force: {"amplitude": 0.36},
    viser: [0.86, 0.18],
  },

  monter(racine, reglages, ctx) {
    const liberer = injecter("fx-tunnel-profondeur-css", CSS);
    racine.classList.add("fx-tunnel");
    let r = { ...reglages };
    let frame = 0, demo = 0, pos = [...REPOS];
    const zone = racine.querySelector("[data-fx-carte]");

    const poser = () => {
      if (!zone) return;
      const t0 = performance.now();
      const cadres = zone.querySelectorAll("[data-fx-cadre]");
      cadres.forEach((c, i) => {
        // la profondeur croît plus vite vers le fond, comme une vraie perspective
        const z = cadres.length > 1 ? (i / (cadres.length - 1)) ** r.profondeur : 0;
        c.style.setProperty("--fx-tunnel-z", z.toFixed(3));
      });
      const [x, y] = ctx.mouvementReduit() ? [0, 0] : pos;
      zone.style.setProperty("--fx-tunnel-x", `${(x * zone.clientWidth * r.amplitude).toFixed(1)}px`);
      zone.style.setProperty("--fx-tunnel-y", `${(y * zone.clientHeight * r.amplitude).toFixed(1)}px`);
      ctx.compter(performance.now() - t0);
    };
    const arreter = () => { cancelAnimationFrame(frame); cancelAnimationFrame(demo); frame = demo = 0; };
    const revenir = () => { arreter(); pos = [...REPOS]; poser(); };
    const onMove = (e) => {
      const dans = e.target instanceof Element ? e.target.closest("[data-fx-carte]") : null;
      if (!dans) return;
      arreter();
      const b = dans.getBoundingClientRect();
      const borne = (v) => Math.max(-0.5, Math.min(0.5, v));
      const x = borne((e.clientX - b.left) / b.width - 0.5), y = borne((e.clientY - b.top) / b.height - 0.5);
      frame = requestAnimationFrame(() => { frame = 0; pos = [x, y]; poser(); });
    };
    const rejouer = () => {
      arreter();
      if (ctx.mouvementReduit()) return revenir();
      let debut = 0;
      const pas = (t) => {
        debut ||= t;
        const p = Math.min(1, (t - debut) / 1500);
        const a = p * p * (3 - 2 * p) * Math.PI * 2;
        pos = [Math.sin(a) * 0.4, (1 - Math.cos(a)) * 0.2];
        poser();
        if (p < 1) demo = requestAnimationFrame(pas);
        else revenir();
      };
      demo = requestAnimationFrame(pas);
    };
    racine.addEventListener("pointermove", onMove, { passive: true });
    racine.addEventListener("pointerleave", revenir);
    window.addEventListener("blur", revenir);
    const taille = new ResizeObserver(poser);
    if (zone) taille.observe(zone);

    const appliquer = () => {
      racine.style.setProperty("--fx-tunnel-duree", `${r.duree}s`);
      poser();
    };
    appliquer();

    return {
      regler(n) { r = { ...r, ...n }; appliquer(); },
      rejouer,
      detruire() {
        arreter();
        taille.disconnect();
        racine.removeEventListener("pointermove", onMove);
        racine.removeEventListener("pointerleave", revenir);
        window.removeEventListener("blur", revenir);
        racine.classList.remove("fx-tunnel");
        racine.style.removeProperty("--fx-tunnel-duree");
        for (const n of racine.querySelectorAll("[data-fx-carte],[data-fx-cadre]"))
          for (const k of ["x", "y", "z"]) n.style.removeProperty(`--fx-tunnel-${k}`);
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
