/**
 * gelee — l'image prise dans une pastille souple qui s'étire vers le curseur, tressaute au
 * clic, puis revient. Ressorts sous-amortis ; la boucle s'arrête au repos.
 */

// pastille, en fraction de la hauteur du canvas
const DEMI_L = 0.52, DEMI_H = 0.34, COIN = 0.13;

const CSS = `
.fx-gelee [data-fx-carte]{position:relative;cursor:pointer;touch-action:none}
.fx-gelee .fx-gelee-toile{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.fx-gelee .fx-gelee-source{opacity:0}
`;

export const effet = {
  id: "gelee",
  version: 1,
  nom: "Gelée",
  famille: "relief 3D",
  resume: "Une surface souple qui s'étire sous le curseur, puis reprend sa forme.",
  role: "Rendre souple et vivant un objet principal. À réserver à un seul élément par écran.",
  usages: ["Illustration mise en avant", "Objet mascotte", "Confirmation ludique"],
  origine: "sHADEX",
  themes: ["sombre", "clair"],
  cibles: ["[data-fx-carte]", "img"],
  parametres: [{"cle": "souplesse", "nom": "Souplesse", "type": "plage", "min": 0.2, "max": 1, "pas": 0.05, "defaut": 0.6}, {"cle": "raideur", "nom": "Raideur du ressort", "type": "plage", "min": 80, "max": 320, "pas": 10, "defaut": 180}, {"cle": "amorti", "nom": "Amortissement", "type": "plage", "min": 5, "max": 20, "pas": 0.5, "defaut": 9}],
  cout: {"repos": "Aucun calcul : l'image reste figée.", "actif": "L'image est recalculée pixel par pixel tant que le ressort oscille.", "gpu": "Canvas 2D calculé par le processeur, 560 px de large au plus. Moyen pendant le mouvement, nul ensuite."},
  mouvementReduit: "La surface reste immobile.",
  swift: {"piste": "Metal : .distortionEffect(ShaderLibrary.gelee(.float2(point), .float2(ecart))) sur l'image, dans un .clipShape animable, avec .interpolatingSpring(stiffness: 180, damping: 9) piloté par .onContinuousHover.", "fichier": "swiftui.swift"},
  icone: "<path d=\"M5 8c3-3 11-3 14 0s2 8-1 10-9 2-12 0-4-7-1-10z\"/><path d=\"M8 10c1-1 3-1.5 4-1.5\"/>",
  textes: {"en": {"nom": "Jelly", "resume": "A soft surface that stretches under the cursor, then settles back.", "role": "Make a main object feel supple and alive. Keep it for one element per screen.", "usages": ["Featured artwork", "Mascot object", "Playful confirmation"], "cout": {"repos": "No computation: the image stays still.", "actif": "The image is recomputed pixel by pixel while the spring oscillates.", "gpu": "2D canvas computed on the processor, 560 px wide at most. Moderate during movement, none afterwards."}, "mouvementReduit": "The surface stays still.", "parametres": {"souplesse": "Softness", "raideur": "Spring stiffness", "amorti": "Damping"}}, "es": {"nom": "Gelatina", "resume": "Una superficie blanda que se estira bajo el cursor y vuelve a su forma.", "role": "Dar sensación flexible y viva a un objeto principal. Reservar a un solo elemento por pantalla.", "usages": ["Imagen destacada", "Objeto mascota", "Confirmación lúdica"], "cout": {"repos": "Ningún cálculo: la imagen queda fija.", "actif": "La imagen se recalcula píxel a píxel mientras oscila el resorte.", "gpu": "Lienzo 2D calculado en el procesador, 560 px de ancho como máximo. Medio durante el movimiento, nulo después."}, "mouvementReduit": "La superficie permanece inmóvil.", "parametres": {"souplesse": "Flexibilidad", "raideur": "Rigidez del resorte", "amorti": "Amortiguación"}}, "it": {"nom": "Gelatina", "resume": "Una superficie morbida che si tende sotto il cursore e poi torna in forma.", "role": "Rendere elastico e vivo un oggetto principale. Da riservare a un solo elemento per schermata.", "usages": ["Immagine in evidenza", "Oggetto mascotte", "Conferma giocosa"], "cout": {"repos": "Nessun calcolo: l'immagine resta ferma.", "actif": "L'immagine viene ricalcolata pixel per pixel mentre la molla oscilla.", "gpu": "Canvas 2D calcolato dal processore, largo al massimo 560 px. Medio durante il movimento, nullo dopo."}, "mouvementReduit": "La superficie resta immobile.", "parametres": {"souplesse": "Morbidezza", "raideur": "Rigidità della molla", "amorti": "Smorzamento"}}},
  vue: {
    html: '<div data-fx-carte><img src="../labo/illustrations/abstrait.jpg" alt=""></div>',
    css: `.vg-gelee [data-fx-carte]{width:92%;aspect-ratio:8/5}
.vg-gelee img{position:absolute;left:17.5%;top:16%;width:65%;height:68%;object-fit:cover;border-radius:18px}
.vg-gelee.grande [data-fx-carte]{width:min(92%,560px)}
.vg-gelee.grande img{border-radius:40px}`,
    force: {"souplesse": 1},
    viser: [0.66, 0.34],
  },

  monter(racine, reglages, ctx) {
    const hote = racine.matches("[data-fx-carte]") ? racine : racine.querySelector("[data-fx-carte]");
    const img = hote?.querySelector("img");
    if (!img) return { regler() {}, detruire() {} };
    const liberer = injecter("fx-gelee-css", CSS);
    racine.classList.add("fx-gelee");
    const canvas = document.createElement("canvas");
    canvas.className = "fx-gelee-toile";
    canvas.setAttribute("aria-hidden", "true");
    hote.appendChild(canvas);
    const x2 = canvas.getContext("2d");
    let r = { ...reglages };
    let frame = 0, demo = 0, avant = 0, source = null, sortie = null;
    let point = [-0.2, 0.1];
    const d = [0, 0], v = [0, 0], but = [0, 0];
    let s = 0, vs = 0;

    const preparer = () => {
      const w = hote.clientWidth, h = hote.clientHeight;
      if (w < 2 || h < 2) return false;
      const k = Math.min(Math.min(window.devicePixelRatio || 1, 2), 560 / w);
      const L = Math.round(w * k), H = Math.round(h * k);
      if (!source || canvas.width !== L || canvas.height !== H) {
        canvas.width = L;
        canvas.height = H;
        // l'image occupe la pastille, le reste du canvas laisse la place à l'étirement
        source = pixels(img, Math.round(H * DEMI_L * 2), Math.round(H * DEMI_H * 2));
        sortie = source && x2.createImageData(L, H);
        img.classList.toggle("fx-gelee-source", !!source);
      }
      return !!source;
    };

    const peindre = () => {
      const W = canvas.width, H = canvas.height, o = sortie.data;
      const sw = Math.round(H * DEMI_L * 2), sh = Math.round(H * DEMI_H * 2);
      const px = point[0], py = point[1], dx = d[0], dy = d[1];
      const creux = dx * dx + dy * dy;
      const ombre = ctx.theme() === "clair" ? 0.24 : 0.44;
      const bx = DEMI_L - COIN, by = DEMI_H - COIN;
      // distance signée au rectangle arrondi
      const forme = (x, y) => {
        const qx = Math.abs(x) - bx, qy = Math.abs(y) - by;
        const ex = qx > 0 ? qx : 0, ey = qy > 0 ? qy : 0;
        return Math.sqrt(ex * ex + ey * ey) + Math.min(Math.max(qx, qy), 0) - COIN;
      };
      for (let j = 0, i = 0; j < H; j++) {
        const y = (H / 2 - j - 0.5) / H;
        for (let c = 0; c < W; c++, i += 4) {
          const x = (c + 0.5 - W / 2) / H;
          const rx = x - px, ry = y - py;
          const w = Math.exp(-(rx * rx + ry * ry) * 7);
          const qx = (x - dx * (w * 0.85 + 0.22)) * (1 + s);
          const qy = (y - dy * (w * 0.85 + 0.22)) * (1 - s);
          const bord = forme(qx, qy);
          const a = Math.max(0, Math.min(1, 0.5 - bord * H));
          let R = 0, V = 0, B = 0;
          if (a > 0) {
            // bombé près du bord : la normale suit celle du contour
            const t = Math.max(0, 1 + Math.min(0, bord) / 0.1);
            let nx = 0, ny = 0;
            if (t > 0) {
              const gx = forme(qx + 0.004, qy) - bord, gy = forme(qx, qy + 0.004) - bord;
              const n = Math.sqrt(gx * gx + gy * gy) || 1;
              nx = (gx / n) * t * t;
              ny = (gy / n) * t * t;
            }
            // la bosse tirée par le curseur accroche aussi la lumière
            const b = Math.exp(-(rx * rx + ry * ry) * 16) * creux * 90;
            nx += rx * b;
            ny += ry * b;
            const jour = -nx * 0.55 + ny * 0.72;
            const eclat = jour > 0 ? jour * jour * jour * 190 : 0;
            const reflet = Math.exp(-(((qy - DEMI_H * 0.66) * 22) ** 2) - (((qx + 0.12) * 4.5) ** 2)) * 52;
            const lum = jour * 62 + eclat + reflet;
            // loupe : le bord épais courbe l'image
            let sx = ((qx - nx * 0.07 + DEMI_L) * H) | 0;
            let sy = ((DEMI_H - qy + ny * 0.035) * H) | 0;
            sx = sx < 0 ? 0 : sx >= sw ? sw - 1 : sx;
            sy = sy < 0 ? 0 : sy >= sh ? sh - 1 : sy;
            const k = (sy * sw + sx) * 4;
            R = source[k] + lum;
            V = source[k + 1] + lum;
            B = source[k + 2] + lum;
          }
          let fond = 0;
          if (a < 1) {
            const os = forme(qx - 0.012, qy + 0.07);
            const t = Math.max(0, Math.min(1, (0.13 - os) / 0.19));
            fond = t * t * (3 - 2 * t) * ombre;
          }
          const al = a + fond * (1 - a);
          const part = al > 0 ? a / al : 0;
          o[i] = R * part;
          o[i + 1] = V * part;
          o[i + 2] = B * part;
          o[i + 3] = al * 255;
        }
      }
      x2.putImageData(sortie, 0, 0);
    };

    const image = (t) => {
      frame = 0;
      if (!preparer()) return;
      const t0 = performance.now();
      const dt = Math.max(0, Math.min(0.032, avant ? (t - avant) / 1000 : 0.016));
      avant = t;
      // ressorts sous-amortis : la matière dépasse, oscille, puis se pose
      for (let i = 0; i < 4; i++) {
        const h = dt / 4;
        for (const k of [0, 1]) {
          v[k] += ((but[k] - d[k]) * r.raideur - v[k] * r.amorti) * h;
          d[k] += v[k] * h;
        }
        vs += (-s * r.raideur * 1.3 - vs * r.amorti) * h;
        s += vs * h;
      }
      const reste = Math.abs(v[0]) + Math.abs(v[1]) + Math.abs(vs) > 0.006
        || Math.abs(but[0] - d[0]) + Math.abs(but[1] - d[1]) + Math.abs(s) > 0.0012;
      if (!reste) { d[0] = but[0]; d[1] = but[1]; s = v[0] = v[1] = vs = 0; avant = 0; }
      peindre();
      ctx.compter(performance.now() - t0);
      if (reste) kick();
    };
    const kick = () => { if (!frame) frame = requestAnimationFrame(image); };
    const lieu = (e) => {
      const b = hote.getBoundingClientRect();
      return [(e.clientX - b.left - b.width / 2) / b.height, (b.height / 2 - (e.clientY - b.top)) / b.height];
    };
    const tirer = (p) => {
      point = p;
      const dedans = Math.abs(p[0]) < DEMI_L + 0.05 && Math.abs(p[1]) < DEMI_H + 0.05;
      but[0] = dedans ? p[0] * r.souplesse * 0.36 : 0;
      but[1] = dedans ? p[1] * r.souplesse * 0.55 : 0;
      kick();
    };
    const lacher = () => { but[0] = but[1] = 0; kick(); };
    const onMove = (e) => {
      if (ctx.mouvementReduit()) return;
      cancelAnimationFrame(demo);
      tirer(lieu(e));
    };
    const onDown = (e) => {
      if (ctx.mouvementReduit()) return;
      point = lieu(e);
      vs += r.souplesse * 1.1;
      kick();
    };
    const rejouer = () => {
      cancelAnimationFrame(demo);
      lacher();
      if (ctx.mouvementReduit()) return;
      point = [0.24, 0.12];
      vs += r.souplesse * 1.2;
      v[0] += r.souplesse * 1.4;
      kick();
    };
    const onLoad = () => { source = null; kick(); };
    hote.addEventListener("pointermove", onMove, { passive: true });
    hote.addEventListener("pointerdown", onDown);
    hote.addEventListener("pointerleave", lacher);
    window.addEventListener("blur", lacher);
    img.addEventListener("load", onLoad);
    const taille = new ResizeObserver(kick);
    taille.observe(hote);
    // l'ombre dépend du thème
    const theme = new MutationObserver(kick);
    for (const n of [document.documentElement, document.body]) theme.observe(n, { attributes: true });

    return {
      regler(n) { r = { ...r, ...n }; kick(); },
      rejouer,
      detruire() {
        cancelAnimationFrame(frame);
        cancelAnimationFrame(demo);
        taille.disconnect();
        theme.disconnect();
        hote.removeEventListener("pointermove", onMove);
        hote.removeEventListener("pointerdown", onDown);
        hote.removeEventListener("pointerleave", lacher);
        window.removeEventListener("blur", lacher);
        img.removeEventListener("load", onLoad);
        img.classList.remove("fx-gelee-source");
        canvas.remove();
        racine.classList.remove("fx-gelee");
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
