/**
 * profondeur-de-champ — la mise au point suit le curseur entre plusieurs plans ;
 * le flou et l'assombrissement croissent avec la distance. Rien ne tourne au repos.
 */

const CSS = `
.fx-champ [data-fx-plan]{
 transform:translate3d(var(--fx-champ-x,0px),var(--fx-champ-y,0px),0);
 filter:blur(var(--fx-champ-flou,0px)) brightness(var(--fx-champ-lum,1));
 transition:filter var(--fx-champ-duree,.35s) ease-out,transform var(--fx-champ-duree,.35s) cubic-bezier(.2,.8,.2,1)}
[data-fx-reduit] .fx-champ [data-fx-plan],[data-fx-reduit].fx-champ [data-fx-plan]{transform:none!important;transition:none!important}
`;

export const effet = {
  id: "profondeur-de-champ",
  version: 1,
  nom: "Profondeur de champ",
  famille: "flou",
  resume: "La mise au point suit le curseur entre plusieurs plans.",
  role: "Guider le regard dans un contenu superposé sans rien masquer : le plan visé est net, les autres s'estompent selon leur distance.",
  usages: ["Pile de cartes", "Vitrine d'une collection", "Écran d'accueil"],
  origine: "sHADEX",
  themes: ["sombre", "clair"],
  cibles: ["[data-fx-carte]", "[data-fx-plan] (profondeur de 0 à 1)"],
  parametres: [{"cle": "flou", "nom": "Flou maximal", "type": "plage", "min": 1, "max": 14, "pas": 0.5, "defaut": 4, "unite": "px"}, {"cle": "voile", "nom": "Assombrissement des plans éloignés", "type": "plage", "min": 0, "max": 0.5, "pas": 0.02, "defaut": 0.24}, {"cle": "parallaxe", "nom": "Parallaxe", "type": "plage", "min": 0, "max": 20, "pas": 1, "defaut": 8, "unite": "px"}, {"cle": "duree", "nom": "Durée de mise au point", "type": "plage", "min": 0.15, "max": 0.7, "pas": 0.05, "defaut": 0.35, "unite": "s"}],
  cout: {"repos": "Aucun calcul.", "actif": "Quelques variables par plan pendant que le curseur bouge.", "gpu": "Un filtre de flou par plan. Moyen sur de grandes surfaces."},
  mouvementReduit: "Les plans gardent un flou fixe, sans mouvement ni transition.",
  swift: {"piste": "SwiftUI : .onContinuousHover pour le point visé, puis .blur(radius: abs(plan - point) * flouMax), .brightness et .offset sur chaque plan, avec .animation(.smooth(duration: 0.35)). Lire accessibilityReduceMotion.", "fichier": "swiftui.swift"},
  icone: "<rect x=\"3\" y=\"3\" width=\"10\" height=\"10\" rx=\"2\" stroke-dasharray=\"2 2\"/><rect x=\"9\" y=\"9\" width=\"12\" height=\"12\" rx=\"2\"/>",
  textes: {"en": {"nom": "Depth of field", "resume": "Focus follows the cursor across several planes.", "role": "Guide the eye through stacked content without hiding anything: the targeted plane is sharp, the others fade into blur according to distance.", "usages": ["Stack of cards", "Collection showcase", "Welcome screen"], "cout": {"repos": "No computation.", "actif": "A few variables per plane while the cursor moves.", "gpu": "One blur filter per plane. Moderate on large areas."}, "mouvementReduit": "Planes keep a static blur, without movement or transition.", "parametres": {"flou": "Maximum blur", "voile": "Dimming of far planes", "parallaxe": "Parallax", "duree": "Focus duration"}}, "es": {"nom": "Profundidad de campo", "resume": "El enfoque sigue al cursor entre varios planos.", "role": "Guiar la mirada en un contenido apilado sin ocultar nada: el plano apuntado está nítido y los demás se difuminan según la distancia.", "usages": ["Pila de tarjetas", "Escaparate de colección", "Pantalla de bienvenida"], "cout": {"repos": "Ningún cálculo.", "actif": "Unas variables por plano mientras el cursor se mueve.", "gpu": "Un filtro de desenfoque por plano. Medio en superficies grandes."}, "mouvementReduit": "Los planos conservan un desenfoque fijo, sin movimiento ni transición.", "parametres": {"flou": "Desenfoque máximo", "voile": "Atenuación de planos lejanos", "parallaxe": "Paralaje", "duree": "Duración del enfoque"}}, "it": {"nom": "Profondità di campo", "resume": "La messa a fuoco segue il cursore tra diversi piani.", "role": "Guidare lo sguardo in un contenuto sovrapposto senza nascondere nulla: il piano puntato è nitido, gli altri sfumano in base alla distanza.", "usages": ["Pila di schede", "Vetrina di una collezione", "Schermata di benvenuto"], "cout": {"repos": "Nessun calcolo.", "actif": "Alcune variabili per piano mentre il cursore si muove.", "gpu": "Un filtro di sfocatura per piano. Medio su superfici ampie."}, "mouvementReduit": "I piani mantengono una sfocatura fissa, senza movimento né transizione.", "parametres": {"flou": "Sfocatura massima", "voile": "Attenuazione dei piani lontani", "parallaxe": "Parallasse", "duree": "Durata della messa a fuoco"}}},
  vue: {
    html: '<div class="champ" data-fx-carte><i class="p p0" data-fx-plan="0"><img src="../labo/illustrations/montagne.jpg" alt=""></i><i class="p p1" data-fx-plan="0.5"><img src="../labo/illustrations/foret.jpg" alt=""></i><i class="p p2" data-fx-plan="1"><img src="../labo/illustrations/ville.jpg" alt=""></i></div>',
    css: `.vg-profondeur-de-champ .champ{position:relative;width:224px;height:150px}
.vg-profondeur-de-champ .p{position:absolute;overflow:hidden;border-radius:12px;background:var(--surface-raised);box-shadow:0 0 0 1px var(--border),0 14px 30px rgba(0,0,0,.34)}
.vg-profondeur-de-champ .p img{display:block;width:100%;height:100%;object-fit:cover}
.vg-profondeur-de-champ .p0{left:0;top:0;width:104px;height:76px}
.vg-profondeur-de-champ .p1{left:48px;top:30px;width:128px;height:92px}
.vg-profondeur-de-champ .p2{left:108px;top:60px;width:116px;height:90px}
.vg-profondeur-de-champ.grande .champ{transform:scale(2.1)}`,
    force: {"flou": 5},
    viser: [0.82, 0.6],
  },

  monter(racine, reglages, ctx) {
    const liberer = injecter("fx-profondeur-de-champ-css", CSS);
    racine.classList.add("fx-champ");
    let r = { ...reglages };
    let point = 0.5, pos = [0, 0], frame = 0, demo = 0;
    const plans = () => racine.querySelectorAll("[data-fx-plan]");

    const poser = () => {
      const t0 = performance.now();
      const calme = ctx.mouvementReduit();
      for (const p of plans()) {
        const z = Number(p.dataset.fxPlan) || 0;
        const d = Math.abs(z - point);
        const k = calme ? 0 : (z - 0.5) * r.parallaxe * 2;
        p.style.setProperty("--fx-champ-flou", `${(d * r.flou).toFixed(2)}px`);
        p.style.setProperty("--fx-champ-lum", (1 - d * r.voile).toFixed(3));
        p.style.setProperty("--fx-champ-x", `${(-pos[0] * k).toFixed(1)}px`);
        p.style.setProperty("--fx-champ-y", `${(-pos[1] * k).toFixed(1)}px`);
      }
      ctx.compter(performance.now() - t0);
    };
    const arreter = () => { cancelAnimationFrame(demo); cancelAnimationFrame(frame); demo = frame = 0; };
    const revenir = () => { arreter(); point = 0.5; pos = [0, 0]; poser(); };
    const onMove = (e) => {
      const zone = e.target instanceof Element ? e.target.closest("[data-fx-carte]") : null;
      if (!zone) return;
      arreter();
      const b = zone.getBoundingClientRect();
      const nx = Math.max(0, Math.min(1, (e.clientX - b.left) / b.width));
      const ny = Math.max(0, Math.min(1, (e.clientY - b.top) / b.height));
      frame = requestAnimationFrame(() => {
        frame = 0;
        point = Math.max(0, Math.min(1, (nx - 0.2) / 0.6));
        pos = [nx - 0.5, ny - 0.5];
        poser();
      });
    };
    const rejouer = () => {
      arreter();
      if (ctx.mouvementReduit()) return revenir();
      let debut = 0;
      const pas = (t) => {
        debut ||= t;
        const p = Math.min(1, (t - debut) / 1600);
        point = 0.5 - 0.5 * Math.sin(p * Math.PI * 2);
        pos = [point - 0.5, 0];
        poser();
        if (p < 1) demo = requestAnimationFrame(pas);
        else revenir();
      };
      demo = requestAnimationFrame(pas);
    };
    racine.addEventListener("pointermove", onMove, { passive: true });
    racine.addEventListener("pointerleave", revenir);

    const appliquer = () => {
      racine.style.setProperty("--fx-champ-duree", `${r.duree}s`);
      poser();
    };
    appliquer();

    return {
      regler(n) { r = { ...r, ...n }; appliquer(); },
      rejouer,
      detruire() {
        arreter();
        racine.removeEventListener("pointermove", onMove);
        racine.removeEventListener("pointerleave", revenir);
        racine.classList.remove("fx-champ");
        racine.style.removeProperty("--fx-champ-duree");
        for (const p of plans()) for (const k of ["flou", "lum", "x", "y"]) p.style.removeProperty(`--fx-champ-${k}`);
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
