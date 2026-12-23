/* Une icône vectorielle par effet (24 × 24, trait, couleur héritée). Dessinées pour sHADEX. */
const P = {
  /* panneau devant des contours brouillés */
  "flou-arriere-plan": '<path d="M3 7V4h3M10 4h4M18 4h3v3M3 11v2M21 11v2M3 17v3h3M18 20h3v-3M10 20h4"/><rect x="7" y="8" width="10" height="8" rx="2"/>',
  /* panneau devant une page en retrait */
  "profondeur-panneau": '<path d="M7 8V5a1 1 0 0 1 1-1h8a1 1 0 0 1 1 1v3"/><rect x="3" y="9" width="18" height="11" rx="2"/>',
  aurore: '<path d="M4 14c2-6 3 1 5-4s3 1 5-3 3 0 6-3M5 18c2-4 3 0 5-3s3 1 5-2 3 0 5-2M7 21h10"/>',
  "halo-curseur": '<path d="M9 9l4 11 2-4.5 4.500-2z"/><path d="M6 12H3M7.500 7.500 5.500 5.500M12 6V3M16.500 7.500l2-2"/>',
  "relief-cartes": '<path d="M5 6l14-2v16l-14-2z"/><path d="M8 14l3-3 2 2 3-4"/>',
  "braise-bouton": '<rect x="3" y="13" width="18" height="8" rx="3"/><path d="M12 9V3M7 10 5 6M17 10l2-4"/>',
  "entree-cascade": '<path d="M4 6h9M7 12h10M10 18h11"/><path d="M19 8V3m-2 2 2-2 2 2"/>',
  "grain-mat": '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M8 8h.01M14 7h.01M17 11h.01M11 12h.01M7 15h.01M15 16h.01M11 18h.01"/>',
  "revelation-titre": '<path d="M4 7h16M4 12h10"/><path d="M4 17h5M13 17h7M13 14v6"/>',
  "dissolution-page": '<path d="M12 4H5a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h7z"/><path d="M15 5h.01M19 6h.01M16 9h.01M15 13h.01M19 11h.01M17 17h.01M20 16h.01M15 19h.01"/>',
  "bouton-en-panneau": '<rect x="3" y="15" width="9" height="6" rx="2"/><path d="M11 3h9a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1h-9"/><path d="M13 12l4-4m-4 0h4v4"/>',
  "encre-selection": '<rect x="3" y="6" width="18" height="12" rx="3"/><circle cx="9" cy="12" r="1.500"/><path d="M12.500 9a4 4 0 0 1 0 6M15.500 8.500a6 6 0 0 1 0 7"/>',
  "pastille-glissante": '<rect x="2" y="8" width="20" height="8" rx="4"/><circle cx="7" cy="12" r="2"/><path d="M12 12h6m-2-2 2 2-2 2"/>',
  "nuage-holographique": '<circle cx="7" cy="8" r="1.4"/><circle cx="12" cy="5" r="1.4"/><circle cx="17" cy="8" r="1.4"/><circle cx="5" cy="14" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="19" cy="14" r="1.4"/><circle cx="9" cy="19" r="1.4"/><circle cx="15" cy="19" r="1.4"/>',
  "nuage-essaim": '<circle cx="7" cy="8" r="1.4"/><circle cx="12" cy="5" r="1.4"/><circle cx="17" cy="8" r="1.4"/><circle cx="5" cy="14" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="19" cy="14" r="1.4"/><circle cx="9" cy="19" r="1.4"/><circle cx="15" cy="19" r="1.4"/>',
  "nuage-vortex": '<circle cx="7" cy="8" r="1.4"/><circle cx="12" cy="5" r="1.4"/><circle cx="17" cy="8" r="1.4"/><circle cx="5" cy="14" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="19" cy="14" r="1.4"/><circle cx="9" cy="19" r="1.4"/><circle cx="15" cy="19" r="1.4"/>',
  "nuage-sable": '<circle cx="7" cy="8" r="1.4"/><circle cx="12" cy="5" r="1.4"/><circle cx="17" cy="8" r="1.4"/><circle cx="5" cy="14" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="19" cy="14" r="1.4"/><circle cx="9" cy="19" r="1.4"/><circle cx="15" cy="19" r="1.4"/>',
  "nuage-onde": '<circle cx="7" cy="8" r="1.4"/><circle cx="12" cy="5" r="1.4"/><circle cx="17" cy="8" r="1.4"/><circle cx="5" cy="14" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="19" cy="14" r="1.4"/><circle cx="9" cy="19" r="1.4"/><circle cx="15" cy="19" r="1.4"/>',
  "liste-deroulante": '<rect x="4" y="3" width="16" height="6" rx="2"/><path d="m14 5.5 1.5 1.5L17 5.5"/><path d="M7 14h10M7 19h10"/>',
  "mise-au-point": '<path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3"/><circle cx="12" cy="12" r="3.500"/>',
  "reflet-inclinaison": '<rect x="4" y="5" width="16" height="14" rx="2"/><path d="M8 19 15 5M12 19l5-10"/>',
  "ombre-lumiere": '<circle cx="6" cy="6" r="2.500"/><rect x="9" y="9" width="9" height="9" rx="2"/><path d="M12 21h7a2 2 0 0 0 2-2v-7"/>',
  "lisere-voyageur": '<path d="M13 5h5a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3v-3"/><path d="M3 9V8a3 3 0 0 1 3-3h3" stroke-dasharray="1.500 3"/><circle cx="13" cy="5" r="1.500" fill="currentColor"/>',
  "verre-depoli": '<circle cx="9" cy="9" r="6"/><rect x="9" y="9" width="12" height="12" rx="3"/><path d="M12 17l5-5M15 18l3-3"/>',
  "halo-champ": '<rect x="4" y="9" width="16" height="6" rx="2"/><path d="M8 11v2M2 7a4 4 0 0 1 4-3h12a4 4 0 0 1 4 3M2 17a4 4 0 0 0 4 3h12a4 4 0 0 0 4-3"/>',
  "trait-souligne": '<path d="M7 4v7a5 5 0 0 0 10 0V4"/><path d="M4 20h11m3 0h2"/>',
  "coche-dessinee": '<circle cx="12" cy="12" r="9"/><path d="M8 12.500l3 3 5-6"/>',
  "progression-liquide": '<rect x="3" y="8" width="18" height="8" rx="3"/><path d="M6 12.500c1.500-2 3-2 4.500 0s3 2 4.500 0"/>',
  "squelette-souffle": '<circle cx="6.500" cy="7" r="3"/><path d="M12 6h9M12 9h6M4 15h16M4 19h11"/>',
  "chiffre-roulant": '<rect x="6" y="3" width="12" height="18" rx="3"/><path d="M10.500 10l2-1.500V16M9 6h6M9 18.500h6"/>',
  "bouton-aimante": '<path d="M6 4v7a6 6 0 0 0 12 0V4h-4v7a2 2 0 0 1-4 0V4z"/><path d="M6 8h4M14 8h4M12 20v2"/>',
  "parallaxe-entete": '<rect x="3" y="3" width="18" height="10" rx="2"/><path d="M3 11l5-4 4 3 3-2 6 4M5 17h14M5 21h9"/>',
};
export const icone = (id, propre) =>
  `<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[id] ?? propre ?? '<circle cx="12" cy="12" r="8"/>'}</svg>`;
