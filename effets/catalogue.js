/**
 * Catalogue des effets : l'ordre d'affichage du labo. Ajouter un effet = créer
 * effets/<id>/effet.js (contrat dans README.md) puis ajouter son id ici.
 */
export const IDS = [
  "flou-arriere-plan",
  "profondeur-panneau",
  "aurore",
  "halo-curseur",
  "relief-cartes",
  "braise-bouton",
  "entree-cascade",
  "grain-mat",
  "revelation-titre",
  "dissolution-page",
  "bouton-en-panneau",
  "encre-selection",
  "pastille-glissante",
  "liste-deroulante",
  "nuage-holographique",
  "nuage-essaim",
  "nuage-vortex",
  "nuage-sable",
  "nuage-onde",
  "mise-au-point",
  "reflet-inclinaison",
  "ombre-lumiere",
  "lisere-voyageur",
  "verre-depoli",
  "halo-champ",
  "trait-souligne",
  "coche-dessinee",
  "progression-liquide",
  "squelette-souffle",
  "chiffre-roulant",
  "bouton-aimante",
  "parallaxe-entete",
  "focus-contextuel",
  "suivi-de-lecture",
  "bords-de-defilement",
  "entete-condense",
  "repere-nouveaute",
  "maintenir-pour-confirmer",
  "annulation-differee",
  "reordonnement-souple",
  "validation-de-champ",
  "zone-de-depot",
  "couches-parallaxe",
  "cube-page",
  "eventail-cartes",
  "bouton-extrude",
  "origami-depli",
  "profondeur-de-champ", "intention-devinee", "sillage-changements", "poids-des-actions", "densite-vivante", "eau-lac", "eau-verre", "vin-verse", "lumiere-ambiante", "ciel-nuages", "vent-feuillage", "vapeur", "flamme-bougie", "pluie", "brume"];

/** Charge toutes les fiches ; un effet qui ne se charge pas est signalé, pas ignoré. */
export async function chargerCatalogue(base = new URL(".", import.meta.url)) {
  const res = await Promise.allSettled(IDS.map((id) => import(new URL(`${id}/effet.js`, base).href)));
  return res.map((r, i) =>
    r.status === "fulfilled"
      ? r.value.effet
      : { id: IDS[i], nom: IDS[i], erreur: String(r.reason), parametres: [], famille: "?", resume: "Ne se charge pas." },
  );
}

export const FAMILLES = {
  flou: "Flou",
  transition: "Transition",
  shader: "Shader",
  lumière: "Lumière",
  "relief 3D": "Relief 3D",
  particules: "Particules",
  matière: "Matière",
  retour: "Retour visuel",
};
