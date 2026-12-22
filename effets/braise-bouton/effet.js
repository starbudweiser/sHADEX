/**
 * braise-bouton — un reflet traverse le bouton au survol ; au clic, il s'allume et lâche
 * une gerbe d'étincelles de forge qui retombent et s'éteignent.
 * Repris de mORTEX 3.1.3 (mortex/fx/sparks.ts et fx.css, data-fx="ember", bouton JOUER).
 * Le canvas des étincelles est créé au clic et retiré dès que la dernière meurt.
 * Contrat commun : voir README.md du labo.
 */

const CSS = `
.fx-braise [data-fx-bouton]{position:relative;overflow:hidden;isolation:isolate;
 transition:background .15s ease,transform .35s cubic-bezier(.2,1.5,.4,1)}
.fx-braise [data-fx-bouton]:active:not(:disabled){transform:scale(.96);transition-duration:.08s}
.fx-braise.fx-braise-reflet [data-fx-bouton]::before{content:"";position:absolute;inset:-2px;z-index:-1;
 background:linear-gradient(105deg,transparent 30%,rgba(255,250,235,.55) 48%,rgba(255,250,235,.1) 56%,transparent 70%);
 transform:translateX(-120%);pointer-events:none}
.fx-braise.fx-braise-reflet [data-fx-bouton]:hover:not(:disabled)::before{animation:fx-braise-reflet .95s cubic-bezier(.3,.1,.2,1) 1}
.fx-braise [data-fx-bouton]::after{content:"";position:absolute;inset:0;border-radius:inherit;
 background:radial-gradient(60% 120% at 50% 100%,rgba(255,240,200,.9),transparent 70%);opacity:0;pointer-events:none}
.fx-braise [data-fx-bouton].fx-braise-feu::after{animation:fx-braise-feu .7s ease-out 1}
.fx-braise-etincelles{position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:10000}
@keyframes fx-braise-reflet{to{transform:translateX(120%)}}
@keyframes fx-braise-feu{15%{opacity:.85}to{opacity:0}}
[data-fx-reduit] .fx-braise [data-fx-bouton]::before,[data-fx-reduit].fx-braise [data-fx-bouton]::before{animation:none!important}
`;

export const effet = {
  id: "braise-bouton",
  version: 1,
  nom: "Braise sur le bouton principal",
  famille: "particules",
  resume: "Un reflet traverse le bouton au survol, des étincelles jaillissent au clic.",
  role: "Saluer l'action principale d'une appli (lancer le jeu, publier, exporter) par une récompense brève, une seule fois par clic.",
  usages: ["Bouton principal d’un lanceur", "Bouton « Lancer » ou « Exporter »", "Validation finale d'un assistant"],
  origine: "sHADEX",
  themes: ["sombre", "clair"],
  cibles: ["[data-fx-bouton]"],
  parametres: [
    { cle: "nombre", nom: "Étincelles", type: "plage", min: 0, max: 140, pas: 1, defaut: 46 },
    { cle: "vie", nom: "Durée de vie", type: "plage", min: 300, max: 2600, pas: 50, defaut: 1075, unite: "ms" },
    { cle: "elan", nom: "Élan", type: "plage", min: 0.5, max: 2.5, pas: 0.05, defaut: 1, unite: "×" },
    { cle: "gravite", nom: "Gravité", type: "plage", min: 0, max: 0.4, pas: 0.01, defaut: 0.13 },
    { cle: "reflet", nom: "Reflet au survol", type: "interrupteur", defaut: true },
  ],
  cout: {
    repos: "Aucun : pas de canvas, pas d'écouteur actif hors du clic.",
    actif: "Environ une seconde de canvas 2D plein écran après chaque clic (46 étincelles, un dégradé radial chacune).",
    gpu: "Faible et bref ; le canvas est supprimé dès la dernière étincelle.",
  },
  mouvementReduit: "Le bouton s'allume au clic, sans reflet ni étincelles.",
  swift: {
    piste: "SwiftUI : TimelineView(.animation) + Canvas, actif seulement pendant la gerbe (un @State « jusqu'à » qui coupe la TimelineView). Le reflet : un Rectangle en dégradé .offset(x:) animé une fois au survol (.onHover), masqué par la forme du bouton. AppKit : CAEmitterLayer avec birthRate remis à 0 après 0,1 s fait la même gerbe sans code par image.",
    fichier: "swiftui.swift",
  },

  monter(racine, reglages, ctx) {
    const liberer = injecter("fx-braise-bouton-css", CSS);
    racine.classList.add("fx-braise");
    let r = { ...reglages };
    const timers = new Set();
    const canvases = new Set();

    const onClick = (e) => {
      const b = e.target instanceof Element ? e.target.closest("[data-fx-bouton]") : null;
      if (!b || b.disabled || !racine.contains(b)) return;
      b.classList.remove("fx-braise-feu");
      void b.offsetWidth; // relance l'animation CSS si l'on reclique pendant qu'elle joue
      b.classList.add("fx-braise-feu");
      const t = window.setTimeout(() => {
        b.classList.remove("fx-braise-feu");
        timers.delete(t);
      }, 750);
      timers.add(t);
      if (!ctx.mouvementReduit() && r.nombre > 0) gerbe(b.getBoundingClientRect(), ctx.theme() === "clair");
    };

    const gerbe = (box, light) => {
      const width = window.innerWidth;
      const height = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const canvas = document.createElement("canvas");
      canvas.className = "fx-braise-etincelles";
      canvas.setAttribute("aria-hidden", "true");
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      document.body.appendChild(canvas);
      canvases.add(canvas);
      const c2 = canvas.getContext("2d");
      c2.scale(dpr, dpr);
      const vie = r.vie;
      const sparks = Array.from({ length: r.nombre }, () => ({
        x: box.left + 4 + Math.random() * (box.width - 8),
        y: box.top + box.height * (0.3 + Math.random() * 0.5),
        vx: -(0.6 + Math.random() * 5.2) * (Math.random() < 0.82 ? 1 : -0.35) * r.elan,
        vy: (-2.6 + Math.random() * 3.4) * r.elan,
        life: vie * (0.6 + Math.random() * 0.8),
        r: 0.7 + Math.random() * 1.7,
        seed: Math.random() * 6.28,
        heat: 0.6 + Math.random() * 0.4,
      }));
      const g = r.gravite;
      const start = performance.now();
      let last = start;
      const step = (now) => {
        const t0 = performance.now();
        const dt = Math.min(32, now - last) / 16.67;
        last = now;
        c2.clearRect(0, 0, width, height);
        // sur le sable, la lumière ajoutée ne se verrait pas : braises plus sombres, peintes
        c2.globalCompositeOperation = light ? "source-over" : "lighter";
        let alive = 0;
        for (const s of sparks) {
          const age = (now - start) / s.life;
          if (age >= 1) continue;
          alive++;
          const px = s.x;
          const py = s.y;
          s.vx = s.vx * Math.pow(0.985, dt) + Math.sin(now * 0.008 + s.seed) * 0.03 * dt;
          s.vy = s.vy * Math.pow(0.985, dt) + g * dt;
          s.x += s.vx * dt;
          s.y += s.vy * dt;
          const fade = Math.pow(1 - age, 1.4);
          const hot = s.heat * (1 - age * 0.8);
          const rr = light ? 210 : 255;
          const gg = Math.round(light ? 70 + 70 * hot : 110 + 140 * hot);
          const bb = Math.round(light ? 10 : 20 + 170 * Math.max(0, hot - 0.6));
          const glow = c2.createRadialGradient(s.x, s.y, 0, s.x, s.y, s.r * 5);
          glow.addColorStop(0, `rgba(${rr},${gg},${bb},${(light ? 0.18 : 0.32) * fade})`);
          glow.addColorStop(1, `rgba(${rr},${gg},${bb},0)`);
          c2.fillStyle = glow;
          c2.beginPath();
          c2.arc(s.x, s.y, s.r * 5, 0, Math.PI * 2);
          c2.fill();
          c2.strokeStyle = `rgba(${rr},${gg},${bb},${0.95 * fade})`;
          c2.lineWidth = s.r * 1.1;
          c2.lineCap = "round";
          c2.beginPath();
          c2.moveTo(px - s.vx * 2.2, py - s.vy * 2.2);
          c2.lineTo(s.x, s.y);
          c2.stroke();
        }
        ctx.compter(performance.now() - t0);
        if (alive > 0 && canvas.isConnected) requestAnimationFrame(step);
        else {
          canvas.remove();
          canvases.delete(canvas);
        }
      };
      requestAnimationFrame(step);
    };

    racine.addEventListener("click", onClick, true);
    const appliquer = () => racine.classList.toggle("fx-braise-reflet", !!r.reflet);
    appliquer();

    return {
      regler(n) {
        r = { ...r, ...n };
        appliquer();
      },
      rejouer() {
        racine.querySelector("[data-fx-bouton]")?.click();
      },
      detruire() {
        racine.removeEventListener("click", onClick, true);
        timers.forEach((t) => clearTimeout(t));
        canvases.forEach((c) => c.remove());
        racine.querySelectorAll(".fx-braise-feu").forEach((b) => b.classList.remove("fx-braise-feu"));
        racine.classList.remove("fx-braise", "fx-braise-reflet");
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
