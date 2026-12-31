/**
 * cube-page : la vue suivante arrive comme la face voisine d'un cube, les faces s'assombrissant en tournant.
 * Un rAF pendant le quart de tour seulement. Clic ou rejouer() : page suivante.
 * Contrat : dev/docs/CONTRAT_EFFET.md.
 */

const CSS = `
.fx-cube{cursor:pointer}
.fx-cube [data-fx-cube]{position:relative;transform-style:preserve-3d}
.fx-cube [data-fx-page]{position:absolute;inset:0;visibility:hidden;backface-visibility:hidden;-webkit-backface-visibility:hidden;overflow:hidden}
.fx-cube [data-fx-page]::after{content:"";position:absolute;inset:0;border-radius:inherit;background:#000;opacity:var(--fx-cube-o,0);pointer-events:none}
`;

export const effet = {
  id: "cube-page",
  version: 1,
  nom: "Cube de pages",
  famille: "transition",
  resume: "La vue tourne comme la face d'un cube, avec l'ombre sur les faces.",
  role: "Changer de vue en disant clairement que la suivante est à côté, pas au-dessus.",
  usages: ["Étapes d'un assistant", "Passage d'un espace de travail à un autre", "Vues sœurs d'un même document"],
  origine: "sHADEX",
  themes: ["sombre", "clair"],
  cibles: ["[data-fx-page] (au moins deux ; trois pour un tour sans saut)"],
  icone: "<path d=\"M12 3l8 4v10l-8 4-8-4V7z\"/><path d=\"M4 7l8 4 8-4M12 11v10\"/>",
  parametres: [{"cle": "duree", "nom": "Durée", "type": "plage", "min": 300, "max": 700, "pas": 10, "defaut": 620, "unite": "ms"}, {"cle": "perspective", "nom": "Perspective", "type": "plage", "min": 500, "max": 2000, "pas": 50, "defaut": 900, "unite": "px"}, {"cle": "ombre", "nom": "Ombre des faces", "type": "plage", "min": 0, "max": 0.8, "pas": 0.02, "defaut": 0.5}, {"cle": "recul", "nom": "Recul pendant le tour", "type": "plage", "min": 0, "max": 120, "pas": 2, "defaut": 50, "unite": "px"}, {"cle": "pose", "nom": "Angle au repos", "type": "plage", "min": 0, "max": 24, "pas": 1, "defaut": 14, "unite": "°"}],
  cout: {"repos": "Aucun calcul.", "actif": "Un transform et trois opacités par image pendant le quart de tour.", "gpu": "Trois faces composées. Faible à modéré sur une grande surface."},
  mouvementReduit: "La page suivante remplace la précédente d'un coup, à plat.",
  swift: {"piste": "SwiftUI : deux vues en .rotation3DEffect(axis: (0,1,0), anchor: .leading ou .trailing) animées ensemble par une Transition personnalisée, avec un voile noir dont l'opacité suit le sinus de l'angle.", "fichier": "swiftui.swift"},
  textes: {"en": {"nom": "Page cube", "resume": "The view turns like the face of a cube, with shading on the faces.", "role": "Change view while saying clearly that the next one sits beside, not on top.", "usages": ["Steps of a wizard", "Switching workspaces", "Sibling views of one document"], "cout": {"repos": "No computation.", "actif": "One transform and three opacities per frame during the quarter turn.", "gpu": "Three composited faces. Low to moderate on a large area."}, "mouvementReduit": "The next page replaces the previous one at once, flat.", "parametres": {"duree": "Duration", "perspective": "Perspective", "ombre": "Face shading", "recul": "Pull-back while turning", "pose": "Resting angle"}}, "es": {"nom": "Cubo de páginas", "resume": "La vista gira como la cara de un cubo, con sombra en las caras.", "role": "Cambiar de vista dejando claro que la siguiente está al lado, no encima.", "usages": ["Pasos de un asistente", "Cambio de espacio de trabajo", "Vistas hermanas de un mismo documento"], "cout": {"repos": "Ningún cálculo.", "actif": "Una transformación y tres opacidades por fotograma durante el cuarto de vuelta.", "gpu": "Tres caras compuestas. De bajo a moderado en una superficie grande."}, "mouvementReduit": "La página siguiente sustituye a la anterior de golpe, plana.", "parametres": {"duree": "Duración", "perspective": "Perspectiva", "ombre": "Sombra de las caras", "recul": "Retroceso al girar", "pose": "Ángulo en reposo"}}, "it": {"nom": "Cubo di pagine", "resume": "La vista ruota come la faccia di un cubo, con l'ombra sulle facce.", "role": "Cambiare vista dicendo chiaramente che la successiva sta di fianco, non sopra.", "usages": ["Passaggi di una procedura guidata", "Cambio di spazio di lavoro", "Viste sorelle di uno stesso documento"], "cout": {"repos": "Nessun calcolo.", "actif": "Una trasformazione e tre opacità per fotogramma durante il quarto di giro.", "gpu": "Tre facce composte. Da basso a moderato su una grande superficie."}, "mouvementReduit": "La pagina successiva sostituisce la precedente di colpo, piatta.", "parametres": {"duree": "Durata", "perspective": "Prospettiva", "ombre": "Ombra delle facce", "recul": "Arretramento durante il giro", "pose": "Angolo a riposo"}}},
  vue: {
    html: `<div class="cu-cadre"><div class="cu-cube" data-fx-cube><div class="cu-p" data-fx-page><img src="../labo/illustrations/montagne.jpg" alt=""><i></i><i></i></div><div class="cu-p" data-fx-page><img src="../labo/illustrations/ville.jpg" alt=""><i></i><i></i></div><div class="cu-p" data-fx-page><img src="../labo/illustrations/interieur.jpg" alt=""><i></i><i></i></div></div></div>`,
    css: `
.vg-cube-page .cu-cadre{width:164px;height:122px}
.vg-cube-page .cu-cube{width:100%;height:100%}
.vg-cube-page .cu-p{border-radius:8px;background:var(--surface-raised)}
.vg-cube-page .cu-p img{width:100%;height:100%;object-fit:cover;display:block}
.vg-cube-page .cu-p i{position:absolute;left:12px;bottom:22px;height:6px;width:44%;border-radius:3px;background:#fff;box-shadow:0 1px 6px rgba(0,0,0,.6)}
.vg-cube-page .cu-p i:last-child{bottom:11px;width:28%;opacity:.7}
.vg-cube-page.grande .cu-cadre{width:390px;height:260px}
.vg-cube-page.grande .cu-p{border-radius:14px}
.vg-cube-page.grande .cu-p i{left:24px;bottom:42px;height:11px;border-radius:6px}
.vg-cube-page.grande .cu-p i:last-child{bottom:22px}`,
    force: {"duree": 700, "pose": 18},
  },

  monter(racine, reglages, ctx) {
    const liberer = injecter("fx-cube-page-css", CSS);
    racine.classList.add("fx-cube");
    let r = { ...reglages };
    const cube = racine.querySelector("[data-fx-cube]");
    const cadre = cube.parentElement;
    const pages = Array.from(cube.querySelectorAll("[data-fx-page]"));
    let ici = 0;
    let frame = 0;
    let avance = 0;
    let demi = 0;

    /* p : avancement du quart de tour, 0 à 1 */
    const poser = (p) => {
      const plat = ctx.mouvementReduit();
      const pose = plat ? 0 : r.pose;
      const tour = -90 * p - pose;
      const recul = r.recul * Math.sin(Math.PI * p);
      cube.style.transform = plat ? "none" : `translateZ(${(-demi - recul).toFixed(1)}px) rotateX(${(-pose * 0.35).toFixed(2)}deg) rotateY(${tour.toFixed(2)}deg)`;
      pages.forEach((page, i) => {
        const rang = (i - ici + pages.length) % pages.length;
        const vu = plat ? rang === 0 : rang < 3;
        page.style.visibility = vu ? "visible" : "hidden";
        page.style.transform = plat ? "none" : `rotateY(${rang * 90}deg) translateZ(${demi}px)`;
        const biais = Math.min(90, Math.abs(rang * 90 + tour));
        page.style.setProperty("--fx-cube-o", (plat ? 0 : r.ombre * (biais / 90)).toFixed(3));
      });
    };
    const arreter = () => {
      if (!frame) return;
      cancelAnimationFrame(frame);
      frame = 0;
      avance = 0;
      ici = (ici + 1) % pages.length;
    };
    const suivante = () => {
      if (pages.length < 2) return;
      arreter();
      if (ctx.mouvementReduit()) {
        ici = (ici + 1) % pages.length;
        return poser(0);
      }
      let debut = 0;
      const image = (t) => {
        const t0 = performance.now();
        debut ||= t;
        const x = Math.min(1, (t - debut) / r.duree);
        avance = x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
        if (x >= 1) {
          arreter();
          poser(0);
        } else {
          poser(avance);
          frame = requestAnimationFrame(image);
        }
        ctx.compter(performance.now() - t0);
      };
      frame = requestAnimationFrame(image);
    };
    const mesurer = () => {
      demi = cadre.offsetWidth / 2;
      cadre.style.perspective = `${r.perspective}px`;
      poser(avance);
    };
    const observateur = new ResizeObserver(mesurer);
    observateur.observe(cadre);
    racine.addEventListener("click", suivante);
    mesurer();

    return {
      regler(n) {
        r = { ...r, ...n };
        mesurer();
      },
      rejouer: suivante,
      detruire() {
        arreter();
        observateur.disconnect();
        racine.removeEventListener("click", suivante);
        cadre.style.removeProperty("perspective");
        cube.style.removeProperty("transform");
        pages.forEach((p) => { for (const k of ["visibility", "transform", "--fx-cube-o"]) p.style.removeProperty(k); });
        racine.classList.remove("fx-cube");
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
