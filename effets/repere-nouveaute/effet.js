/**
 * repere-nouveaute : un élément qui vient d'arriver est signalé une fois puis rentre dans le rang.
 * Signale les [data-fx-element][data-fx-nouveau] présents au montage et tout élément ajouté ensuite.
 * Le survol ou le clavier l'acquitte tout de suite. Un seul délai par élément, rien au repos.
 * En vignette (racine posée avec data-fx-vitrine), le repère revient après le cycle pour rester lisible.
 * Contrat : dev/docs/CONTRAT_EFFET.md.
 */

const CSS = `
.fx-nouveaute [data-fx-element]{position:relative}
.fx-nouveaute [data-fx-element]::before,.fx-nouveaute [data-fx-element]::after{content:"";position:absolute;pointer-events:none;opacity:0;transition:opacity var(--fx-nouveaute-fondu,600ms) ease}
.fx-nouveaute [data-fx-element]::before{inset:0;border-radius:inherit;background:color-mix(in srgb,var(--fx-nouveaute-couleur,#4c8dff) var(--fx-nouveaute-teinte,14%),transparent);box-shadow:inset 0 0 0 1px var(--fx-nouveaute-couleur,#4c8dff)}
.fx-nouveaute [data-fx-element]::after{top:50%;right:12px;width:9px;height:9px;margin-top:-4.5px;border-radius:50%;background:var(--fx-nouveaute-couleur,#4c8dff)}
.fx-nouveaute [data-fx-element].fx-nouveaute-signale::before,.fx-nouveaute [data-fx-element].fx-nouveaute-signale::after{opacity:1;transition-duration:.2s}
.fx-nouveaute [data-fx-element].fx-nouveaute-arrive{animation:fx-nouveaute-arrive .42s cubic-bezier(.2,.9,.25,1) backwards}
@keyframes fx-nouveaute-arrive{from{opacity:0;transform:translateY(-10px)}}
[data-fx-reduit] .fx-nouveaute [data-fx-element],.fx-nouveaute[data-fx-reduit] [data-fx-element]{animation:none!important}
[data-fx-reduit] .fx-nouveaute [data-fx-element]::before,[data-fx-reduit] .fx-nouveaute [data-fx-element]::after,
.fx-nouveaute[data-fx-reduit] [data-fx-element]::before,.fx-nouveaute[data-fx-reduit] [data-fx-element]::after{transition:none}
`;

const image = (n) => new URL(`../../labo/illustrations/${n}.jpg`, import.meta.url).href;

export const effet = {
  id: "repere-nouveaute",
  version: 1,
  nom: "Repère de nouveauté",
  famille: "retour",
  resume: "Un élément qui vient d'arriver est signalé une fois, puis rentre dans le rang.",
  role: "Montrer ce qui a changé sans notification ni clignotement.",
  usages: ["Message ou fichier reçu", "Ligne ajoutée à une liste", "Résultat d'un export terminé"],
  origine: "sHADEX",
  themes: ["sombre", "clair"],
  cibles: ["[data-fx-element]", "[data-fx-nouveau] pour un élément déjà là au montage"],
  icone: `<rect x="3" y="7" width="18" height="10" rx="2"/><circle cx="17" cy="12" r="1.5"/><path d="M6 12h6"/>`,
  parametres: [
    { cle: "tenue", nom: "Temps de signalement", type: "plage", min: 1, max: 10, pas: 0.5, defaut: 3, unite: "s" },
    { cle: "teinte", nom: "Intensité de la teinte", type: "plage", min: 4, max: 30, pas: 1, defaut: 14, unite: "%" },
    { cle: "fondu", nom: "Retour au calme", type: "plage", min: 150, max: 700, pas: 10, defaut: 600, unite: "ms" },
    { cle: "couleur", nom: "Couleur", type: "couleur", defaut: "#4c8dff" },
  ],
  cout: {
    repos: "Aucun calcul.",
    actif: "Une animation d'entrée, puis un seul délai et un fondu d'opacité.",
    gpu: "Composition pendant l'entrée et le fondu. Très faible.",
  },
  mouvementReduit: "L'élément apparaît en place, le repère s'allume et s'éteint sans mouvement.",
  swift: {
    piste: "SwiftUI : .transition(.move(edge: .top).combined(with: .opacity)) à l'insertion, un @State « nouveau » affichant .background(Color.accentColor.opacity(0.14)), remis à false dans .task après try await Task.sleep(for: .seconds(3)) avec withAnimation(.easeOut(duration: 0.6)).",
    fichier: "swiftui.swift",
  },
  textes: {
    en: {
      nom: "New item marker",
      resume: "An item that just arrived is flagged once, then blends back in.",
      role: "Show what changed with no notification and no blinking.",
      usages: ["Received message or file", "Row added to a list", "Finished export result"],
      cout: { repos: "No computation.", actif: "One entrance animation, then a single delay and an opacity fade.", gpu: "Compositing during entrance and fade. Very low." },
      mouvementReduit: "The item appears in place, the marker turns on and off without motion.",
      parametres: { tenue: "Flag time", teinte: "Tint strength", fondu: "Fade back", couleur: "Colour" },
    },
    es: {
      nom: "Marca de novedad",
      resume: "Un elemento recién llegado se señala una vez y luego vuelve a la normalidad.",
      role: "Mostrar lo que ha cambiado sin avisos ni parpadeos.",
      usages: ["Mensaje o archivo recibido", "Fila añadida a una lista", "Resultado de una exportación"],
      cout: { repos: "Ningún cálculo.", actif: "Una animación de entrada, luego una sola espera y un fundido de opacidad.", gpu: "Composición durante la entrada y el fundido. Muy baja." },
      mouvementReduit: "El elemento aparece en su sitio y la marca se enciende y se apaga sin movimiento.",
      parametres: { tenue: "Tiempo de señal", teinte: "Intensidad del tinte", fondu: "Vuelta a la calma", couleur: "Color" },
    },
    it: {
      nom: "Segnale di novità",
      resume: "Un elemento appena arrivato viene segnalato una volta, poi torna nei ranghi.",
      role: "Mostrare cosa è cambiato senza notifiche né lampeggi.",
      usages: ["Messaggio o file ricevuto", "Riga aggiunta a un elenco", "Risultato di un'esportazione"],
      cout: { repos: "Nessun calcolo.", actif: "Un'animazione d'ingresso, poi una sola attesa e una dissolvenza.", gpu: "Composizione durante l'ingresso e la dissolvenza. Molto bassa." },
      mouvementReduit: "L'elemento compare al suo posto, il segnale si accende e si spegne senza movimento.",
      parametres: { tenue: "Durata del segnale", teinte: "Intensità della tinta", fondu: "Ritorno alla calma", couleur: "Colore" },
    },
  },
  vue: {
    html: `<div class="rn-liste">${["ville", "interieur", "objet"].map((n, i) => `<div class="rn-ligne" data-fx-element${i === 0 ? " data-fx-nouveau" : ""}><img src="${image(n)}" alt=""><span><i></i><i></i></span></div>`).join("")}</div>`,
    css: `
.vg-repere-nouveaute .rn-liste{display:flex;flex-direction:column;gap:7px;width:82%}
.vg-repere-nouveaute .rn-ligne{display:flex;align-items:center;gap:10px;padding:7px;border-radius:10px;background:var(--surface);box-shadow:0 0 0 1px var(--border)}
.vg-repere-nouveaute .rn-ligne img{width:52px;height:36px;object-fit:cover;border-radius:6px}
.vg-repere-nouveaute .rn-ligne span{flex:1;display:flex;flex-direction:column;gap:7px}
.vg-repere-nouveaute .rn-ligne i{height:6px;width:66%;border-radius:3px;background:var(--text-strong)}
.vg-repere-nouveaute .rn-ligne i+i{width:42%;background:var(--text-muted);opacity:.65}
.vg-repere-nouveaute.grande .rn-liste{width:min(80%,460px);gap:14px}
.vg-repere-nouveaute.grande .rn-ligne{gap:18px;padding:12px;border-radius:14px}
.vg-repere-nouveaute.grande .rn-ligne img{width:110px;height:76px}
.vg-repere-nouveaute.grande .rn-ligne i{height:11px;border-radius:6px}`,
    /* l'observateur du montage lit cet attribut après coup */
    repos: (racine) => { if (!racine.classList.contains("grande")) racine.setAttribute("data-fx-vitrine", ""); },
    force: { teinte: 22, tenue: 1.5 },
  },

  monter(racine, reglages, ctx) {
    const liberer = injecter("fx-repere-nouveaute-css", CSS);
    racine.classList.add("fx-nouveaute");
    let r = { ...reglages };
    const delais = new Map();

    const acquitter = (el) => {
      clearTimeout(delais.get(el));
      delais.delete(el);
      el.classList.remove("fx-nouveaute-signale");
      if (racine.hasAttribute("data-fx-vitrine")) {
        delais.set(el, setTimeout(() => {
          delais.delete(el);
          el.classList.add("fx-nouveaute-signale");
        }, r.fondu + 600));
      }
    };
    const signaler = (el) => {
      clearTimeout(delais.get(el));
      el.classList.remove("fx-nouveaute-arrive");
      if (!ctx.mouvementReduit()) {
        void el.offsetWidth;
        el.classList.add("fx-nouveaute-arrive");
      }
      el.classList.add("fx-nouveaute-signale");
      delais.set(el, setTimeout(() => acquitter(el), r.tenue * 1000));
    };
    const onVu = (e) => {
      const el = e.target instanceof Element ? e.target.closest("[data-fx-element]") : null;
      if (el?.classList.contains("fx-nouveaute-signale") && !racine.hasAttribute("data-fx-vitrine")) acquitter(el);
    };
    racine.addEventListener("pointerover", onVu);
    racine.addEventListener("focusin", onVu);
    const veille = new MutationObserver((lots) => {
      for (const lot of lots) {
        for (const n of lot.addedNodes) {
          if (!(n instanceof Element)) continue;
          if (n.matches("[data-fx-element]")) signaler(n);
          n.querySelectorAll("[data-fx-element]").forEach(signaler);
        }
      }
    });
    veille.observe(racine, { childList: true, subtree: true });
    const appliquer = () => {
      racine.style.setProperty("--fx-nouveaute-couleur", r.couleur);
      racine.style.setProperty("--fx-nouveaute-teinte", `${r.teinte}%`);
      racine.style.setProperty("--fx-nouveaute-fondu", `${r.fondu}ms`);
    };
    appliquer();
    racine.querySelectorAll("[data-fx-element][data-fx-nouveau]").forEach(signaler);
    return {
      regler(n) {
        r = { ...r, ...n };
        appliquer();
      },
      rejouer() {
        const el = racine.querySelector("[data-fx-element][data-fx-nouveau]") ?? racine.querySelector("[data-fx-element]");
        if (el) signaler(el);
      },
      detruire() {
        veille.disconnect();
        delais.forEach(clearTimeout);
        delais.clear();
        racine.removeEventListener("pointerover", onVu);
        racine.removeEventListener("focusin", onVu);
        racine.querySelectorAll("[data-fx-element]").forEach((el) => el.classList.remove("fx-nouveaute-signale", "fx-nouveaute-arrive"));
        racine.classList.remove("fx-nouveaute");
        racine.removeAttribute("data-fx-vitrine");
        for (const k of ["--fx-nouveaute-couleur", "--fx-nouveaute-teinte", "--fx-nouveaute-fondu"]) racine.style.removeProperty(k);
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
