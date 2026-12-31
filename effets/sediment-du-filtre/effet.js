/**
 * sediment-du-filtre : filtrer ne fait pas disparaître. Ce qui est écarté tombe et se tasse au fond du panneau,
 * une strate par élément, à sa couleur : on voit combien, et de quelle sorte.
 * Le fond est un vrai tas : chaque élément y ajoute un profil de hauteur, étroit au contact puis étalé jusqu'aux
 * bords, à volume presque constant. Les profils s'additionnent, donc aucun vide ne peut s'ouvrir entre deux strates.
 * Une strate survolée s'épaissit et montre ce qu'elle contient ; un clic la fait remonter dans la grille.
 * Longueurs en unités de scène, multipliées par --fx-sed-u.
 */

const CSS = `
.fx-sediment [data-fx-bac]{position:relative;overflow:hidden}
.fx-sediment [data-fx-element]{position:absolute;left:0;top:0;margin:0;padding:0;border:0;display:grid;place-items:center;overflow:hidden;cursor:default}
.fx-sediment [data-fx-element].fx-sed-strate{cursor:pointer;background:none}
.fx-sediment .fx-sed-fond{position:absolute;inset:0;width:100%;height:100%;z-index:2;pointer-events:none}
.fx-sediment .fx-sed-fond path{fill:var(--fx-sed-teinte,var(--text-muted))}
.fx-sediment [data-fx-element]:focus-visible{outline:none;box-shadow:inset 0 0 0 2px var(--action)}
.fx-sediment [data-fx-filtre]:focus-visible{outline:2px solid var(--action);outline-offset:2px}
`;
const borner = (a, m = 0, M = 1) => Math.max(m, Math.min(M, a));
const doux = (t) => t * t * (3 - 2 * t);
const sortie = (t) => 1 - (1 - t) ** 3;
const rampe = (u) => doux(borner((u + 1) / 2));
const entre = (a, b, t) => a + (b - a) * t;

/* disposition, en unités de scène */
const L = 226, H = 160, MARGE = 14, HAUT = 38, COLONNES = 4, ECART = 7, TUILE = 26, EPAISSEUR = 3.6, OUVERTE = 15;
const LARGE = (L - 2 * MARGE - ECART * (COLONNES - 1)) / COLONNES;
const PLEINE = { w: 4 * L, s: 60 }; // profil d'une strate étalée : plus large que le bac, donc uniforme
const NS = "http://www.w3.org/2000/svg";

export const effet = {
  id: "sediment-du-filtre",
  version: 1,
  nom: "Sédiment du filtre",
  famille: "données",
  labo: true,
  resume: "Ce qu'un filtre écarte tombe et se tasse au fond, en fines strates.",
  role: "Garder sous les yeux ce qu'un filtre a écarté : combien, de quelle sorte, et le remonter d'un clic sans tout défiltrer.",
  usages: ["Bibliothèque de médias", "Résultats de recherche", "Liste de tâches"],
  origine: "sHADEX",
  themes: ["sombre", "clair"],
  cibles: ["[data-fx-bac]", "[data-fx-element] (data-sorte)", "[data-fx-filtre]", "[data-fx-reste]"],
  icone: '<rect x="4" y="3" width="6" height="6" rx="1.3"/><path d="M17 3v6M14.5 6.5L17 9l2.5-2.5"/><path d="M3 14c3-1 6 1 9 0s6-1 9 0M3 17.5c3-1 6 1 9 0s6-1 9 0M3 21h18"/>',
  parametres: [
    { cle: "gravite", nom: "Gravité", type: "plage", min: 0.4, max: 2, pas: 0.1, defaut: 1 },
    { cle: "decalage", nom: "Décalage entre chutes", type: "plage", min: 0, max: 0.14, pas: 0.01, defaut: 0.06, unite: "s" },
    { cle: "relief", nom: "Irrégularité des strates", type: "plage", min: 0, max: 1, pas: 0.1, defaut: 0.6 },
  ],
  cout: { repos: "Aucun calcul.", actif: "Position des tuiles et profil des strates (un petit SVG), à chaque image, le temps de la chute.", gpu: "Faible. Au-delà d'une centaine d'éléments, regrouper les strates par sorte." },
  mouvementReduit: "Les éléments écartés prennent directement leur place dans les strates.",
  swift: { piste: "SwiftUI : matchedGeometryEffect entre la grille (LazyVGrid) et une pile de strates (VStack(spacing: 0)), avec une animation par clés (keyframeAnimator) : chute en CubicKeyframe, puis écrasement. .onHover change la hauteur de la strate, .onTapGesture retire l'élément du filtre.", fichier: "swiftui.swift" },
  textes: {
    en: { nom: "Filter sediment", resume: "What a filter leaves out falls and settles at the bottom, in thin layers.", role: "Keep what a filter set aside in view: how many, of what kind, and bring one back with a click without clearing the filter.", usages: ["Media library", "Search results", "Task list"], cout: { repos: "No work.", actif: "Tile positions and layer profiles (one small SVG), each frame, for the time of the fall.", gpu: "Low. Beyond a hundred items, group layers by kind." }, mouvementReduit: "Items left out go straight to their layer.", parametres: { gravite: "Gravity", decalage: "Delay between falls", relief: "Layer roughness" } },
    es: { nom: "Sedimento del filtro", resume: "Lo que un filtro descarta cae y se asienta en el fondo, en finas capas.", role: "Mantener a la vista lo que un filtro ha apartado: cuánto, de qué tipo, y recuperarlo con un clic sin quitar el filtro.", usages: ["Biblioteca multimedia", "Resultados de búsqueda", "Lista de tareas"], cout: { repos: "Sin cálculo.", actif: "Posición de las fichas y perfil de las capas (un pequeño SVG), en cada fotograma, mientras caen.", gpu: "Bajo. A partir de un centenar de elementos, agrupar las capas por tipo." }, mouvementReduit: "Los elementos descartados ocupan directamente su sitio en las capas.", parametres: { gravite: "Gravedad", decalage: "Desfase entre caídas", relief: "Irregularidad de las capas" } },
    it: { nom: "Sedimento del filtro", resume: "Ciò che un filtro scarta cade e si deposita sul fondo, in strati sottili.", role: "Tenere sotto gli occhi ciò che un filtro ha messo da parte: quanti, di che tipo, e recuperarne uno con un clic senza togliere il filtro.", usages: ["Libreria multimediale", "Risultati di ricerca", "Elenco di attività"], cout: { repos: "Nessun calcolo.", actif: "Posizione delle tessere e profilo degli strati (un piccolo SVG), a ogni fotogramma, per il tempo della caduta.", gpu: "Basso. Oltre un centinaio di elementi, raggruppare gli strati per tipo." }, mouvementReduit: "Gli elementi scartati vanno subito al loro posto negli strati.", parametres: { gravite: "Gravità", decalage: "Ritardo tra le cadute", relief: "Irregolarità degli strati" } },
  },
  vue: {
    html: (() => {
      const F = { a: '<circle cx="8" cy="8" r="5.5"/>', b: '<rect x="3" y="3" width="10" height="10" rx="2.2"/>', c: '<path d="M8 2.6l5.9 10.3H2.1z" stroke-linejoin="round"/>' };
      const glyphe = (s) => `<svg viewBox="0 0 16 16" aria-hidden="true">${F[s]}</svg>`;
      return `<div class="sf-bac" data-fx-bac><div class="sf-filtres" role="group">${["a", "b", "c"].map((s) => `<button type="button" data-fx-filtre="${s}" class="sf-${s}" aria-pressed="false">${glyphe(s)}</button>`).join("")}</div><b class="sf-reste" data-fx-reste></b>${[..."abcaabcbabca"].map((s, i) => `<button type="button" tabindex="-1" data-fx-element data-sorte="${s}" class="sf-${s} sf-n${i % 3}">${glyphe(s)}</button>`).join("")}</div>`;
    })(),
    css: `.vg-sediment-du-filtre:not(.grande) .sf-bac{pointer-events:none}
.vg-sediment-du-filtre{--sf-a:#c89a5c;--sf-b:#8b9a7a;--sf-c:#9a7889}
[data-theme="light"] .vg-sediment-du-filtre{--sf-a:#c08a42;--sf-b:#7e8d69;--sf-c:#8f6a7c}
.vg-sediment-du-filtre .sf-a{--c:var(--sf-a)}.vg-sediment-du-filtre .sf-b{--c:var(--sf-b)}.vg-sediment-du-filtre .sf-c{--c:var(--sf-c)}
.vg-sediment-du-filtre .sf-bac{--fx-sed-u:1;width:calc(${L}px*var(--fx-sed-u));height:calc(${H}px*var(--fx-sed-u));border-radius:calc(14px*var(--fx-sed-u));background:var(--surface);box-shadow:0 0 0 1px var(--border)}
.vg-sediment-du-filtre.grande .sf-bac{--fx-sed-u:2.12}
.vg-sediment-du-filtre .sf-filtres{position:absolute;left:calc(${MARGE}px*var(--fx-sed-u));top:calc(11px*var(--fx-sed-u));display:flex;gap:calc(4px*var(--fx-sed-u))}
.vg-sediment-du-filtre .sf-filtres button{display:grid;place-items:center;width:calc(24px*var(--fx-sed-u));height:calc(17px*var(--fx-sed-u));padding:0;border:0;border-radius:99px;background:transparent;box-shadow:inset 0 0 0 1px var(--border-strong);color:var(--c);cursor:pointer;transition:background .2s ease,box-shadow .2s ease}
.vg-sediment-du-filtre .sf-filtres button[aria-pressed=true]{background:var(--control-strong);box-shadow:inset 0 0 0 calc(.7px + .4px*var(--fx-sed-u)) var(--c)}
.vg-sediment-du-filtre .sf-filtres svg{width:calc(9px*var(--fx-sed-u));height:calc(9px*var(--fx-sed-u));fill:currentColor}
.vg-sediment-du-filtre .sf-n0{--fx-sed-teinte:var(--c)}.vg-sediment-du-filtre .sf-n1{--fx-sed-teinte:color-mix(in srgb,var(--c) 88%,#000)}.vg-sediment-du-filtre .sf-n2{--fx-sed-teinte:color-mix(in srgb,var(--c) 88%,#fff)}
.vg-sediment-du-filtre [data-fx-element]{background:var(--fx-sed-teinte);color:#fff}
.vg-sediment-du-filtre [data-fx-element] svg{width:var(--fx-sed-g,12px);height:var(--fx-sed-g,12px);fill:currentColor;opacity:var(--fx-sed-v,.5)}
.vg-sediment-du-filtre .sf-reste{position:absolute;right:calc(${MARGE}px*var(--fx-sed-u));font-size:calc(4px + 7px*var(--fx-sed-u));line-height:1;font-weight:650;font-variant-numeric:tabular-nums;color:var(--text-muted)}`,
  },

  monter(racine, reglages, ctx) {
    const liberer = injecter("fx-sediment-css", CSS);
    racine.classList.add("fx-sediment");
    let r = { ...reglages };
    const bac = racine.querySelector("[data-fx-bac]");
    const filtres = Array.from(racine.querySelectorAll("[data-fx-filtre]"));
    const compte = racine.querySelector("[data-fx-reste]");
    let g = 41;
    const hasard = () => ((g = (g * 16807) % 2147483647) / 2147483647);
    const fond = document.createElementNS(NS, "svg");
    fond.setAttribute("class", "fx-sed-fond");
    fond.setAttribute("viewBox", `0 0 ${L} ${H}`);
    fond.setAttribute("aria-hidden", "true");
    const origine = Array.from(racine.querySelectorAll("[data-fx-element]"), (e) => e.getAttribute("style") ?? "");
    const elements = Array.from(racine.querySelectorAll("[data-fx-element]"), (e, i) => {
      const trace = document.createElementNS(NS, "path");
      trace.setAttribute("class", e.className);
      return {
        e, i, trace, sorte: e.dataset.sorte, dessus: false, // dessus : rappelé à la main malgré le filtre
        x: 0, y: 0, a: 0, vol: null, // la tuile, dans la grille ou en l'air
        tas: null, // sa part du fond : { cx, w, s, h, f } ; f suit l'étalement, puis vaut 1
        roulis: (hasard() - 0.5) * 0.2,
        phase: [hasard() * 6.28, hasard() * 6.28, 0.7 + hasard() * 0.5], // relief du dessus de la strate
      };
    });
    bac.appendChild(fond);
    let u = 1, filtre = null, visee = null, image = 0, avant = 0, minuteurs = [];
    let ordre = []; // éléments du fond, du bas vers le haut (y compris ceux qui tombent ou s'en vont)

    const grille = (k) => ({ x: MARGE + (k % COLONNES) * (LARGE + ECART), y: HAUT + Math.floor(k / COLONNES) * (TUILE + ECART) });
    const profil = (t, x) => rampe((x - t.cx + t.w / 2) / t.s) * rampe((t.cx + t.w / 2 - x) / t.s);
    const hauteur = (q, x) => (q.tas ? q.tas.h * profil(q.tas, x) : 0);
    /** niveau du fond à l'abscisse x, sous l'élément q (ou tout en haut) */
    const niveau = (x, q) => { let n = 0; for (const k of ordre) { if (k === q) break; n += hauteur(k, x); } return n; };
    /** hauteur d'un profil qui contient l'aire voulue, une fois coupé par les parois */
    const base = (t) => { let i = 0; for (let k = 0; k < 40; k++) i += profil(t, ((k + 0.5) / 40) * L); return Math.max(1, (i * L) / 40); };
    const remplir = (t, aire) => aire / base(t);
    /** la plus haute strate est peinte la première : l'ordre des tracés suit celui du fond */
    const empiler = () => [...ordre].reverse().forEach((q) => fond.appendChild(q.trace));

    /** les strates, de la plus haute à la plus basse : chacune est peinte jusqu'au fond, la suivante la recouvre */
    const peindreFond = () => {
      const xs = Array.from({ length: 41 }, (_, k) => (k / 40) * L);
      for (const { tas: t } of ordre) if (t && t.s < 40) for (const c of [-1, 1]) for (const d of [-1, -0.6, -0.25, 0.25, 0.6, 1]) { const x = t.cx + (c * t.w) / 2 + d * t.s; if (x > 0 && x < L) xs.push(x); }
      xs.sort((a, b) => a - b);
      const cumul = xs.map(() => 0);
      for (const q of elements) if (!ordre.includes(q) || !q.tas) q.trace.setAttribute("d", "");
      for (const q of ordre) {
        if (!q.tas) continue;
        const [p1, p2, f] = q.phase;
        const pts = xs.map((x, k) => {
          const h = hauteur(q, x);
          cumul[k] += h;
          const grain = (Math.sin(x * 0.045 * f + p1) * 0.6 + Math.sin(x * 0.11 * f + p2) * 0.4) * 0.95 * r.relief * q.tas.f * Math.min(1, h / EPAISSEUR);
          return `${x.toFixed(2)} ${(H - cumul[k] + grain).toFixed(2)}`;
        });
        q.trace.setAttribute("d", `M-1 ${H + 1}L-1 ${pts[0].split(" ")[1]}L${pts.join("L")}L${L + 1} ${pts.at(-1).split(" ")[1]}V${H + 1}Z`);
      }
    };

    const dessiner = () => {
      peindreFond();
      for (const q of elements) {
        const s = q.e.style, posee = q.tas && !q.vol;
        q.e.classList.toggle("fx-sed-strate", !!posee);
        if (posee) {
          // la strate est peinte dans le fond ; le bouton, transparent, en épouse la place
          const h = q.tas.h, bas = niveau(L / 2, q);
          s.width = `${(L * u).toFixed(2)}px`;
          s.height = `${(h * u).toFixed(2)}px`;
          s.transform = `translateY(${((H - bas - h) * u).toFixed(2)}px)`;
          s.borderRadius = "0";
          s.setProperty("--fx-sed-v", (0.55 * borner((h - 6) / 7) * q.tas.f).toFixed(3));
          s.setProperty("--fx-sed-g", `${(9 * u).toFixed(1)}px`);
          s.zIndex = "4";
        } else {
          s.width = `${(LARGE * u).toFixed(2)}px`;
          s.height = `${(TUILE * u).toFixed(2)}px`;
          s.transform = `translate(${(q.x * u).toFixed(2)}px,${(q.y * u).toFixed(2)}px) rotate(${q.a.toFixed(4)}rad)`;
          s.borderRadius = `${(5.5 * u).toFixed(2)}px`;
          s.setProperty("--fx-sed-v", "0.5");
          s.setProperty("--fx-sed-g", `${(13 * u).toFixed(1)}px`);
          s.zIndex = q.vol?.type === "chute" ? "3" : "1"; // on tombe devant le sédiment, on en ressort par derrière
        }
      }
      const n = ordre.filter((q) => q.ecarte).length, tasse = ordre.reduce((m, q) => Math.min(m, q.ecarte ? q.tas?.f ?? 0 : 1), 1);
      compte.textContent = n || "";
      compte.style.top = `${((H - niveau(L - MARGE) - 14) * u).toFixed(1)}px`;
      compte.style.opacity = n ? tasse.toFixed(2) : "0"; // le compte paraît quand tout est posé
    };

    const AIRE = LARGE * TUILE * 0.94, FINALE = L * EPAISSEUR;
    const pas = (t) => {
      const debut = performance.now();
      const dt = avant ? Math.min(0.05, (t - avant) / 1000) : 1 / 60;
      avant = t;
      let bouge = false;
      for (const q of elements) {
        const v = q.vol;
        if (v) {
          bouge = true;
          v.t += dt;
          const x = v.t - v.retard;
          if (v.type === "chute" && x > 0) {
            q.y = v.de.y + 0.5 * 760 * r.gravite * x * x;
            q.a = q.roulis * Math.sin(Math.PI * borner(x / v.temps)); // elle se redresse avant de toucher
            const cx = q.x + LARGE / 2, sol = H - niveau(cx, q);
            if (q.y + TUILE >= sol) {
              // contact : la tuile devient un tas de même forme et de même couleur, qui va s'affaisser
              q.y = sol - TUILE;
              q.a = 0;
              q.vol = null;
              q.tas = { cx, w: LARGE, s: 2.2, h: TUILE, f: 0, etale: 0 };
            }
          } else if (v.type === "va") {
            if (x > 0) {
              const f = borner(x / v.duree), e = v.sort ? sortie(f) : doux(f);
              q.x = entre(v.de.x, v.but.x, e);
              q.y = entre(v.de.y, v.but.y, e);
              q.a = v.de.a * (1 - e);
              if (f === 1) q.vol = null;
            }
          }
        }
        const s = q.tas;
        if (!s) continue;
        if (!q.ecarte) {
          // la strate se vide vers le point d'où sort sa tuile
          bouge = true;
          s.vide = (s.vide ?? -(q.vol?.retard ?? 0)) + dt;
          const f = borner(s.vide / 0.42);
          if (f <= 0) continue;
          if (!s.depart) {
            if (s.f === 1) Object.assign(s, { cx: s.vers, w: 3 * L }); // uniforme : la recentrer ne se voit pas
            s.depart = { w: s.w, s: s.s, aire: s.h * base(s) };
          }
          s.w = entre(s.depart.w, LARGE, doux(f));
          s.s = entre(s.depart.s, 26, doux(f));
          s.h = Math.min(TUILE, remplir(s, s.depart.aire * (1 - doux(f))));
          if (f === 1) { q.tas = null; ordre = ordre.filter((k) => k !== q); }
        } else if (s.f < 1) {
          bouge = true;
          s.etale += dt / 0.62;
          const f = borner(s.etale), e = sortie(f);
          const loin = 2 * Math.max(s.cx, L - s.cx);
          s.w = entre(LARGE, loin + 2 * 58, e);
          // la tuile s'arrondit aussitôt en butte, puis la butte s'étire en pente douce : jamais de marche
          s.s = entre(2.2, Math.min(58, s.w * 0.46), doux(borner(f * 7)));
          s.h = Math.min(TUILE, remplir(s, entre(AIRE, FINALE, e)));
          s.f = f;
          if (f === 1) Object.assign(s, PLEINE);
        } else {
          const but = q === visee ? OUVERTE : EPAISSEUR;
          s.h += (but - s.h) * (1 - Math.exp(-dt / 0.06));
          if (Math.abs(but - s.h) < 0.02) s.h = but;
          else bouge = true;
        }
      }
      dessiner();
      ctx.compter(performance.now() - debut);
      image = bouge ? requestAnimationFrame(pas) : 0;
    };
    /** place finale de tout le monde, sans mouvement */
    const poser = () => {
      ordre = ordre.filter((q) => q.ecarte);
      for (const q of elements) {
        if (q.ecarte) q.tas = { cx: L / 2, ...PLEINE, h: q === visee ? OUVERTE : EPAISSEUR, f: 1 };
        else { q.tas = null; Object.assign(q, q.vol?.but ?? {}); }
        q.vol = null;
        q.a = 0;
      }
      dessiner();
    };
    const lancer = () => {
      if (ctx.mouvementReduit()) return poser();
      if (!image) { avant = 0; image = requestAnimationFrame(pas); }
    };

    /** répartit les éléments entre la grille et le fond */
    const repartir = () => {
      const garde = elements.filter((q) => !filtre || q.sorte === filtre || q.dessus);
      const partants = elements.filter((q) => !garde.includes(q) && !q.ecarte);
      // par sorte, le bas de la grille d'abord : les strates se lisent comme un relevé
      partants.sort((a, b) => a.sorte.localeCompare(b.sorte) || b.y - a.y || a.x - b.x);
      ordre = [...ordre.filter((q) => !partants.includes(q)), ...partants];
      let contact = 0;
      partants.forEach((q, k) => {
        // les départs sont calés pour que les contacts se suivent dans l'ordre des strates
        const temps = Math.sqrt((2 * Math.max(4, H - q.y - TUILE - k * EPAISSEUR)) / (760 * r.gravite));
        contact = Math.max(contact + r.decalage, temps);
        q.ecarte = true;
        q.tas = null;
        q.vol = { type: "chute", t: 0, retard: contact - temps, temps, de: { y: q.y } };
      });
      const sortants = ordre.filter((q) => q.ecarte && garde.includes(q)).reverse(); // le dessus part en premier
      garde.forEach((q, k) => {
        const but = grille(k), rang = sortants.indexOf(q);
        q.ecarte = false;
        if (rang >= 0 && q.tas) {
          // la tuile ressort de derrière le sédiment pendant que sa strate se vide
          q.x = but.x;
          q.y = H + 1;
          q.a = 0;
          Object.assign(q.tas, { vers: but.x + LARGE / 2, vide: undefined, depart: undefined });
          q.vol = { type: "va", sort: true, t: 0, retard: 0.12 + rang * 0.04, duree: 0.62, de: { x: q.x, y: q.y, a: 0 }, but };
          return;
        }
        if (rang >= 0) ordre = ordre.filter((p) => p !== q); // rattrapée en plein vol
        if (Math.abs(but.x - q.x) + Math.abs(but.y - q.y) + Math.abs(q.a) < 0.01) { q.vol = null; return; }
        // la grille s'ouvre avant que les strates remontent, et ne se referme qu'une fois les tuiles tombées
        q.vol = { type: "va", t: 0, retard: partants.length ? contact * 0.7 + k * 0.03 : (garde.length - 1 - k) * 0.015, duree: 0.42, de: { x: q.x, y: q.y, a: q.a }, but };
      });
      visee = null;
      empiler();
      for (const q of elements) q.e.tabIndex = q.ecarte ? 0 : -1;
      filtres.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.fxFiltre === filtre)));
      lancer();
    };
    const filtrer = (f) => {
      filtre = f;
      for (const q of elements) q.dessus = false;
      repartir();
    };
    const stop = () => { minuteurs.forEach(clearTimeout); minuteurs = []; };

    const ecoute = new AbortController();
    const o = { signal: ecoute.signal };
    filtres.forEach((b) => b.addEventListener("click", () => { stop(); filtrer(filtre === b.dataset.fxFiltre ? null : b.dataset.fxFiltre); }, o));
    const viser = (q) => { if (visee === q) return; visee = q; lancer(); };
    bac.addEventListener("pointermove", (e) => {
      if (!ordre.length || ordre.some((q) => !q.ecarte || q.tas?.f !== 1)) return;
      const b = bac.getBoundingClientRect(), y = H - ((e.clientY - b.top) / b.height) * H;
      // on lit les hauteurs réellement affichées, pour que la strate visée ne fuie pas sous le curseur
      let bas = 0;
      viser(ordre.find((q) => (bas += q.tas.h) > y && y >= bas - q.tas.h) ?? null);
    }, o);
    bac.addEventListener("pointerleave", () => viser(null), o);
    for (const q of elements) {
      q.e.addEventListener("focus", () => { if (q.ecarte && q.e.matches(":focus-visible")) viser(q); }, o);
      q.e.addEventListener("click", () => {
        if (!q.ecarte || q.tas?.f !== 1) return;
        stop();
        q.dessus = true;
        repartir();
      }, o);
    }
    const taille = new ResizeObserver(() => { u = parseFloat(getComputedStyle(bac).getPropertyValue("--fx-sed-u")) || 1; if (!image) dessiner(); });
    taille.observe(bac);

    // repos : la première sorte est filtrée, le reste est déjà au fond
    const FILTRE = filtres[0].dataset.fxFiltre;
    elements.forEach((q, k) => Object.assign(q, grille(k)));
    filtre = FILTRE;
    repartir();
    cancelAnimationFrame(image);
    image = 0;
    poser();

    return {
      regler(p) { r = { ...r, ...p }; if (!image) dessiner(); },
      rejouer() {
        stop();
        if (ctx.mouvementReduit()) return filtrer(FILTRE);
        filtrer(null);
        minuteurs.push(setTimeout(() => filtrer(FILTRE), 1150));
      },
      detruire() {
        ecoute.abort();
        stop();
        taille.disconnect();
        cancelAnimationFrame(image);
        fond.remove();
        for (const [i, q] of elements.entries()) {
          q.e.setAttribute("style", origine[i]); // le style du projet revient
          q.e.classList.remove("fx-sed-strate");
          q.e.tabIndex = -1;
        }
        compte.removeAttribute("style");
        compte.textContent = "";
        filtres.forEach((b) => b.setAttribute("aria-pressed", "false"));
        racine.classList.remove("fx-sediment");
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
