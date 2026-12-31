/**
 * origami-depli : un panneau se déplie en trois volets, les plis s'ombrant selon leur angle.
 * Un rAF le temps du dépliage seulement. Clic : plier ou déplier. rejouer() : déplier depuis fermé.
 * Contrat : dev/docs/CONTRAT_EFFET.md.
 */

const CSS = `
.fx-origami [data-fx-carte]{position:relative;cursor:pointer}
.fx-origami .or-v1{position:absolute;left:0;top:0;width:100%;height:33.34%}
.fx-origami .or-v2,.fx-origami .or-v3{position:absolute;left:0;top:100%;width:100%;height:100%}
.fx-origami [data-fx-volet]{transform-style:preserve-3d;transform-origin:50% 0}
.fx-origami .or-recto,.fx-origami .or-verso{position:absolute;inset:0;box-sizing:border-box;display:flex;flex-direction:column;justify-content:center;backface-visibility:hidden;-webkit-backface-visibility:hidden;overflow:hidden}
.fx-origami .or-recto{transform:translateZ(.6px)}
.fx-origami .or-verso{display:none}
.fx-origami .or-recto::after{content:"";position:absolute;inset:0;pointer-events:none;background:linear-gradient(180deg,rgba(0,0,0,var(--fx-or-a,0)),rgba(0,0,0,var(--fx-or-b,0)))}
`;

export const effet = {
  id: "origami-depli",
  version: 1,
  nom: "Dépli origami",
  famille: "transition",
  resume: "Le panneau se déplie en trois volets, avec l'ombre des plis.",
  role: "Faire sortir un panneau de son titre, comme un dépliant, pour montrer d'où vient son contenu.",
  usages: ["Détail d'une carte", "Panneau de réglages qui s'ouvre", "Menu à trois groupes"],
  origine: "sHADEX",
  themes: ["sombre", "clair"],
  cibles: ["[data-fx-carte]"],
  icone: "<path d=\"M4 4h16l-2 5 2 5-2 6H6l-2-6 2-5z\"/><path d=\"M6 9h12M4 14h16\"/>",
  parametres: [{"cle": "duree", "nom": "Durée", "type": "plage", "min": 250, "max": 700, "pas": 10, "defaut": 640, "unite": "ms"}, {"cle": "pli", "nom": "Pli restant ouvert", "type": "plage", "min": 0, "max": 40, "pas": 1, "defaut": 22, "unite": "°"}, {"cle": "ombre", "nom": "Ombre des plis", "type": "plage", "min": 0, "max": 0.7, "pas": 0.02, "defaut": 0.45}, {"cle": "perspective", "nom": "Perspective", "type": "plage", "min": 400, "max": 1800, "pas": 50, "defaut": 800, "unite": "px"}],
  cout: {"repos": "Aucun calcul.", "actif": "Deux rotations et trois opacités par image pendant le dépliage.", "gpu": "Six faces composées. Faible."},
  mouvementReduit: "Le panneau apparaît ouvert ou fermé d'un coup, à plat.",
  swift: {"piste": "SwiftUI : trois vues empilées, chacune en .rotation3DEffect(axis: (1,0,0), anchor: .top) pilotée par un progrès Animatable, avec un dégradé noir d'opacité liée à l'angle.", "fichier": "swiftui.swift"},
  textes: {"en": {"nom": "Origami unfold", "resume": "The panel unfolds in three flaps, with shading in the creases.", "role": "Bring a panel out of its heading, like a leaflet, to show where its content comes from.", "usages": ["Card details", "A settings panel opening", "A three-group menu"], "cout": {"repos": "No computation.", "actif": "Two rotations and three opacities per frame while unfolding.", "gpu": "Six composited faces. Low."}, "mouvementReduit": "The panel appears open or closed at once, flat.", "parametres": {"duree": "Duration", "pli": "Remaining crease", "ombre": "Crease shading", "perspective": "Perspective"}}, "es": {"nom": "Despliegue origami", "resume": "El panel se despliega en tres hojas, con la sombra de los pliegues.", "role": "Sacar un panel de su título, como un folleto, para mostrar de dónde viene su contenido.", "usages": ["Detalle de una tarjeta", "Panel de ajustes que se abre", "Menú de tres grupos"], "cout": {"repos": "Ningún cálculo.", "actif": "Dos rotaciones y tres opacidades por fotograma durante el despliegue.", "gpu": "Seis caras compuestas. Bajo."}, "mouvementReduit": "El panel aparece abierto o cerrado de golpe, plano.", "parametres": {"duree": "Duración", "pli": "Pliegue restante", "ombre": "Sombra de los pliegues", "perspective": "Perspectiva"}}, "it": {"nom": "Apertura origami", "resume": "Il pannello si apre in tre ante, con l'ombra delle pieghe.", "role": "Far uscire un pannello dal suo titolo, come un pieghevole, per mostrare da dove viene il contenuto.", "usages": ["Dettaglio di una scheda", "Pannello di impostazioni che si apre", "Menu a tre gruppi"], "cout": {"repos": "Nessun calcolo.", "actif": "Due rotazioni e tre opacità per fotogramma durante l'apertura.", "gpu": "Sei facce composte. Basso."}, "mouvementReduit": "Il pannello compare aperto o chiuso di colpo, piatto.", "parametres": {"duree": "Durata", "pli": "Piega residua", "ombre": "Ombra delle pieghe", "perspective": "Prospettiva"}}},
  vue: {
    html: `<div class="or-panneau" data-fx-carte><div class="or-volet or-v1" data-fx-volet><div class="or-recto"><img src="../labo/illustrations/objet.jpg" alt=""><i></i></div><div class="or-verso"></div><div class="or-volet or-v2" data-fx-volet><div class="or-recto"><img src="../labo/illustrations/interieur.jpg" alt=""></div><div class="or-verso"></div><div class="or-volet or-v3" data-fx-volet><div class="or-recto"><i></i><i></i><em></em></div><div class="or-verso"></div></div></div></div></div>`,
    css: `
.vg-origami-depli .or-panneau{width:156px;height:156px}
.vg-origami-depli .or-recto{gap:7px;padding:0 12px;background:var(--surface-raised);box-shadow:inset 1px 0 0 var(--border-strong),inset -1px 0 0 var(--border-strong),inset 0 1px 0 var(--border)}
.vg-origami-depli .or-verso{background:var(--control)}
.vg-origami-depli .or-v1>.or-recto{border-radius:10px 10px 0 0;flex-direction:row;align-items:center;justify-content:flex-start}
.vg-origami-depli .or-v2>.or-recto{padding:0}
.vg-origami-depli .or-v3>.or-recto,.vg-origami-depli .or-v3>.or-verso{border-radius:0 0 10px 10px}
.vg-origami-depli .or-v1>.or-recto>img{width:30px;height:30px;flex:none;border-radius:8px;object-fit:cover}
.vg-origami-depli .or-v2>.or-recto>img{width:100%;height:100%;object-fit:cover;display:block}
.vg-origami-depli .or-recto i{display:block;height:6px;width:76%;border-radius:3px;background:var(--text-muted)}
.vg-origami-depli .or-v1>.or-recto>i{width:48%;background:var(--text-strong)}
.vg-origami-depli .or-v3>.or-recto>i+i{width:54%}
.vg-origami-depli .or-recto em{height:13px;width:100%;border-radius:5px;background:var(--accent-fill)}
.vg-origami-depli.grande .or-panneau{width:320px;height:318px}
.vg-origami-depli.grande .or-recto{gap:14px;padding:0 24px}
.vg-origami-depli.grande .or-v2>.or-recto{padding:0}
.vg-origami-depli.grande .or-v1>.or-recto>img{width:64px;height:64px;border-radius:16px}
.vg-origami-depli.grande .or-recto i{height:11px;border-radius:6px}
.vg-origami-depli.grande .or-recto em{height:28px;border-radius:9px}`,
    force: {"pli": 30, "duree": 700},
  },

  monter(racine, reglages, ctx) {
    const liberer = injecter("fx-origami-depli-css", CSS);
    racine.classList.add("fx-origami");
    let r = { ...reglages };
    const panneau = racine.querySelector("[data-fx-carte]");
    const [v1, v2, v3] = panneau.querySelectorAll("[data-fx-volet]");
    const recto = (v) => v.querySelector(":scope > .or-recto");
    let p = 1;
    let cible = 1;
    let frame = 0;

    const doux = (x) => x * x * (3 - 2 * x);
    const borne = (x) => Math.max(0, Math.min(1, x));
    const ombrer = (v, haut, bas) => {
      recto(v).style.setProperty("--fx-or-a", haut.toFixed(3));
      recto(v).style.setProperty("--fx-or-b", bas.toFixed(3));
    };
    const poser = () => {
      const plat = ctx.mouvementReduit();
      const pli = plat ? 0 : r.pli;
      const a = doux(borne(p / 0.72));
      const b = doux(borne((p - 0.28) / 0.72));
      const a2 = pli + (1 - a) * (178 - pli);
      const a3 = pli + (1 - b) * (178 - pli);
      v2.style.transform = plat ? "none" : `rotateX(${(-a2).toFixed(2)}deg)`;
      v3.style.transform = plat ? "none" : `rotateX(${a3.toFixed(2)}deg)`;
      v2.style.visibility = plat && p === 0 ? "hidden" : "";
      const s = plat ? 0 : r.ombre;
      const k2 = s * Math.min(1, a2 / 90);
      const k3 = s * Math.min(1, a3 / 90);
      ombrer(v1, 0, k2 * 0.3);
      ombrer(v2, k2, k2 * 0.35);
      ombrer(v3, k3 * 0.05, k3 * 0.5);
      /* recentre le panneau plié sur le premier volet */
      const vue = plat ? "" : "rotateX(6deg) rotateY(-14deg)";
      panneau.style.transform = `perspective(${r.perspective}px) translateY(${((1 - doux(p)) * 33).toFixed(2)}%) ${vue}`;
    };
    const arreter = () => {
      cancelAnimationFrame(frame);
      frame = 0;
    };
    const aller = (vers) => {
      arreter();
      cible = vers;
      if (ctx.mouvementReduit()) {
        p = vers;
        return poser();
      }
      const depart = p;
      const duree = r.duree * Math.abs(vers - depart);
      let debut = 0;
      const image = (t) => {
        const t0 = performance.now();
        debut ||= t;
        const x = duree ? Math.min(1, (t - debut) / duree) : 1;
        p = depart + (vers - depart) * x;
        poser();
        frame = x < 1 ? requestAnimationFrame(image) : 0;
        ctx.compter(performance.now() - t0);
      };
      frame = requestAnimationFrame(image);
    };
    const basculer = () => aller(cible ? 0 : 1);
    panneau.addEventListener("click", basculer);
    poser();

    return {
      regler(n) {
        r = { ...r, ...n };
        poser();
      },
      rejouer() {
        arreter();
        p = 0;
        poser();
        aller(1);
      },
      detruire() {
        arreter();
        panneau.removeEventListener("click", basculer);
        panneau.style.removeProperty("transform");
        for (const v of [v1, v2, v3]) {
          v.style.removeProperty("transform");
          v.style.removeProperty("visibility");
          for (const k of ["--fx-or-a", "--fx-or-b"]) recto(v).style.removeProperty(k);
        }
        racine.classList.remove("fx-origami");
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
