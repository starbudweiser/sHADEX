/**
 * maintenir-pour-confirmer : un anneau (ou le fond du bouton) se remplit tant qu'on maintient.
 * Relâcher avant la fin annule. Souris, doigt, Espace ou Entrée.
 */

const CSS = `
.fx-maintien [data-fx-maintien]{position:relative;overflow:hidden;isolation:isolate;touch-action:none;user-select:none;-webkit-user-select:none;cursor:pointer}
.fx-maintien [data-fx-maintien]:focus-visible{outline:2px solid var(--accent-fill);outline-offset:3px}
.fx-maintien [data-fx-fond]{position:absolute;inset:0;z-index:-1;display:none;background:color-mix(in srgb,var(--fx-maintien-couleur) 34%,transparent);transform-origin:0 50%;transform:scaleX(var(--fx-maintien-p,0));transition:transform var(--fx-maintien-t,.25s) var(--fx-maintien-c,ease-out)}
.fx-maintien.fx-maintien-plein [data-fx-fond]{display:block}
.fx-maintien [data-fx-arc]{stroke:var(--fx-maintien-couleur);stroke-dasharray:1 2;stroke-dashoffset:calc(1 - var(--fx-maintien-p,0));opacity:min(1,calc(var(--fx-maintien-p,0)*40));transition:stroke-dashoffset var(--fx-maintien-t,.25s) var(--fx-maintien-c,ease-out),opacity var(--fx-maintien-t,.25s)}
.fx-maintien.fx-maintien-plein [data-fx-arc],.fx-maintien.fx-maintien-plein [data-fx-piste]{display:none}
.fx-maintien [data-fx-signe],.fx-maintien [data-fx-ok]{transition:opacity .2s ease,transform .3s cubic-bezier(.2,.8,.2,1);transform-origin:50% 50%}
.fx-maintien [data-fx-ok]{opacity:0;transform:scale(.7)}
.fx-maintien.fx-maintien-fait [data-fx-signe]{opacity:0}
.fx-maintien.fx-maintien-fait [data-fx-ok]{opacity:1;transform:none}
[data-fx-reduit] .fx-maintien [data-fx-signe],[data-fx-reduit] .fx-maintien [data-fx-ok]{transition:none}
`;

export const effet = {
  id: "maintenir-pour-confirmer",
  version: 1,
  nom: "Maintenir pour confirmer",
  famille: "retour",
  resume: "Le bouton se remplit tant qu'on le maintient.",
  role: "Protéger une action risquée sans boîte de dialogue : l'intention se prouve en maintenant, et relâcher annule.",
  usages: ["Supprimer définitivement", "Vider la corbeille", "Réinitialiser les réglages"],
  origine: "sHADEX",
  themes: ["sombre", "clair"],
  cibles: ["[data-fx-maintien]"],
  icone: "<circle cx=\"12\" cy=\"12\" r=\"9\" opacity=\".35\"/><path d=\"M12 3a9 9 0 0 1 9 9\"/><circle cx=\"12\" cy=\"12\" r=\"3\"/>",
  parametres: [
    {"cle": "duree", "nom": "Durée du maintien", "type": "plage", "min": 0.5, "max": 2.5, "pas": 0.1, "defaut": 1.1, "unite": "s"},
    {"cle": "couleur", "nom": "Couleur", "type": "couleur", "defaut": "#e0625a"},
    {"cle": "fond", "nom": "Remplir tout le bouton", "type": "interrupteur", "defaut": false},
  ],
  cout: {"repos": "Aucun calcul.", "actif": "Une transition CSS et une temporisation pendant le maintien.", "gpu": "Négligeable."},
  mouvementReduit: "Le remplissage reste, car il indique le temps à tenir ; les autres mouvements sont supprimés.",
  swift: { piste: "SwiftUI : DragGesture(minimumDistance: 0) ou onLongPressGesture(minimumDuration:perform:onPressingChanged:), avec un Circle().trim(from: 0, to: avance) animé en .linear pendant l'appui. Gérer .onKeyPress pour Espace et Entrée.", fichier: "swiftui.swift" },
  textes: {
    en: {"nom": "Hold to confirm", "resume": "The button fills while you hold it.", "role": "Guard a risky action without a dialog: holding proves intent, and letting go cancels.", "usages": ["Delete permanently", "Empty the trash", "Reset settings"], "cout": {"repos": "No work.", "actif": "One CSS transition and a timer while holding.", "gpu": "Negligible."}, "mouvementReduit": "The fill stays, since it shows how long to hold; other motion is removed.", "parametres": {"duree": "Hold time", "couleur": "Colour", "fond": "Fill the whole button"}},
    es: {"nom": "Mantener para confirmar", "resume": "El botón se llena mientras se mantiene pulsado.", "role": "Proteger una acción arriesgada sin cuadro de diálogo: mantener demuestra la intención y soltar cancela.", "usages": ["Eliminar definitivamente", "Vaciar la papelera", "Restablecer los ajustes"], "cout": {"repos": "Sin cálculo.", "actif": "Una transición CSS y un temporizador mientras se mantiene.", "gpu": "Insignificante."}, "mouvementReduit": "El relleno se conserva porque indica cuánto hay que mantener; se quitan los demás movimientos.", "parametres": {"duree": "Duración de la pulsación", "couleur": "Color", "fond": "Llenar todo el botón"}},
    it: {"nom": "Tieni premuto per confermare", "resume": "Il pulsante si riempie finché lo tieni premuto.", "role": "Proteggere un'azione rischiosa senza finestre: tenere premuto prova l'intenzione, rilasciare annulla.", "usages": ["Elimina definitivamente", "Svuota il cestino", "Ripristina le impostazioni"], "cout": {"repos": "Nessun calcolo.", "actif": "Una transizione CSS e un timer durante la pressione.", "gpu": "Trascurabile."}, "mouvementReduit": "Il riempimento resta, perché indica quanto tenere premuto; gli altri movimenti sono rimossi.", "parametres": {"duree": "Durata della pressione", "couleur": "Colore", "fond": "Riempi tutto il pulsante"}},
  },
  vue: {
    html: `<button type="button" class="vm-bouton" data-fx-maintien aria-label="Maintenir pour supprimer"><span data-fx-fond></span>
<svg viewBox="0 0 48 48" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle data-fx-piste cx="24" cy="24" r="21" stroke="var(--border)" stroke-width="3"/><circle data-fx-arc cx="24" cy="24" r="21" stroke-width="3" pathLength="1" transform="rotate(-90 24 24)"/>
<path data-fx-signe d="M17 18h14M21 18v-2h6v2M19 18l1 14h8l1-14" stroke="var(--text-strong)" stroke-width="2"/><path data-fx-ok d="M17 25l5 5 10-11" stroke="var(--text-strong)" stroke-width="2.5"/></svg><i></i></button>`,
    css: `.vg-maintenir-pour-confirmer .vm-bouton{display:flex;align-items:center;gap:12px;width:160px;height:58px;padding:0 18px 0 8px;border:0;border-radius:16px;background:var(--surface-raised);box-shadow:0 0 0 1px var(--border)}
.vg-maintenir-pour-confirmer svg{flex:none;width:42px;height:42px}
.vg-maintenir-pour-confirmer i{flex:1;height:8px;border-radius:4px;background:var(--text-muted);opacity:.55}
.vg-maintenir-pour-confirmer.grande .vm-bouton{width:300px;height:100px;gap:22px;padding:0 34px 0 16px;border-radius:26px}
.vg-maintenir-pour-confirmer.grande svg{width:72px;height:72px}.vg-maintenir-pour-confirmer.grande i{height:13px;border-radius:7px}`,
    repos: (racine) => { if (!racine.classList.contains("grande")) racine.style.setProperty("--fx-maintien-p", "0.66"); },
    force: { duree: 0.9 },
  },

  monter(racine, reglages, ctx) {
    const liberer = injecter("fx-maintien-css", CSS);
    racine.classList.add("fx-maintien");
    let r = { ...reglages };
    let minuteur = 0, retour = 0, tenu = false;
    const bouton = racine.querySelector("[data-fx-maintien]");
    const ecoute = new AbortController();
    const opt = { signal: ecoute.signal };
    const remplir = (p, t, courbe) => {
      racine.style.setProperty("--fx-maintien-t", `${t}s`);
      racine.style.setProperty("--fx-maintien-c", courbe);
      racine.style.setProperty("--fx-maintien-p", String(p));
    };
    const remettre = () => {
      clearTimeout(minuteur);
      clearTimeout(retour);
      tenu = false;
      racine.classList.remove("fx-maintien-fait");
      remplir(0, ctx.mouvementReduit() ? 0 : 0.3, "ease-out");
    };
    const commencer = () => {
      if (tenu) return;
      remettre();
      void bouton.offsetWidth;
      tenu = true;
      remplir(1, r.duree, "linear");
      minuteur = setTimeout(() => {
        tenu = false;
        racine.classList.add("fx-maintien-fait");
        bouton.dispatchEvent(new CustomEvent("fx-confirme", { bubbles: true }));
        retour = setTimeout(remettre, 1500);
      }, r.duree * 1000);
    };
    const lacher = () => { if (tenu) remettre(); };
    bouton.addEventListener("pointerdown", (e) => { if (e.button === 0) commencer(); }, opt);
    for (const t of ["pointerup", "pointerleave", "pointercancel", "blur"]) bouton.addEventListener(t, lacher, opt);
    bouton.addEventListener("contextmenu", (e) => e.preventDefault(), opt);
    bouton.addEventListener("keydown", (e) => {
      if (e.key === "Escape") return lacher();
      if (e.key !== " " && e.key !== "Enter") return;
      e.preventDefault();
      if (!e.repeat) commencer();
    }, opt);
    bouton.addEventListener("keyup", (e) => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); lacher(); } }, opt);
    const appliquer = () => {
      racine.style.setProperty("--fx-maintien-couleur", r.couleur);
      racine.classList.toggle("fx-maintien-plein", !!r.fond);
    };
    appliquer();
    return {
      regler(n) { r = { ...r, ...n }; appliquer(); },
      rejouer() { remettre(); commencer(); },
      detruire() {
        ecoute.abort();
        clearTimeout(minuteur);
        clearTimeout(retour);
        racine.classList.remove("fx-maintien", "fx-maintien-plein", "fx-maintien-fait");
        for (const k of ["p", "t", "c", "couleur"]) racine.style.removeProperty(`--fx-maintien-${k}`);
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
