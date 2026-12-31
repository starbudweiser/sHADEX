/**
 * balance-des-choix : deux options posées sur un même fléau. Cocher un critère laisse tomber son poids
 * sur l'option qu'il favorise ; le fléau s'incline avec une vraie inertie (plus chargé, plus lent) et s'amortit.
 * Chaque poids tombe à la verticale du monde, se pose, puis suit l'inclinaison de sa carte.
 * Toutes les longueurs sont en unités de scène, multipliées par --fx-bal-u.
 */

const CSS = `
.fx-balance [data-fx-balance]{position:relative}
.fx-balance .fx-bal-fleau{position:absolute;left:50%;top:0;width:0;height:0;will-change:auto}
.fx-balance .fx-bal-poids{position:absolute;left:50%;top:0;box-sizing:border-box;display:grid;place-items:center;pointer-events:none;font-variant-numeric:tabular-nums;font-weight:700;line-height:1}
.fx-balance [data-fx-critere]:focus-visible{outline:2px solid var(--action);outline-offset:2px}
`;
const borner = (a, m = 0, M = 1) => Math.max(m, Math.min(M, a));
const doux = (t) => t * t * (3 - 2 * t);

/* scène, en unités : axe du pivot au centre, origine en haut */
const PIVOT = 134, FLEAU = 5, CARTE = 58, BRAS = 57, HAUT_POIDS = 12, ECART = 0.5, CASES = 8;
const largeur = (p) => 20 + p * 9;

export const effet = {
  id: "balance-des-choix",
  version: 1,
  nom: "Balance des choix",
  famille: "données",
  resume: "Chaque critère coché tombe de tout son poids sur l'option qu'il avantage.",
  role: "Comparer deux options d'un regard : on voit laquelle l'emporte, de combien, et quel critère a fait pencher la balance.",
  usages: ["Comparateur d'offres", "Choix d'un fournisseur", "Aide à la décision"],
  origine: "sHADEX",
  themes: ["sombre", "clair"],
  cibles: ["[data-fx-balance]", "[data-fx-option]", "[data-fx-critere] (data-poids, data-cote)"],
  icone: '<path d="M2.5 14.8l19-5.2"/><path d="M12 12.5l3.6 8H8.4z"/><rect x="3.2" y="5.8" width="6.4" height="5.6" rx="1" transform="rotate(-15.3 6.4 8.6)"/>',
  parametres: [
    { cle: "angle", nom: "Inclinaison maximale", type: "plage", min: 3, max: 9, pas: 0.5, defaut: 8, unite: "°" },
    { cle: "amorti", nom: "Amorti", type: "plage", min: 0.1, max: 0.8, pas: 0.05, defaut: 0.26 },
    { cle: "chute", nom: "Force de la chute", type: "plage", min: 0.4, max: 1.8, pas: 0.1, defaut: 1 },
  ],
  cout: { repos: "Aucun calcul.", actif: "Une équation de balancier et quelques positions par image, jusqu'à l'équilibre.", gpu: "Très faible : transformations seules." },
  mouvementReduit: "Les poids et l'inclinaison prennent directement leur place finale.",
  swift: { piste: "SwiftUI : un TimelineView(.animation(paused: enEquilibre)) intègre angle et vitesse (couple moins rappel moins frottement), puis .rotationEffect(angle, anchor: .bottom) sur le groupe fléau et cartes. Chaque poids en .offset, avec .sensoryFeedback(.impact(weight: .heavy), trigger: poses).", fichier: "swiftui.swift" },
  textes: {
    en: { nom: "Balance of choices", resume: "Each ticked criterion drops its full weight on the option it favours.", role: "Compare two options at a glance: you see which one wins, by how much, and which criterion tipped the scales.", usages: ["Plan comparison", "Choosing a supplier", "Decision support"], cout: { repos: "No work.", actif: "One pendulum equation and a few positions per frame, until it settles.", gpu: "Very low: transforms only." }, mouvementReduit: "Weights and tilt go straight to their final place.", parametres: { angle: "Maximum tilt", amorti: "Damping", chute: "Drop strength" } },
    es: { nom: "Balanza de opciones", resume: "Cada criterio marcado deja caer todo su peso sobre la opción que favorece.", role: "Comparar dos opciones de un vistazo: se ve cuál gana, por cuánto y qué criterio inclinó la balanza.", usages: ["Comparador de ofertas", "Elección de un proveedor", "Ayuda a la decisión"], cout: { repos: "Sin cálculo.", actif: "Una ecuación de balancín y unas pocas posiciones por fotograma, hasta el equilibrio.", gpu: "Muy bajo: solo transformaciones." }, mouvementReduit: "Los pesos y la inclinación toman directamente su posición final.", parametres: { angle: "Inclinación máxima", amorti: "Amortiguación", chute: "Fuerza de la caída" } },
    it: { nom: "Bilancia delle scelte", resume: "Ogni criterio spuntato cade con tutto il suo peso sull'opzione che favorisce.", role: "Confrontare due opzioni con uno sguardo: si vede quale vince, di quanto, e quale criterio ha fatto pendere la bilancia.", usages: ["Confronto tra offerte", "Scelta di un fornitore", "Aiuto alla decisione"], cout: { repos: "Nessun calcolo.", actif: "Un'equazione del bilanciere e poche posizioni per fotogramma, fino all'equilibrio.", gpu: "Molto basso: solo trasformazioni." }, mouvementReduit: "I pesi e l'inclinazione prendono subito la posizione finale.", parametres: { angle: "Inclinazione massima", amorti: "Smorzamento", chute: "Forza della caduta" } },
  },
  vue: {
    html: `<div class="bc-scene" data-fx-balance>
${[["g", 3, 1], ["g", 2, 1], ["g", 1, 1], ["d", 3, 1], ["d", 2, 0]].map(([c, p, coche]) => `<button type="button" class="bc-critere" role="checkbox" data-fx-critere data-cote="${c}" data-poids="${p}" aria-checked="${coche ? "true" : "false"}" aria-label="${p}"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4.2 8.3l2.7 2.7 5-5.6"/></svg></button>`).join("")}
<i class="bc-sol"></i><div class="bc-pied"></div>
<div data-fx-fleau><i class="bc-barre"></i>${["interieur", "prairie"].map((n, i) => `<div class="bc-carte" data-fx-option="${i ? "d" : "g"}"><img src="${new URL(`../../labo/illustrations/${n}.jpg`, import.meta.url)}" alt=""><b data-fx-total></b></div>`).join("")}</div></div>`,
    css: `.vg-balance-des-choix:not(.grande) .bc-scene{pointer-events:none}
.vg-balance-des-choix{--bc-poids:#c9965a;--bc-encre:#2b1c0a}
[data-theme="light"] .vg-balance-des-choix{--bc-poids:#c08a4c}
.vg-balance-des-choix .bc-scene{--fx-bal-u:1;width:calc(232px*var(--fx-bal-u));height:calc(166px*var(--fx-bal-u))}
.vg-balance-des-choix.grande .bc-scene{--fx-bal-u:2.16}
.vg-balance-des-choix .bc-critere{position:absolute;top:0;width:calc(15px*var(--fx-bal-u));height:calc(15px*var(--fx-bal-u));padding:0;border:0;border-radius:50%;background:none;box-shadow:inset 0 0 0 calc(.6px + .5px*var(--fx-bal-u)) var(--border-control);color:var(--text-strong);cursor:pointer;transition:background .2s ease,box-shadow .2s ease}
.vg-balance-des-choix .bc-critere svg{display:block;width:100%;height:100%;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round;opacity:0;transition:opacity .15s ease}
.vg-balance-des-choix .bc-critere[aria-checked=true]{background:var(--control-strong);box-shadow:inset 0 0 0 1px var(--border-strong)}
.vg-balance-des-choix .bc-critere[aria-checked=true] svg{opacity:1}
.vg-balance-des-choix .bc-pied{position:absolute;left:50%;top:calc(${PIVOT}px*var(--fx-bal-u));width:calc(26px*var(--fx-bal-u));height:calc(26px*var(--fx-bal-u));margin-left:calc(-13px*var(--fx-bal-u));background:linear-gradient(100deg,color-mix(in srgb,var(--text-muted) 72%,var(--bg)),color-mix(in srgb,var(--text-muted) 38%,var(--bg)));clip-path:path("M0 0")}
.vg-balance-des-choix .bc-sol{position:absolute;left:calc(50% - 34px*var(--fx-bal-u));top:calc(${PIVOT + 25.5}px*var(--fx-bal-u));width:calc(68px*var(--fx-bal-u));height:calc(2.4px*var(--fx-bal-u));border-radius:99px;background:color-mix(in srgb,var(--text-muted) 42%,var(--bg))}
.vg-balance-des-choix .bc-barre{position:absolute;box-sizing:border-box;left:calc(-94px*var(--fx-bal-u));width:calc(188px*var(--fx-bal-u));top:calc(-${FLEAU}px*var(--fx-bal-u));height:calc(${FLEAU}px*var(--fx-bal-u));border-radius:99px;background:linear-gradient(color-mix(in srgb,var(--text-muted) 86%,#fff),var(--text-muted) 40%,color-mix(in srgb,var(--text-muted) 62%,#000))}
.vg-balance-des-choix .bc-carte{position:absolute;box-sizing:border-box;width:calc(${CARTE}px*var(--fx-bal-u));height:calc(${CARTE}px*var(--fx-bal-u));top:calc(-${CARTE + FLEAU}px*var(--fx-bal-u));border-radius:calc(7px*var(--fx-bal-u));background:var(--surface-raised);box-shadow:0 0 0 1px var(--border-strong),0 calc(3px*var(--fx-bal-u)) calc(8px*var(--fx-bal-u)) calc(-3px*var(--fx-bal-u)) rgb(0 0 0/.4);overflow:hidden;display:flex;flex-direction:column}
.vg-balance-des-choix .bc-carte[data-fx-option=g]{left:calc(${-BRAS - CARTE / 2}px*var(--fx-bal-u))}
.vg-balance-des-choix .bc-carte[data-fx-option=d]{left:calc(${BRAS - CARTE / 2}px*var(--fx-bal-u))}
.vg-balance-des-choix .bc-carte img{flex:1;min-height:0}
.vg-balance-des-choix .bc-carte b{flex:none;height:calc(20px*var(--fx-bal-u));display:grid;place-items:center;font-size:calc(5px + 7.5px*var(--fx-bal-u));font-weight:700;font-variant-numeric:tabular-nums;color:var(--text-muted);transition:color .3s ease}
.vg-balance-des-choix .bc-carte.fx-bal-devant b{color:var(--text-strong)}
.vg-balance-des-choix .fx-bal-poids{border-radius:calc(3px*var(--fx-bal-u));font-size:calc(2px + 7px*var(--fx-bal-u));color:var(--bc-encre);background:linear-gradient(rgb(255 255 255/.28),rgb(255 255 255/0) 34%,rgb(0 0 0/.16)),var(--bc-poids);box-shadow:inset 0 0 0 .5px rgb(0 0 0/.35),0 calc(1px*var(--fx-bal-u)) calc(2px*var(--fx-bal-u)) rgb(0 0 0/.25)}`,
  },

  monter(racine, reglages, ctx) {
    const liberer = injecter("fx-balance-css", CSS);
    racine.classList.add("fx-balance");
    let r = { ...reglages };
    const scene = racine.querySelector("[data-fx-balance]");
    const fleau = racine.querySelector("[data-fx-fleau]");
    fleau.classList.add("fx-bal-fleau");
    const options = Object.fromEntries(Array.from(racine.querySelectorAll("[data-fx-option]"), (e) => [e.dataset.fxOption, e]));
    const pied = scene.querySelector(".bc-pied");
    const criteres = Array.from(racine.querySelectorAll("[data-fx-critere]"), (bouton) => {
      const cote = bouton.dataset.cote, poids = Number(bouton.dataset.poids);
      const e = document.createElement("i");
      e.className = "fx-bal-poids";
      e.style.fontStyle = "normal";
      e.textContent = String(poids);
      e.setAttribute("aria-hidden", "true");
      scene.appendChild(e);
      const coche = bouton.getAttribute("aria-checked") === "true";
      // h : hauteur au-dessus de sa place ; v : vitesse de chute ; etat : "haut", "chute", "pose", "monte"
      return { bouton, cote, poids, e, coche, initial: coche, etat: coche ? "pose" : "haut", h: 0, v: 0, m: 0, x: 0, rang: 0 };
    });
    // les critères se rangent au-dessus de l'option qu'ils avantagent
    for (const c of ["g", "d"]) {
      const l = criteres.filter((k) => k.cote === c);
      l.forEach((k, i) => (k.x = (c === "g" ? -1 : 1) * BRAS + (i - (l.length - 1) / 2) * 20));
    }
    const piles = { g: [], d: [] }; // ordre d'empilement
    for (const k of criteres) if (k.coche) piles[k.cote].push(k);

    let u = 1, angle = 0, vitesse = 0; // radians
    let image = 0, avant = 0, minuteurs = [];
    const somme = (c) => piles[c].reduce((s, k) => s + (k.etat === "pose" ? k.poids : 0), 0);
    const equilibre = () => ((r.angle * Math.PI) / 180) * 0.86 * Math.tanh((somme("d") - somme("g")) / 3);

    const place = (k) => {
      const n0 = piles[k.cote].indexOf(k), s = k.cote === "g" ? -1 : 1;
      const i = n0 < 0 ? k.rang : n0; // retiré de la pile : il s'envole de l'endroit où il était
      const x = s * BRAS, y = -(FLEAU + CARTE + 0.6 + (i + 0.5) * (HAUT_POIDS + ECART)), c = Math.cos(angle), n = Math.sin(angle);
      return [x * c - y * n, PIVOT + x * n + y * c];
    };
    const dessiner = () => {
      fleau.style.transform = `translateY(${(PIVOT * u).toFixed(2)}px) rotate(${angle.toFixed(5)}rad)`;
      const [g, d] = [somme("g"), somme("d")];
      options.g.lastElementChild.textContent = g;
      options.d.lastElementChild.textContent = d;
      options.g.classList.toggle("fx-bal-devant", g > d);
      options.d.classList.toggle("fx-bal-devant", d > g);
      for (const k of criteres) {
        if (k.etat === "haut") { k.e.style.opacity = "0"; continue; }
        const [px, py] = place(k);
        let x = px, y = py - k.h, a = angle, ech = 1, o = 1;
        if (k.etat === "monte") {
          const t = doux(k.m);
          x += (k.x - px) * t; y = py + (CASES - py) * t; a *= 1 - t; ech = 1 - 0.55 * t; o = 1 - doux(borner((k.m - 0.55) / 0.45));
        } else if (k.etat === "chute") {
          const total = Math.max(1, py - CASES), f = borner(k.h / total); // 1 : encore dans la case, 0 : posé
          x += (k.x - px) * doux(f); a *= 1 - borner(k.h / 14); ech = 1 - 0.55 * doux(borner((f - 0.72) / 0.28)); o = borner((1 - f) / 0.12);
        }
        k.e.style.opacity = o.toFixed(3);
        k.e.style.transform = `translate(-50%,-50%) translate(${(x * u).toFixed(2)}px,${(y * u).toFixed(2)}px) rotate(${a.toFixed(5)}rad) scale(${ech.toFixed(3)})`;
      }
    };

    const pas = (t) => {
      const debut = performance.now();
      let reste = avant ? Math.min(0.05, (t - avant) / 1000) : 1 / 60;
      avant = t;
      const masse = 1 + 0.05 * (somme("g") + somme("d"));
      const w0 = 7.4 / Math.sqrt(masse);
      let bouge = false;
      // pas d'intégration fixe et court : la balance se comporte pareil à 60 et à 120 images par seconde
      while (reste > 1e-5) {
        const dt = Math.min(1 / 240, reste);
        reste -= dt;
        vitesse += (w0 * w0 * (equilibre() - angle) - 2 * r.amorti * w0 * vitesse) * dt;
        angle += vitesse * dt;
        const butee = (9 * Math.PI) / 180;
        if (Math.abs(angle) > butee) { angle = Math.sign(angle) * butee; vitesse *= -0.2; }
        for (const k of criteres) {
          if (k.etat === "chute" || (k.etat === "pose" && k.h > 0)) {
            k.v += 980 * dt;
            k.h -= k.v * dt;
            if (k.h <= 0) {
              const choc = k.v;
              k.h = 0;
              if (k.etat === "chute") {
                k.etat = "pose";
                vitesse += (k.cote === "g" ? -1 : 1) * k.poids * r.chute * choc * 0.00042;
              }
              k.v = choc > 60 ? -choc * 0.16 : 0;
              if (k.v) k.h = 0.01;
            }
          } else if (k.etat === "monte") {
            k.m = Math.min(1, k.m + dt / 0.34);
            if (k.m === 1) { k.etat = "haut"; k.m = 0; }
          }
        }
      }
      for (const k of criteres) if (k.etat === "chute" || k.etat === "monte" || k.h > 0) bouge = true;
      if (!bouge && Math.abs(vitesse) < 0.004 && Math.abs(equilibre() - angle) < 0.0004) { angle = equilibre(); vitesse = 0; } else bouge = true;
      dessiner();
      ctx.compter(performance.now() - debut);
      image = bouge ? requestAnimationFrame(pas) : 0;
    };
    const lancer = () => {
      if (ctx.mouvementReduit()) {
        for (const k of criteres) { k.etat = k.coche ? "pose" : "haut"; k.h = k.v = k.m = 0; }
        angle = equilibre();
        vitesse = 0;
        return dessiner();
      }
      if (!image) { avant = 0; image = requestAnimationFrame(pas); }
    };
    const cocher = (k, oui) => {
      if (k.coche === oui) return;
      k.coche = oui;
      k.bouton.setAttribute("aria-checked", String(oui));
      const pile = piles[k.cote];
      if (oui) {
        pile.push(k);
        k.etat = "chute";
        k.v = 0;
        k.h = place(k)[1] - CASES;
      } else {
        const i = pile.indexOf(k);
        k.rang = i + k.h / (HAUT_POIDS + ECART);
        k.etat = "monte";
        k.m = k.h = 0;
        pile.splice(i, 1);
        for (const q of pile.slice(i)) q.h += HAUT_POIDS + ECART; // les poids du dessus retombent d'un cran
      }
      lancer();
    };
    const mesurer = () => {
      u = parseFloat(getComputedStyle(scene).getPropertyValue("--fx-bal-u")) || 1;
      for (const k of criteres) {
        k.bouton.style.left = `calc(50% + ${((k.x - 7.5) * u).toFixed(2)}px)`;
        k.e.style.width = `${largeur(k.poids) * u}px`;
        k.e.style.height = `${HAUT_POIDS * u}px`;
      }
      const a = 13 * u, b = 26 * u, q = 2.2 * u;
      pied.style.clipPath = `path("M${a - q} ${q * 0.9}Q${a} ${-q * 0.6} ${a + q} ${q * 0.9}L${2 * a - q} ${b - q}Q${2 * a} ${b} ${2 * a - q * 1.6} ${b}H${q * 1.6}Q0 ${b} ${q} ${b - q}Z")`;
      if (!image) dessiner();
    };

    const ecoute = new AbortController();
    const stop = () => { minuteurs.forEach(clearTimeout); minuteurs = []; };
    for (const k of criteres) k.bouton.addEventListener("click", () => { stop(); cocher(k, !k.coche); }, { signal: ecoute.signal });
    const taille = new ResizeObserver(mesurer);
    taille.observe(scene);
    angle = equilibre();
    mesurer();

    return {
      regler(p) { r = { ...r, ...p }; lancer(); },
      rejouer() {
        stop();
        if (ctx.mouvementReduit()) { criteres.forEach((k) => cocher(k, k.initial)); return; }
        criteres.forEach((k) => cocher(k, false));
        // d'abord un poids à droite, puis l'autre plateau l'emporte
        const voulus = criteres.filter((k) => k.initial);
        const ordre = [...voulus.filter((k) => k.cote === "d"), ...voulus.filter((k) => k.cote === "g")];
        ordre.forEach((k, i) => minuteurs.push(setTimeout(() => cocher(k, true), 430 + i * 400)));
      },
      detruire() {
        ecoute.abort();
        stop();
        taille.disconnect();
        cancelAnimationFrame(image);
        for (const k of criteres) {
          k.e.remove();
          k.bouton.style.removeProperty("left");
          k.bouton.setAttribute("aria-checked", String(k.initial));
        }
        for (const o of Object.values(options)) { o.classList.remove("fx-bal-devant"); o.lastElementChild.textContent = ""; }
        fleau.classList.remove("fx-bal-fleau");
        fleau.style.removeProperty("transform");
        pied.style.removeProperty("clip-path");
        racine.classList.remove("fx-balance");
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
