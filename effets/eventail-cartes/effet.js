/**
 * eventail-cartes : une pile de cartes s'ouvre en éventail dans l'espace au survol ; la carte visée avance.
 * Uniquement des transform, décalés d'une carte à l'autre.
 * Contrat : dev/docs/CONTRAT_EFFET.md.
 */

const CSS = `
.fx-eventail [data-fx-carte]{position:relative;cursor:pointer}
.fx-eventail [data-fx-feuille]{position:absolute;transform-origin:50% 135%;transition:transform var(--fx-ev-d,.48s) cubic-bezier(.22,.9,.24,1) var(--fx-ev-t,0ms)}
[data-fx-reduit] .fx-eventail [data-fx-feuille]{transition:none!important}
`;

export const effet = {
  id: "eventail-cartes",
  version: 1,
  nom: "Éventail de cartes",
  famille: "relief 3D",
  resume: "La pile s'ouvre en éventail au survol et la carte visée avance.",
  role: "Laisser entrevoir le contenu d'un groupe sans l'ouvrir, puis désigner une carte.",
  usages: ["Pile de documents récents", "Dossier ou collection", "Choix parmi quelques modèles"],
  origine: "sHADEX",
  themes: ["sombre", "clair"],
  cibles: ["[data-fx-carte]"],
  icone: "<rect x=\"9\" y=\"5\" width=\"7\" height=\"13\" rx=\"1.5\"/><path d=\"M9 7L4.5 8.5 7 19l5-1.5M16 7l4.5 1.5L18 19l-5-1.5\"/>",
  parametres: [{"cle": "angle", "nom": "Ouverture", "type": "plage", "min": 4, "max": 18, "pas": 0.5, "defaut": 11, "unite": "°"}, {"cle": "profondeur", "nom": "Relief", "type": "plage", "min": 0, "max": 40, "pas": 1, "defaut": 16, "unite": "px"}, {"cle": "decalage", "nom": "Décalage entre cartes", "type": "plage", "min": 0, "max": 60, "pas": 2, "defaut": 24, "unite": "ms"}, {"cle": "duree", "nom": "Durée", "type": "plage", "min": 150, "max": 700, "pas": 10, "defaut": 480, "unite": "ms"}],
  cout: {"repos": "Aucun calcul.", "actif": "Une mesure par image sous le curseur ; le reste est fait par les transitions CSS.", "gpu": "Un calque par carte, cinq au plus ici. Faible."},
  mouvementReduit: "La pile reste entrouverte, sans mouvement ni carte avancée.",
  swift: {"piste": "SwiftUI : ForEach dans un ZStack, .rotationEffect(angle, anchor: .bottom) et .rotation3DEffect par rang, .animation(.spring(response: 0.42, dampingFraction: 0.75).delay(rang * 0.024), value: ouvert).", "fichier": "swiftui.swift"},
  textes: {"en": {"nom": "Card fan", "resume": "The stack fans out on hover and the pointed card comes forward.", "role": "Give a glimpse of a group without opening it, then single out one card.", "usages": ["Stack of recent documents", "Folder or collection", "Choice among a few templates"], "cout": {"repos": "No computation.", "actif": "One measurement per frame under the cursor; CSS transitions do the rest.", "gpu": "One layer per card, five at most here. Low."}, "mouvementReduit": "The stack stays slightly open, with no motion or raised card.", "parametres": {"angle": "Spread", "profondeur": "Depth", "decalage": "Delay between cards", "duree": "Duration"}}, "es": {"nom": "Abanico de tarjetas", "resume": "La pila se abre en abanico al pasar el cursor y avanza la tarjeta señalada.", "role": "Dejar entrever el contenido de un grupo sin abrirlo y luego señalar una tarjeta.", "usages": ["Pila de documentos recientes", "Carpeta o colección", "Elección entre unas pocas plantillas"], "cout": {"repos": "Ningún cálculo.", "actif": "Una medida por fotograma bajo el cursor; el resto lo hacen las transiciones CSS.", "gpu": "Una capa por tarjeta, cinco como mucho aquí. Bajo."}, "mouvementReduit": "La pila queda entreabierta, sin movimiento ni tarjeta adelantada.", "parametres": {"angle": "Apertura", "profondeur": "Relieve", "decalage": "Retardo entre tarjetas", "duree": "Duración"}}, "it": {"nom": "Ventaglio di carte", "resume": "La pila si apre a ventaglio al passaggio e la carta puntata avanza.", "role": "Lasciar intravedere il contenuto di un gruppo senza aprirlo, poi indicare una carta.", "usages": ["Pila di documenti recenti", "Cartella o raccolta", "Scelta tra pochi modelli"], "cout": {"repos": "Nessun calcolo.", "actif": "Una misura per fotogramma sotto il cursore; il resto lo fanno le transizioni CSS.", "gpu": "Un livello per carta, cinque al massimo qui. Basso."}, "mouvementReduit": "La pila resta socchiusa, senza movimento né carta avanzata.", "parametres": {"angle": "Apertura", "profondeur": "Rilievo", "decalage": "Ritardo tra le carte", "duree": "Durata"}}},
  vue: {
    html: `<div class="ev-main" data-fx-carte><div class="ev-c" data-fx-feuille><img src="../labo/illustrations/abstrait.jpg" alt=""><i></i><i></i></div><div class="ev-c" data-fx-feuille><img src="../labo/illustrations/interieur.jpg" alt=""><i></i><i></i></div><div class="ev-c" data-fx-feuille><img src="../labo/illustrations/ville.jpg" alt=""><i></i><i></i></div><div class="ev-c" data-fx-feuille><img src="../labo/illustrations/foret.jpg" alt=""><i></i><i></i></div><div class="ev-c" data-fx-feuille><img src="../labo/illustrations/montagne.jpg" alt=""><i></i><i></i></div></div>`,
    css: `
.vg-eventail-cartes .ev-main{width:190px;height:136px}
.vg-eventail-cartes .ev-c{width:78px;height:108px;left:calc(50% - 39px);top:14px;box-sizing:border-box;padding:4px;display:flex;flex-direction:column;gap:5px;border-radius:9px;background:var(--surface-raised);box-shadow:inset 0 0 0 1px var(--border-strong),0 6px 16px rgba(0,0,0,.26)}
.vg-eventail-cartes .ev-c img{width:100%;height:74px;flex:none;object-fit:cover;border-radius:6px}
.vg-eventail-cartes .ev-c i{height:5px;width:74%;margin-left:4px;border-radius:3px;background:var(--text-muted)}
.vg-eventail-cartes .ev-c i:last-child{width:46%}
.vg-eventail-cartes.grande .ev-main{width:440px;height:300px}
.vg-eventail-cartes.grande .ev-c{width:170px;height:236px;left:calc(50% - 85px);top:34px;padding:8px;gap:10px;border-radius:16px}
.vg-eventail-cartes.grande .ev-c img{height:166px;border-radius:10px}
.vg-eventail-cartes.grande .ev-c i{height:9px;margin-left:8px;border-radius:5px}`,
    force: {"angle": 14},
  },

  monter(racine, reglages, ctx) {
    const liberer = injecter("fx-eventail-cartes-css", CSS);
    racine.classList.add("fx-eventail");
    let r = { ...reglages };
    const main = racine.querySelector("[data-fx-carte]");
    const feuilles = Array.from(main.querySelectorAll("[data-fx-feuille]"));
    const milieu = (feuilles.length - 1) / 2;
    let ouvert = false;
    let visee = -1;
    let frame = 0;
    let minuterie = 0;
    let x = 0;

    const poser = () => {
      const fixe = ctx.mouvementReduit();
      const k = ouvert && !fixe ? 1 : 0.32;
      /* tout à plat, ordre de pile fixe : aucune carte n'en traverse une autre. La carte visée se soulève
         et celles qui la recouvrent s'écartent pour la découvrir. */
      feuilles.forEach((f, i) => {
        const d = i - milieu;
        const haut = !fixe && i === visee;
        const ecart = !fixe && visee >= 0 && i > visee ? r.angle * 0.9 : 0;
        const a = d * r.angle * k + ecart;
        f.style.transform = `rotate(${a.toFixed(2)}deg) translateY(${haut ? -(r.profondeur + 6) : 0}px) scale(${haut ? 1.04 : 1})`;
        f.style.setProperty("--fx-ev-t", `${fixe || visee >= 0 ? 0 : Math.abs(d) * r.decalage}ms`);
      });
    };
    const viser = () => {
      frame = 0;
      const t0 = performance.now();
      const b = main.getBoundingClientRect();
      const pos = ((x - b.left) / b.width) * feuilles.length;
      const n = visee >= 0 && Math.abs(pos - (visee + 0.5)) < 0.65 ? visee : Math.floor(pos);
      const i = Math.max(0, Math.min(feuilles.length - 1, n));
      if (i !== visee || !ouvert) {
        const premiere = !ouvert;
        ouvert = true;
        visee = premiere ? -1 : i;
        poser();
      }
      ctx.compter(performance.now() - t0);
    };
    const bouge = (e) => {
      clearTimeout(minuterie);
      x = e.clientX;
      frame ||= requestAnimationFrame(viser);
    };
    const fermer = () => {
      cancelAnimationFrame(frame);
      clearTimeout(minuterie);
      frame = 0;
      ouvert = false;
      visee = -1;
      poser();
    };
    main.addEventListener("pointermove", bouge, { passive: true });
    main.addEventListener("pointerleave", fermer);

    const appliquer = () => {
      racine.style.setProperty("--fx-ev-d", `${r.duree}ms`);
      poser();
    };
    appliquer();

    return {
      regler(n) {
        r = { ...r, ...n };
        appliquer();
      },
      rejouer() {
        fermer();
        if (ctx.mouvementReduit()) return;
        ouvert = true;
        poser();
        minuterie = setTimeout(fermer, r.duree + 900);
      },
      detruire() {
        fermer();
        main.removeEventListener("pointermove", bouge);
        main.removeEventListener("pointerleave", fermer);
        feuilles.forEach((f) => {
          f.style.removeProperty("transform");
          f.style.removeProperty("--fx-ev-t");
        });
        racine.style.removeProperty("--fx-ev-d");
        racine.classList.remove("fx-eventail");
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
