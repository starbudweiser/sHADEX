/**
 * patine-des-donnees : l'âge d'une donnée se voit. Fraîche, elle est nette ; ancienne, elle se ternit
 * et prend la poussière, surtout dans les coins et le long du bord haut. L'actualiser la dépoussière :
 * un souffle passe de gauche à droite, chaque grain décolle quand le front l'atteint, la couleur revient derrière.
 * L'âge (0 à 1) est donné par data-age. Un seul canvas pour toute la scène : les grains sortent des cartes.
 */

const CSS = `
.fx-patine{position:relative}
.fx-patine>.fx-patine-air{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:3}
.fx-patine [data-fx-donnee]{position:relative;isolation:isolate;cursor:pointer}
.fx-patine [data-fx-donnee]::before,.fx-patine [data-fx-donnee]::after{content:"";position:absolute;inset:0;border-radius:inherit;pointer-events:none;z-index:2;
-webkit-mask-image:linear-gradient(90deg,transparent calc(var(--fx-pat-p,0)*135% - 35%),#000 calc(var(--fx-pat-p,0)*135%));mask-image:linear-gradient(90deg,transparent calc(var(--fx-pat-p,0)*135% - 35%),#000 calc(var(--fx-pat-p,0)*135%))}
.fx-patine [data-fx-donnee]::before{background:#808080;mix-blend-mode:saturation;opacity:calc(var(--fx-pat-a,0)*var(--fx-pat-t,.85))}
.fx-patine [data-fx-donnee]::after{background:#77705f;opacity:calc(var(--fx-pat-a,0)*var(--fx-pat-t,.85)*.3)}
[data-theme="light"] .fx-patine [data-fx-donnee]::after{background:#b3a88f;opacity:calc(var(--fx-pat-a,0)*var(--fx-pat-t,.85)*.5)}
.fx-patine [data-fx-donnee]:focus-visible{outline:2px solid var(--action);outline-offset:3px}
`;
const borner = (a, m = 0, M = 1) => Math.max(m, Math.min(M, a));
const doux = (t) => t * t * (3 - 2 * t);

export const effet = {
  id: "patine-des-donnees",
  version: 1,
  nom: "Patine des données",
  famille: "données",
  labo: true,
  resume: "Une donnée ancienne se ternit et prend la poussière ; l'actualiser la dépoussière.",
  role: "Lire la fraîcheur d'une information sans regarder sa date, et savoir d'un coup d'œil laquelle mérite d'être actualisée.",
  usages: ["Tableau de bord", "Fiches client", "Relevés de capteurs"],
  origine: "sHADEX",
  themes: ["sombre", "clair"],
  cibles: ["[data-fx-donnee] (data-age de 0 à 1)", "[data-fx-valeur] (data-nouvelle)"],
  icone: '<rect x="3" y="7" width="12" height="13" rx="2"/><path d="M6 16v-3M9 16v-5M12 16v-2"/><path d="M17.5 10h.01M19 6.5h.01M20.5 12h.01M17 14.5h.01M15 4h.01M20 3h.01M21 16.5h.01" stroke-width="2.2" stroke-linecap="round"/>',
  parametres: [
    { cle: "poussiere", nom: "Quantité de poussière", type: "plage", min: 0.2, max: 1.8, pas: 0.1, defaut: 1 },
    { cle: "ternissure", nom: "Perte de couleur", type: "plage", min: 0, max: 1, pas: 0.05, defaut: 0.85 },
    { cle: "souffle", nom: "Durée du souffle", type: "plage", min: 0.4, max: 1.6, pas: 0.05, defaut: 0.85, unite: "s" },
  ],
  cout: { repos: "Aucun calcul : la poussière est une image fixe.", actif: "Quelques milliers de grains déplacés par image pendant le souffle, une seconde et demie environ.", gpu: "Faible : un canvas 2D." },
  mouvementReduit: "La carte actualisée redevient nette d'un coup.",
  swift: { piste: "SwiftUI : .saturation(1 - age * 0.85) sous un .mask en dégradé qui avance, et un Canvas en surimpression pour les grains, animé par TimelineView seulement pendant le souffle. À grande échelle, un émetteur SpriteKit (SKEmitterNode) ou un compute Metal pour la poussière. L'âge vient de la date de la donnée.", fichier: "swiftui.swift" },
  textes: {
    en: { nom: "Data patina", resume: "Old data fades and gathers dust; refreshing it blows the dust away.", role: "Read how fresh a piece of information is without looking at its date, and see at a glance which one needs refreshing.", usages: ["Dashboard", "Customer records", "Sensor readings"], cout: { repos: "No work: the dust is a still image.", actif: "A few thousand grains moved each frame during the gust, about a second and a half.", gpu: "Low: one 2D canvas." }, mouvementReduit: "The refreshed card turns crisp at once.", parametres: { poussiere: "Amount of dust", ternissure: "Colour loss", souffle: "Gust duration" } },
    es: { nom: "Pátina de los datos", resume: "Un dato antiguo se apaga y coge polvo; al actualizarlo, el polvo sale volando.", role: "Leer lo reciente que es una información sin mirar su fecha y saber de un vistazo cuál conviene actualizar.", usages: ["Panel de control", "Fichas de cliente", "Lecturas de sensores"], cout: { repos: "Sin cálculo: el polvo es una imagen fija.", actif: "Unos miles de granos movidos en cada fotograma durante el soplo, alrededor de un segundo y medio.", gpu: "Bajo: un canvas 2D." }, mouvementReduit: "La tarjeta actualizada vuelve a verse nítida de golpe.", parametres: { poussiere: "Cantidad de polvo", ternissure: "Pérdida de color", souffle: "Duración del soplo" } },
    it: { nom: "Patina dei dati", resume: "Un dato vecchio si opacizza e prende polvere; aggiornarlo lo spolvera.", role: "Leggere quanto è recente un'informazione senza guardarne la data, e capire al volo quale conviene aggiornare.", usages: ["Pannello di controllo", "Schede cliente", "Letture dei sensori"], cout: { repos: "Nessun calcolo: la polvere è un'immagine fissa.", actif: "Qualche migliaio di granelli spostati a ogni fotogramma durante il soffio, circa un secondo e mezzo.", gpu: "Basso: un canvas 2D." }, mouvementReduit: "La scheda aggiornata torna nitida di colpo.", parametres: { poussiere: "Quantità di polvere", ternissure: "Perdita di colore", souffle: "Durata del soffio" } },
  },
  vue: {
    html: `<div class="pd-scene">${[[0, "128", "128", [38, 52, 44, 66, 82], "a"], [0.5, "74", "91", [70, 48, 62, 55, 76], "b"], [1, "305", "342", [30, 58, 46, 88, 72], "c"]].map(([age, v, w, b, t]) => `<button type="button" class="pd-carte pd-${t}" data-fx-donnee data-age="${age}"><span class="pd-barres">${b.map((h) => `<i style="height:${h}%"></i>`).join("")}</span><b data-fx-valeur data-nouvelle="${w}">${v}</b><u></u></button>`).join("")}</div>`,
    css: `.vg-patine-des-donnees:not(.grande) .pd-scene{pointer-events:none}
.vg-patine-des-donnees{--u:1;--pd-a:#d79a45;--pd-b:#86a35f;--pd-c:#cb6d4b}
[data-theme="light"] .vg-patine-des-donnees{--pd-a:#c9862a;--pd-b:#6f8f45;--pd-c:#bc5733}
.vg-patine-des-donnees.grande{--u:2.12}
.vg-patine-des-donnees .pd-scene{display:flex;gap:calc(9px*var(--u))}
.vg-patine-des-donnees .pd-carte{box-sizing:border-box;width:calc(66px*var(--u));height:calc(112px*var(--u));padding:calc(10px*var(--u));border:0;border-radius:calc(11px*var(--u));background:var(--surface-raised);box-shadow:0 0 0 1px var(--border-strong),0 calc(3px*var(--u)) calc(9px*var(--u)) calc(-4px*var(--u)) rgb(0 0 0/.45);display:flex;flex-direction:column;align-items:flex-start;font-family:var(--font-sans)}
[data-theme="light"] .vg-patine-des-donnees .pd-carte{box-shadow:0 0 0 1px var(--border),0 calc(3px*var(--u)) calc(9px*var(--u)) calc(-4px*var(--u)) rgb(80 58 20/.4)}
.vg-patine-des-donnees .pd-a{--c:var(--pd-a)}.vg-patine-des-donnees .pd-b{--c:var(--pd-b)}.vg-patine-des-donnees .pd-c{--c:var(--pd-c)}
.vg-patine-des-donnees .pd-barres{display:flex;align-items:flex-end;gap:calc(3px*var(--u));width:100%;height:calc(50px*var(--u))}
.vg-patine-des-donnees .pd-barres i{flex:1;border-radius:calc(2px*var(--u)) calc(2px*var(--u)) 0 0;background:color-mix(in srgb,var(--c) 62%,var(--surface-raised))}
.vg-patine-des-donnees .pd-barres i:last-child{background:var(--c)}
.vg-patine-des-donnees .pd-carte b{margin-top:calc(9px*var(--u));font-size:calc(20px*var(--u));line-height:1;font-weight:700;letter-spacing:-.02em;font-variant-numeric:tabular-nums;color:var(--text-strong)}
.vg-patine-des-donnees .pd-carte u{margin-top:calc(8px*var(--u));width:70%;height:calc(4px*var(--u));border-radius:9px;background:var(--text);opacity:.25}`,
    force: { poussiere: 1.1 },
  },

  monter(racine, reglages, ctx) {
    const liberer = injecter("fx-patine-css", CSS);
    racine.classList.add("fx-patine");
    let r = { ...reglages };
    const air = document.createElement("canvas");
    air.className = "fx-patine-air";
    air.setAttribute("aria-hidden", "true");
    racine.appendChild(air);
    const c = air.getContext("2d");
    let graine = 7;
    const hasard = () => ((graine = (graine * 16807) % 2147483647) / 2147483647);

    const cartes = Array.from(racine.querySelectorAll("[data-fx-donnee]"), (e) => {
      const valeur = e.querySelector("[data-fx-valeur]");
      return { e, valeur, ancienne: valeur?.textContent, age: Number(e.dataset.age) || 0, ageInitial: Number(e.dataset.age) || 0, p: 0, souffle: null, depot: 1, grains: [], nuees: [], boite: null };
    });
    let ech = 1, l = 0, h = 0, image = 0, avant = 0, minuteurs = [];

    /** où la poussière se dépose : un fond léger, le bord haut, les coins, et des plaques irrégulières */
    const plaques = Array.from({ length: 9 }, () => [hasard(), hasard(), 0.08 + hasard() * 0.16]);
    const depot = (x, y, prop) => {
      const X = Math.min(x, 1 - x), Y = Math.min(y, 1 - y) * prop;
      const coin = Math.exp(-Math.hypot(X, Y) / 0.2), bordHaut = Math.exp(-(y * prop) / 0.07), cote = Math.exp(-X / 0.05);
      let tache = 0;
      for (const [a, b, t] of plaques) tache += Math.exp(-((x - a) ** 2 + ((y - b) * prop) ** 2) / (t * t));
      return 0.06 + 1.15 * bordHaut + 1.05 * coin + 0.24 * cote + 0.26 * tache;
    };
    const semer = (k) => {
      const b = k.boite, u = Math.min(b.l / 66, b.h / 60); // taille de référence d'une carte ; une ligne longue et basse garde des grains fins
      k.grains = [];
      const n = Math.round(1700 * r.poussiere * k.age ** 1.3 * Math.min(1.5, u ** 0.7));
      for (let i = 0, garde = 0; i < n && garde < n * 12; garde++) {
        const x = hasard(), y = hasard();
        if (hasard() * 1.5 > depot(x, y, b.h / b.l)) continue;
        const rayon = 11 * u, dx = Math.max(rayon - x * b.l, x * b.l - (b.l - rayon), 0), dy = Math.max(rayon - y * b.h, y * b.h - (b.h - rayon), 0);
        if (Math.hypot(dx, dy) > rayon - 0.5) continue; // les coins sont arrondis
        const gros = hasard() ** 3;
        k.grains.push({ x: b.x + x * b.l, y: b.y + y * b.h, t: (0.42 + 0.75 * gros) * u ** 0.55, o: 0.2 + 0.55 * hasard(), f: x + (hasard() - 0.5) * 0.12, vole: 0 });
        i++;
      }
    };

    const teinte = () => (ctx.theme() === "clair" ? "122,106,80" : "201,188,164");
    const dessiner = () => {
      c.setTransform(ech, 0, 0, ech, 0, 0);
      c.clearRect(0, 0, l, h);
      const t = teinte();
      for (const k of cartes) {
        const s = k.e.style;
        s.setProperty("--fx-pat-a", (k.age * k.depot).toFixed(3));
        s.setProperty("--fx-pat-p", k.p.toFixed(4));
        for (const n of k.nuees) {
          const o = n.o * borner((l - n.x - n.t * 0.6) / (l * 0.08));
          if (o <= 0) continue;
          const d = c.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.t);
          d.addColorStop(0, `rgba(${t},${o.toFixed(3)})`);
          d.addColorStop(1, `rgba(${t},0)`);
          c.fillStyle = d;
          c.fillRect(n.x - n.t, n.y - n.t, n.t * 2, n.t * 2);
        }
        c.fillStyle = `rgb(${t})`;
        for (const g of k.grains) {
          // en vol, un grain s'éteint avant d'atteindre le bord de la scène : jamais de coupure
          const o = g.o * k.depot * (g.vole ? g.vie * borner((l - g.x) / (l * 0.09)) * borner(g.y / (h * 0.07)) : 1);
          if (o < 0.015) continue;
          c.globalAlpha = o;
          c.fillRect(g.x - g.t / 2, g.y - g.t / 2, g.t, g.t);
        }
        c.globalAlpha = 1;
      }
    };

    const pas = (t) => {
      const debut = performance.now();
      const dt = avant ? Math.min(0.04, (t - avant) / 1000) : 1 / 60;
      avant = t;
      let bouge = false;
      for (const k of cartes) {
        if (k.depot < 1) { k.depot = Math.min(1, k.depot + dt / 0.35); bouge = true; }
        if (!k.souffle) continue;
        bouge = true;
        const s = k.souffle, b = k.boite, u = Math.min(b.l / 66, b.h / 60);
        s.t += dt;
        const f = s.t / r.souffle; // position du front, de 0 (bord gauche) à 1 (bord droit)
        k.p = borner(f / 1.06);
        if (f > 0.42 && k.valeur && !s.change) { s.change = true; k.valeur.textContent = k.valeur.dataset.nouvelle ?? k.valeur.textContent; }
        // de petites nuées partent avec le front
        while (s.nuees < 16 && f > s.nuees / 16) {
          s.nuees++;
          k.nuees.push({ x: b.x + b.l * borner(f), y: b.y + b.h * (0.04 + hasard() * 0.9), t: (7 + hasard() * 9) * u, o: 0.13 * k.age * Math.min(1.3, r.poussiere), vx: (70 + hasard() * 60) * u, vy: (-10 - hasard() * 22) * u });
        }
        let reste = f < 1.06;
        for (const n of k.nuees) {
          n.x += n.vx * dt; n.y += n.vy * dt; n.t += 16 * u * dt; n.o -= 0.17 * dt; n.vx *= 1 - 1.4 * dt;
          if (n.o > 0) reste = true;
        }
        for (const g of k.grains) {
          if (!g.vole) {
            if (f < g.f) { reste = true; continue; }
            // le front l'atteint : il décolle, les plus fins plus vite et plus haut
            const fin = 1.5 - Math.min(1, g.t / (1.2 * u ** 0.55));
            Object.assign(g, { vole: 1, vie: 1, vx: (60 + hasard() * 130) * fin * u, vy: (-14 - hasard() * 58) * fin * u, ph: hasard() * 6.28, duree: 0.45 + hasard() * 0.65 });
          }
          if (g.vie <= 0) continue;
          reste = true;
          g.ph += dt * 9;
          g.vx *= 1 - 1.5 * dt;
          g.vy += (Math.sin(g.ph) * 150 * u + 26 * u) * dt;
          g.x += g.vx * dt;
          g.y += g.vy * dt;
          g.vie -= dt / g.duree;
        }
        if (!reste) { k.souffle = null; k.age = 0; k.p = 0; k.grains = []; k.nuees = []; }
      }
      dessiner();
      ctx.compter(performance.now() - debut);
      image = bouge ? requestAnimationFrame(pas) : 0;
    };
    const lancer = () => { if (!image) { avant = 0; image = requestAnimationFrame(pas); } };
    /** actualise une carte : appelée au clic, ou par l'application quand la donnée arrive */
    const actualiser = (k) => {
      if (k.souffle || !k.age) return;
      if (ctx.mouvementReduit()) {
        k.age = 0;
        k.grains = [];
        if (k.valeur) k.valeur.textContent = k.valeur.dataset.nouvelle ?? k.valeur.textContent;
        return dessiner();
      }
      k.depot = 1;
      k.souffle = { t: -0.04, nuees: 0 };
      lancer();
    };
    const vieillir = (k, visible) => {
      Object.assign(k, { souffle: null, nuees: [], p: 0, age: k.ageInitial, depot: visible ? 1 : 0 });
      if (k.valeur) k.valeur.textContent = k.ancienne;
      semer(k);
    };

    const mesurer = () => {
      const R = racine.getBoundingClientRect();
      if (!R.width) return;
      const z = R.width / racine.offsetWidth || 1;
      l = racine.offsetWidth;
      h = racine.offsetHeight;
      ech = Math.min(2, 1200 / l);
      air.width = Math.round(l * ech);
      air.height = Math.round(h * ech);
      for (const k of cartes) {
        const b = k.e.getBoundingClientRect();
        k.boite = { x: (b.left - R.left) / z, y: (b.top - R.top) / z, l: b.width / z, h: b.height / z };
        if (!k.souffle) semer(k);
      }
      if (!image) dessiner();
    };
    const stop = () => { minuteurs.forEach(clearTimeout); minuteurs = []; };
    const ecoute = new AbortController();
    for (const k of cartes) k.e.addEventListener("click", () => { stop(); actualiser(k); }, { signal: ecoute.signal });
    const taille = new ResizeObserver(mesurer);
    taille.observe(racine);
    const theme = new MutationObserver(() => { if (!image) dessiner(); });
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    racine.style.setProperty("--fx-pat-t", r.ternissure);
    mesurer();

    return {
      regler(p) {
        r = { ...r, ...p };
        racine.style.setProperty("--fx-pat-t", r.ternissure);
        if ("poussiere" in p) for (const k of cartes) if (!k.souffle && k.boite) semer(k);
        if (!image) dessiner();
      },
      rejouer() {
        stop();
        if (!l) return;
        // la plus ancienne se dépoussière ; si elle est déjà propre, le temps repasse d'abord dessus
        const vieille = cartes.reduce((a, b) => (b.ageInitial > a.ageInitial ? b : a));
        let attente = 250;
        for (const k of cartes) if (k.age !== k.ageInitial || k.souffle) { vieillir(k, ctx.mouvementReduit()); attente = 560; }
        if (ctx.mouvementReduit()) return actualiser(vieille);
        lancer();
        minuteurs.push(setTimeout(() => actualiser(vieille), attente));
      },
      detruire() {
        ecoute.abort();
        stop();
        taille.disconnect();
        theme.disconnect();
        cancelAnimationFrame(image);
        air.remove();
        for (const k of cartes) {
          k.e.style.removeProperty("--fx-pat-a");
          k.e.style.removeProperty("--fx-pat-p");
          if (k.valeur) k.valeur.textContent = k.ancienne;
        }
        racine.style.removeProperty("--fx-pat-t");
        racine.classList.remove("fx-patine");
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
