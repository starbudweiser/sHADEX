/**
 * Un seul contexte WebGL pour tous les effets (WebKit en limite le nombre) : le shader est dessiné hors écran,
 * puis recopié dans le canvas 2D de l'effet. Rien ne tourne tout seul : un appel = une image.
 *
 *   const rendu = dessiner(canvas2d, FRAGMENT, { uT: 1.2, uM: [0.5, 0.5], uC: [1, 0.8, 0.5] });  // false si WebGL absent
 *
 * Le fragment reçoit `uniform vec2 uR;` (taille en pixels) et utilise gl_FragCoord (origine en bas à gauche).
 * La transparence est prémultipliée. Les uniformes sont des nombres, des tableaux de 2, 3 ou 4 nombres, ou une image
 * chargée (HTMLImageElement, ou HTMLCanvasElement opaque) lue par `uniform sampler2D` : coordonnées (x, y) avec
 * y = 0 en BAS de l'image. Un canvas est envoyé une seule fois : `oublier(canvas)` après l'avoir redessiné ou jeté.
 */
let gl = null, surface = null;
const programmes = new Map();
let textures = new WeakMap();
const VERTEX = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";

function ouvrir() {
  if (gl && !gl.isContextLost()) return gl;
  surface = document.createElement("canvas");
  programmes.clear();
  textures = new WeakMap();
  gl = surface.getContext("webgl", { premultipliedAlpha: true, preserveDrawingBuffer: true, antialias: false, depth: false, powerPreference: "low-power" });
  if (!gl) return null;
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  return gl;
}

function programme(fragment) {
  if (programmes.has(fragment)) return programmes.get(fragment);
  const compiler = (type, src) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s));
    return s;
  };
  const p = gl.createProgram();
  gl.attachShader(p, compiler(gl.VERTEX_SHADER, VERTEX));
  gl.attachShader(p, compiler(gl.FRAGMENT_SHADER, fragment));
  gl.bindAttribLocation(p, 0, "p");
  gl.linkProgram(p);
  gl.getAttachedShaders(p).forEach((s) => gl.deleteShader(s)); // le programme lié n'en a plus besoin
  const ok = gl.getProgramParameter(p, gl.LINK_STATUS) ? { p, lieux: new Map() } : null;
  programmes.set(fragment, ok);
  return ok;
}

function texture(image) {
  if (textures.has(image)) return textures.get(image);
  const t = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  textures.set(image, t);
  return t;
}

/** Libère la texture d'une image ou d'un canvas (à appeler quand on ne s'en sert plus, ou qu'on l'a redessiné). */
export function oublier(image) {
  const t = textures.get(image);
  if (t && gl) gl.deleteTexture(t);
  textures.delete(image);
}

export function dessiner(cible, fragment, uniformes = {}) {
  if (!ouvrir()) return false;
  const l = cible.width, h = cible.height;
  const prog = programme(fragment);
  if (!prog || l < 2 || h < 2) return false;
  if (surface.width !== l || surface.height !== h) { surface.width = l; surface.height = h; }
  gl.viewport(0, 0, l, h);
  gl.useProgram(prog.p);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  let unite = 0;
  for (const [nom, v] of Object.entries({ uR: [l, h], ...uniformes })) {
    if (!prog.lieux.has(nom)) prog.lieux.set(nom, gl.getUniformLocation(prog.p, nom));
    const u = prog.lieux.get(nom);
    if (v instanceof HTMLImageElement || v instanceof HTMLCanvasElement) {
      if (v instanceof HTMLImageElement && (!v.complete || !v.naturalWidth)) return false; // pas encore chargée : redessiner au « load »
      gl.activeTexture(gl.TEXTURE0 + unite);
      gl.bindTexture(gl.TEXTURE_2D, texture(v));
      gl.uniform1i(u, unite++);
    } else if (typeof v === "number") gl.uniform1f(u, v);
    else gl[`uniform${v.length}fv`](u, v);
  }
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  const c = cible.getContext("2d");
  c.clearRect(0, 0, l, h);
  c.drawImage(surface, 0, 0);
  return true;
}
