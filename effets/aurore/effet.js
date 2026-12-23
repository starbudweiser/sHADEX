/**
 * aurore — deux rideaux de lumière calculés par un shader WebGL, derrière un titre de page.
 * Repris de mORTEX 3.1.3 (src/renderer/src/mortex/fx/aurora.ts, data-fx="aurora").
 * Rien ne tourne au repos : l'aurore se lève puis l'image reste figée ; un mouvement du
 * curseur la fait onduler quelques images, puis elle s'arrête de nouveau.
 * Contrat commun : voir README.md du labo.
 */

const VERTEX = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";

const FRAGMENT = `precision highp float;
uniform vec2 uR;uniform float uT;uniform vec2 uM;uniform float uF;
uniform vec3 uA;uniform vec3 uB;uniform vec3 uC;uniform float uK;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);vec2 u=f*f*(3.-2.*f);
 return mix(mix(h(i),h(i+vec2(1.,0.)),u.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),u.x),u.y);}
float fbm(vec2 p){float v=0.,a=.5;mat2 r=mat2(.8,.6,-.6,.8);
 for(int i=0;i<5;i++){v+=a*n(p);p=r*p*2.02+vec2(3.1,1.7);a*=.5;}return v;}
vec2 curtain(vec2 uv,float asp,float t,float seed,float base,float amp,float height,vec2 m){
 float x=uv.x*asp;
 float w=fbm(vec2(x*.55+seed,t*.06+seed));
 float edge=base+amp*(w-.5)+.06*sin(x*1.7+t*.25+seed)+m.y*.05;
 float xw=x+.35*fbm(vec2(x*1.2,uv.y*1.5+t*.05+seed))+m.x*.25;
 float rays=pow(fbm(vec2(xw*22.+seed*7.,uv.y*.9-t*.12)),1.5)*1.8;
 float d=uv.y-edge;
 float a=d>0.?exp(-d/height):exp(d/.018);
 a*=smoothstep(.15,.65,fbm(vec2(xw*.9+seed*3.,t*.05)))*(.35+rays);
 return vec2(clamp(d/(height*2.2),0.,1.),a);
}
vec3 tint(float k){vec3 c=mix(uA,uB,smoothstep(0.,.6,k));return mix(c,uC,smoothstep(.45,1.,k));}
void main(){
 vec2 uv=gl_FragCoord.xy/uR;float asp=uR.x/uR.y;vec2 m=uM-.5;
 vec2 c1=curtain(uv,asp,uT,0.,.5,.3,.34,m);
 vec2 c2=curtain(uv,asp,uT*1.1,5.3,.72,.2,.2,m*.6);
 float side=smoothstep(.06,.5,uv.x);
 float k=uK*uF*side;
 vec3 col=(tint(c1.x)*c1.y+tint(c2.x)*c2.y*.55)*k;
 float a=clamp((c1.y+c2.y*.55)*k,0.,1.);
 float dither=(h(gl_FragCoord.xy+fract(uT))-.5)/255.;
 gl_FragColor=vec4(col+dither,min(a,max(col.r,max(col.g,col.b))));
}`;

const CSS = `
[data-fx-entete].fx-aurore-hote{position:relative}
[data-fx-entete].fx-aurore-hote>:not(.fx-aurore){position:relative;z-index:1}
.fx-aurore{position:absolute;left:0;top:0;width:100%;height:var(--fx-aurore-h,160px);pointer-events:none;z-index:0;
 -webkit-mask-image:linear-gradient(transparent,#000 35%,#000 50%,transparent);mask-image:linear-gradient(transparent,#000 35%,#000 50%,transparent)}
`;

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);

export const effet = {
  id: "aurore",
  version: 1,
  nom: "Aurore boréale",
  famille: "shader",
  resume: "Une aurore se lève derrière le titre d'une page, puis reste immobile.",
  role: "Donner une identité à l'écran d'accueil sans rien animer en continu. L'aurore se lève à l'ouverture, ondule un peu quand le curseur passe, puis s'arrête.",
  usages: ["Titre de l'écran d'accueil", "Écran de bienvenue", "En-tête d'une page de présentation"],
  origine: "sHADEX",
  themes: ["sombre"],
  cibles: ["[data-fx-entete]"],
  parametres: [
    { cle: "intensite", nom: "Intensité", type: "plage", min: 0.1, max: 1, pas: 0.01, defaut: 0.58 },
    { cle: "levee", nom: "Durée du lever", type: "plage", min: 0, max: 10000, pas: 100, defaut: 5200, unite: "ms" },
    { cle: "hauteur", nom: "Hauteur", type: "plage", min: 80, max: 320, pas: 4, defaut: 160, unite: "px" },
    { cle: "definition", nom: "Définition du calcul", type: "plage", min: 0.25, max: 1, pas: 0.05, defaut: 0.55, unite: "×" },
    { cle: "curseur", nom: "Réaction au curseur", type: "interrupteur", defaut: true },
    { cle: "couleurA", nom: "Bas des rayons", type: "couleur", defaut: "#5ceb9e" },
    { cle: "couleurB", nom: "Milieu", type: "couleur", defaut: "#33b3c7" },
    { cle: "couleurC", nom: "Pointe", type: "couleur", defaut: "#fa9940" },
  ],
  cout: {
    repos: "Aucun calcul : l'image reste figée.",
    actif: "Une image WebGL par trame pendant le lever, puis quelques trames à chaque mouvement du curseur.",
    gpu: "Shader plein écran à 55 % de la définition (fbm à 5 octaves). Moyen pendant le lever, nul ensuite.",
  },
  mouvementReduit: "L'aurore s'affiche directement à pleine intensité, sans lever ni ondulation.",
  swift: {
    piste: "Metal : le même shader en .metal (fonction de fragment, mêmes uniformes), dessiné une fois dans un MTKView avec isPaused = true et enableSetNeedsDisplay = true. On appelle setNeedsDisplay() seulement pendant le lever et au mouvement du curseur. Sur macOS 14+, SwiftUI propose aussi .colorEffect(ShaderLibrary.aurore(...)).",
    fichier: "swiftui.swift",
  },

  monter(racine, reglages, ctx) {
    const hote = racine.matches("[data-fx-entete]") ? racine : racine.querySelector("[data-fx-entete]");
    if (!hote) return { regler() {}, detruire() {} };
    const liberer = injecter("fx-aurore-css", CSS);
    hote.classList.add("fx-aurore-hote");
    const canvas = document.createElement("canvas");
    canvas.className = "fx-aurore";
    canvas.setAttribute("aria-hidden", "true");
    hote.prepend(canvas);

    let r = { ...reglages };
    let start = performance.now();
    let frameId = 0;
    let mouse = [0.5, 0.5];
    let target = [0.5, 0.5];
    let drift = 0;
    const u = {};
    let gl = canvas.getContext("webgl", {
      premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: "low-power",
    });

    const compile = (type, src) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
    };
    if (gl) {
      const vs = compile(gl.VERTEX_SHADER, VERTEX);
      const fs = compile(gl.FRAGMENT_SHADER, FRAGMENT);
      const prog = gl.createProgram();
      if (vs && fs) {
        gl.attachShader(prog, vs);
        gl.attachShader(prog, fs);
        gl.linkProgram(prog);
      }
      if (!vs || !fs || !gl.getProgramParameter(prog, gl.LINK_STATUS)) gl = null;
      else {
        gl.useProgram(prog);
        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
        gl.enableVertexAttribArray(0);
        gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
        for (const k of ["uR", "uT", "uM", "uF", "uA", "uB", "uC", "uK"]) u[k] = gl.getUniformLocation(prog, k);
      }
    }

    const fit = () => {
      const scale = r.definition * Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(2, Math.round(canvas.clientWidth * scale));
      canvas.height = Math.max(2, Math.round(canvas.clientHeight * scale));
    };
    const kick = () => {
      if (frameId === 0 && gl) frameId = requestAnimationFrame(frame);
    };
    const frame = () => {
      frameId = 0;
      if (!gl) return;
      const t0 = performance.now();
      const still = ctx.mouvementReduit();
      const p = still || r.levee === 0 ? 1 : Math.min(1, (t0 - start) / r.levee);
      const eased = 1 - Math.pow(1 - p, 3);
      const dx = target[0] - mouse[0];
      const dy = target[1] - mouse[1];
      const k = still ? 1 : 0.09;
      mouse = [mouse[0] + dx * k, mouse[1] + dy * k];
      if (!still) drift += (Math.abs(dx) + Math.abs(dy)) * k * 1.6;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(u.uR, canvas.width, canvas.height);
      gl.uniform1f(u.uT, 11 + eased * 7 + drift);
      gl.uniform2f(u.uM, mouse[0], mouse[1]);
      gl.uniform1f(u.uF, still ? 1 : Math.min(1, p / 0.3));
      gl.uniform3fv(u.uA, hex(r.couleurA));
      gl.uniform3fv(u.uB, hex(r.couleurB));
      gl.uniform3fv(u.uC, hex(r.couleurC));
      gl.uniform1f(u.uK, r.intensite);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      ctx.compter(performance.now() - t0);
      if (!still && (p < 1 || Math.abs(dx) + Math.abs(dy) > 0.002)) kick();
    };

    const resize = new ResizeObserver(() => { fit(); kick(); });
    resize.observe(canvas);
    const onMove = (e) => {
      if (!r.curseur) return;
      const b = canvas.getBoundingClientRect();
      target = [Math.min(1, Math.max(0, (e.clientX - b.left) / b.width)), Math.min(1, Math.max(0, 1 - (e.clientY - b.top) / b.height))];
      kick();
    };
    const onLeave = () => { target = [0.5, 0.5]; kick(); };
    hote.addEventListener("pointermove", onMove, { passive: true });
    hote.addEventListener("pointerleave", onLeave);

    const appliquer = () => {
      hote.style.setProperty("--fx-aurore-h", `${r.hauteur}px`);
      fit();
      kick();
    };
    appliquer();

    return {
      regler(n) {
        r = { ...r, ...n };
        appliquer();
      },
      rejouer() {
        start = performance.now();
        drift = 0;
        kick();
      },
      detruire() {
        cancelAnimationFrame(frameId);
        resize.disconnect();
        hote.removeEventListener("pointermove", onMove);
        hote.removeEventListener("pointerleave", onLeave);
        gl?.getExtension("WEBGL_lose_context")?.loseContext();
        gl = null;
        canvas.remove();
        hote.classList.remove("fx-aurore-hote");
        hote.style.removeProperty("--fx-aurore-h");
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
