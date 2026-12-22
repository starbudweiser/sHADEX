/** Monte et démonte les effets sur une scène, fournit leur ctx et mesure leur coût. */
export const reglagesParDefaut = (fx) => Object.fromEntries((fx.parametres ?? []).map((p) => [p.cle, p.defaut]));

export function creerMoteur(racine, { surMesure } = {}) {
  const montes = new Map();
  let images = 0, ms = 0;
  const ctx = {
    mouvementReduit: () => !!racine.closest("[data-fx-reduit]"),
    theme: () => (document.documentElement.dataset.theme === "light" ? "clair" : "sombre"),
    compter: (d) => { images++; ms += d; },
  };
  const timer = surMesure && setInterval(() => {
    surMesure({ imagesParS: images * 2, msParS: ms * 2, animations: document.getAnimations().filter((a) => a.playState === "running").length });
    images = 0; ms = 0;
  }, 500);
  return {
    monter(fx, reglages) {
      if (!fx.monter || montes.has(fx.id)) return;
      try { montes.set(fx.id, fx.monter(racine, { ...reglages }, ctx)); }
      catch (e) { console.error(fx.id, e); }
    },
    demonter(id) { montes.get(id)?.detruire(); montes.delete(id); },
    regler(id, partiel) { montes.get(id)?.regler(partiel); },
    rejouer(id) { montes.get(id)?.rejouer?.(); },
    detruire() { clearInterval(timer); for (const id of [...montes.keys()]) this.demonter(id); },
  };
}
