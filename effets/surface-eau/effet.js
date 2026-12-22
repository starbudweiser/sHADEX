/**
 * surface-eau — au clic, une onde en relief réfracte l'image, accroche la lumière,
 * s'amortit puis s'arrête. Calcul pixel par pixel sur canvas 2D (dessiner() ne prend pas
 * de texture).
 */

const CSS = `
.fx-eau [data-fx-carte]{position:relative;overflow:hidden;cursor:pointer}
.fx-eau .fx-eau-toile{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
`;

export const effet = {
  id: "surface-eau",
  version: 1,
  nom: "Surface d'eau",
  famille: "relief 3D",
  resume: "Un clic lance une onde qui déforme l'image, accroche la lumière, puis s'apaise.",
  role: "Répondre à un geste par une réaction physique. L'image reste calme tant qu'on ne la touche pas.",
  usages: ["Zone de dépôt de fichiers", "Illustration mise en avant", "Confirmation d'une action"],
  origine: "sHADEX",
  themes: ["sombre", "clair"],
  cibles: ["[data-fx-carte]", "img"],
  parametres: [{"cle": "relief", "nom": "Force de la réfraction", "type": "plage", "min": 0.01, "max": 0.08, "pas": 0.005, "defaut": 0.048}, {"cle": "finesse", "nom": "Finesse des rides", "type": "plage", "min": 5, "max": 16, "pas": 0.5, "defaut": 9}, {"cle": "duree", "nom": "Durée de l'amortissement", "type": "plage", "min": 0.8, "max": 3, "pas": 0.1, "defaut": 1.7, "unite": "s"}],
  cout: {"repos": "Aucun calcul.", "actif": "L'image est réfractée pixel par pixel tant que l'onde s'amortit.", "gpu": "Canvas 2D calculé par le processeur, 520 px de large au plus. Moyen pendant l'onde, nul ensuite."},
  mouvementReduit: "L'image reste calme, sans onde.",
  swift: {"piste": "Metal : .layerEffect(ShaderLibrary.onde(.float2(point), .float(age))) qui échantillonne le calque décalé selon la pente, piloté par KeyframeAnimator et déclenché par .onTapGesture en coordonnées locales.", "fichier": "swiftui.swift"},
  icone: "<circle cx=\"12\" cy=\"12\" r=\"3\"/><circle cx=\"12\" cy=\"12\" r=\"7\"/><path d=\"M3 8a10 10 0 0 1 5-5M21 16a10 10 0 0 1-5 5\"/>",
  textes: {"en": {"nom": "Water surface", "resume": "A click sends a ripple across the image; it bends the picture, catches the light, then settles.", "role": "Acknowledge a gesture with a physical response. The picture stays still until you touch it.", "usages": ["Drop zone", "Featured artwork", "Confirmation of an action"], "cout": {"repos": "No computation.", "actif": "The image is refracted pixel by pixel while the ripple fades.", "gpu": "2D canvas computed on the processor, 520 px wide at most. Moderate during the ripple, none afterwards."}, "mouvementReduit": "The image stays still, without ripples.", "parametres": {"relief": "Refraction strength", "finesse": "Ripple fineness", "duree": "Damping time"}}, "es": {"nom": "Superficie de agua", "resume": "Un clic lanza una onda que deforma la imagen, atrapa la luz y se calma.", "role": "Responder a un gesto con una reacción física. La imagen permanece quieta hasta que la tocas.", "usages": ["Zona para soltar archivos", "Imagen destacada", "Confirmación de una acción"], "cout": {"repos": "Ningún cálculo.", "actif": "La imagen se refracta píxel a píxel mientras la onda se amortigua.", "gpu": "Lienzo 2D calculado en el procesador, 520 px de ancho como máximo. Medio durante la onda, nulo después."}, "mouvementReduit": "La imagen queda fija, sin ondas.", "parametres": {"relief": "Fuerza de la refracción", "finesse": "Finura de las ondas", "duree": "Tiempo de amortiguación"}}, "it": {"nom": "Superficie d'acqua", "resume": "Un clic lancia un'onda che deforma l'immagine, cattura la luce e si placa.", "role": "Rispondere a un gesto con una reazione fisica. L'immagine resta ferma finché non la tocchi.", "usages": ["Zona di rilascio file", "Immagine in evidenza", "Conferma di un'azione"], "cout": {"repos": "Nessun calcolo.", "actif": "L'immagine viene rifratta pixel per pixel mentre l'onda si smorza.", "gpu": "Canvas 2D calcolato dal processore, largo al massimo 520 px. Medio durante l'onda, nullo dopo."}, "mouvementReduit": "L'immagine resta ferma, senza onde.", "parametres": {"relief": "Forza della rifrazione", "finesse": "Finezza delle increspature", "duree": "Tempo di smorzamento"}}},
  vue: {
    html: '<div data-fx-carte><img src="../labo/illustrations/montagne.jpg" alt=""></div>',
    css: `.vg-surface-eau [data-fx-carte]{width:82%;aspect-ratio:8/5;border-radius:16px;background:var(--surface-raised);box-shadow:0 0 0 1px var(--border),0 14px 30px rgba(0,0,0,.28)}
.vg-surface-eau img{display:block;width:100%;height:100%;object-fit:cover}
.vg-surface-eau.grande [data-fx-carte]{width:min(86%,520px);border-radius:22px}`,
    force: {"relief": 0.065},
  },

  monter(racine, reglages, ctx) {
    const hote = racine.matches("[data-fx-carte]") ? racine : racine.querySelector("[data-fx-carte]");
    const img = hote?.querySelector("img");
    if (!img) return { regler() {}, detruire() {} };
    const liberer = injecter("fx-surface-eau-css", CSS);
    racine.classList.add("fx-eau");
    const canvas = document.createElement("canvas");
    canvas.className = "fx-eau-toile";
    canvas.setAttribute("aria-hidden", "true");
    hote.appendChild(canvas);
    const x2 = canvas.getContext("2d");
    let r = { ...reglages };
    let gouttes = [], frame = 0, source = null, sortie = null;

    const preparer = () => {
      const w = hote.clientWidth, h = hote.clientHeight;
      if (w < 2 || h < 2) return false;
      // 520 px suffisent : la réfraction est calculée pixel par pixel
      const k = Math.min(Math.min(window.devicePixelRatio || 1, 2), 520 / w);
      const L = Math.round(w * k), H = Math.round(h * k);
      if (!source || canvas.width !== L || canvas.height !== H) {
        canvas.width = L;
        canvas.height = H;
        source = pixels(img, L, H);
        sortie = source && x2.createImageData(L, H);
      }
      return !!source;
    };

    const dessin = () => {
      frame = 0;
      if (!preparer()) return;
      const t0 = performance.now();
      gouttes = gouttes.filter((g) => (t0 - g.debut) / 1000 < r.duree);
      const W = canvas.width, H = canvas.height, d = sortie.data;
      if (!gouttes.length) {
        // au repos l'image est laissée telle quelle
        x2.clearRect(0, 0, W, H);
        ctx.compter(performance.now() - t0);
        return;
      }
      const ondes = gouttes.map((g) => {
        const age = (t0 - g.debut) / 1000;
        const fin = Math.min(1, ((r.duree - age) / r.duree) * 2.5);
        return { x: g.x * W, y: g.y * H, front: age * H * 0.75, a: Math.exp((-age * 2.2) / r.duree) * fin };
      });
      const k = (Math.PI * 2 * r.finesse) / H;
      const large = H * 0.2;
      for (let y = 0, i = 0; y < H; y++) {
        for (let x = 0; x < W; x++, i += 4) {
          let gx = 0, gy = 0;
          for (const o of ondes) {
            const dx = x - o.x, dy = y - o.y;
            const dist = Math.sqrt(dx * dx + dy * dy) || 1;
            const u = dist - o.front;
            if (u > large * 0.5) continue;
            const env = u > 0 ? 1 - u / (large * 0.5) : Math.max(0, 1 + u / (large * 2.4));
            if (!env) continue;
            const pente = (Math.cos(u * k) * env * env * o.a) / (1 + (dist / H) * 0.9);
            gx += (dx / dist) * pente;
            gy += (dy / dist) * pente;
          }
          // réfraction : on va chercher le pixel décalé selon la pente
          let sx = (x - gx * r.relief * H) | 0, sy = (y - gy * r.relief * H) | 0;
          sx = sx < 0 ? 0 : sx >= W ? W - 1 : sx;
          sy = sy < 0 ? 0 : sy >= H ? H - 1 : sy;
          const s = (sy * W + sx) * 4;
          // lumière venant d'en haut à gauche, et éclat spéculaire sur les crêtes
          const jour = -(gx * 0.6 + gy * 0.8);
          const e = jour > 0 ? jour * jour * jour * jour * 150 : 0;
          const l = jour * 46 + e;
          d[i] = source[s] + l;
          d[i + 1] = source[s + 1] + l * 1.02;
          d[i + 2] = source[s + 2] + l * 1.08;
          d[i + 3] = 255;
        }
      }
      x2.putImageData(sortie, 0, 0);
      ctx.compter(performance.now() - t0);
      kick();
    };
    const kick = () => { if (!frame) frame = requestAnimationFrame(dessin); };
    const lacher = (x, y) => {
      if (ctx.mouvementReduit()) return;
      gouttes = [...gouttes.slice(-3), { x, y, debut: performance.now() }];
      kick();
    };
    const onDown = (e) => {
      const b = hote.getBoundingClientRect();
      lacher((e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height);
    };
    const onLoad = () => { source = null; kick(); };
    hote.addEventListener("pointerdown", onDown);
    img.addEventListener("load", onLoad);
    const taille = new ResizeObserver(kick);
    taille.observe(hote);

    return {
      regler(n) { r = { ...r, ...n }; kick(); },
      rejouer() { gouttes = []; lacher(0.34, 0.44); },
      detruire() {
        cancelAnimationFrame(frame);
        taille.disconnect();
        hote.removeEventListener("pointerdown", onDown);
        img.removeEventListener("load", onLoad);
        canvas.remove();
        racine.classList.remove("fx-eau");
        liberer();
      },
    };
  },
};

/** pixels de l'image recadrée comme object-fit: cover, à la taille du canvas ; null si illisible */
function pixels(img, w, h) {
  if (!img.complete || !img.naturalWidth) return null;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const x = c.getContext("2d", { willReadFrequently: true });
  const k = Math.max(w / img.naturalWidth, h / img.naturalHeight);
  x.drawImage(img, (w - img.naturalWidth * k) / 2, (h - img.naturalHeight * k) / 2, img.naturalWidth * k, img.naturalHeight * k);
  try { return x.getImageData(0, 0, w, h).data; } catch { return null; }
}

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
