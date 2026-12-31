/**
 * onde-de-consequence : changer un réglage envoie un front depuis l'interrupteur. Il passe sous les
 * éléments qui ne sont pas concernés ; ceux qui le sont (data-fx-concerne) changent d'état exactement
 * sur son passage, de part et d'autre de la ligne, puis gardent une marque un instant.
 * Plusieurs fronts peuvent se suivre : l'état d'un point est celui du dernier front qui l'a franchi.
 */

const CSS = `
.fx-onde{--fx-onde-ton:var(--fx-onde-couleur);--fx-onde-lueur:color-mix(in srgb,var(--fx-onde-couleur) 62%,#d8431f)}
[data-theme="light"] .fx-onde{--fx-onde-ton:color-mix(in srgb,var(--fx-onde-couleur) 66%,#b85400)}
.fx-onde [data-fx-scene]{position:relative;overflow:hidden;isolation:isolate}
.fx-onde [data-fx-element]{position:relative;z-index:1}
.fx-onde [data-fx-front]{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.fx-onde [data-fx-front="dessus"]{z-index:3}
.fx-onde [data-fx-apres]{position:absolute;inset:0;border-radius:inherit}
.fx-onde [data-fx-marque]{position:absolute;inset:0;border-radius:inherit;pointer-events:none;opacity:0;box-shadow:0 0 0 1.5px var(--fx-onde-ton),0 0 18px color-mix(in srgb,var(--fx-onde-ton) 34%,transparent)}
.fx-onde [data-fx-source]{position:relative;z-index:2;cursor:pointer;outline:none}
.fx-onde [data-fx-source]:focus-visible{outline:2px solid var(--text-strong);outline-offset:4px}
`;

const borner = (a, b = 0, c = 1) => Math.max(b, Math.min(c, a));
const doux = (u) => u * u * (3 - 2 * u);

export const effet = {
  id: "onde-de-consequence",
  version: 1,
  nom: "Onde de conséquence",
  famille: "retour",
  labo: true,
  resume: "Changer un réglage envoie une onde : seuls les éléments qu'il modifie réagissent, à son passage.",
  role: "Montrer ce qu'un réglage change, et relier la cause aux effets quand ils sont loin l'un de l'autre à l'écran.",
  usages: ["Page de réglages", "Tableau de bord avec filtres", "Inspecteur d'un éditeur"],
  origine: "sHADEX",
  themes: ["sombre", "clair"],
  cibles: ["[data-fx-scene]", "[data-fx-source]", "[data-fx-concerne]", "[data-fx-apres]"],
  icone: "<circle cx=\"5\" cy=\"5\" r=\"2.2\"/><path d=\"M13 4.5A9 9 0 0 1 4.5 13\"/><rect x=\"14\" y=\"14\" width=\"7\" height=\"7\" rx=\"1.5\"/><path d=\"M20 7.5a14 14 0 0 1-1.2 3M10.5 18.8a14 14 0 0 1-3 1.2\"/>",
  parametres: [
    { cle: "duree", nom: "Durée du trajet", type: "plage", min: 0.4, max: 2, pas: 0.05, defaut: 1, unite: "s" },
    { cle: "marque", nom: "Durée de la marque", type: "plage", min: 0, max: 3, pas: 0.1, defaut: 1, unite: "s" },
    { cle: "elan", nom: "Élan au passage", type: "plage", min: 0, max: 1, pas: 0.05, defaut: 0.5 },
    { cle: "couleur", nom: "Couleur", type: "couleur", defaut: "#fbbf24" },
  ],
  cout: { repos: "Aucun calcul.", actif: "Un cercle qui grandit et un masque par élément concerné, pendant une à deux secondes.", gpu: "Faible, quelques masques radiaux." },
  mouvementReduit: "Pas d'onde : les éléments concernés changent d'un coup et gardent leur marque un instant.",
  swift: { piste: "SwiftUI (macOS 14) : une progression animée publiée dans l'environnement, chaque élément concerné superpose l'état suivant avec .mask(Circle().frame(width: 2r).position(source)). Le front est un Circle().stroke sous les cartes ; keyframeAnimator règle la marque.", fichier: "swiftui.swift" },
  textes: {
    en: { nom: "Ripple of consequence", resume: "Changing a setting sends out a wave: only the elements it affects react, as it passes.", role: "Show what a setting changes, and tie cause to effect when they sit far apart on screen.", usages: ["Settings page", "Dashboard with filters", "Inspector in an editor"], cout: { repos: "No work.", actif: "One growing circle and one mask per affected element, for a second or two.", gpu: "Low, a few radial masks." }, mouvementReduit: "No wave: affected elements change at once and keep their mark for a moment.", parametres: { duree: "Travel time", marque: "Mark duration", elan: "Kick as it passes", couleur: "Colour" } },
    es: { nom: "Onda de consecuencia", resume: "Cambiar un ajuste lanza una onda: solo reaccionan, a su paso, los elementos que modifica.", role: "Mostrar qué cambia un ajuste y unir la causa con sus efectos cuando están lejos en la pantalla.", usages: ["Página de ajustes", "Panel con filtros", "Inspector de un editor"], cout: { repos: "Sin cálculo.", actif: "Un círculo que crece y una máscara por elemento afectado, durante uno o dos segundos.", gpu: "Bajo, unas pocas máscaras radiales." }, mouvementReduit: "Sin onda: los elementos afectados cambian de golpe y conservan su marca un instante.", parametres: { duree: "Duración del trayecto", marque: "Duración de la marca", elan: "Impulso al pasar", couleur: "Color" } },
    it: { nom: "Onda di conseguenza", resume: "Cambiare un'impostazione lancia un'onda: reagiscono, al suo passaggio, solo gli elementi che modifica.", role: "Mostrare che cosa cambia un'impostazione e collegare la causa agli effetti quando sono lontani sullo schermo.", usages: ["Pagina delle impostazioni", "Cruscotto con filtri", "Ispettore di un editor"], cout: { repos: "Nessun calcolo.", actif: "Un cerchio che cresce e una maschera per ogni elemento interessato, per uno o due secondi.", gpu: "Basso, qualche maschera radiale." }, mouvementReduit: "Nessuna onda: gli elementi interessati cambiano di colpo e tengono il segno per un istante.", parametres: { duree: "Durata del percorso", marque: "Durata del segno", elan: "Spinta al passaggio", couleur: "Colore" } },
  },
  vue: {
    html: `<div class="oc-scene" data-fx-scene><button type="button" class="oc-inter" data-fx-source role="switch" aria-checked="false" aria-label="1"><i></i></button>${[
      ["", `<u style="width:78%"></u><u style="width:54%"></u>`],
      ["oc-jauge", `<s style="width:28%"></s>`, `<s style="width:80%"></s>`],
      ["oc-ligne", `<em></em><u></u>`],
      ["oc-barres", `<b style="height:30%"></b><b style="height:46%"></b><b style="height:24%"></b><b style="height:38%"></b>`, `<b style="height:58%"></b><b style="height:100%"></b><b style="height:72%"></b><b style="height:88%"></b>`],
      ["oc-points", `<em></em><em></em><em></em><em></em><em></em><em></em>`],
      ["oc-ligne", `<u></u><em></em>`],
      ["oc-pastille", `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 12h10"/></svg>`, `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 12.5l4 4 8-9"/></svg>`],
      ["", `<u style="width:52%"></u><u style="width:80%"></u>`],
    ].map(([k, a, b]) => `<div class="oc-el ${k}" data-fx-element${b ? " data-fx-concerne" : ""}><span class="oc-c">${a}</span>${b ? `<span class="oc-apres" data-fx-apres><span class="oc-c">${b}</span></span>` : ""}</div>`).join("")}</div>`,
    css: `.vg-onde-de-consequence .oc-scene{display:grid;grid-template-columns:repeat(3,60px);grid-auto-rows:35px;gap:8px;padding:11px;border-radius:16px;background:var(--surface);box-shadow:0 0 0 1px var(--border)}
.vg-onde-de-consequence .oc-inter{align-self:center;justify-self:center;width:44px;height:26px;padding:0;border:0;border-radius:13px;background:var(--control-strong);transition:background-color .2s ease}
.vg-onde-de-consequence .oc-inter i{position:absolute;top:3px;left:3px;width:20px;height:20px;border-radius:50%;background:var(--text-strong);box-shadow:0 1px 3px rgb(0 0 0/.35);transition:transform .22s cubic-bezier(.3,1.3,.5,1)}
[data-theme="light"] .vg-onde-de-consequence .oc-inter i{background:#fffdf7}
.vg-onde-de-consequence .oc-inter[aria-checked="true"]{background:var(--fx-onde-ton,var(--action))}
.vg-onde-de-consequence .oc-inter[aria-checked="true"] i{transform:translateX(18px)}
.vg-onde-de-consequence .oc-el{border-radius:9px;background:var(--control);color:var(--text-muted)}
.vg-onde-de-consequence .oc-apres{background:color-mix(in srgb,var(--fx-onde-lueur) 22%,var(--control));color:var(--fx-onde-ton)}
.vg-onde-de-consequence .oc-c{position:absolute;inset:0;display:flex;flex-direction:column;justify-content:center;gap:5px;padding:0 11px}
.vg-onde-de-consequence u{height:4px;border-radius:2px;background:currentColor;opacity:.42}
.vg-onde-de-consequence em{flex:none;width:12px;height:12px;border-radius:50%;background:currentColor;opacity:.42}
.vg-onde-de-consequence .oc-ligne .oc-c{flex-direction:row;align-items:center;justify-content:flex-start;gap:7px}.vg-onde-de-consequence .oc-ligne u{flex:1}
.vg-onde-de-consequence .oc-points .oc-c{display:grid;grid-template-columns:repeat(3,7px);gap:5px 8px;place-content:center}.vg-onde-de-consequence .oc-points em{width:7px;height:7px;border-radius:2px}
.vg-onde-de-consequence .oc-jauge .oc-c::before{content:"";position:absolute;left:11px;right:11px;height:6px;border-radius:3px;background:currentColor;opacity:.2}
.vg-onde-de-consequence .oc-jauge .oc-c{align-items:flex-start}.vg-onde-de-consequence s{height:6px;border-radius:3px;background:currentColor;opacity:.75}
.vg-onde-de-consequence .oc-barres .oc-c{flex-direction:row;align-items:flex-end;justify-content:center;gap:4px;padding:9px 0}.vg-onde-de-consequence .oc-barres b{width:6px;border-radius:2px;background:currentColor;opacity:.75}
.vg-onde-de-consequence .oc-pastille .oc-c{align-items:center}.vg-onde-de-consequence .oc-pastille svg{width:22px;height:22px}
.vg-onde-de-consequence .oc-apres :is(s,b){opacity:1}
.vg-onde-de-consequence.grande .oc-scene{grid-template-columns:repeat(3,126px);grid-auto-rows:78px;gap:17px;padding:24px;border-radius:28px}
.vg-onde-de-consequence.grande .oc-inter{width:88px;height:52px;border-radius:26px}
.vg-onde-de-consequence.grande .oc-inter i{top:6px;left:6px;width:40px;height:40px}
.vg-onde-de-consequence.grande .oc-inter[aria-checked="true"] i{transform:translateX(36px)}
.vg-onde-de-consequence.grande .oc-el{border-radius:17px}.vg-onde-de-consequence.grande .oc-c{gap:11px;padding:0 23px}
.vg-onde-de-consequence.grande u{height:8px;border-radius:4px}.vg-onde-de-consequence.grande em{width:25px;height:25px}
.vg-onde-de-consequence.grande .oc-ligne .oc-c{gap:14px}
.vg-onde-de-consequence.grande .oc-points .oc-c{grid-template-columns:repeat(3,14px);gap:10px 17px}.vg-onde-de-consequence.grande .oc-points em{width:14px;height:14px;border-radius:4px}
.vg-onde-de-consequence.grande .oc-jauge .oc-c::before{left:23px;right:23px;height:12px;border-radius:6px}.vg-onde-de-consequence.grande s{height:12px;border-radius:6px}
.vg-onde-de-consequence.grande .oc-barres .oc-c{gap:9px;padding:19px 0}.vg-onde-de-consequence.grande .oc-barres b{width:12px;border-radius:4px}
.vg-onde-de-consequence.grande .oc-pastille svg{width:42px;height:42px}`,
    repos: (racine) => racine.dispatchEvent(new CustomEvent("fx-onde-repos")),
    jouer: (racine) => racine.dispatchEvent(new CustomEvent("fx-onde-scenario")),
  },

  monter(racine, reglages, ctx) {
    const liberer = injecter("fx-onde-css", CSS);
    racine.classList.add("fx-onde");
    let r = { ...reglages };
    const scene = racine.querySelector("[data-fx-scene]");
    const source = scene.querySelector("[data-fx-source]");
    const id = `fx-onde-${Math.random().toString(36).slice(2, 8)}`;
    const NS = "http://www.w3.org/2000/svg";
    const calque = (nom, html = "") => {
      const s = document.createElementNS(NS, "svg");
      s.setAttribute("data-fx-front", nom);
      s.setAttribute("aria-hidden", "true");
      s.innerHTML = html;
      return s;
    };
    // la même onde est dessinée deux fois : sous les cartes, et au-dessus, découpée aux seuls éléments concernés
    const dessous = calque("dessous", `<defs><radialGradient id="${id}-g"><stop offset=".68" style="stop-color:var(--fx-onde-lueur)" stop-opacity="0"/><stop offset="1" style="stop-color:var(--fx-onde-lueur)" stop-opacity=".24"/></radialGradient></defs><g></g>`);
    const dessus = calque("dessus", `<defs><clipPath id="${id}-c"></clipPath></defs><g clip-path="url(#${id}-c)"></g>`);
    scene.prepend(dessous);
    scene.append(dessus);
    const plans = [dessous.querySelector("g"), dessus.querySelector("g")], decoupe = dessus.querySelector("clipPath");
    const touches = Array.from(scene.querySelectorAll("[data-fx-concerne]")).map((el) => {
      const marque = document.createElement("span");
      marque.setAttribute("data-fx-marque", "");
      marque.setAttribute("aria-hidden", "true");
      el.append(marque);
      return { el, marque, apres: el.querySelector("[data-fx-apres]"), quand: -1 };
    });

    let centre = { x: 0, y: 0 }, portee = 1;
    let base = false; // état au-delà de tous les fronts
    let ondes = []; // du plus récent au plus ancien : { t, vers, cercles }
    let actif = false, image = 0, avant = 0, scene0 = [], fige = false;

    const mesurer = () => {
      const L = scene.offsetWidth, H = scene.offsetHeight;
      if (!L) return false;
      centre = { x: source.offsetLeft + source.offsetWidth / 2, y: source.offsetTop + source.offsetHeight / 2 };
      portee = Math.max(...[[0, 0], [L, 0], [0, H], [L, H]].map(([x, y]) => Math.hypot(x - centre.x, y - centre.y))) + 6;
      decoupe.innerHTML = "";
      for (const t of touches) {
        const e = t.el, x = e.offsetLeft, y = e.offsetTop, l = e.offsetWidth, h = e.offsetHeight;
        t.x = centre.x - x; t.y = centre.y - y; t.l = l;
        // distances du point le plus proche et du plus lointain de l'élément
        t.min = Math.hypot(Math.max(x - centre.x, 0, centre.x - x - l), Math.max(y - centre.y, 0, centre.y - y - h));
        t.max = Math.hypot(Math.max(Math.abs(x - centre.x), Math.abs(x + l - centre.x)), Math.max(Math.abs(y - centre.y), Math.abs(y + h - centre.y)));
        const c = document.createElementNS(NS, "rect");
        for (const [k, v] of [["x", x], ["y", y], ["width", l], ["height", h], ["rx", parseFloat(getComputedStyle(e).borderTopLeftRadius) || 0]]) c.setAttribute(k, v);
        decoupe.append(c);
      }
      return true;
    };
    const rayon = (o) => { const u = borner(o.t / r.duree); return portee * (1 - (1 - u) ** 1.55); };

    const peindre = () => {
      const rs = ondes.map(rayon);
      ondes.forEach((o, i) => {
        const u = rs[i] / portee, trait = Math.max(1.4, portee * 0.0045);
        for (const [c, plein] of o.cercles) {
          c.setAttribute("cx", centre.x); c.setAttribute("cy", centre.y);
          c.setAttribute("r", Math.max(0.01, plein ? rs[i] : rs[i] - trait / 2).toFixed(2));
          if (!plein) c.setAttribute("stroke-width", trait);
          c.style.opacity = ((plein ? 0.9 : 1) * borner(u * 12) * (1 - borner((u - 0.55) / 0.45) ** 1.4 * 0.95)).toFixed(3);
        }
      });
      for (const t of touches) {
        if (t.apres) {
          // bandes successives, du centre vers l'extérieur
          let d = "", de = 0;
          const bandes = [...ondes.map((o, i) => [rs[i], o.vers]), [1e5, base]];
          for (const [a, vers] of bandes) { if (a <= de) continue; d += `,${vers ? "#000" : "transparent"} ${de ? (de + 0.4).toFixed(2) : 0}px,${vers ? "#000" : "transparent"} ${(a - 0.4).toFixed(2)}px`; de = a; }
          const uni = !ondes.some((o, i) => rs[i] > t.min && rs[i] < t.max);
          const proche = bandes.find(([a]) => a >= t.max)?.[1] ?? base;
          t.apres.style.visibility = uni && !proche ? "hidden" : "";
          t.apres.style.maskImage = uni ? "" : `radial-gradient(circle at ${t.x}px ${t.y}px${d})`;
        }
        // marque : monte pendant la traversée, tient, puis s'efface
        const u = rs.length ? borner((rs[0] - t.min) / (t.max - t.min)) : 1;
        const tient = t.quand < 0 ? 0 : t.quand < r.marque ? 1 : 1 - borner((t.quand - r.marque) / 0.45);
        const m = t.quand < 0 ? (rs.length ? doux(u) : 0) : doux(tient);
        t.marque.style.opacity = m.toFixed(3);
        const passe = rs.length ? borner((rs[0] - t.min) / (t.max - t.min + portee * 0.16)) : 1;
        const bosse = ctx.mouvementReduit() ? 0 : Math.sin(passe * Math.PI) * r.elan;
        const n = Math.hypot(t.x, t.y) || 1;
        t.el.style.transform = bosse > 0.004 ? `translate(${((-t.x + t.l / 2) / n * bosse * t.l * 0.03).toFixed(2)}px,${(-t.y / n * bosse * t.l * 0.03).toFixed(2)}px) scale(${(1 + bosse * 0.05).toFixed(4)})` : "";
      }
    };

    const arreter = () => { cancelAnimationFrame(image); image = 0; };
    const animer = () => { if (!image) { avant = 0; image = requestAnimationFrame(avancer); } };
    function avancer(h) {
      const debut = performance.now();
      const dt = avant ? Math.min(0.034, (h - avant) / 1000) : 1 / 60;
      avant = h;
      for (const o of ondes) o.t += dt;
      const tete = ondes[0] ? rayon(ondes[0]) : Infinity;
      for (const t of touches) {
        if (t.quand >= 0) t.quand += dt;
        else if (t.attend && tete >= t.max) { t.quand = 0; t.attend = false; }
        if (t.quand > r.marque + 0.45) t.quand = -1;
      }
      while (ondes.length && ondes.at(-1).t >= r.duree) retirer(ondes.pop());
      peindre();
      // un élément marqué puis éteint ne doit pas se rallumer tant que l'onde finit sa course
      for (const t of touches) if (!t.attend && t.quand < 0) t.marque.style.opacity = "0";
      ctx.compter(performance.now() - debut);
      image = ondes.length || touches.some((t) => t.quand >= 0) ? requestAnimationFrame(avancer) : 0;
     
    }
    const retirer = (o) => { base = o.vers; for (const [c] of o.cercles) c.remove(); };

    const lancer = (vers) => {
      const cercles = [[plans[0], true], [plans[0], false], [plans[1], false]].map(([p, plein]) => {
        const c = document.createElementNS(NS, "circle");
        if (plein) c.setAttribute("fill", `url(#${id}-g)`);
        else { c.setAttribute("fill", "none"); c.style.stroke = "var(--fx-onde-ton)"; }
        c.style.opacity = "0";
        p.append(c);
        return [c, plein];
      });
      ondes.unshift({ t: 0, vers, cercles });
      for (const t of touches) { t.attend = true; t.quand = -1; }
    };
    const vider = (etat) => {
      arreter();
      while (ondes.length) retirer(ondes.pop());
      base = etat;
      for (const t of touches) { t.quand = -1; t.attend = false; }
    };
    const basculer = (etat) => {
      actif = etat;
      source.setAttribute("aria-checked", String(etat));
      scene.dispatchEvent(new CustomEvent("fx-reglage", { bubbles: true, detail: { actif: etat } }));
      if (!mesurer()) return;
      if (ctx.mouvementReduit()) {
        vider(etat);
        for (const t of touches) t.quand = 0;
        peindre();
        scene0.push(setTimeout(() => { vider(etat); peindre(); }, r.marque * 1000));
        return;
      }
      lancer(etat);
      animer();
    };

    const couper = () => { scene0.forEach(clearTimeout); scene0 = []; };
    const scenario = () => {
      couper();
      if (!mesurer()) return;
      fige = false;
      vider(false);
      actif = false;
      source.setAttribute("aria-checked", "false");
      peindre();
      scene0.push(setTimeout(() => basculer(true), 320));
    };
    // repos : l'onde est en route, un élément a déjà changé, un autre est traversé
    const auRepos = () => {
      couper();
      if (!mesurer()) return;
      vider(false);
      actif = true;
      source.setAttribute("aria-checked", "true");
      if (ctx.mouvementReduit()) { base = true; return peindre(); }
      fige = true;
      lancer(true);
      const loin = [...touches].sort((a, b) => b.min - a.min)[0];
      const u = (loin.min + (loin.max - loin.min) * 0.5) / portee;
      ondes[0].t = r.duree * (1 - (1 - u) ** (1 / 1.55));
      peindre();
    };

    const ecoute = new AbortController();
    const o = { signal: ecoute.signal };
    racine.addEventListener("fx-onde-repos", auRepos, o);
    racine.addEventListener("fx-onde-scenario", scenario, o);
    source.addEventListener("click", () => {
      couper();
      if (fige) { fige = false; const e = ondes[0].t; basculer(!actif); ondes[1].t = e; return; }
      basculer(!actif);
    }, o);
    const appliquer = () => racine.style.setProperty("--fx-onde-couleur", r.couleur);
    appliquer();
    if (mesurer()) peindre();

    return {
      regler(p) { r = { ...r, ...p }; appliquer(); if (fige) auRepos(); else if (!image && mesurer()) peindre(); },
      rejouer: scenario,
      detruire() {
        ecoute.abort();
        couper();
        arreter();
        dessous.remove();
        dessus.remove();
        for (const t of touches) {
          t.marque.remove();
          t.el.style.removeProperty("transform");
          for (const k of ["mask-image", "visibility"]) t.apres?.style.removeProperty(k);
        }
        source.setAttribute("aria-checked", "false");
        racine.classList.remove("fx-onde");
        racine.style.removeProperty("--fx-onde-couleur");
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
