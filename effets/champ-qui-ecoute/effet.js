/**
 * champ-qui-ecoute : pendant la dictée, le bord du champ ondule avec la voix. L'onde part du micro et
 * court le long du contour en s'affaiblissant ; dans un silence, elle s'éteint et le bord redevient droit.
 * Le niveau sonore vient de l'application : `champ.dispatchEvent(new CustomEvent("fx-niveau", { detail: 0.7 }))`,
 * de 0 à 1, aussi souvent que l'on veut. Le bouton du micro et « Rejouer » simulent une phrase.
 */

const CSS = `
.fx-ecoute [data-fx-champ]{position:relative;isolation:isolate}
.fx-ecoute-bord{position:absolute;left:0;top:0;width:100%;height:100%;overflow:visible;pointer-events:none;z-index:-1}
.fx-ecoute-bord path{fill:var(--fx-ecoute-fond,var(--surface-raised));stroke-width:2;stroke-linejoin:round}
.fx-ecoute-bord .fx-loin{stop-color:var(--border-strong)}
.fx-ecoute-bord .fx-pres{stop-color:color-mix(in oklab,var(--fx-ecoute-vif) calc(var(--fx-ecoute-n,0) * 100%),var(--border-strong))}
.fx-ecoute{--fx-ecoute-vif:var(--action)}
[data-theme="light"] .fx-ecoute{--fx-ecoute-vif:var(--action-pressed)}
.fx-ecoute-mot{opacity:0;transition:opacity .14s ease}
.fx-ecoute-mot.fx-dit{opacity:1}
[data-fx-reduit] .fx-ecoute-mot{transition:none}
`;

const borner = (a, b = 0, c = 1) => Math.max(b, Math.min(c, a));
const lisser = (a) => a * a * (3 - 2 * a);
const alea = (i) => { const s = Math.sin(i * 91.7 + 13.1) * 43758.5453; return s - Math.floor(s); };
const NS = "http://www.w3.org/2000/svg";
/** pas de l'historique du niveau (ms) : l'onde relit ce que le micro entendait un peu plus tôt */
const TIC = 8;
const TRACE = 220;
let serie = 0;

export const effet = {
  id: "champ-qui-ecoute",
  version: 1,
  nom: "Champ qui écoute",
  famille: "retour",
  resume: "Pendant la dictée, le bord du champ ondule avec la voix ; en silence, il redevient droit.",
  role: "Savoir que le micro entend vraiment, à l'endroit même où l'on regarde : dans le champ qui se remplit.",
  usages: ["Dictée d'un message", "Recherche vocale", "Conversation avec un assistant"],
  origine: "sHADEX",
  themes: ["sombre", "clair"],
  cibles: ["[data-fx-champ] (champ)", "[data-fx-micro] (bouton)", "[data-fx-dictee] (texte, facultatif)"],
  icone: '<rect x="9" y="2.500" width="6" height="9.500" rx="3"/><path d="M6 10a6 6 0 0 0 12 0"/><path d="M3 20c1.500-1.700 3-1.700 4.500 0s3 1.700 4.500 0 3-1.700 4.500 0 3 1.700 4.500 0"/>',
  parametres: [
    { cle: "amplitude", nom: "Hauteur des ondes", type: "plage", min: 2, max: 12, pas: 0.5, defaut: 7, unite: "px" },
    { cle: "longueur", nom: "Longueur d'onde", type: "plage", min: 24, max: 90, pas: 2, defaut: 46, unite: "px" },
    { cle: "vitesse", nom: "Vitesse le long du bord", type: "plage", min: 300, max: 1600, pas: 20, defaut: 940, unite: "px/s" },
    { cle: "portee", nom: "Portée depuis le micro", type: "plage", min: 0.1, max: 1, pas: 0.05, defaut: 0.45 },
  ],
  cout: {
    repos: "Aucun calcul, micro ouvert ou non : un silence arrête le dessin.",
    actif: "Un contour de quelques centaines de points redessiné à chaque image pendant que l'on parle.",
    gpu: "Un tracé vectoriel. Très faible.",
  },
  mouvementReduit: "Le bord reste droit et prend la couleur vive tant que le micro entend quelque chose.",
  swift: {
    piste: "SwiftUI : une Shape dont le path(in:) déplace chaque point du RoundedRectangle le long de sa normale selon un tampon de niveaux, dans une TimelineView(.animation(paused: silence)). Niveau : installTap(onBus:bufferSize:format:) d'AVAudioEngine, puis vDSP_rmsqv.",
    fichier: "swiftui.swift",
  },
  textes: {
    en: {
      nom: "Listening field",
      resume: "While you dictate, the edge of the field ripples with your voice; in silence it goes straight again.",
      role: "Know that the microphone really hears you, right where you are looking: in the field being filled.",
      usages: ["Dictating a message", "Voice search", "Talking to an assistant"],
      cout: { repos: "No work, whether the microphone is on or not: silence stops the drawing.", actif: "An outline of a few hundred points redrawn each frame while you speak.", gpu: "One vector path. Very low." },
      mouvementReduit: "The edge stays straight and takes the bright colour while the microphone hears something.",
      parametres: { amplitude: "Ripple height", longueur: "Wavelength", vitesse: "Speed along the edge", portee: "Reach from the microphone" },
    },
    es: {
      nom: "Campo que escucha",
      resume: "Al dictar, el borde del campo ondula con la voz; en silencio vuelve a quedar recto.",
      role: "Saber que el micrófono oye de verdad, justo donde se mira: en el campo que se va llenando.",
      usages: ["Dictado de un mensaje", "Búsqueda por voz", "Conversación con un asistente"],
      cout: { repos: "Sin cálculo, con el micrófono abierto o no: el silencio detiene el dibujo.", actif: "Un contorno de unos cientos de puntos redibujado en cada fotograma mientras se habla.", gpu: "Un trazo vectorial. Muy bajo." },
      mouvementReduit: "El borde sigue recto y toma el color vivo mientras el micrófono oye algo.",
      parametres: { amplitude: "Altura de las ondas", longueur: "Longitud de onda", vitesse: "Velocidad por el borde", portee: "Alcance desde el micrófono" },
    },
    it: {
      nom: "Campo che ascolta",
      resume: "Mentre detti, il bordo del campo ondeggia con la voce; nel silenzio torna dritto.",
      role: "Sapere che il microfono sente davvero, proprio dove si guarda: nel campo che si riempie.",
      usages: ["Dettatura di un messaggio", "Ricerca vocale", "Conversazione con un assistente"],
      cout: { repos: "Nessun calcolo, con il microfono aperto o no: il silenzio ferma il disegno.", actif: "Un contorno di qualche centinaio di punti ridisegnato a ogni fotogramma mentre si parla.", gpu: "Un tracciato vettoriale. Molto basso." },
      mouvementReduit: "Il bordo resta dritto e prende il colore vivo finché il microfono sente qualcosa.",
      parametres: { amplitude: "Altezza delle onde", longueur: "Lunghezza d'onda", vitesse: "Velocità lungo il bordo", portee: "Portata dal microfono" },
    },
  },
  vue: {
    html: `<div class="ce-champ" data-fx-champ><p data-fx-dictee aria-live="polite" data-mot="phrase"></p><button type="button" data-fx-micro aria-pressed="false" aria-label="Dicter"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.500 11.500a6.500 6.500 0 0 0 13 0M12 18v3"/></svg></button></div>`,
    css: `
.vg-champ-qui-ecoute .ce-champ{display:flex;align-items:center;gap:12px;width:216px;min-height:78px;padding:12px 13px 12px 18px;border-radius:21px}
.vg-champ-qui-ecoute p{flex:1;margin:0;font-size:13.5px;line-height:1.42;text-align:left;color:var(--text-strong)}
.vg-champ-qui-ecoute button{flex:none;display:grid;place-items:center;width:38px;height:38px;padding:0;border:0;border-radius:50%;background:var(--control);color:var(--text);cursor:pointer;transition:background .2s ease,color .2s ease}
.vg-champ-qui-ecoute button[aria-pressed="true"]{background:var(--action);color:var(--on-action)}
.vg-champ-qui-ecoute button:focus-visible{outline:2px solid var(--action);outline-offset:3px}
.vg-champ-qui-ecoute button svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}
.vg-champ-qui-ecoute.grande .ce-champ{gap:26px;width:min(80%,488px);min-height:148px;padding:24px 28px 24px 36px;border-radius:38px}
.vg-champ-qui-ecoute.grande p{font-size:25px;line-height:1.42}
.vg-champ-qui-ecoute.grande button{width:72px;height:72px}
.vg-champ-qui-ecoute.grande button svg{width:36px;height:36px;stroke-width:1.7}`,
    mots: {
      fr: { phrase: "Rappeler Nadia demain, pour la visite de jeudi" },
      en: { phrase: "Call Nadia tomorrow, about Thursday's visit" },
      es: { phrase: "Llamar a Nadia mañana, por la visita del jueves" },
      it: { phrase: "Chiamare Nadia domani, per la visita di giovedì" },
    },
    repos: (racine) => racine.dispatchEvent(new CustomEvent("fx-ecoute-repos")),
    jouer: (racine) => {
      racine.dispatchEvent(new CustomEvent("fx-ecoute-dicter"));
      // vignette : le champ reprend sa pose, à mi-phrase, quand le curseur s'en va
      if (!racine.classList.contains("grande")) racine.addEventListener("pointerleave", () => racine.dispatchEvent(new CustomEvent("fx-ecoute-repos")), { once: true });
    },
    force: { amplitude: 5, longueur: 30, vitesse: 560 },
  },

  monter(racine, reglages, ctx) {
    const liberer = injecter("fx-champ-qui-ecoute-css", CSS);
    racine.classList.add("fx-ecoute");
    let r = { ...reglages };
    const champ = racine.querySelector("[data-fx-champ]");
    const micro = racine.querySelector("[data-fx-micro]");
    const texte = racine.querySelector("[data-fx-dictee]");
    const phrase = texte?.textContent ?? "";

    const bord = document.createElementNS(NS, "svg");
    bord.setAttribute("class", "fx-ecoute-bord");
    bord.setAttribute("aria-hidden", "true");
    const id = `fx-ecoute-${++serie}`;
    bord.innerHTML = `<defs><radialGradient id="${id}" gradientUnits="userSpaceOnUse"><stop offset=".12" class="fx-pres"/><stop offset="1" class="fx-loin"/></radialGradient></defs><path stroke="url(#${id})"/>`;
    const degrade = bord.querySelector("radialGradient"), trace = bord.querySelector("path");
    champ.prepend(bord);

    // les mots de la phrase dictée, chacun avec ses syllabes
    let mots = [];
    if (texte) {
      texte.replaceChildren();
      mots = phrase.split(/\s+/).filter(Boolean).map((m, i) => {
        if (i) texte.append(" ");
        const el = document.createElement("span");
        el.className = "fx-ecoute-mot";
        el.textContent = m;
        texte.append(el);
        return { el, syllabes: Math.max(1, (m.match(/[aeiouyàâäéèêëîïôöùûüíóúáñœ]+/gi) ?? []).length), pause: /[,;.]$/.test(m) };
      });
    }
    /** une phrase plausible : attaque nette, déclin, accents inégaux, un vrai silence à la virgule */
    const jouerPhrase = () => {
      const syll = [], dits = [];
      let t = 0.18, n = 0;
      for (const m of mots) {
        const debut = t;
        for (let i = 0; i < m.syllabes; i++, n++) {
          const duree = 0.105 + alea(n) * 0.05;
          syll.push({ t, duree, a: 0.5 + 0.5 * alea(n + 40) * (i === m.syllabes - 1 ? 1 : 0.85) });
          t += duree;
        }
        dits.push(debut + (t - debut) * 0.55);
        t += m.pause ? 0.5 : 0.035 + alea(n + 7) * 0.03;
      }
      return { syll, dits, fin: t };
    };
    const niveauPhrase = (p, t) => {
      let v = 0;
      for (const s of p.syll) {
        const x = (t - s.t) / s.duree;
        if (x > 0 && x < 1.6) v = Math.max(v, s.a * (x < 0.22 ? lisser(x / 0.22) : Math.exp(-(x - 0.22) * 1.5)));
      }
      return v;
    };

    let W = 1, H = 1, points = [], tour = 1;
    let trace0 = new Float32Array(TRACE); // niveaux entendus, le plus récent en tête
    let image = 0, precedent = 0, temps = 0, reste = 0, niveau = 0, voulu = 0, dernierNiveau = 0, vif = 0;
    let scene = null, phase = 0;

    const mesurer = () => {
      W = champ.clientWidth;
      H = champ.clientHeight;
      if (!W || !H) return;
      const R = Math.min(parseFloat(getComputedStyle(champ).borderTopLeftRadius) || 0, W / 2, H / 2), pas = 3;
      const pts = [];
      // f : part de l'onde admise en chaque point. Nulle dans les arrondis, elle naît et meurt en douceur
      // sur les côtés : le champ reste un rectangle arrondi, sans pointe ni cassure.
      const droite = (x0, y0, x1, y1, nx, ny, force) => {
        const l = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.round(l / pas)), rampe = Math.min(l / 2, 46);
        for (let i = 0; i < n; i++) {
          const q = (l * i) / n;
          pts.push({ x: x0 + ((x1 - x0) * i) / n, y: y0 + ((y1 - y0) * i) / n, nx, ny, l: l / n, f: force * lisser(borner(Math.min(q, l - q) / rampe)) });
        }
      };
      const arc = (cx, cy, a0) => { const l = (R * Math.PI) / 2, n = Math.max(1, Math.round(l / pas)); for (let i = 0; i < n; i++) { const a = a0 + (Math.PI / 2) * (i / n); pts.push({ x: cx + R * Math.cos(a), y: cy + R * Math.sin(a), nx: Math.cos(a), ny: Math.sin(a), l: l / n, f: 0 }); } };
      const petit = 0.22; // les petits côtés ne font que frémir
      droite(R, 0, W - R, 0, 0, -1, 1); arc(W - R, R, -Math.PI / 2);
      droite(W, R, W, H - R, 1, 0, petit); arc(W - R, H - R, 0);
      droite(W - R, H, R, H, 0, 1, 1); arc(R, H - R, Math.PI / 2);
      droite(0, H - R, 0, R, -1, 0, petit); arc(R, R, Math.PI);
      // distance au micro en suivant le contour, dans les deux sens
      const b = champ.getBoundingClientRect(), z = b.width / champ.offsetWidth || 1, m = micro?.getBoundingClientRect();
      const mx = m ? (m.left + m.width / 2 - b.left) / z : W, my = m ? (m.top + m.height / 2 - b.top) / z : H / 2;
      let s = 0, pres = 1e9, s0 = 0;
      for (const p of pts) {
        p.s = s;
        s += p.l;
        const d = Math.hypot(p.x - W, p.y - my);
        if (d < pres) { pres = d; s0 = p.s; }
      }
      tour = s;
      for (const p of pts) {
        const d = Math.abs(p.s - s0), q = Math.min(d, tour - d);
        p.d = Math.hypot(q, 20) - 20; // arrondi près du micro : pas de pointe là où les deux ondes partent
        // les deux ondes se rejoignent à l'opposé : elles y sont presque éteintes
        p.bout = lisser(borner((tour / 2 - q) / 60));
      }
      points = pts;
      degrade.setAttribute("cx", mx);
      degrade.setAttribute("cy", my);
      degrade.setAttribute("r", W * 0.95);
    };

    const entendu = (ms) => {
      const i = ms / TIC, k = Math.floor(i);
      return k >= TRACE - 1 ? 0 : trace0[k] + (trace0[k + 1] - trace0[k]) * (i - k);
    };
    const peindre = () => {
      if (!points.length) return;
      const plat = ctx.mouvementReduit();
      let d = "";
      const k = (2 * Math.PI) / r.longueur, portee = tour * 0.5 * r.portee;
      for (let i = 0; i < points.length; i++) {
        const p = points[i];
        let v = 0;
        if (!plat) {
          const a = entendu((p.d / r.vitesse) * 1000) * Math.exp(-p.d / portee) * p.bout * p.f;
          if (a > 0.002) v = a * r.amplitude * Math.sin(k * p.d - phase);
        }
        d += `${i ? "L" : "M"}${(p.x + p.nx * v).toFixed(2)} ${(p.y + p.ny * v).toFixed(2)}`;
      }
      trace.setAttribute("d", `${d}Z`);
      bord.style.setProperty("--fx-ecoute-n", vif.toFixed(3));
    };

    const avancer = (dt) => {
      temps += dt;
      // les crêtes avancent moins vite que la voix qui les porte, comme des rides sur l'eau
      phase += ((2 * Math.PI * r.vitesse * 0.42) / r.longueur) * dt;
      // montée rapide, retombée plus lente : le bord répond à la syllabe sans grésiller
      reste += dt * 1000;
      while (reste >= TIC) {
        reste -= TIC;
        niveau += (voulu - niveau) * (1 - Math.exp(-TIC / (voulu > niveau ? 34 : 110)));
        if (niveau < 0.002) niveau = 0;
        trace0.copyWithin(1, 0);
        trace0[0] = niveau;
      }
      const cible = micro?.getAttribute("aria-pressed") === "true" ? Math.max(0.55, Math.min(1, niveau * 1.6)) : Math.min(1, niveau * 1.6);
      vif += (cible - vif) * (1 - Math.exp(-dt / 0.12));
      if (Math.abs(cible - vif) < 0.004) vif = cible;
      return cible !== vif;
    };
    const ecouter = (oui) => micro?.setAttribute("aria-pressed", String(oui));
    const montrerMots = (t) => scene.phrase.dits.forEach((q, i) => mots[i].el.classList.toggle("fx-dit", t >= q));

    const arreter = () => { cancelAnimationFrame(image); image = 0; scene = null; };
    const animer = () => { if (!image) { precedent = 0; image = requestAnimationFrame(pas); } };
    function pas(t) {
      const debut = performance.now();
      const dt = precedent ? Math.min(0.04, (t - precedent) / 1000) : 1 / 60;
      precedent = t;
      if (scene) {
        scene.t += dt;
        voulu = niveauPhrase(scene.phrase, scene.t);
        montrerMots(scene.t);
        if (scene.t > scene.phrase.fin + 0.1) { scene = null; voulu = 0; ecouter(false); }
      } else if (voulu && performance.now() - dernierNiveau > 220) voulu = 0; // plus de nouvelles du micro
      const teinte = avancer(dt);
      peindre();
      // plus rien à entendre ni à propager : on s'arrête, même micro ouvert
      const vivant = scene || voulu || niveau || teinte || trace0.some((v) => v > 0.003);
      image = vivant ? requestAnimationFrame(pas) : 0;
      if (!image) { trace0.fill(0); peindre(); }
      ctx.compter(performance.now() - debut);
    }

    const vider = () => { trace0.fill(0); niveau = voulu = vif = phase = reste = 0; };
    const dicter = () => {
      arreter();
      vider();
      if (!mots.length) return;
      if (ctx.mouvementReduit()) { mots.forEach((m) => m.el.classList.add("fx-dit")); ecouter(false); peindre(); return; }
      mots.forEach((m) => m.el.classList.remove("fx-dit"));
      ecouter(true);
      scene = { t: 0, phrase: jouerPhrase() };
      animer();
    };
    /** pose figée à mi-parole : on déroule la phrase sans l'afficher, jusqu'à une syllabe forte */
    const repos = () => {
      arreter();
      vider();
      if (!mots.length) { peindre(); return; }
      const p = jouerPhrase(), milieu = p.dits[Math.min(mots.length - 1, Math.floor(mots.length * 0.68))] + 0.03;
      scene = { t: 0, phrase: p };
      ecouter(true);
      while (scene.t < milieu) { scene.t += 1 / 60; voulu = niveauPhrase(p, scene.t); avancer(1 / 60); }
      montrerMots(scene.t);
      vif = 1;
      scene = null;
      voulu = 0;
      if (ctx.mouvementReduit()) { mots.forEach((m) => m.el.classList.add("fx-dit")); }
      peindre();
    };

    const ecoute = new AbortController();
    const o = { signal: ecoute.signal };
    racine.addEventListener("fx-niveau", (e) => {
      if (scene) scene = null;
      voulu = borner(Number(e.detail) || 0);
      dernierNiveau = performance.now();
      if (voulu || niveau) animer();
    }, { ...o, capture: true }); // capture : reçu aussi depuis le champ lui-même
    racine.addEventListener("fx-ecoute-repos", repos, o);
    racine.addEventListener("fx-ecoute-dicter", dicter, o);
    micro?.addEventListener("click", () => {
      if (scene) { scene = null; voulu = 0; ecouter(false); animer(); } else dicter();
    }, o);
    const veille = new ResizeObserver(() => { if (champ.clientWidth !== W || champ.clientHeight !== H) { mesurer(); if (!image) peindre(); } });
    veille.observe(champ);
    mesurer();
    mots.forEach((m) => m.el.classList.add("fx-dit"));
    peindre();

    return {
      regler(n) {
        r = { ...r, ...n };
        if (!image) peindre();
      },
      rejouer: dicter,
      detruire() {
        arreter();
        ecoute.abort();
        veille.disconnect();
        bord.remove();
        if (texte) texte.textContent = phrase;
        ecouter(false);
        racine.classList.remove("fx-ecoute");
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
