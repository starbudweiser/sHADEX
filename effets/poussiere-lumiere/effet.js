/**
 * poussiere-lumiere — des grains en profondeur dans un faisceau, au-dessus d'une image. Ils
 * ne bougent qu'au passage du curseur, puis se posent : la boucle s'arrête avec le dernier grain.
 */

const CSS = `
.fx-grains [data-fx-carte]{position:relative;overflow:hidden}
.fx-grains .fx-grains-toile{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
`;

export const effet = {
  id: "poussiere-lumiere",
  version: 1,
  nom: "Poussière dans la lumière",
  famille: "particules",
  resume: "Des grains dans un faisceau, qui ne bougent qu'au passage du curseur.",
  role: "Donner de la profondeur à une zone calme. L'air reste immobile tant que le curseur ne le traverse pas.",
  usages: ["Écran d'accueil", "État vide", "Présentation d'un objet"],
  origine: "sHADEX",
  themes: ["sombre", "clair"],
  cibles: ["[data-fx-carte]"],
  parametres: [{"cle": "nombre", "nom": "Nombre de grains", "type": "plage", "min": 60, "max": 400, "pas": 10, "defaut": 220}, {"cle": "lumiere", "nom": "Intensité du faisceau", "type": "plage", "min": 0.4, "max": 1, "pas": 0.02, "defaut": 0.8}, {"cle": "souffle", "nom": "Souffle du curseur", "type": "plage", "min": 0.2, "max": 2, "pas": 0.1, "defaut": 1}, {"cle": "freinage", "nom": "Glisse", "type": "plage", "min": 0.85, "max": 0.96, "pas": 0.005, "defaut": 0.93}],
  cout: {"repos": "Aucun calcul : l'image reste figée.", "actif": "Les grains sont redessinés jusqu'à leur arrêt.", "gpu": "Canvas 2D, quelques centaines de points. Faible à moyen."},
  mouvementReduit: "La poussière reste immobile.",
  swift: {"piste": "SwiftUI : Canvas pour le faisceau et les grains (profondeur = taille et flou), TimelineView(.animation(paused: immobile)) et .onContinuousHover pour donner l'impulsion ; on met en pause dès que la vitesse est nulle.", "fichier": "swiftui.swift"},
  icone: "<path d=\"M7 3h4l9 18H9z\"/><circle cx=\"13\" cy=\"10\" r=\".8\"/><circle cx=\"15\" cy=\"16\" r=\"1.2\"/><circle cx=\"4\" cy=\"13\" r=\".8\"/>",
  textes: {"en": {"nom": "Dust in light", "resume": "Specks of dust in a beam of light, stirred only as the cursor passes.", "role": "Give depth to a quiet area. The air stays still until the cursor moves through it.", "usages": ["Welcome screen", "Empty state", "Presentation of an item"], "cout": {"repos": "No computation: the image stays still.", "actif": "The grains are redrawn until they stop.", "gpu": "2D canvas, a few hundred dots. Low to moderate."}, "mouvementReduit": "The dust stays still.", "parametres": {"nombre": "Number of grains", "lumiere": "Beam intensity", "souffle": "Cursor draught", "freinage": "Glide"}}, "es": {"nom": "Polvo en la luz", "resume": "Motas en un haz de luz que solo se mueven al pasar el cursor.", "role": "Dar profundidad a una zona tranquila. El aire permanece inmóvil hasta que el cursor lo atraviesa.", "usages": ["Pantalla de bienvenida", "Estado vacío", "Presentación de un objeto"], "cout": {"repos": "Ningún cálculo: la imagen queda fija.", "actif": "Las motas se redibujan hasta detenerse.", "gpu": "Lienzo 2D, unos cientos de puntos. Bajo a medio."}, "mouvementReduit": "El polvo queda inmóvil.", "parametres": {"nombre": "Número de motas", "lumiere": "Intensidad del haz", "souffle": "Soplo del cursor", "freinage": "Deslizamiento"}}, "it": {"nom": "Pulviscolo nella luce", "resume": "Granelli in un fascio di luce, mossi solo dal passaggio del cursore.", "role": "Dare profondità a un'area quieta. L'aria resta immobile finché il cursore non la attraversa.", "usages": ["Schermata di benvenuto", "Stato vuoto", "Presentazione di un oggetto"], "cout": {"repos": "Nessun calcolo: l'immagine resta ferma.", "actif": "I granelli vengono ridisegnati finché non si fermano.", "gpu": "Canvas 2D, qualche centinaio di punti. Da basso a medio."}, "mouvementReduit": "La polvere resta immobile.", "parametres": {"nombre": "Numero di granelli", "lumiere": "Intensità del fascio", "souffle": "Soffio del cursore", "freinage": "Scivolamento"}}},
  vue: {
    html: '<div data-fx-carte><img src="../labo/illustrations/interieur.jpg" alt=""></div>',
    css: `.vg-poussiere-lumiere [data-fx-carte]{width:84%;aspect-ratio:8/5;border-radius:16px;background:#101116;box-shadow:0 0 0 1px var(--border),0 14px 30px rgba(0,0,0,.28)}
.vg-poussiere-lumiere img{display:block;width:100%;height:100%;object-fit:cover}
.vg-poussiere-lumiere.grande [data-fx-carte]{width:min(88%,520px);border-radius:22px}`,
    force: {"lumiere": 1},
  },

  monter(racine, reglages, ctx) {
    const hote = racine.matches("[data-fx-carte]") ? racine : racine.querySelector("[data-fx-carte]");
    if (!hote) return { regler() {}, detruire() {} };
    const liberer = injecter("fx-poussiere-lumiere-css", CSS);
    racine.classList.add("fx-grains");
    const canvas = document.createElement("canvas");
    canvas.className = "fx-grains-toile";
    canvas.setAttribute("aria-hidden", "true");
    hote.appendChild(canvas);
    const x2 = canvas.getContext("2d");
    let r = { ...reglages };
    let grains = [], frame = 0, demo = 0, avant = null;

    // tirage fixe : la même poussière à chaque montage
    const semer = () => {
      let s = 7;
      const h = () => (s = (s * 16807) % 2147483647) / 2147483647;
      grains = Array.from({ length: Math.round(r.nombre) }, () => {
        const t = h(), ecart = (h() + h() + h() - 1.5) * (0.13 + t * 0.34);
        return { x: 0.2 + t * 0.6 - ecart * 0.72, y: t * 1.05 + ecart * 0.45, z: h() ** 1.6, vx: 0, vy: 0 };
      }).sort((a, b) => a.z - b.z);
    };

    const peindre = () => {
      const w = hote.clientWidth, h = hote.clientHeight;
      if (w < 2 || h < 2) return;
      const t0 = performance.now();
      const k = Math.min(Math.min(window.devicePixelRatio || 1, 2), 700 / w);
      const W = Math.round(w * k), H = Math.round(h * k);
      if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
      x2.globalCompositeOperation = "source-over";
      x2.clearRect(0, 0, W, H);
      // pénombre sur l'image : un faisceau ne se voit que dans l'ombre
      x2.fillStyle = `rgba(9,10,16,${0.55 * r.lumiere})`;
      x2.fillRect(0, 0, W, H);
      // le faisceau retire un peu de pénombre, puis ajoute sa teinte chaude
      const nappes = [[0.13, 0.46, 0.2], [0.08, 0.33, 0.22], [0.04, 0.19, 0.24]];
      for (const [mode, couleur, gain] of [["destination-out", "0,0,0", 1], ["source-over", "255,218,168", 0.32]]) {
        x2.globalCompositeOperation = mode;
        for (const [haut, bas, a] of nappes) {
          const g = x2.createLinearGradient(W * 0.2, 0, W * 0.75, H);
          g.addColorStop(0, `rgba(${couleur},${a * gain * r.lumiere})`);
          g.addColorStop(1, `rgba(${couleur},0)`);
          x2.fillStyle = g;
          x2.beginPath();
          x2.moveTo(W * (0.2 - haut / 2), 0);
          x2.lineTo(W * (0.2 + haut / 2), 0);
          x2.lineTo(W * (0.8 + bas), H);
          x2.lineTo(W * (0.8 - bas), H);
          x2.fill();
        }
      }
      x2.globalCompositeOperation = "lighter";
      for (const p of grains) {
        // distance à l'axe du faisceau : un grain hors de la lumière s'éteint
        const axe = 0.2 + p.y * 0.6;
        const dans = Math.exp(-(((p.x - axe) / (0.07 + p.y * 0.2)) ** 2));
        const a = (0.04 + 0.96 * dans) * r.lumiere * (1 - p.y * 0.35);
        const flou = Math.max(0, p.z - 0.72) * 3.6;
        const rayon = (W / 600) * (0.9 + p.z * 2.3) * (1 + flou * 2.6);
        const X = p.x * W, Y = p.y * H;
        const g = x2.createRadialGradient(X, Y, 0, X, Y, rayon * 1.8);
        const fort = Math.min(1, (a * (0.8 + p.z * 0.8)) / (1 + flou * 3));
        g.addColorStop(0, `rgba(255,240,214,${fort})`);
        g.addColorStop(flou > 0.2 ? 0.55 : 0.3, `rgba(255,232,196,${fort * 0.7})`);
        g.addColorStop(1, "rgba(255,224,180,0)");
        x2.fillStyle = g;
        x2.fillRect(X - rayon * 2, Y - rayon * 2, rayon * 4, rayon * 4);
      }
      ctx.compter(performance.now() - t0);
    };
    const pas = () => {
      frame = 0;
      let reste = false;
      for (const p of grains) {
        p.x += p.vx; p.y += p.vy;
        p.vx *= r.freinage; p.vy *= r.freinage;
        if (Math.abs(p.vx) + Math.abs(p.vy) > 0.00012) reste = true;
        else p.vx = p.vy = 0;
      }
      peindre();
      if (reste) kick();
    };
    const kick = () => { if (!frame) frame = requestAnimationFrame(pas); };
    const souffler = (x, y, dx, dy) => {
      for (const p of grains) {
        const d2 = (p.x - x) ** 2 + (p.y - y) ** 2;
        const f = Math.exp(-d2 / 0.014) * (0.25 + p.z) * r.souffle;
        if (f < 0.002) continue;
        // entraînement, plus un léger tourbillon de part et d'autre du passage
        p.vx = Math.max(-0.012, Math.min(0.012, p.vx + (dx - (p.y - y) * dy * 2) * f * 0.14));
        p.vy = Math.max(-0.012, Math.min(0.012, p.vy + (dy + (p.x - x) * dx * 2) * f * 0.14));
      }
      kick();
    };
    const passer = (x, y) => {
      if (avant) souffler(x, y, Math.max(-0.1, Math.min(0.1, x - avant[0])), Math.max(-0.1, Math.min(0.1, y - avant[1])));
      avant = [x, y];
    };
    const onMove = (e) => {
      if (ctx.mouvementReduit()) return;
      cancelAnimationFrame(demo);
      const b = hote.getBoundingClientRect();
      passer((e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height);
    };
    const onLeave = () => { avant = null; };
    const rejouer = () => {
      cancelAnimationFrame(demo);
      avant = null;
      semer();
      kick();
      if (ctx.mouvementReduit()) return;
      let debut = 0;
      const balayer = (t) => {
        debut ||= t;
        const p = Math.min(1, (t - debut) / 700);
        passer(0.12 + 0.76 * p, 0.62 - 0.22 * Math.sin(p * Math.PI));
        if (p < 1) demo = requestAnimationFrame(balayer);
        else avant = null;
      };
      demo = requestAnimationFrame(balayer);
    };
    hote.addEventListener("pointermove", onMove, { passive: true });
    hote.addEventListener("pointerleave", onLeave);
    const taille = new ResizeObserver(kick);
    taille.observe(hote);
    semer();
    kick();

    return {
      regler(n) {
        const autre = n.nombre !== undefined && n.nombre !== r.nombre;
        r = { ...r, ...n };
        if (autre) semer();
        kick();
      },
      rejouer,
      detruire() {
        cancelAnimationFrame(frame);
        cancelAnimationFrame(demo);
        taille.disconnect();
        hote.removeEventListener("pointermove", onMove);
        hote.removeEventListener("pointerleave", onLeave);
        canvas.remove();
        racine.classList.remove("fx-grains");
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
