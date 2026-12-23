/**
 * liste-deroulante : la liste se déploie depuis son bouton, les lignes arrivent en cascade
 * et un fond de survol glisse d'une ligne à l'autre.
 * `animerListe` sert aussi aux listes de sHADEX. Contrat : dev/docs/CONTRAT_EFFET.md.
 */

const CSS = `
.fx-liste [data-fx-menu]{visibility:hidden;pointer-events:none}
.fx-liste [data-fx-menu].fx-ouvert{visibility:visible;pointer-events:auto}
.fx-liste [data-fx-option]{position:relative;z-index:1;cursor:pointer}
.fx-glisse{position:absolute;left:0;top:0;width:0;height:0;z-index:0;opacity:0;pointer-events:none;border-radius:6px;background:var(--surface-hover,rgba(128,128,128,.18))}
`;

/** Déploie `menu` (vers le bas, ou vers le haut si `haut`) et fait suivre le survol. Retourne { fermer, arreter }. */
export function animerListe(menu, options, r, reduit, haut = false) {
  const glisse = document.createElement("span");
  glisse.className = "fx-glisse";
  menu.prepend(glisse);
  glisse.style.transition = reduit ? "none" : "transform .18s cubic-bezier(.3,.8,.3,1),width .18s,height .18s,opacity .15s";
  const viser = (o) => {
    if (!o) return;
    glisse.style.width = `${o.offsetWidth}px`;
    glisse.style.height = `${o.offsetHeight}px`;
    glisse.style.transform = `translate(${o.offsetLeft}px,${o.offsetTop}px)`;
    glisse.style.opacity = "1";
  };
  const survol = (e) => viser(options.find((o) => o.contains(e.target)));
  menu.addEventListener("pointerover", survol);
  menu.addEventListener("focusin", survol);
  const anims = [];
  if (!reduit) {
    menu.style.transformOrigin = haut ? "50% 100%" : "50% 0";
    const coupe = haut ? "inset(70% 0 0 0 round 10px)" : "inset(0 0 70% 0 round 10px)";
    anims.push(menu.animate(
      [{ opacity: 0, transform: `translateY(${haut ? 6 : -6}px) scale(.97)`, clipPath: coupe }, { opacity: 1, transform: "none", clipPath: "inset(-30px round 10px)" }],
      { duration: r.duree, easing: "cubic-bezier(.2,.8,.2,1)" },
    ));
    /* le décalage total est borné : une liste longue ne traîne pas */
    const pas = Math.min(r.cascade, 240 / Math.max(1, options.length));
    options.forEach((o, i) => anims.push(o.animate(
      [{ opacity: 0, transform: `translateY(${haut ? 5 : -5}px)` }, { opacity: 1, transform: "none" }],
      { duration: r.duree, delay: pas * (haut ? options.length - 1 - i : i), easing: "ease-out", fill: "backwards" },
    )));
  }
  const arreter = () => {
    anims.forEach((a) => a.cancel());
    menu.removeEventListener("pointerover", survol);
    menu.removeEventListener("focusin", survol);
    glisse.remove();
  };
  return {
    viser,
    arreter,
    /* le repli est plus court que l'ouverture */
    fermer(fin) {
      if (reduit) { arreter(); fin?.(); return; }
      const a = menu.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: `translateY(${haut ? 4 : -4}px) scale(.98)` }], { duration: Math.round(r.duree * 0.5), easing: "ease-in", fill: "forwards" });
      a.onfinish = () => { arreter(); fin?.(); a.cancel(); };
    },
  };
}

export const effet = {
  id: "liste-deroulante",
  version: 1,
  nom: "Liste déroulante",
  famille: "transition",
  resume: "La liste se déploie depuis son bouton et le survol glisse de ligne en ligne.",
  role: "Montrer d'où vient la liste et garder l'œil sur la ligne visée.",
  usages: ["Choix d'un réglage", "Filtre", "Menu d'actions"],
  origine: "sHADEX",
  themes: ["sombre", "clair"],
  icone: `<rect x="4" y="3" width="16" height="6" rx="2"/><path d="M8 14h8M8 19h8"/>`,
  cibles: ["[data-fx-bouton]", "[data-fx-menu] (positionné)", "[data-fx-option]"],
  parametres: [
    { cle: "duree", nom: "Durée", type: "plage", min: 120, max: 500, pas: 10, defaut: 220, unite: "ms" },
    { cle: "cascade", nom: "Décalage des lignes", type: "plage", min: 0, max: 40, pas: 2, defaut: 18, unite: "ms" },
  ],
  cout: { repos: "Aucun calcul.", actif: "Une animation à l'ouverture, une mesure par ligne survolée.", gpu: "Deux ou trois calques pendant l'ouverture. Très faible." },
  mouvementReduit: "La liste s'affiche d'un coup, le fond de survol saute.",
  swift: { piste: "SwiftUI : overlay avec .transition(.scale(scale: 0.97, anchor: .top).combined(with: .opacity)), lignes retardées par .animation(.easeOut.delay(Double(i) * 0.018)), fond de survol avec matchedGeometryEffect.", fichier: "swiftui.swift" },
  textes: {
    en: { nom: "Drop-down list", resume: "The list unfolds from its button and the hover glides from row to row.", role: "Show where the list comes from and keep the eye on the targeted row.", usages: ["Setting choice", "Filter", "Actions menu"], cout: { repos: "No computation.", actif: "One animation on opening, one measurement per hovered row.", gpu: "Two or three layers while opening. Very low." }, mouvementReduit: "The list appears at once, the hover background jumps.", parametres: { duree: "Duration", cascade: "Row delay" } },
    es: { nom: "Lista desplegable", resume: "La lista se despliega desde su botón y el resalte se desliza de fila en fila.", role: "Mostrar de dónde viene la lista y mantener la vista en la fila señalada.", usages: ["Elegir un ajuste", "Filtro", "Menú de acciones"], cout: { repos: "Ningún cálculo.", actif: "Una animación al abrir y una medida por fila señalada.", gpu: "Dos o tres capas al abrir. Muy baja." }, mouvementReduit: "La lista aparece de golpe y el resalte salta.", parametres: { duree: "Duración", cascade: "Retardo de filas" } },
    it: { nom: "Elenco a discesa", resume: "L'elenco si apre dal suo pulsante e l'evidenziazione scorre di riga in riga.", role: "Mostrare da dove viene l'elenco e tenere l'occhio sulla riga puntata.", usages: ["Scelta di un'impostazione", "Filtro", "Menu di azioni"], cout: { repos: "Nessun calcolo.", actif: "Un'animazione all'apertura, una misura per riga puntata.", gpu: "Due o tre livelli durante l'apertura. Molto bassa." }, mouvementReduit: "L'elenco appare di colpo, l'evidenziazione salta.", parametres: { duree: "Durata", cascade: "Ritardo delle righe" } },
  },
  vue: {
    html: `<div class="ld"><button type="button" class="ld-bouton" data-fx-bouton><i></i><b></b></button><div class="ld-menu" data-fx-menu>${[62, 44, 70, 52].map((l, i) => `<button type="button" class="ld-option" data-fx-option aria-selected="${i === 0}"><i style="width:${l}%"></i></button>`).join("")}</div></div>`,
    css: `
.vg-liste-deroulante .ld{position:relative;width:64%;height:176px}
.vg-liste-deroulante .ld-bouton{display:flex;align-items:center;justify-content:space-between;width:100%;height:34px;padding:0 14px;border:0;border-radius:8px;background:var(--control)}
.vg-liste-deroulante .ld-bouton i{width:46%;height:7px;border-radius:4px;background:var(--text-strong)}
.vg-liste-deroulante .ld-bouton b{width:7px;height:7px;border:solid var(--text-muted);border-width:0 2px 2px 0;transform:rotate(45deg)}
.vg-liste-deroulante .ld-menu{position:absolute;top:40px;left:0;right:0;padding:5px;border-radius:10px;background:var(--surface-raised);box-shadow:0 0 0 1px var(--border-strong),0 12px 28px rgba(0,0,0,.22)}
.vg-liste-deroulante .ld-option{display:flex;align-items:center;width:100%;height:30px;padding:0 10px;border:0;background:transparent}
.vg-liste-deroulante .ld-option i{height:7px;border-radius:4px;background:var(--text-muted)}
.vg-liste-deroulante .ld-option[aria-selected="true"] i{background:var(--text-strong)}
.vg-liste-deroulante.grande .ld{width:min(70%,380px);height:300px}
.vg-liste-deroulante.grande .ld-bouton{height:52px}
.vg-liste-deroulante.grande .ld-menu{top:60px;padding:8px}
.vg-liste-deroulante.grande .ld-option{height:52px}
.vg-liste-deroulante.grande .ld-option i,.vg-liste-deroulante.grande .ld-bouton i{height:11px;border-radius:6px}`,
    repos: (racine) => racine.querySelector("[data-fx-menu]")?.classList.add("fx-ouvert"),
    force: { duree: 380, cascade: 34 },
  },

  monter(racine, reglages, ctx) {
    const liberer = injecter("fx-liste-deroulante-css", CSS);
    racine.classList.add("fx-liste");
    let r = { ...reglages };
    const bouton = racine.querySelector("[data-fx-bouton]");
    const menu = racine.querySelector("[data-fx-menu]");
    const options = Array.from(racine.querySelectorAll("[data-fx-option]"));
    let anim = null;
    let suite = 0;
    const choisie = () => options.find((o) => o.getAttribute("aria-selected") === "true");
    const ouvrir = () => {
      anim?.arreter();
      menu.getAnimations().forEach((a) => a.cancel());
      menu.classList.add("fx-ouvert");
      anim = animerListe(menu, options, r, ctx.mouvementReduit());
      anim.viser(choisie());
    };
    const fermer = () => {
      const a = anim;
      anim = null;
      if (a) a.fermer(() => { if (!anim) menu.classList.remove("fx-ouvert"); });
      else menu.classList.remove("fx-ouvert");
    };
    const onClick = (e) => {
      const o = options.find((x) => x.contains(e.target));
      if (o) {
        options.forEach((x) => x.setAttribute("aria-selected", String(x === o)));
        fermer();
      } else if (bouton.contains(e.target)) {
        if (menu.classList.contains("fx-ouvert")) fermer();
        else ouvrir();
      }
    };
    racine.addEventListener("click", onClick);

    return {
      regler(n) {
        r = { ...r, ...n };
      },
      /* replie, rouvre, puis le survol descend d'une ligne à l'autre */
      rejouer() {
        clearTimeout(suite);
        ouvrir();
        let i = 0;
        const descendre = () => {
          if (++i > 2) return;
          anim?.viser(options[i]);
          suite = setTimeout(descendre, 320);
        };
        suite = setTimeout(descendre, r.duree + 250);
      },
      detruire() {
        clearTimeout(suite);
        anim?.arreter();
        menu.getAnimations().forEach((a) => a.cancel());
        menu.classList.remove("fx-ouvert");
        racine.removeEventListener("click", onClick);
        racine.classList.remove("fx-liste");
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
