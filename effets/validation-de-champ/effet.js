/**
 * validation-de-champ : le contour et un signe changent en douceur pendant la saisie, sans secousse.
 * « Juste » est signalé aussitôt ; « à corriger » seulement après une pause ou en quittant le champ.
 */

const CSS = `
.fx-valid [data-fx-champ]{box-shadow:0 0 0 1px var(--border);transition:box-shadow var(--fx-valid-d,.3s) ease}
.fx-valid [data-fx-champ]:focus-within{box-shadow:0 0 0 1.5px var(--accent-fill)}
.fx-valid [data-fx-champ][data-fx-etat="juste"]{box-shadow:0 0 0 1.5px var(--success,#3fa86b)}
.fx-valid [data-fx-champ][data-fx-etat="corriger"]{box-shadow:0 0 0 1.5px var(--fx-valid-couleur)}
.fx-valid [data-fx-juste],.fx-valid [data-fx-corriger]{opacity:0;transform:scale(.75);transform-origin:50% 50%;transition:opacity var(--fx-valid-d,.3s) ease,transform var(--fx-valid-d,.3s) cubic-bezier(.2,.8,.2,1)}
.fx-valid [data-fx-etat="juste"] [data-fx-juste],.fx-valid [data-fx-etat="corriger"] [data-fx-corriger]{opacity:1;transform:none}
.fx-valid [data-fx-aide]{opacity:0;transform:translateY(-4px);transition:opacity var(--fx-valid-d,.3s) ease,transform var(--fx-valid-d,.3s) ease}
.fx-valid.fx-valid-aide [data-fx-champ][data-fx-etat="corriger"]+[data-fx-aide]{opacity:1;transform:none}
[data-fx-reduit] .fx-valid [data-fx-juste],[data-fx-reduit] .fx-valid [data-fx-corriger],[data-fx-reduit] .fx-valid [data-fx-aide]{transform:none!important;transition:none!important}
`;

export const effet = {
  id: "validation-de-champ",
  version: 1,
  nom: "Validation de champ",
  famille: "retour",
  resume: "Le champ indique doucement si la saisie est juste ou à corriger.",
  role: "Signaler l'état d'un champ au bon moment, sans secousse ni reproche pendant la frappe.",
  usages: ["Adresse électronique", "Formulaire d'inscription", "Réglage à format imposé"],
  origine: "sHADEX",
  themes: ["sombre", "clair"],
  cibles: ["[data-fx-champ]"],
  icone: "<rect x=\"3\" y=\"6\" width=\"18\" height=\"12\" rx=\"3\"/><path d=\"m13 12 2 2 3-4\"/>",
  parametres: [
    {"cle": "duree", "nom": "Durée du fondu", "type": "plage", "min": 0.15, "max": 0.7, "pas": 0.05, "defaut": 0.3, "unite": "s"},
    {"cle": "patience", "nom": "Pause avant de signaler", "type": "plage", "min": 0.3, "max": 2, "pas": 0.1, "defaut": 0.9, "unite": "s"},
    {"cle": "couleur", "nom": "Couleur « à corriger »", "type": "couleur", "defaut": "#d99a3d"},
    {"cle": "aide", "nom": "Ligne d'aide sous le champ", "type": "interrupteur", "defaut": true},
  ],
  cout: {"repos": "Aucun calcul.", "actif": "Des transitions CSS et une temporisation après la frappe.", "gpu": "Négligeable."},
  mouvementReduit: "Les signes apparaissent sans grossir ni glisser.",
  swift: { piste: "SwiftUI : TextField avec .onChange(of:) pour juger la saisie, une Task annulable pour la pause, .overlay RoundedRectangle().stroke et Image(systemName:) en .transition(.opacity). Annoncer l'erreur avec AccessibilityNotification.Announcement.", fichier: "swiftui.swift" },
  textes: {
    en: {"nom": "Field validation", "resume": "The field gently shows whether the entry is right or needs fixing.", "role": "Report a field's state at the right moment, without shaking or scolding while typing.", "usages": ["Email address", "Sign-up form", "Setting with a required format"], "cout": {"repos": "No work.", "actif": "CSS transitions and a timer after typing.", "gpu": "Negligible."}, "mouvementReduit": "Marks appear without growing or sliding.", "parametres": {"duree": "Fade time", "patience": "Pause before reporting", "couleur": "Needs-fixing colour", "aide": "Help line under the field"}},
    es: {"nom": "Validación de campo", "resume": "El campo indica con suavidad si lo escrito es correcto o hay que corregirlo.", "role": "Señalar el estado de un campo en el momento justo, sin sacudidas ni reproches al escribir.", "usages": ["Dirección de correo", "Formulario de registro", "Ajuste con formato fijo"], "cout": {"repos": "Sin cálculo.", "actif": "Transiciones CSS y un temporizador tras escribir.", "gpu": "Insignificante."}, "mouvementReduit": "Los signos aparecen sin crecer ni deslizarse.", "parametres": {"duree": "Duración del fundido", "patience": "Pausa antes de avisar", "couleur": "Color de corrección", "aide": "Línea de ayuda bajo el campo"}},
    it: {"nom": "Convalida del campo", "resume": "Il campo mostra con garbo se il testo è corretto o da sistemare.", "role": "Segnalare lo stato di un campo al momento giusto, senza scosse né rimproveri mentre si scrive.", "usages": ["Indirizzo email", "Modulo di iscrizione", "Impostazione con formato fisso"], "cout": {"repos": "Nessun calcolo.", "actif": "Transizioni CSS e un timer dopo la digitazione.", "gpu": "Trascurabile."}, "mouvementReduit": "I segni compaiono senza ingrandirsi né scorrere.", "parametres": {"duree": "Durata della dissolvenza", "patience": "Pausa prima di segnalare", "couleur": "Colore da correggere", "aide": "Riga di aiuto sotto il campo"}},
  },
  vue: {
    html: `<div class="vv-bloc"><label class="vv-champ" data-fx-champ><input type="email" aria-label="Adresse électronique" autocomplete="off" spellcheck="false">
<svg viewBox="0 0 24 24" aria-hidden="true"><path data-fx-juste d="M6 13l4 4 8-9"/><g data-fx-corriger><circle cx="12" cy="12" r="8"/><path d="M12 8v5M12 16v.01"/></g></svg></label><div class="vv-aide" data-fx-aide aria-hidden="true"><i></i><i></i></div></div>`,
    css: `.vg-validation-de-champ .vv-bloc{width:78%;max-width:420px}
.vg-validation-de-champ .vv-champ{display:flex;align-items:center;gap:10px;height:46px;padding:0 12px 0 16px;border-radius:12px;background:var(--surface);cursor:text}
.vg-validation-de-champ input{flex:1;min-width:0;border:0;outline:0;background:none;color:var(--text-strong);font:inherit;caret-color:var(--accent-fill)}
.vg-validation-de-champ svg{flex:none;width:22px;height:22px;fill:none;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.vg-validation-de-champ [data-fx-juste]{stroke:var(--success,#3fa86b)}.vg-validation-de-champ [data-fx-corriger]{stroke:var(--fx-valid-couleur,#d99a3d)}
.vg-validation-de-champ .vv-aide{display:flex;gap:8px;padding:10px 4px 0;height:16px}
.vg-validation-de-champ .vv-aide i{width:34%;height:6px;border-radius:3px;background:var(--fx-valid-couleur,#d99a3d);opacity:.65}.vg-validation-de-champ .vv-aide i+i{width:18%}
.vg-validation-de-champ.grande .vv-champ{height:70px;padding:0 20px 0 26px;border-radius:18px;font-size:22px}
.vg-validation-de-champ.grande svg{width:34px;height:34px}.vg-validation-de-champ.grande .vv-aide{padding-top:16px}.vg-validation-de-champ.grande .vv-aide i{height:9px;border-radius:5px}`,
    repos: (racine) => {
      if (racine.classList.contains("grande")) return;
      racine.querySelector("input").value = "alex@exemple.fr";
      racine.querySelector("[data-fx-champ]").setAttribute("data-fx-etat", "juste");
    },
    force: { duree: 0.4 },
  },

  monter(racine, reglages) {
    const liberer = injecter("fx-valid-css", CSS);
    racine.classList.add("fx-valid");
    let r = { ...reglages };
    let attente = 0, demo = [];
    const champ = racine.querySelector("[data-fx-champ]");
    const saisie = champ.querySelector("input");
    const ecoute = new AbortController();
    const opt = { signal: ecoute.signal };
    const juste = () => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(saisie.value.trim());
    const etat = (e) => {
      if (e) champ.setAttribute("data-fx-etat", e);
      else champ.removeAttribute("data-fx-etat");
      saisie.setAttribute("aria-invalid", String(e === "corriger"));
    };
    const juger = () => {
      clearTimeout(attente);
      etat(!saisie.value ? "" : juste() ? "juste" : "corriger");
    };
    const stopDemo = () => { demo.forEach(clearTimeout); demo = []; };
    saisie.addEventListener("input", () => {
      stopDemo();
      clearTimeout(attente);
      if (juste()) return etat("juste");
      etat("");
      if (saisie.value) attente = setTimeout(juger, r.patience * 1000);
    }, opt);
    saisie.addEventListener("focus", stopDemo, opt);
    saisie.addEventListener("blur", juger, opt);
    saisie.addEventListener("keydown", (e) => { if (e.key === "Enter") juger(); }, opt);
    const appliquer = () => {
      racine.style.setProperty("--fx-valid-d", `${r.duree}s`);
      racine.style.setProperty("--fx-valid-couleur", r.couleur);
      racine.classList.toggle("fx-valid-aide", !!r.aide);
    };
    appliquer();
    return {
      regler(n) { r = { ...r, ...n }; appliquer(); },
      rejouer() {
        stopDemo();
        clearTimeout(attente);
        if (document.activeElement === saisie) return;
        const pas = (t, v, e) => demo.push(setTimeout(() => { saisie.value = v; etat(e); }, t));
        pas(0, "", "");
        pas(250, "alex@", "");
        pas(800, "alex@", "corriger");
        pas(1800, "alex@exemple", "corriger");
        pas(2400, "alex@exemple.fr", "juste");
      },
      detruire() {
        ecoute.abort();
        clearTimeout(attente);
        stopDemo();
        etat("");
        saisie.removeAttribute("aria-invalid");
        saisie.value = "";
        racine.classList.remove("fx-valid", "fx-valid-aide");
        for (const k of ["d", "couleur"]) racine.style.removeProperty(`--fx-valid-${k}`);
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
