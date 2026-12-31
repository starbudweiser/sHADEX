/* Signature de mouvement : quatre curseurs accordent tous les effets d'une appli entre eux. */
import { $, el, esc, confirmer } from "./outils.js";
import { creerVignette } from "../labo/vignettes.js";
import { reglagesParDefaut } from "../labo/moteur.js";
import { L } from "./i18n.js";

const CURSEURS = [["tempo", "pose", "vif", 0.6, 1.6], ["souplesse", "ferme", "elastique", 0, 1], ["chaleur", "neutre", "braise", 0, 1], ["ampleur", "retenue", "ample", 0.4, 1.6]];
const DEPARTS = {
  sFeutree: { tempo: 0.7, souplesse: 0.1, chaleur: 0.35, ampleur: 0.6 },
  sPrecise: { tempo: 1.4, souplesse: 0, chaleur: 0, ampleur: 0.5 },
  sChaleureuse: { tempo: 0.95, souplesse: 0.55, chaleur: 0.85, ampleur: 1.05 },
  sJoueuse: { tempo: 1.2, souplesse: 1, chaleur: 0.65, ampleur: 1.5 },
};
const MUR = ["pastille-glissante", "entree-cascade", "lamelles-reversibles", "selection-fusionnee", "relief-cartes", "liste-deroulante"];
const nombre = (v) => String(Math.round(v * 100) / 100);
const mele = (a, b, k) => "#" + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, "0")).join("");
const teinte = (c) => (c < 0.6 ? mele("#cfc6b4", "#fbbf24", c / 0.6) : mele("#fbbf24", "#f2793a", (c - 0.6) / 0.4));

/** règle un effet d'après la nature de chacun de ses paramètres */
export function accorder(f, s) {
  return Object.fromEntries(f.parametres.map((p) => {
    if (p.type === "couleur") return [p.cle, teinte(s.chaleur)];
    if (p.type !== "plage") return [p.cle, p.defaut];
    let v = p.defaut;
    if (/rebond|etirement/.test(p.cle)) v = p.min + (p.max - p.min) * s.souplesse;
    else if (p.unite === "s" || p.unite === "ms") v = p.defaut / s.tempo;
    else if (/distance|angle|parallaxe|derive|ecart|arrondi/.test(p.cle)) v = p.defaut * s.ampleur;
    return [p.cle, Number(Math.min(p.max, Math.max(p.min, Math.round(v / p.pas) * p.pas)).toFixed(4))];
  }));
}
/** la signature sous une forme qu'un projet peut reprendre */
export function jetons(s, sorte) {
  const t = Math.round(320 / s.tempo), c = teinte(s.chaleur);
  if (sorte === "css") return `:root {\n  --duree: ${t}ms;\n  --courbe: cubic-bezier(.2, ${nombre(1 + s.souplesse * 0.6)}, .3, 1);\n  --accent: ${c};\n  --ampleur: ${nombre(s.ampleur)};\n}`;
  if (sorte === "swiftui") {
    const [r, g, b] = [1, 3, 5].map((i) => (parseInt(c.slice(i, i + 2), 16) / 255).toFixed(3));
    return `extension Animation {\n  static let signature = Animation\n    .spring(duration: ${nombre(t / 1000)}, bounce: ${nombre(s.souplesse * 0.5)})\n}\n\nextension Color {\n  static let accent = Color(\n    red: ${r}, green: ${g}, blue: ${b})\n}`;
  }
  return L("signatureTexte", t, L(s.souplesse > 0.5 ? "rebondNet" : s.souplesse > 0.15 ? "rebondLeger" : "rebondSans"), c, nombre(s.ampleur));
}

/** prefs.signatures = { nom: {tempo, souplesse, chaleur, ampleur} } ; prefs.signature = nom choisi, ou clé d'un départ */
export function vueSignature({ fen, titre, fx, mots, prefs, garder, vivants, appel, demander, grossir, memo }) {
  let siennes = { ...prefs.signatures };
  let choisie = siennes[prefs.signature] || DEPARTS[prefs.signature] ? prefs.signature : Object.keys(siennes)[0] ?? "sChaleureuse";
  let s = { ...(siennes[choisie] ?? DEPARTS[choisie]) }, modifiee = false, sorte = "css", attente = 0;
  if (memo.s) ({ choisie, s, modifiee, sorte } = memo); // réglage en cours, gardé d'un rendu à l'autre
  const retenir = () => Object.assign(memo, { choisie, s, modifiee, sorte });

  const t = titre(L("signature"), L("signatureSous"));
  const actions = el(`<span class="actions-titre"><button class="b">${L("nouvelle")}</button><button class="b pri">${L("garderSignature")}</button></span>`);
  t.append(actions);
  const corps = el(`<div class="signature"><div class="pan"></div><div class="mur"></div><div class="pan"><p class="h">${L("communs")}</p></div></div>`);
  fen.append(t, corps);
  const [gauche, mur, droite] = corps.children, [neuve, enregistrer] = actions.children;

  const scenes = MUR.map((id) => {
    const c = el(`<div><div class="hote"></div><span>${esc(fx(id).nom)}</span></div>`);
    mur.append(c);
    const v = creerVignette($(".hote", c), fx(id), reglagesParDefaut(fx(id)), mots());
    c.onpointerenter = v.jouer;
    vivants.push(v.moteur);
    return { id, ...v };
  });
  vivants.push({ detruire: () => clearTimeout(attente) });

  const pre = el("<pre></pre>");
  const emporter = () => { pre.textContent = jetons(s, sorte); retenir(); };
  const appliquer = (delai = 260) => {
    mur.style.setProperty("--action", teinte(s.chaleur));
    scenes.forEach((v) => v.moteur.regler(v.id, accorder(fx(v.id), s)));
    emporter();
    clearTimeout(attente);
    attente = setTimeout(() => scenes.forEach((v, i) => setTimeout(() => v.racine.isConnected && v.jouer(), i * 110)), delai);
  };

  const choisir = (k) => { choisie = k; s = { ...(siennes[k] ?? DEPARTS[k]) }; modifiee = false; garder("signature", k); listes(); poser(); appliquer(60); };
  const ranger = () => { garder("signatures", siennes); garder("signature", choisie); };
  /** saisie du nom dans la liste, à la place où la signature ira */
  const nommer = (valider) => {
    const champ = el(`<input class="nommer" maxlength="40" placeholder="${esc(L("nomSignature"))}">`);
    $(".siennes", gauche).append(champ);
    $(".rien", gauche)?.remove();
    champ.focus();
    let fini = false;
    const finir = (oui) => {
      if (fini) return;
      fini = true;
      const nom = champ.value.trim();
      if (oui && nom && !DEPARTS[nom]) valider(nom);
      listes();
    };
    champ.onkeydown = (e) => { if (e.key === "Enter") finir(true); if (e.key === "Escape") { e.stopPropagation(); finir(false); } };
    champ.onblur = () => finir(true);
  };
  const listes = () => {
    gauche.replaceChildren(el(`<p class="h">${L("signatures")}</p>`), el(`<div class="siennes"></div>`), el(`<p class="h suite">${L("demarrer")}</p>`));
    const carte = (k, nom, sous, hote, sienne) => {
      const b = el(`<div class="choix ${k === choisie ? "on" : ""}" role="button" tabindex="0"><b>${esc(nom)}</b><small>${esc(sous)}</small>${sienne ? `<button class="oter" title="${esc(L("supprimer"))}" aria-label="${esc(L("supprimer"))}">×</button>` : ""}</div>`);
      b.onclick = () => choisir(k);
      b.onkeydown = (e) => { if (e.target === b && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); choisir(k); } };
      if (sienne) $(".oter", b).onclick = (e) => {
        e.stopPropagation();
        delete siennes[k];
        if (k === choisie) { choisie = "sChaleureuse"; s = { ...DEPARTS[choisie] }; modifiee = false; }
        ranger(); listes(); poser(); appliquer(60);
      };
      hote.append(b);
    };
    const boite = $(".siennes", gauche);
    for (const nom of Object.keys(siennes)) carte(nom, nom, L(nom === choisie && modifiee ? "modifiee" : "enregistree"), boite, true);
    if (!boite.children.length) boite.append(el(`<p class="rien">${L("sansSignature")}</p>`));
    for (const k of Object.keys(DEPARTS)) carte(k, L(k), L(`${k}Txt`), gauche, false);
    retenir();
    grossir();
  };

  const curseurs = CURSEURS.map(([cle, bas, haut, min, max]) => {
    const n = el(`<label class="curseur"><b>${L(cle)}</b><output></output><input type="range" min="${min}" max="${max}" step="0.05"><small>${L(bas)}</small><small>${L(haut)}</small></label>`);
    $("input", n).oninput = (e) => {
      s[cle] = Number(e.target.value);
      $("output", n).textContent = nombre(s[cle]);
      if (!modifiee) { modifiee = true; if (!siennes[choisie]) choisie = null; listes(); }
      appliquer();
    };
    droite.append(n);
    return [cle, n];
  });
  const poser = () => curseurs.forEach(([k, n]) => { $("input", n).value = s[k]; $("output", n).textContent = nombre(s[k]); });

  const formats = el(`<span class="bascule"><button data-k="css">CSS</button><button data-k="swiftui">SwiftUI</button><button data-k="ia">${esc(L("formatIA"))}</button></span>`);
  const surFormat = () => { formats.querySelectorAll("button").forEach((b) => b.classList.toggle("on", b.dataset.k === sorte)); emporter(); };
  formats.querySelectorAll("button").forEach((b) => (b.onclick = () => { sorte = b.dataset.k; surFormat(); }));
  const bas = el(`<div class="actions"><button class="b">${L("copierTout")}</button><button class="b">${L("utiliser")}</button></div>`);
  bas.firstChild.onclick = () => { appel("copier", { texte: jetons(s, sorte) }); confirmer(bas.firstChild, L("copie")); };
  bas.lastChild.onclick = () => demander({
    texte: (appli) => `${L("signatureDemande", siennes[choisie] ? choisie : DEPARTS[choisie] ? L(choisie) : L("signature"), appli)}\n${jetons(s, "ia")}`,
    source: `/* CSS */\n${jetons(s, "css")}\n\n// SwiftUI\n${jetons(s, "swiftui")}`,
  });
  droite.append(el(`<p class="h suite">${L("emporter")}</p>`), formats, pre, bas);

  neuve.onclick = () => nommer((nom) => { siennes[nom] = { ...s }; choisie = nom; modifiee = false; ranger(); });
  enregistrer.onclick = () => {
    if (siennes[choisie]) { siennes[choisie] = { ...s }; modifiee = false; ranger(); listes(); confirmer(enregistrer, L("enregistree")); }
    else nommer((nom) => { siennes[nom] = { ...s }; choisie = nom; modifiee = false; ranger(); });
  };
  listes(); poser(); surFormat();
  requestAnimationFrame(() => appliquer(200));
}
