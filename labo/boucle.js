/**
 * Boucle vidéo posée sur la photo d'exemple : pour les matières (liquide versé, feuillage au vent) qu'un shader
 * ne sait pas déplacer sans tordre le décor. Ne tourne que visible, fenêtre active, et au survol en vignette.
 */
export function boucle(fichier, racine, reglages, ctx) {
  const hote = racine.matches("[data-fx-photo]") ? racine : racine.querySelector("[data-fx-photo]");
  if (!hote) return { regler() {}, rejouer() {}, detruire() {} };
  const video = Object.assign(document.createElement("video"), { muted: true, loop: true, playsInline: true });
  video.setAttribute("aria-hidden", "true");
  video.style.cssText = "position:absolute;inset:0;width:100%;height:100%;object-fit:cover;border-radius:inherit";
  if (getComputedStyle(hote).position === "static") hote.style.position = "relative";
  hote.append(video);
  const vignette = racine.classList.contains("vg") && !racine.classList.contains("grande");
  let r = { ...reglages }, survol = false, visible = false, adresse = null, fini = false;
  const jouer = () => {
    video.playbackRate = Math.min(2, Math.max(0.5, r.vitesse ?? 1));
    const oui = r.anime !== false && visible && !document.hidden && !document.documentElement.hasAttribute("data-fx-pause") && !ctx.mouvementReduit() && !racine.closest("[data-fx-reduit]") && (!vignette || survol);
    if (oui) video.play().catch(() => {});
    else video.pause();
  };
  // chargée en mémoire : WebKit ne lit pas une vidéo servie par un schéma maison
  fetch(new URL(`illustrations/${fichier}`, import.meta.url)).then((x) => x.blob()).then((b) => {
    if (fini) return;
    video.src = adresse = URL.createObjectURL(new Blob([b], { type: "video/mp4" }));
    jouer();
  }).catch(() => video.remove()); // la photo reste affichée
  const entrer = () => { survol = true; jouer(); }, sortir = () => { survol = false; jouer(); };
  racine.addEventListener("pointerenter", entrer);
  racine.addEventListener("pointerleave", sortir);
  document.addEventListener("visibilitychange", jouer);
  const vue = new IntersectionObserver((l) => { visible = l.at(-1).isIntersecting; jouer(); });
  vue.observe(hote);
  const pause = new MutationObserver(jouer); // fenêtre inactive
  pause.observe(document.documentElement, { attributes: true, attributeFilter: ["data-fx-pause"] });
  return {
    regler(n) { r = { ...r, ...n }; jouer(); },
    rejouer() { video.currentTime = 0; jouer(); },
    etat: () => ({ actif: true, alertes: [] }),
    detruire() {
      fini = true;
      vue.disconnect(); pause.disconnect();
      racine.removeEventListener("pointerenter", entrer);
      racine.removeEventListener("pointerleave", sortir);
      document.removeEventListener("visibilitychange", jouer);
      video.remove();
      if (adresse) URL.revokeObjectURL(adresse);
    },
  };
}

