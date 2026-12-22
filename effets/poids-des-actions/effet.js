/**
 * poids-des-actions : glisser pour confirmer, avec une résistance et une inertie qui grandissent
 * avec l'ampleur de l'action, lue dans data-fx-poids (nombre d'éléments touchés).
 * Le bouton suit le geste avec une vitesse plafonnée : une petite action part d'un geste léger,
 * une grosse demande de tenir. Relâcher avant le bout annule.
 * Clavier : maintenir Flèche droite, Fin, Espace ou Entrée. Aides techniques : activer deux fois.
 */

const LEGER = 0.15; // en dessous, un geste lancé jusqu'au bout se termine seul
const BOUT = 0.995;

const CSS = `
.fx-poids [data-fx-glissiere]{position:relative;height:calc(var(--fx-poids-h,44px) * (1 + var(--fx-poids-w,0) * .22));border-radius:999px;background:var(--control);box-shadow:inset 0 0 0 1px var(--border);user-select:none;-webkit-user-select:none;container-type:size}
.fx-poids [data-fx-rempli],.fx-poids [data-fx-lien],.fx-poids [data-fx-doigt]{position:absolute;pointer-events:none}
.fx-poids [data-fx-rempli]{inset:0;border-radius:inherit;background:var(--fx-poids-couleur);opacity:.24;clip-path:inset(0 calc((100cqw - 100cqh) * (1 - var(--fx-poids-x,0))) 0 0 round 999px)}
.fx-poids [data-fx-poignee]{position:absolute;top:4px;left:4px;width:calc(100cqh - 8px);height:calc(100cqh - 8px);padding:0;border:0;border-radius:50%;background:var(--surface-raised);color:var(--text-strong);display:grid;place-items:center;cursor:grab;touch-action:none;z-index:1;
 transform:translateX(calc((100cqw - 100cqh) * var(--fx-poids-x,0)));box-shadow:0 0 0 calc(1px + var(--fx-poids-w,0) * 2px) var(--fx-poids-couleur),0 calc(1px + var(--fx-poids-w,0) * 5px) calc(4px + var(--fx-poids-w,0) * 12px) rgb(0 0 0 / .28)}
.fx-poids [data-fx-poignee] svg{width:46%;height:46%}
.fx-poids.fx-poids-tenu [data-fx-poignee]{cursor:grabbing}
.fx-poids [data-fx-poignee]:focus-visible{outline:2px solid var(--accent-fill);outline-offset:4px}
.fx-poids [data-fx-lien]{top:50%;height:2px;margin-top:-1px;left:calc(50cqh + (100cqw - 100cqh) * var(--fx-poids-x,0));width:calc((100cqw - 100cqh) * var(--fx-poids-ecart,0));background:var(--fx-poids-couleur);opacity:calc(var(--fx-poids-ecart,0) * 3)}
.fx-poids [data-fx-doigt]{top:50%;width:14px;height:14px;margin:-7px 0 0 -7px;border-radius:50%;border:2px solid var(--fx-poids-couleur);left:calc(50cqh + (100cqw - 100cqh) * (var(--fx-poids-x,0) + var(--fx-poids-ecart,0)));opacity:calc(var(--fx-poids-ecart,0) * 8)}
.fx-poids [data-fx-ok]{display:none}
.fx-poids.fx-poids-fait [data-fx-signe]{display:none}
.fx-poids.fx-poids-fait [data-fx-ok]{display:block}
.fx-poids.fx-poids-fait [data-fx-poignee]{background:var(--success);color:var(--bg);box-shadow:none}
.fx-poids.fx-poids-arme [data-fx-poignee]{outline:2px dashed var(--fx-poids-couleur);outline-offset:3px}
.fx-poids [data-fx-annonce]{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
`;

export const effet = {
  id: "poids-des-actions",
  version: 1,
  nom: "Le poids des actions",
  famille: "retour",
  labo: true,
  resume: "Plus l'action touche d'éléments, plus la glissière est lourde à tirer.",
  role: "Faire sentir l'ampleur d'une action avant qu'elle parte : un fichier se valide d'un geste léger, cinq cents demandent un geste long et soutenu. Relâcher avant le bout annule.",
  usages: ["Supprimer une sélection", "Envoyer à toute une liste", "Écraser ou déplacer un lot de fichiers"],
  origine: "sHADEX",
  themes: ["sombre", "clair"],
  cibles: ["[data-fx-glissiere]", "[data-fx-poignee]", "[data-fx-poids]"],
  icone: "<rect x=\"2\" y=\"8\" width=\"20\" height=\"8\" rx=\"4\" opacity=\".4\"/><circle cx=\"8\" cy=\"12\" r=\"4\"/><path d=\"M14 12h5M17 10l2 2-2 2\"/>",
  parametres: [
    { cle: "duree", nom: "Geste le plus long", type: "plage", min: 0.6, max: 3, pas: 0.1, defaut: 1.6, unite: "s" },
    { cle: "plafond", nom: "Poids maximal atteint à", type: "plage", min: 20, max: 2000, pas: 10, defaut: 500, unite: "éléments" },
    { cle: "inertie", nom: "Inertie", type: "plage", min: 0, max: 1, pas: 0.05, defaut: 0.6 },
    { cle: "couleur", nom: "Couleur", type: "couleur", defaut: "#e0625a" },
  ],
  cout: { repos: "Aucun calcul.", actif: "Une boucle d'animation tant que le bouton bouge, puis arrêt.", gpu: "Négligeable." },
  mouvementReduit: "La durée à tenir reste, car elle protège l'action ; l'inertie et le retour glissé disparaissent.",
  swift: { piste: "SwiftUI : DragGesture donne la cible ; un TimelineView(.animation, paused:) fait avancer la poignée vers elle avec une vitesse plafonnée à 1 / durée, durée tirée de log(n). Ajouter .accessibilityAdjustableAction et un retour haptique .alignment à l'arrivée.", fichier: "swiftui.swift" },
  textes: {
    en: { nom: "The weight of actions", resume: "The more items an action touches, the heavier the slider is to pull.", role: "Make the scale of an action felt before it runs: one file confirms with a light flick, five hundred need a long, steady pull. Letting go early cancels.", usages: ["Delete a selection", "Send to a whole list", "Overwrite or move a batch of files"], cout: { repos: "No work.", actif: "An animation loop while the knob moves, then it stops.", gpu: "Negligible." }, mouvementReduit: "The time to hold stays, since it protects the action; inertia and the sliding return are gone.", parametres: { duree: "Longest pull", plafond: "Full weight reached at", inertie: "Inertia", couleur: "Colour" } },
    es: { nom: "El peso de las acciones", resume: "Cuantos más elementos toca la acción, más cuesta arrastrar el control.", role: "Hacer sentir la magnitud de una acción antes de ejecutarla: un archivo se confirma con un gesto ligero, quinientos piden un gesto largo y sostenido. Soltar antes cancela.", usages: ["Eliminar una selección", "Enviar a toda una lista", "Sobrescribir o mover un lote de archivos"], cout: { repos: "Sin cálculo.", actif: "Un bucle de animación mientras se mueve el control, luego se detiene.", gpu: "Insignificante." }, mouvementReduit: "El tiempo de pulsación se mantiene porque protege la acción; desaparecen la inercia y el regreso deslizado.", parametres: { duree: "Gesto más largo", plafond: "Peso máximo a partir de", inertie: "Inercia", couleur: "Color" } },
    it: { nom: "Il peso delle azioni", resume: "Più elementi tocca l'azione, più il cursore è pesante da trascinare.", role: "Far sentire la portata di un'azione prima che parta: un file si conferma con un gesto leggero, cinquecento richiedono un gesto lungo e costante. Rilasciare prima annulla.", usages: ["Eliminare una selezione", "Inviare a un intero elenco", "Sovrascrivere o spostare un gruppo di file"], cout: { repos: "Nessun calcolo.", actif: "Un ciclo di animazione finché il cursore si muove, poi si ferma.", gpu: "Trascurabile." }, mouvementReduit: "Il tempo da tenere resta, perché protegge l'azione; spariscono l'inerzia e il ritorno animato.", parametres: { duree: "Gesto più lungo", plafond: "Peso massimo a partire da", inertie: "Inerzia", couleur: "Colore" } },
  },
  vue: {
    html: `<div class="pa-carte" data-fx-poids="500"><div class="pa-tete"><b data-fx-nombre>500</b><span><i></i><i></i></span></div>
<div data-fx-glissiere><span data-fx-rempli></span><span data-fx-lien></span><span data-fx-doigt></span>
<button type="button" data-fx-poignee><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path data-fx-signe d="M9 6l6 6-6 6"/><path data-fx-ok d="M5 13l4 4 10-10"/></svg></button></div></div>`,
    css: `.vg-poids-des-actions .pa-carte{width:200px;display:grid;gap:18px;padding:18px;border-radius:18px;background:var(--surface);box-shadow:0 0 0 1px var(--border);--fx-poids-h:40px}
.vg-poids-des-actions .pa-tete{display:flex;align-items:center;gap:14px}
.vg-poids-des-actions .pa-tete b{min-width:3ch;font-size:30px;line-height:1;font-variant-numeric:tabular-nums;color:var(--text-strong)}
.vg-poids-des-actions .pa-tete span{flex:1;display:grid;gap:7px}
.vg-poids-des-actions .pa-tete i{height:7px;border-radius:4px;background:var(--text-muted);opacity:.5}
.vg-poids-des-actions .pa-tete i+i{width:60%;opacity:.28}
.vg-poids-des-actions.grande .pa-carte{width:380px;gap:34px;padding:32px;border-radius:28px;--fx-poids-h:62px}
.vg-poids-des-actions.grande .pa-tete b{font-size:56px}.vg-poids-des-actions.grande .pa-tete i{height:11px;border-radius:6px}`,
    repos: (racine) => racine.dispatchEvent(new CustomEvent("fx-poids-repos")),
    jouer: (racine) => racine.dispatchEvent(new CustomEvent("fx-poids-scenario")),
    force: { duree: 1.4 },
  },

  monter(racine, reglages, ctx) {
    const liberer = injecter("fx-poids-css", CSS);
    racine.classList.add("fx-poids");
    let r = { ...reglages };
    const glissiere = racine.querySelector("[data-fx-glissiere]");
    const poignee = racine.querySelector("[data-fx-poignee]");
    const porteur = racine.querySelector("[data-fx-poids]") ?? glissiere;
    const nombre = racine.querySelector("[data-fx-nombre]");
    const annonce = document.createElement("span");
    annonce.setAttribute("data-fx-annonce", "");
    annonce.setAttribute("aria-live", "polite");
    glissiere.appendChild(annonce);

    let x = 0, v = 0, cible = 0, w = 0, n = 1;
    let prise = null; // { type: "pointeur"|"touche"|"scenario", ... }
    let image = 0, avant = 0, fait = false, lance = false, arme = 0, retour = 0, scene = [], origine = null;
    const reduit = () => ctx.mouvementReduit();

    const peindre = () => {
      racine.style.setProperty("--fx-poids-x", x.toFixed(4));
      racine.style.setProperty("--fx-poids-ecart", Math.max(0, cible - x).toFixed(4));
      poignee.setAttribute("aria-valuenow", String(Math.round(x * 100)));
    };
    const lirePoids = () => {
      n = Math.max(1, Number(porteur.getAttribute("data-fx-poids")) || 1);
      w = Math.min(1, Math.log(n) / Math.log(Math.max(2, r.plafond)));
      racine.style.setProperty("--fx-poids-w", w.toFixed(3));
      if (nombre) nombre.textContent = String(n);
      poignee.setAttribute("aria-label", `Glisser pour confirmer, ${n} élément${n > 1 ? "s" : ""}. ${w < LEGER ? "Appuyer sur Flèche droite." : "Maintenir Flèche droite jusqu'au bout."}`);
    };
    const dureePleine = () => 0.12 + w * w * (r.duree - 0.12);

    const arreter = () => { cancelAnimationFrame(image); image = 0; };
    const animer = () => { if (!image) { avant = performance.now(); image = requestAnimationFrame(pas); } };
    function pas(t) {
      const debut = performance.now();
      const dt = Math.min(0.05, Math.max(0, (t - avant) / 1000));
      avant = t;
      const monte = cible > x;
      // en descente, le bouton retombe plus vite qu'il n'est monté
      const vmax = 1 / (monte ? dureePleine() : 0.18 + w * 0.3);
      const tau = reduit() ? 0 : 0.012 + r.inertie * w * 0.22;
      const voulue = Math.max(-vmax, Math.min(vmax, ((cible >= 1 ? 1.15 : cible) - x) / Math.max(dt, 0.03 + tau)));
      v = tau ? v + (voulue - v) * (1 - Math.exp(-dt / tau)) : voulue;
      x += v * dt;
      if (x <= 0) { x = 0; if (v < 0) v = 0; }
      if (x >= 1) { x = 1; v = 0; }
      if (Math.abs(cible - x) < 0.002 && Math.abs(v) < 0.02) { x = cible; v = 0; }
      peindre();
      ctx.compter(performance.now() - debut);
      if (x >= BOUT && cible >= BOUT && !fait && (prise || lance)) { image = 0; return confirmer(); }
      image = x !== cible || v !== 0 ? requestAnimationFrame(pas) : 0;
    }

    const confirmer = () => {
      const jouee = prise?.type === "scenario";
      arreter();
      fait = true; prise = null; lance = false; x = cible = 1; v = 0;
      clearTimeout(arme);
      racine.classList.remove("fx-poids-tenu", "fx-poids-arme");
      racine.classList.add("fx-poids-fait");
      peindre();
      if (jouee) return;
      annonce.textContent = `Action confirmée, ${n} élément${n > 1 ? "s" : ""}.`;
      glissiere.dispatchEvent(new CustomEvent("fx-confirme", { bubbles: true, detail: { poids: n } }));
      retour = setTimeout(remettre, 1600);
    };
    const remettre = () => {
      clearTimeout(retour); clearTimeout(arme);
      arreter();
      fait = lance = false; prise = null; x = v = cible = 0;
      racine.classList.remove("fx-poids-fait", "fx-poids-tenu", "fx-poids-arme");
      annonce.textContent = "";
      peindre();
    };
    const couperScene = () => {
      scene.forEach(clearTimeout);
      scene = [];
      if (origine !== null) { porteur.setAttribute("data-fx-poids", origine); origine = null; lirePoids(); }
    };

    const saisir = (p) => {
      couperScene();
      if (fait || prise?.type === "scenario" || x > 0 && !image) remettre();
      clearTimeout(arme);
      racine.classList.remove("fx-poids-arme");
      lance = false;
      prise = p;
      racine.classList.add("fx-poids-tenu");
    };
    const lacher = (annule) => {
      if (!prise) return;
      prise = null;
      racine.classList.remove("fx-poids-tenu");
      // action légère : un geste vif jusqu'au bout suffit, même si le bouton n'est pas encore arrivé
      if (!annule && w < LEGER && cible >= 0.9) { lance = true; cible = 1; }
      else {
        cible = 0;
        if (reduit()) { x = v = 0; peindre(); }
      }
      animer();
    };

    const ecoute = new AbortController();
    const o = { signal: ecoute.signal };
    poignee.setAttribute("role", "slider");
    poignee.setAttribute("aria-valuemin", "0");
    poignee.setAttribute("aria-valuemax", "100");
    poignee.addEventListener("pointerdown", (e) => {
      if (e.button !== 0 || prise?.type === "touche") return;
      e.preventDefault();
      poignee.focus({ preventScroll: true });
      saisir({ type: "pointeur", id: e.pointerId, depart: e.clientX });
      // l'échelle (aperçu zoomé) est prise en compte par le rectangle mesuré
      const g = glissiere.getBoundingClientRect();
      prise.course = Math.max(1, g.width - g.height);
      prise.base = x;
      cible = x;
      try { poignee.setPointerCapture(e.pointerId); } catch {}
      animer();
    }, o);
    poignee.addEventListener("pointermove", (e) => {
      if (prise?.type !== "pointeur" || e.pointerId !== prise.id) return;
      cible = Math.max(0, Math.min(1, prise.base + (e.clientX - prise.depart) / prise.course));
      if (cible > 0.97) cible = 1;
      animer();
    }, o);
    poignee.addEventListener("pointerup", (e) => { if (prise?.id === e.pointerId) lacher(false); }, o);
    for (const t of ["pointercancel", "lostpointercapture"]) poignee.addEventListener(t, (e) => { if (prise?.id === e.pointerId) lacher(true); }, o);
    const TOUCHES = ["ArrowRight", "End", " ", "Enter"];
    poignee.addEventListener("keydown", (e) => {
      if (e.key === "Escape") { if (prise) { e.preventDefault(); e.stopPropagation(); lacher(true); } return; }
      if (!TOUCHES.includes(e.key)) return;
      e.preventDefault();
      if (e.repeat || prise?.type === "pointeur") return;
      saisir({ type: "touche", touche: e.key });
      cible = 1;
      animer();
    }, o);
    poignee.addEventListener("keyup", (e) => {
      if (!TOUCHES.includes(e.key)) return;
      e.preventDefault();
      if (prise?.type === "touche" && prise.touche === e.key) lacher(false);
    }, o);
    poignee.addEventListener("blur", () => { if (prise && prise.type !== "scenario") lacher(true); }, o);
    // activation sans geste (lecteur d'écran, contrôle vocal) : deux temps, sauf action légère
    poignee.addEventListener("click", (e) => {
      if (e.detail !== 0 || fait || prise) return;
      couperScene();
      if (w < LEGER || racine.classList.contains("fx-poids-arme")) return confirmer();
      racine.classList.add("fx-poids-arme");
      annonce.textContent = `${n} éléments concernés. Activer une seconde fois pour confirmer.`;
      arme = setTimeout(() => { racine.classList.remove("fx-poids-arme"); annonce.textContent = ""; }, 6000);
    }, o);

    racine.addEventListener("fx-poids-repos", () => {
      couperScene(); remettre();
      x = 0.36; cible = 0.82;
      peindre();
    }, o);

    // scénario : la même glissière, avec 1 élément puis 500
    const scenario = () => {
      couperScene(); remettre();
      origine = porteur.getAttribute("data-fx-poids") ?? "1";
      const apres = (ms, f) => scene.push(setTimeout(f, ms));
      const tirer = (poids) => {
        remettre();
        porteur.setAttribute("data-fx-poids", String(poids));
        lirePoids();
        apres(350, () => {
          prise = { type: "scenario" };
          racine.classList.add("fx-poids-tenu");
          cible = 1;
          animer();
        });
      };
      tirer(1);
      apres(1500, () => tirer(Number(origine) > 1 ? Number(origine) : 500));
      apres(1500 + 900 + r.duree * 1400, () => { couperScene(); remettre(); x = 0.36; cible = 0.82; peindre(); });
    };
    racine.addEventListener("fx-poids-scenario", scenario, o);

    const veille = new MutationObserver(() => {
      const ancien = n;
      lirePoids();
      // le poids change sous la main : le geste repart de zéro
      if (n !== ancien && origine === null) remettre();
    });
    veille.observe(porteur, { attributes: true, attributeFilter: ["data-fx-poids"] });
    const appliquer = () => {
      racine.style.setProperty("--fx-poids-couleur", r.couleur);
      lirePoids();
    };
    appliquer();
    peindre();

    return {
      regler(p) { r = { ...r, ...p }; appliquer(); },
      rejouer: scenario,
      detruire() {
        ecoute.abort();
        veille.disconnect();
        couperScene();
        remettre();
        annonce.remove();
        racine.classList.remove("fx-poids");
        for (const k of ["x", "ecart", "w", "couleur"]) racine.style.removeProperty(`--fx-poids-${k}`);
        for (const a of ["role", "aria-valuemin", "aria-valuemax", "aria-valuenow", "aria-label"]) poignee.removeAttribute(a);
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
