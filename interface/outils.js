/* Petits outils partagés par les vues. */
export const $ = (s, r = document) => r.querySelector(s);
export const el = (h) => { const t = document.createElement("template"); t.innerHTML = h.trim(); return t.content.firstChild; };
export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const PT = { flou: "#8fb3e0", transition: "#a894f0", shader: "#8fd0b4", "lumière": "#e8c87a", "relief 3D": "#e2a0b8", particules: "#e8a57a", "matière": "#b7ad98", retour: "#9fcf9a", texte: "#d9c7a0", "données": "#c9a27e" };
/** bouton qui dit un instant ce qui vient de se passer, puis reprend son texte */
export function confirmer(bouton, texte) {
  const avant = bouton.dataset.texte ?? (bouton.dataset.texte = bouton.textContent);
  bouton.textContent = texte;
  clearTimeout(bouton.minuterie);
  bouton.minuterie = setTimeout(() => { bouton.textContent = avant; }, 1500);
}
/** image choisie ou déposée, ramenée à une taille raisonnable ; null si elle est illisible */
export async function reduireImage(fichier, max = 1600) {
  const source = await createImageBitmap(fichier).catch(() => null);
  if (!source) return null;
  const k = Math.min(1, max / Math.max(source.width, source.height));
  const c = Object.assign(document.createElement("canvas"), { width: Math.max(1, Math.round(source.width * k)), height: Math.max(1, Math.round(source.height * k)) });
  c.getContext("2d").drawImage(source, 0, 0, c.width, c.height);
  source.close(); // l'image décodée peut peser des centaines de Mo
  return { image: c.toDataURL("image/jpeg", 0.9), l: c.width, h: c.height };
}
export const extraireJSON = (t) => JSON.parse(t.slice(t.indexOf("{"), t.lastIndexOf("}") + 1));
