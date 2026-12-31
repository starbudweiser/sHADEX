/**
 * fente-d-insertion : entre deux lignes, une fente s'entrouvre et laisse passer de la lumière. Elle rase les tranches
 * des lignes voisines : c'est là qu'on peut insérer. Au clic, la ligne neuve sort de la fente et la lumière se referme
 * sur elle. Les lignes ne bougent que par transform ; l'écart réel n'est posé qu'à l'insertion.
 */

const CSS = `
.fx-fente{--fx-fente-lampe:color-mix(in srgb,color-mix(in srgb,var(--action) 55%,#ff8f45) 74%,#ffe6c2);--fx-fente-bande:color-mix(in srgb,var(--fx-fente-lampe) 54%,#1a0f07);--fx-fente-mur:color-mix(in srgb,var(--fx-fente-lampe) 38%,#1a0f07);--fx-fente-rase:color-mix(in srgb,var(--fx-fente-lampe) 46%,transparent);--fx-fente-plus:#fff3da;
 --fx-fente-bouts:linear-gradient(90deg,transparent 1%,rgba(0,0,0,.2) 4%,rgba(0,0,0,.45) 7.5%,rgba(0,0,0,.72) 11.5%,rgba(0,0,0,.92) 16%,#000 21%,#000 79%,rgba(0,0,0,.92) 84%,rgba(0,0,0,.72) 88.5%,rgba(0,0,0,.45) 92.5%,rgba(0,0,0,.2) 96%,transparent 99%)}
[data-theme="light"] .fx-fente{--fx-fente-lampe:color-mix(in srgb,var(--action) 62%,#ff8a3a);--fx-fente-bande:color-mix(in srgb,var(--fx-fente-lampe) 46%,var(--bg));--fx-fente-mur:color-mix(in srgb,var(--fx-fente-lampe) 60%,var(--bg));--fx-fente-rase:color-mix(in srgb,var(--fx-fente-lampe) 40%,transparent);--fx-fente-plus:#3a2206}
.fx-fente [data-fx-liste]{position:relative;isolation:isolate}
.fx-fente [data-fx-ligne]{position:relative;z-index:1}
.fx-fente-ici{cursor:pointer}
.fx-fente-jour{all:unset;box-sizing:border-box;position:absolute;left:0;top:0;width:100%;height:var(--h,0px);z-index:2;pointer-events:none;opacity:var(--l,0)}
.fx-fente-jour i{position:absolute;display:block}
.fx-fente-jour i{-webkit-mask:var(--fx-fente-bouts);mask:var(--fx-fente-bouts)}
.fx-fente-jour .fx-fond{inset:0;background:linear-gradient(var(--fx-fente-mur),var(--fx-fente-bande) 38%,var(--fx-fente-bande) 62%,var(--fx-fente-mur))}
.fx-fente-jour .fx-fente-haut,.fx-fente-jour .fx-fente-bas{left:0;right:0;height:calc(var(--e,14px) * .6);opacity:var(--f,1);background:linear-gradient(var(--sens),var(--fx-fente-rase),color-mix(in srgb,var(--fx-fente-rase) 42%,transparent) 32%,color-mix(in srgb,var(--fx-fente-rase) 12%,transparent) 66%,transparent)}
.fx-fente-jour .fx-fente-haut{bottom:100%;--sens:0deg}.fx-fente-jour .fx-fente-bas{top:100%;--sens:180deg}
.fx-fente-jour svg{position:absolute;left:50%;top:50%;width:calc(var(--e,14px) * .89);height:calc(var(--e,14px) * .89);transform:translate(-50%,-50%);opacity:var(--p,0);fill:none;stroke:var(--fx-fente-plus);stroke-width:2;stroke-linecap:round}
.fx-fente-jour:focus-visible{outline:2px solid var(--text-strong);outline-offset:4px;border-radius:4px}
`;

const borner = (a, b = 0, c = 1) => Math.max(b, Math.min(c, a));
const doux = (a) => a * a * (3 - 2 * a);

export const effet = {
  id: "fente-d-insertion",
  version: 1,
  nom: "Fente d'insertion",
  famille: "lumière",
  resume: "Entre deux lignes, une fente s'entrouvre et la lumière qui en sort montre où l'on peut insérer.",
  role: "Offrir l'insertion à l'endroit exact où elle se fera, sans bouton permanent ni ligne bleue, et voir la nouvelle ligne en sortir.",
  usages: ["Blocs d'un éditeur", "Étapes d'un scénario ou d'une automatisation", "Liste de tâches ou de plans"],
  origine: "sHADEX",
  themes: ["sombre", "clair"],
  cibles: ["[data-fx-liste]", "[data-fx-ligne]", "événement fx-inserer (detail.index, detail.ligne à fournir)"],
  icone: '<rect x="3" y="2.5" width="18" height="5.2" rx="1.5"/><rect x="3" y="16.3" width="18" height="5.2" rx="1.5"/><path d="M12 9.8v4.4M9.8 12h4.4M3.5 12h2M18.5 12h2"/>',
  parametres: [
    { cle: "ecart", nom: "Ouverture de la fente", type: "plage", min: 8, max: 28, pas: 1, defaut: 18, unite: "px" },
    { cle: "zone", nom: "Zone sensible", type: "plage", min: 6, max: 30, pas: 1, defaut: 14, unite: "px" },
    { cle: "lumiere", nom: "Lumière sur les tranches", type: "plage", min: 0.2, max: 1, pas: 0.05, defaut: 0.9 },
    { cle: "duree", nom: "Sortie de la ligne", type: "plage", min: 250, max: 700, pas: 10, defaut: 520, unite: "ms" },
  ],
  cout: { repos: "Aucun calcul.", actif: "Un transform par ligne et quelques variables CSS par image, pendant l'ouverture et l'insertion.", gpu: "Faible : des dégradés sur la fente seulement." },
  mouvementReduit: "La fente s'éclaire sans mouvement et la ligne neuve apparaît en place.",
  swift: { piste: "SwiftUI : .onContinuousHover donne l'interstice visé ; les lignes prennent un .offset(y:) animé par .spring(response: 0.3, dampingFraction: 0.85) et un Canvas entre elles peint un RadialGradient, avec un .overlay en .blendMode(.plusLighter) sur les tranches. La ligne neuve entre par une Transition qui anime un clipShape depuis le milieu.", fichier: "swiftui.swift" },
  textes: {
    en: { nom: "Insertion slit", resume: "Between two rows a slit opens, and the light coming out shows where you can insert.", role: "Offer insertion exactly where it will happen, with no permanent button or blue line, and see the new row come out of it.", usages: ["Blocks in an editor", "Steps of a scenario or automation", "Task or shot list"], cout: { repos: "No work.", actif: "One transform per row and a few CSS variables per frame, while opening and inserting.", gpu: "Low: gradients on the slit only." }, mouvementReduit: "The slit lights up without moving and the new row appears in place.", parametres: { ecart: "Slit opening", zone: "Sensitive area", lumiere: "Light on the edges", duree: "Row entrance" } },
    es: { nom: "Ranura de inserción", resume: "Entre dos filas se abre una ranura, y la luz que sale muestra dónde se puede insertar.", role: "Ofrecer la inserción en el punto exacto donde ocurrirá, sin botón permanente ni línea azul, y ver salir de ahí la nueva fila.", usages: ["Bloques de un editor", "Pasos de un guion o una automatización", "Lista de tareas o de planos"], cout: { repos: "Sin cálculo.", actif: "Una transformación por fila y algunas variables CSS por fotograma, al abrir y al insertar.", gpu: "Bajo: degradados solo en la ranura." }, mouvementReduit: "La ranura se ilumina sin moverse y la fila nueva aparece en su sitio.", parametres: { ecart: "Apertura de la ranura", zone: "Zona sensible", lumiere: "Luz en los cantos", duree: "Salida de la fila" } },
    it: { nom: "Fessura di inserimento", resume: "Tra due righe si apre una fessura, e la luce che ne esce mostra dove si può inserire.", role: "Offrire l'inserimento nel punto esatto in cui avverrà, senza pulsante fisso né linea blu, e vedere uscire da lì la nuova riga.", usages: ["Blocchi di un editor", "Passi di uno scenario o di un'automazione", "Elenco di attività o di inquadrature"], cout: { repos: "Nessun calcolo.", actif: "Una trasformazione per riga e alcune variabili CSS per fotogramma, durante l'apertura e l'inserimento.", gpu: "Basso: sfumature solo sulla fessura." }, mouvementReduit: "La fessura si illumina senza muoversi e la nuova riga appare al suo posto.", parametres: { ecart: "Apertura della fessura", zone: "Zona sensibile", lumiere: "Luce sui bordi", duree: "Uscita della riga" } },
  },
  vue: {
    html: `<div class="fi-liste" data-fx-liste data-fx-limite="6">${[[46, 30], [62, 38], [38, 26], [54, 34]].map(([a, b]) => `<div class="fi-ligne" data-fx-ligne><b></b><span><i style="width:${a}%"></i><i style="width:${b}%"></i></span></div>`).join("")}</div>`,
    css: `.vg-fente-d-insertion{font-size:9.2px}.vg-fente-d-insertion.grande{font-size:20px}
.vg-fente-d-insertion .fi-liste{display:flex;flex-direction:column;gap:.28em;width:21.5em}
.vg-fente-d-insertion .fi-ligne{display:flex;align-items:center;gap:1em;height:2.75em;padding:0 1.1em;border-radius:.6em;background-color:var(--surface-raised);--tiede:color-mix(in srgb,var(--fx-fente-lampe,transparent) calc(var(--fx-fente-chaud,0) * 30%),transparent);background-image:linear-gradient(90deg,transparent,var(--tiede) 18%,var(--tiede) 82%,transparent);box-shadow:inset 0 .05em 0 rgba(255,255,255,.07),0 .14em 0 color-mix(in srgb,var(--surface-raised) 58%,#000)}
[data-theme="light"] .vg-fente-d-insertion .fi-ligne{box-shadow:inset 0 .05em 0 #fff,0 .14em 0 color-mix(in srgb,var(--surface-raised) 80%,#4a3510)}
.vg-fente-d-insertion b{flex:none;width:.95em;height:.95em;border-radius:.3em;background:var(--text-muted);opacity:.55}
.vg-fente-d-insertion span{flex:1;display:flex;flex-direction:column;gap:.36em}
.vg-fente-d-insertion .fi-ligne i{height:.36em;border-radius:1em;background:var(--text-muted);opacity:.6}
.vg-fente-d-insertion .fi-ligne i+i{height:.3em;opacity:.3}`,
    repos: (racine) => racine.dispatchEvent(new CustomEvent("fx-fente-repos")),
    jouer: (racine) => racine.dispatchEvent(new CustomEvent("fx-fente-scenario")),
    force: { ecart: 11, zone: 8 },
  },

  monter(racine, reglages, ctx) {
    const liberer = injecter("fx-fente-d-insertion-css", CSS);
    racine.classList.add("fx-fente");
    let r = { ...reglages };
    const liste = racine.querySelector("[data-fx-liste]");
    const neuves = []; // lignes ajoutées par l'effet, de la plus ancienne à la plus récente
    const lignes = () => Array.from(liste.querySelectorAll("[data-fx-ligne]:not([data-fx-part])"));
    let fentes = []; // une par interstice : { el, o: ouverture, l: lumière, v: vitesse }
    let visee = -1, flip = null, image = 0, avant = 0, suite = [], fige = false;

    const jour = () => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "fx-fente-jour";
      b.setAttribute("aria-label", "+");
      b.innerHTML = '<i class="fx-fond"></i><i class="fx-fente-haut"></i><i class="fx-fente-bas"></i><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1.5v13M1.5 8h13"/></svg>';
      return { el: b, o: 0, v: 0, l: 0 };
    };
    const ajuster = () => {
      const n = Math.max(0, lignes().length - 1);
      while (fentes.length < n) { const f = jour(); fentes.push(f); liste.append(f.el); }
      while (fentes.length > n) fentes.pop().el.remove();
    };
    ajuster();

    /** place les lignes puis glisse chaque fente exactement dans l'espace qui les sépare */
    const disposer = () => {
      const rang = lignes(), base = rang.map((l) => ({ t: l.offsetTop, h: l.offsetHeight }));
      const q = flip ? doux(flip.a) : 1;
      const haut = base.map((b, i) => {
        let d = flip ? (flip.d.get(rang[i]) ?? 0) * (1 - q) : 0;
        fentes.forEach((f, j) => { d += (i <= j ? -0.5 : 0.5) * f.o * r.ecart; });
        return b.t + d;
      });
      rang.forEach((l, i) => {
        const d = haut[i] - base[i].t;
        if (Math.abs(d) > 0.01) l.style.transform = `translateY(${d.toFixed(2)}px)`;
        else l.style.removeProperty("transform");
      });
      const espace = (a, b) => ({ de: haut[a] + base[a].h, a: haut[b] });
      if (flip) {
        // la ligne neuve n'est visible que dans l'espace déjà ouvert ; celle qui part se referme de la même façon
        const decouper = (el, e, h, jeu) => {
          const vu = borner(e.a - e.de - jeu * 2, 0, h), c = (h - vu) / 2;
          el.style.clipPath = vu >= h - 0.5 ? "none" : `inset(${c.toFixed(2)}px 0 round ${Math.min(vu / 2, flip.rayon).toFixed(2)}px)`;
          return (e.a + e.de) / 2 - h / 2;
        };
        const i = rang.indexOf(flip.neuve);
        if (i > 0) {
          const e = espace(i - 1, i + 1), h = base[i].h;
          const y = decouper(flip.neuve, e, h, flip.jeu + (1 - borner(flip.a * 3)) * r.ecart * 0.35);
          flip.neuve.style.transform = `translateY(${(y - base[i].t).toFixed(2)}px)`;
          flip.neuve.style.setProperty("--fx-fente-chaud", (1 - doux(borner(flip.a * 1.15 - 0.15))).toFixed(3));
          haut[i] = y;
          base[i] = { t: base[i].t, h };
          flip.vu = Math.min(h, Math.max(0, e.a - e.de - flip.jeu * 2));
        }
        if (flip.part) {
          const a = rang.indexOf(flip.part.a), b = rang.indexOf(flip.part.b);
          if (a >= 0 && b >= 0) {
            const y = decouper(flip.part.el, espace(a, b), flip.part.h, flip.jeu);
            flip.part.el.style.transform = `translateY(${y.toFixed(2)}px)`;
            flip.part.el.style.opacity = (1 - q).toFixed(3);
          }
        }
      }
      const iN = flip ? rang.indexOf(flip.neuve) : -1;
      fentes.forEach((f, j) => {
        let de = haut[j] + base[j].h, a = haut[j + 1];
        // la fente s'arrête au bord visible de la ligne qui sort
        if (iN > 0 && (j === iN || j === iN - 1)) { const c = (base[iN].h - flip.vu) / 2; if (j === iN) de -= c; else a += c; }
        const s = f.el.style, l = f.l * r.lumiere;
        s.setProperty("--h", `${Math.max(0, a - de).toFixed(2)}px`);
        s.transform = `translateY(${de.toFixed(2)}px)`;
        s.setProperty("--l", l < 0.004 ? "0" : Math.min(1, f.l * 1.15).toFixed(3));
        s.setProperty("--f", r.lumiere.toFixed(2));
        s.setProperty("--p", doux(borner((f.o - 0.45) / 0.45)).toFixed(3));
        s.setProperty("--e", `${r.ecart}px`);
      });
    };

    const arreter = () => { cancelAnimationFrame(image); image = 0; };
    const animer = () => { if (!image) { avant = 0; image = requestAnimationFrame(pas); } };
    function pas(t) {
      const debut = performance.now();
      const dt = avant ? borner((t - avant) / 1000, 0.004, 0.034) : 1 / 60;
      avant = t;
      let bouge = false;
      if (flip) {
        flip.a = borner((t - (flip.t0 ??= t)) / r.duree);
        bouge = true;
      }
      fentes.forEach((f, j) => {
        const but = j === visee && !flip ? 1 : 0;
        for (let n = 0; n < 3; n++) { f.v += ((but - f.o) * 340 - f.v * 31) * dt / 3; f.o += f.v * dt / 3; }
        const lum = flip?.feux.includes(f) ? 1 - doux(borner(flip.a * 1.5 - 0.5)) : but;
        f.l += (lum - f.l) * (1 - Math.exp(-dt / (lum > f.l ? 0.07 : 0.1)));
        if (Math.abs(but - f.o) > 0.002 || Math.abs(f.v) > 0.01 || Math.abs(lum - f.l) > 0.004) bouge = true;
        else { f.o = but; f.v = 0; f.l = lum; }
      });
      disposer();
      if (flip?.a === 1) finir();
      ctx.compter(performance.now() - debut);
      image = bouge ? requestAnimationFrame(pas) : 0;
    }
    /** termine l'insertion en cours et rend leurs styles aux lignes */
    const finir = () => {
      if (!flip) return;
      flip.neuve?.style.removeProperty("clip-path");
      flip.neuve?.style.removeProperty("--fx-fente-chaud");
      flip.part?.el.remove();
      flip = null;
      disposer();
    };
    const viser = (j) => {
      if (j === visee) return;
      visee = j;
      liste.classList.toggle("fx-fente-ici", j >= 0);
      if (ctx.mouvementReduit()) { arreter(); finir(); fentes.forEach((f, i) => { f.o = 0; f.v = 0; f.l = i === j ? 1 : 0; }); disposer(); }
      else animer();
    };

    /** insère une ligne dans la fente j (et retire la plus ancienne ajoutée si la limite est atteinte) */
    const changer = (j, retirer) => {
      finir();
      const avantRang = lignes();
      const haut = new Map(avantRang.map((l) => [l, liste.offsetTop + l.offsetTop]));
      let neuve = null, part = null;
      if (retirer) {
        const i = avantRang.indexOf(retirer);
        const el = retirer.cloneNode(true), h = retirer.offsetHeight;
        el.setAttribute("data-fx-part", "");
        el.style.cssText += `;position:absolute;left:${retirer.offsetLeft}px;top:0;width:${retirer.offsetWidth}px;height:${h}px;margin:0;z-index:0`;
        part = { el, h, a: avantRang[i - 1], b: avantRang[i + 1] };
        neuves.splice(neuves.indexOf(retirer), 1);
      }
      if (j >= 0) {
        const detail = { index: j + 1, ligne: null };
        const oui = racine.dispatchEvent(new CustomEvent("fx-inserer", { detail, bubbles: true, cancelable: true }));
        if (!oui) return;
        neuve = detail.ligne ?? avantRang[j].cloneNode(true);
        for (const k of ["transform", "clip-path", "--fx-fente-chaud"]) neuve.style.removeProperty(k);
        avantRang[j].after(neuve);
        neuves.push(neuve);
        if (part && part.a === avantRang[j]) part.a = neuve; // la ligne qui part était juste dessous
        if (retirer === avantRang[j]) part.b = neuve; // ou juste dessus
      }
      if (retirer) { retirer.remove(); liste.append(part.el); }
      // les fentes suivent leurs lignes : on garde l'ouverture de celle d'où sort la ligne
      const etat = j >= 0 ? { o: fentes[j].o, l: Math.max(fentes[j].l, 0.9) } : null;
      ajuster();
      fentes.forEach((f) => { f.o = 0; f.v = 0; f.l = 0; });
      const rang = lignes(), d = new Map();
      const i = neuve ? rang.indexOf(neuve) : -1;
      rang.forEach((l, k) => {
        if (l === neuve) return;
        // écart entre l'ancienne et la nouvelle place, fente ouverte comprise
        const ouv = etat ? etat.o * r.ecart * (k < i ? -0.5 : 0.5) : 0;
        d.set(l, haut.get(l) + ouv - liste.offsetTop - l.offsetTop);
      });
      const feux = i > 0 ? [fentes[i - 1], fentes[i]] : [];
      feux.forEach((f) => { f.l = etat.l; });
      visee = -1;
      liste.classList.remove("fx-fente-ici");
      if (ctx.mouvementReduit()) { part?.el.remove(); feux.forEach((f) => { f.l = 0; }); disposer(); return; }
      const jeu = rang.length > 1 ? Math.max(0, rang[1].offsetTop - rang[0].offsetTop - rang[0].offsetHeight) : 0;
      flip = { a: 0, d, neuve, part, feux, jeu, vu: 0, rayon: parseFloat(getComputedStyle(rang[0]).borderTopLeftRadius) || 0 };
      disposer();
      animer();
    };
    const inserer = (j) => {
      const limite = Number(liste.dataset.fxLimite) || Infinity;
      changer(j, lignes().length >= limite ? neuves[0] : null);
    };

    /* curseur : l'interstice le plus proche, si l'on en est assez près */
    const cible = (e) => {
      const b = liste.getBoundingClientRect(), z = liste.offsetHeight / (b.height || 1), y = (e.clientY - b.top) * z;
      if (flip) return -1;
      const rang = lignes();
      let mieux = -1, d = Infinity;
      for (let j = 0; j < rang.length - 1; j++) {
        const m = (rang[j].offsetTop + rang[j].offsetHeight + rang[j + 1].offsetTop) / 2, e2 = Math.abs(y - m);
        if (e2 < d && e2 < r.zone + (j === visee ? r.ecart / 2 : 0)) { d = e2; mieux = j; }
      }
      return mieux;
    };
    const taire = () => { suite.forEach(clearTimeout); suite = []; };
    const ecoute = new AbortController();
    const o = { signal: ecoute.signal };
    racine.addEventListener("pointermove", (e) => {
      if (suite.length) return; // la démonstration n'est interrompue que par un clic
      const j = cible(e);
      if (fige && j < 0) return; // l'état d'accueil reste ouvert tant qu'on ne vise rien
      fige = false;
      viser(j);
    }, o);
    racine.addEventListener("pointerleave", () => { if (!suite.length && !fige) viser(-1); }, o);
    liste.addEventListener("click", (e) => {
      const bouton = e.target.closest(".fx-fente-jour");
      const auto = suite.length > 0;
      taire();
      fige = false;
      const j = bouton && e.detail === 0 ? fentes.findIndex((f) => f.el === bouton) : cible(e);
      if (j >= 0) { inserer(j); if (bouton) lignes()[j + 1]?.focus?.(); }
      else if (auto) viser(-1);
    }, o);
    liste.addEventListener("focusin", (e) => {
      const j = fentes.findIndex((f) => f.el === e.target);
      if (j >= 0 && e.target.matches(":focus-visible")) { taire(); fige = false; viser(j); }
    }, o);
    liste.addEventListener("focusout", (e) => { if (e.target.closest(".fx-fente-jour") && !flip) viser(-1); }, o);

    const repos = () => {
      if (!liste.offsetHeight) return;
      const j = Math.min(1, fentes.length - 1);
      visee = j;
      fentes.forEach((f, i) => { f.o = i === j && !ctx.mouvementReduit() ? 1 : 0; f.v = 0; f.l = i === j ? 1 : 0; });
      fige = true;
      disposer();
    };
    racine.addEventListener("fx-fente-repos", repos, o);

    /** la fente se promène d'un interstice à l'autre, puis on clique : une ligne sort */
    const scenario = () => {
      taire();
      arreter();
      finir();
      fige = false;
      if (ctx.mouvementReduit()) { while (neuves.length) neuves.pop().remove(); ajuster(); repos(); return; }
      const retour = neuves.length ? r.duree + 40 : 0;
      if (neuves.length > 1) { neuves.splice(1).forEach((l) => l.remove()); ajuster(); disposer(); }
      if (neuves.length) changer(-1, neuves[0]);
      const plan = [[0, () => viser(0)], [430, () => viser(1)], [860, () => viser(2)], [1420, () => inserer(2)], [1420 + r.duree + 330, () => { fige = true; viser(1); }]];
      plan.forEach(([ms, f], i) => suite.push(setTimeout(() => { f(); if (i === plan.length - 1) suite = []; }, retour + ms)));
    };
    racine.addEventListener("fx-fente-scenario", scenario, o);
    const taille = new ResizeObserver(() => { if (!flip) disposer(); });
    taille.observe(liste);

    return {
      regler(n) { r = { ...r, ...n }; if (!image) disposer(); },
      rejouer: scenario,
      detruire() {
        taire();
        arreter();
        ecoute.abort();
        taille.disconnect();
        flip?.part?.el.remove();
        flip = null;
        neuves.forEach((l) => l.remove());
        fentes.forEach((f) => f.el.remove());
        lignes().forEach((l) => { for (const k of ["transform", "clip-path", "--fx-fente-chaud"]) l.style.removeProperty(k); });
        liste.classList.remove("fx-fente-ici");
        racine.classList.remove("fx-fente");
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
