/* Ordonnance : où un effet aiderait une appli, où il y en a trop. L'agent regarde une capture (et le code, si un
   projet est choisi) et rend du JSON ; les effets proposés tournent ensuite pour de vrai sur une reproduction de l'écran. */
import { $, el, esc, reduireImage, extraireJSON, confirmer } from "./outils.js";
import { creerMoteur, reglagesParDefaut } from "../labo/moteur.js";
import { icone } from "./icones.js";
import { L } from "./i18n.js";

const IMAGES = ["montagne", "interieur", "objet", "ville", "foret", "abstrait"];
const image = (n) => new URL(`../labo/illustrations/${n}.jpg`, import.meta.url).href;

/* ---------- poser un effet sur un écran reproduit ---------- */
const marquer = (attr, ...noeuds) => noeuds.forEach((n) => n.setAttribute(attr, ""));
const rangees = (c) => { while (c.children.length === 1) c = c.children[0]; return [...c.children]; };
const cartes = (c) => { const r = rangees(c); return r.length > 1 && r.every((x) => x.tagName === r[0].tagName && Math.abs(x.offsetHeight - r[0].offsetHeight) < 8) ? r : [c]; };
const nombres = (c) => [...c.querySelectorAll("*")].filter((n) => !n.children.length && /^\D{0,3}\d[\d\s.,:]*\D{0,5}$/.test(n.textContent.trim())); // « 1 240 € », pas « Ligne 1 »
const surCartes = (c) => { marquer("data-fx-carte", ...cartes(c)); return c.parentElement; };
const seul = (attr) => (c) => { marquer(attr, c); return c.parentElement; };
const enfants = (attr, sur) => (c) => { marquer(attr, ...rangees(c)); if (sur) marquer(sur, c); return sur ? c.parentElement : c; };
/** effet → comment annoter l'élément visé ; rend la racine où le monter. Un effet absent d'ici est proposé sans aperçu. */
const POSES = {
  "bords-de-defilement": seul("data-fx-defile"),
  "suivi-de-lecture": enfants("data-fx-ligne", "data-fx-defile"),
  "sillage-changements": (c) => {
    nombres(c).forEach((n) => {
      const cellule = el("<span data-fx-cellule></span>");
      n.replaceWith(cellule);
      cellule.append(n);
      marquer("data-fx-valeur", n);
    });
    return c;
  },
  "maintenir-pour-confirmer": (c) => { c.prepend(el("<span data-fx-fond></span>")); return seul("data-fx-maintien")(c); },
  "halo-champ": seul("data-fx-champ"),
  "halo-curseur": surCartes, "relief-cartes": surCartes, "lisere-voyageur": surCartes, "reflet-inclinaison": surCartes, "ombre-lumiere": surCartes,
  "entree-cascade": (c) => { marquer("data-fx-carte", ...rangees(c)); return c; },
  "focus-contextuel": enfants("data-fx-element"),
  "repere-nouveaute": (c) => { const r = rangees(c); marquer("data-fx-element", ...r); marquer("data-fx-nouveau", r[0]); return c; },
  "encre-selection": enfants("data-fx-ligne"),
  "trait-souligne": enfants("data-fx-lien"),
  "revelation-titre": seul("data-fx-titre"),
  "lumiere-du-voisin": enfants("data-fx-tuile", "data-fx-voisins"),
  "fente-d-insertion": enfants("data-fx-ligne", "data-fx-liste"),
  "encre-qui-seche": seul("data-fx-encre"),
  "buee-de-discretion": seul("data-fx-buee"),
  "reordonnement-souple": enfants("data-fx-rang"),
  "patine-des-donnees": (c) => {
    cartes(c).forEach((x, i) => {
      marquer("data-fx-donnee", x);
      x.dataset.age = [0.15, 1, 0.55][i % 3];
      const n = nombres(x).at(-1);
      if (n) { marquer("data-fx-valeur", n); n.dataset.nouvelle = n.textContent; }
    });
    return c;
  },
  "jauge-incandescente": (c) => { // une piste et sa barre remplie : la barre devient le barreau qui chauffe
    const plein = c.firstElementChild, carte = c.parentElement;
    c.dataset.valeur = plein ? Math.min(1, Math.max(0.05, plein.offsetWidth / (c.offsetWidth || 1))) : 0.9;
    plein?.remove();
    marquer("data-fx-jauge", c);
    marquer("data-fx-eclaire", carte, c);
    for (const e of [carte, c]) e.style.backgroundImage = "var(--fx-jauge-lueur)";
    return carte.parentElement;
  },
};
const FORCE = { "maintenir-pour-confirmer": { fond: true } };
/* ce que doit être l'élément visé, dit à l'agent */
const VISER = {
  "bords-de-defilement": "la liste elle-même, avec height et overflow:auto, et assez de lignes pour dépasser", "suivi-de-lecture": "la liste elle-même, avec height et overflow:auto",
  "sillage-changements": "le bloc qui contient les chiffres, chaque chiffre seul dans son élément", "maintenir-pour-confirmer": "le bouton", "halo-champ": "le champ de saisie (un div)",
  "revelation-titre": "le titre", "jauge-incandescente": "la piste de la jauge, dont le seul enfant est la partie remplie, avec une largeur en pourcentage", "encre-qui-seche": "le paragraphe", "buee-de-discretion": "l'élément qui montre la donnée sensible",
};

/* ---------- l'écran reproduit par l'agent : tout ce qui n'est pas permis est retiré ---------- */
const BALISES = new Set(["DIV", "SPAN", "P", "B", "SMALL", "H1", "H2", "H3", "H4", "UL", "LI", "BUTTON", "HR", "I"]);
const STYLES = /^(display|flex(-direction|-wrap|-grow|-shrink|-basis)?|justify-content|align-(items|self|content)|gap|row-gap|column-gap|grid-(template-columns|template-rows|column|row)|(min-|max-)?(width|height)|margin(-\w+)?|padding(-\w+)?|color|background-color|opacity|border(-\w+)*|box-shadow|font-(size|weight|style|variant-numeric)|line-height|letter-spacing|text-(align|transform|overflow)|white-space|overflow(-[xy])?|list-style(-\w+)?)$/;
export function assainir(html) {
  const source = new DOMParser().parseFromString(String(html ?? "").slice(0, 40000), "text/html").body;
  let reste = 400;
  const copier = (n) => {
    if (n.nodeType === Node.TEXT_NODE) return document.createTextNode(n.data);
    if (n.nodeType !== Node.ELEMENT_NODE || !BALISES.has(n.tagName) || reste-- <= 0) return null;
    const x = document.createElement(n.tagName);
    if (x.tagName === "BUTTON") x.type = "button";
    for (const p of n.style) {
      const v = n.style.getPropertyValue(p);
      if (STYLES.test(p) && !/url|image|var\(|expression/i.test(v)) x.style.setProperty(p, v);
    }
    const c = n.getAttribute("data-c");
    if (/^[\w-]{1,40}$/.test(c ?? "")) x.dataset.c = c;
    if (IMAGES.includes(n.getAttribute("data-image"))) {
      x.style.background = `center/cover url("${image(n.getAttribute("data-image"))}")`;
      if (!x.style.display) x.style.display = "block";
      x.style.flexShrink = "0";
      return x;
    }
    n.childNodes.forEach((e) => { const y = copier(e); if (y) x.append(y); });
    return x;
  };
  const sortie = el(`<div class="libre"></div>`);
  source.childNodes.forEach((n) => { const x = copier(n); if (x) sortie.append(x); });
  return sortie;
}

/* ---------- la réponse de l'agent ---------- */
const court = (t, n) => String(t ?? "").trim().slice(0, n);
const taux = (v, defaut) => (Number.isFinite(Number(v)) ? Math.min(100, Math.max(4, Number(v))) : defaut);
function valider(brut, fx) {
  if (!brut || typeof brut.html !== "string" || !Array.isArray(brut.constats)) throw new Error("format");
  const ecran = assainir(brut.html);
  if (!ecran.children.length) throw new Error("écran vide");
  const cible = (c) => (/^[\w-]{1,40}$/.test(c ?? "") && $(`[data-c="${c}"]`, ecran) ? c : null);
  const vus = new Set();
  return {
    nom: court(brut.nom, 40) || "Appli",
    ecran,
    lignes: [
      ...brut.constats.filter((c) => c?.effet && fx(c.effet)?.id === c.effet && !vus.has(c.effet) && vus.add(c.effet)).slice(0, 5)
        .map((c) => ({ effet: c.effet, probleme: court(c.probleme, 120), pourquoi: court(c.pourquoi, 260), cible: cible(c.cible) })),
      ...(Array.isArray(brut.retirer) ? brut.retirer : []).slice(0, 4)
        .map((c) => ({ retirer: court(c?.nom, 60), probleme: L("aRetirer", court(c?.quoi, 110)), quoi: court(c?.quoi, 110), pourquoi: court(c?.pourquoi, 260), cible: cible(c?.cible) })),
    ],
    charge: { avant: taux(brut.charge?.avant, 20), apres: taux(brut.charge?.apres, 12) },
  };
}
const chiffre = (n) => n.toLocaleString(document.documentElement.lang);
function exemple() {
  const noms = L("xArticles").split("|"), prix = [184, 960, 74, 1240, 58, 32];
  const ecran = el(`<div class="modele"><header><h4>${L("xCommandes")}</h4><button class="nouveau" data-c="nouveau">${L("xNouvelle")}</button></header>
<div class="cadre-liste" data-c="cadre"><div class="commandes" data-c="liste" tabindex="0">${IMAGES.map((n, i) => `<div><img src="${image(n)}" alt=""><span>${esc(noms[i])}</span><span><b>${chiffre(prix[i])}</b></span></div>`).join("")}</div></div>
<div class="bas"><button class="suppr" data-c="suppr">${L("xSupprimer")}</button></div></div>`);
  return {
    nom: L("exempleSeul"), ecran, exemple: true,
    lignes: [
      { effet: "bords-de-defilement", probleme: L("x1"), pourquoi: L("x1t"), cible: "liste", ou: [1, 0.86, 14] },
      { effet: "sillage-changements", probleme: L("x2"), pourquoi: L("x2t"), cible: "liste", ou: [1, 0.115, 14] },
      { effet: "maintenir-pour-confirmer", probleme: L("x3"), pourquoi: L("x3t"), cible: "suppr", ou: [0, 0, 0] },
      { retirer: L("x4n"), probleme: L("aRetirer", L("x4")), quoi: L("x4"), pourquoi: L("x4t"), cible: "nouveau", ou: [1, 0, 0] },
    ],
    charge: { avant: 78, apres: 12 },
  };
}

export const consigneOrdonnance = (cat, langue, dossier) => `Tu es designer d'interface. La capture montre une application. Fais-en l'ordonnance : les endroits où un effet réglerait un vrai problème d'usage, et ce qui bouge pour rien.
${dossier ? `Le code de l'application est dans ${dossier}. Lis-le (sans rien modifier) pour repérer les animations déjà présentes, surtout celles qui tournent en boucle ou se déclenchent sans action de l'utilisateur.` : `Tu n'as que la capture : elle ne montre aucun mouvement, donc laisse "retirer" vide.`}

Réponds par un seul objet JSON, sans texte autour :
{"nom":"nom de l'application","html":"…","constats":[{"probleme":"…","pourquoi":"…","effet":"identifiant","cible":"…"}],"retirer":[{"nom":"…","quoi":"…","pourquoi":"…","cible":"…"}],"charge":{"avant":0,"apres":0}}

- constats : de 0 à 4, le plus utile d'abord. Chaque effet règle un problème visible sur la capture ou certain d'après le code ; un effet qui ne ferait que décorer n'a pas sa place. "probleme" : ce que vit l'utilisateur, 60 caractères au plus. "pourquoi" : le fait observé, 110 caractères au plus. "effet" : un identifiant de la liste ci-dessous, une seule fois chacun.
- retirer : de 0 à 3 animations réellement trouvées dans le code. "nom" : son nom court. "quoi" : complète « À retirer : … ». "pourquoi" : ce qu'elle coûte, avec le fichier et la ligne.
- charge : de 0 à 100, ce qui bouge sans que l'utilisateur l'ait demandé, avant et après l'ordonnance.
- html : reproduction simplifiée de l'écran, 600 px de large, 430 px de haut au plus, limitée à la partie utile aux constats, avec les couleurs et les textes de la capture (remplace les noms de personnes et les données privées par des exemples). Balises permises : div, span, p, b, small, h1 à h4, ul, li, button, hr, i. Uniquement des styles en ligne simples (flex, grid, tailles, marges, couleurs, bordures, rayons, polices) ; ni classe, ni image, ni script, ni position. Pour une photo : <i data-image="${IMAGES.join("|")}" style="width:…;height:…"></i>.
- cible : chaque élément visé porte data-c="nom-court" dans le html, repris dans "cible".
${Object.entries(VISER).map(([id, t]) => `  ${id} : vise ${t}.`).join("\n")}
  Pour les effets de liste ou de cartes : vise le conteneur, chaque ligne ou carte étant un enfant direct.
- "nom", "quoi", "probleme" et "pourquoi" sont rédigés en ${{ fr: "français", en: "anglais", es: "espagnol", it: "italien" }[langue]}, avec des mots simples.

Effets disponibles (● : sHADEX sait le montrer sur la reproduction ; à utilité égale, préfère-le) :
${cat.filter((f) => !f.photo).map((f) => `${POSES[f.id] ? "● " : ""}${f.id} : ${f.resume}`).join("\n")}`;

/* ---------- la vue ---------- */
/** memo survit aux rendus : { phase, lu, brut, dossier, apres, coches, choisi, image, erreur } */
export function vueOrdonnance({ fen, titre, cat, fx, prefs, garder, vivants, appel, agent, applis, ajouterAppli, demander, voir, rendre, reglages, memo }) {
  if (!memo.phase) {
    memo.phase = "vide";
    try { if (prefs.ordonnance?.reponse) lire(prefs.ordonnance.reponse, prefs.ordonnance.dossier); } catch { /* réponse d'une ancienne version : on repart de zéro */ }
  }
  function lire(reponse, dossier) {
    memo.lu = valider(typeof reponse === "string" ? extraireJSON(reponse) : reponse, fx);
    Object.assign(memo, { phase: "fini", langue: null, dossier, coches: memo.lu.lignes.map(() => true), apres: true, choisi: null });
  }
  const montrerExemple = () => { Object.assign(memo, { phase: "fini", lu: exemple(), langue: document.documentElement.lang, coches: [true, true, true, true], apres: true, choisi: null }); rendre(); };
  if (memo.phase === "fini" && memo.lu.exemple && memo.langue !== document.documentElement.lang) { memo.lu = exemple(); memo.langue = document.documentElement.lang; }
  const bouton = (texte, pri, f) => { const b = el(`<button class="b ${pri ? "pri" : ""}">${esc(texte)}</button>`); b.onclick = f; return b; };
  const entete = (sous, ...actions) => { const t = titre(L("ordonnance"), sous), a = el(`<span class="actions-titre"></span>`); a.append(...actions); t.append(a); fen.append(t); };

  const recevoir = (texte, dossier) => {
    try {
      lire(texte, dossier);
      garder("ordonnance", { reponse: extraireJSON(texte), dossier: dossier ?? "" });
    } catch { Object.assign(memo, { phase: "vide", erreur: L("reponseIllisible") }); }
  };
  const analyser = async () => {
    const jeton = (memo.jeton = {}), dossier = memo.dossier || undefined;
    Object.assign(memo, { phase: "attente", erreur: null });
    rendre();
    const r = await appel("photo.analyser", { image: memo.image.image, consigne: consigneOrdonnance(cat, prefs.langue, dossier), dossier: dossier ?? "", delai: 900 }).catch((e) => ({ erreur: String(e) }));
    if (memo.jeton !== jeton) return; // arrêtée entre-temps
    if (r?.texte) recevoir(r.texte, dossier);
    else Object.assign(memo, { phase: "vide", erreur: r?.erreur || L("reponseIllisible") });
    rendre(true);
  };

  if (memo.phase !== "fini") {
    entete(L("ordonnanceSous"));
    const corps = el(`<div class="ordonnance vide"></div>`);
    fen.append(corps);
    if (memo.phase === "attente") {
      const a = el(`<div class="accueil"><div class="bloc attente"><b>${L("agentRegarde")}</b><p>${L("agentDuree")}</p><div class="barre va"><i></i></div></div></div>`);
      a.prepend(Object.assign(new Image(), { src: memo.image.image, alt: "" }));
      a.append(bouton(L("arreter"), false, () => { memo.jeton = null; memo.phase = "vide"; appel("photo.arreter"); rendre(); }));
      return corps.append(a);
    }
    const a = el(`<div class="accueil"><label class="depot" tabindex="0">${memo.image ? `<img src="${memo.image.image}" alt="">` : `<b>${L("deposer")}</b><p>${L("deposerTxt")}</p>`}<input type="file" accept="image/*" hidden><span class="b">${L("choisirCapture")}</span></label></div>`);
    const depot = $(".depot", a), fichier = $("input", a);
    const prendre = async (f) => {
      if (!f) return;
      const i = await reduireImage(f, 1800);
      Object.assign(memo, i ? { image: i, erreur: null } : { erreur: L("imageIllisible") });
      rendre();
    };
    fichier.onchange = () => prendre(fichier.files[0]);
    depot.onkeydown = (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); fichier.click(); } };
    for (const t of ["dragenter", "dragover"]) corps.addEventListener(t, (e) => { e.preventDefault(); depot.classList.add("vise"); });
    corps.addEventListener("dragleave", (e) => { if (!corps.contains(e.relatedTarget)) depot.classList.remove("vise"); });
    corps.addEventListener("drop", (e) => { e.preventDefault(); depot.classList.remove("vise"); prendre(e.dataTransfer.files[0]); });
    if (memo.erreur) a.append(el(`<div class="bloc erreur"><p>${esc(memo.erreur)}</p></div>`));
    const pied = el(`<div class="acts"></div>`);
    if (agent) {
      const p = el(`<label class="projet"><span>${L("projet")}</span><select><option value="">${L("sansProjet")}</option>${applis.map((x) => `<option value="${esc(x.dossier)}">${esc(x.nom)}</option>`).join("")}<option value="+">${L("ajouterAppli")}</option></select><small>${L("projetTxt")}</small></label>`);
      const s = $("select", p);
      s.value = applis.some((x) => x.dossier === memo.dossier) ? memo.dossier : "";
      s.onchange = async () => { memo.dossier = s.value === "+" ? await ajouterAppli() : s.value; rendre(); };
      a.append(p);
      const go = bouton(L("analyser"), true, analyser);
      go.disabled = !memo.image;
      pied.append(bouton(L("voirExemple"), false, montrerExemple), go);
    } else {
      const r = el(`<label class="projet"><small>${L("autreIA")}</small><textarea rows="4" spellcheck="false" placeholder="${esc(L("collerReponse"))}"></textarea></label>`);
      const lireBtn = bouton(L("appliquer"), true, () => { recevoir($("textarea", r).value); rendre(); });
      lireBtn.disabled = true;
      $("textarea", r).oninput = (e) => { lireBtn.disabled = !e.target.value.includes("{"); };
      const copier = bouton(L("copierConsigne"), false, () => { appel("copier", { texte: consigneOrdonnance(cat, prefs.langue) }); confirmer(copier, L("copie")); });
      a.append(r);
      pied.append(bouton(L("voirExemple"), false, montrerExemple), copier, lireBtn);
    }
    a.append(pied);
    return corps.append(a);
  }

  /* l'ordonnance */
  const { lu } = memo, { lignes } = lu, aposer = lignes.filter((x) => x.effet).length;
  const poser = bouton(L("poser"), true, () => {
    const voulues = lignes.filter((_, i) => memo.coches[i]);
    demander({
      effets: voulues.filter((x) => x.effet).map((x) => x.effet),
      dossier: memo.dossier,
      texte: (appli) => `${L("ordonnanceDemande", appli)}\n${voulues.map((x) => (x.effet ? `- ${x.probleme} → « ${fx(x.effet).nom} » (${x.effet}) ${JSON.stringify(reglages[x.effet])}` : `- ${x.probleme} (${x.retirer}). ${x.pourquoi}`)).join("\n")}`,
    });
  });
  const autre = bouton(L("nouvelleAnalyse"), lu.exemple, () => { Object.assign(memo, { phase: "vide", image: null, erreur: null }); rendre(); });
  entete(L("ordonnanceBilan", lu.nom, aposer, lignes.length - aposer), autre, ...(lu.exemple ? [] : [poser])); // l'exemple n'a rien à poser
  const corps = el(`<div class="ordonnance"><div class="essai"><span class="bascule"><button data-e="avant">${L("avant")}</button><button data-e="apres">${L("apres")}</button></span><div class="appli"><div class="ecran"></div></div></div><div class="pan"></div></div>`);
  fen.append(corps);
  const essai = $(".essai", corps), appli = $(".appli", corps), ecran = $(".ecran", corps), pan = $(".pan", corps);
  let moteurs = [], epingles = [], minuterie = 0;
  const vises = (x) => (x.cible ? $(`[data-c="${x.cible}"]`, ecran) : null);
  const demonter = () => { clearTimeout(minuterie); moteurs.forEach((m) => m?.detruire()); moteurs = []; };
  vivants.push({ detruire: demonter });

  const jouer = (i) => {
    const x = lignes[i];
    if (!moteurs[i]) return;
    if (x.effet !== "sillage-changements") return moteurs[i].rejouer(x.effet);
    const v = [...ecran.querySelectorAll("[data-fx-valeur]")];
    clearTimeout(minuterie);
    v.forEach((n) => { n.textContent = n.dataset.avant ??= n.textContent; });
    minuterie = setTimeout(() => [1, 2].forEach((k) => {
      const n = v[Math.min(k, v.length - 1)];
      if (n) n.textContent = n.dataset.avant.replace(/\d+(?:[\s.,\u202f\u00a0]\d{3})*/, (t) => { const d = Number(t.replace(/\D/g, "")); return chiffre(Math.max(0, Math.round(d * (k === 1 ? 1.06 : 0.82)))); });
    }), 350);
  };
  const choisir = (i) => {
    memo.choisi = i;
    corps.querySelectorAll("[data-i]").forEach((n) => n.classList.toggle("on", Number(n.dataset.i) === i));
    if (!lu.exemple && !matchMedia("(prefers-reduced-motion: reduce)").matches) vises(lignes[i])?.animate([{ outline: "2px solid #f59e0b", outlineOffset: "3px" }, { outline: "2px solid #f59e0b", outlineOffset: "3px", offset: 0.6 }, { outline: "2px solid transparent", outlineOffset: "3px" }], 1500);
    if (memo.apres) jouer(i);
  };
  const monter = () => {
    demonter();
    ecran.replaceChildren(lu.ecran.cloneNode(true));
    corps.querySelectorAll("[data-e]").forEach((b) => b.classList.toggle("on", (b.dataset.e === "apres") === memo.apres));
    lignes.forEach((x, i) => {
      const c = vises(x);
      if (x.retirer !== undefined) c?.classList.toggle("boucle", !memo.apres || !memo.coches[i]);
      else if (c && memo.apres && memo.coches[i] && POSES[x.effet]) {
        const moteur = creerMoteur(POSES[x.effet](c));
        moteur.monter(fx(x.effet), { ...reglagesParDefaut(fx(x.effet)), ...reglages[x.effet], ...FORCE[x.effet] });
        moteurs[i] = moteur;
      }
    });
    /* la charge descend à mesure que ce qui bouge pour rien est retiré */
    const trop = lignes.map((x, i) => [x, memo.coches[i]]).filter(([x]) => x.retirer !== undefined);
    const part = !memo.apres ? 0 : trop.length ? trop.filter(([, c]) => c).length / trop.length : 1;
    const charge = lu.charge.avant + (lu.charge.apres - lu.charge.avant) * part;
    $(".jauge i", pan).style.width = `${charge}%`;
    $(".charge div b", pan).textContent = L(charge < 34 ? "basse" : charge < 67 ? "moyenne" : "elevee");
    poser.disabled = !memo.coches.some(Boolean);
    placer();
  };
  /* l'écran tient toujours dans la scène ; les épingles suivent l'élément visé */
  const placer = () => {
    appli.style.transform = "";
    const dispo = essai.clientHeight - 74, h = appli.offsetHeight, k = Math.min(1, dispo / h);
    if (k < 1) appli.style.transform = `scale(${k})`;
    const base = appli.getBoundingClientRect(), z = base.width / appli.offsetWidth, pris = [];
    epingles.forEach(([x, e]) => {
      const b = vises(x)?.getBoundingClientRect();
      e.hidden = !b;
      if (!b) return;
      /* sur un écran reproduit, le numéro se tient sur le bord du cadre, à hauteur de l'élément : il ne cache rien */
      const milieu = (b.left + b.width / 2 - base.left) / z, haut = (b.top - base.top) / z;
      const [px, py, dx] = x.ou ?? [];
      const gauche = x.ou ? (b.left + b.width * px - base.left) / z - 12 + dx : milieu < appli.offsetWidth / 2 ? -12 : appli.offsetWidth - 12;
      let t = x.ou ? haut + (b.height * py) / z - 12 : haut + Math.min(b.height / z / 2, 24) - 12;
      while (pris.some(([a, c]) => Math.abs(a - gauche) < 26 && Math.abs(c - t) < 28)) t += 28;
      pris.push([gauche, t]);
      e.style.left = `${gauche}px`;
      e.style.top = `${t}px`;
    });
  };

  if (!lignes.length) pan.append(el(`<p class="rien">${L("rienASoigner")}</p>`));
  lignes.forEach((x, i) => {
    const f = x.effet ? fx(x.effet) : null, apercu = f && x.cible && POSES[x.effet];
    const n = el(`<label class="pres" data-i="${i}"><span class="num">${i + 1}</span><b>${esc(x.probleme)}</b><input type="checkbox" ${memo.coches[i] ? "checked" : ""}><p>${esc(x.pourquoi)}</p><span class="fx">${f ? icone(f.id, f.icone) + esc(f.nom) + (apercu ? "" : `<small>${L("sansApercu")}</small><button class="lien">${L("voirEffet")}</button>`) : `− ${esc(x.retirer)}`}</span></label>`);
    n.onclick = (e) => { if (e.target.matches("input,button")) return; e.preventDefault(); choisir(i); };
    if (f && !apercu) $(".lien", n).onclick = (e) => { e.preventDefault(); voir(x.effet); };
    $("input", n).onchange = (e) => { memo.coches[i] = e.target.checked; monter(); };
    pan.append(n);
    const e = el(`<button class="epingle" data-i="${i}">${i + 1}</button>`);
    e.onclick = () => choisir(i);
    appli.append(e);
    epingles.push([x, e]);
  });
  pan.append(el(`<div class="charge"><div>${L("charge")}<b></b></div><div class="jauge"><i></i></div><span>${L("chargeTxt")}</span></div>`));
  corps.querySelectorAll("[data-e]").forEach((b) => (b.onclick = () => { memo.apres = b.dataset.e === "apres"; monter(); }));
  monter();
  const taille = new ResizeObserver(placer);
  taille.observe(essai);
  const premier = lignes.findIndex((x, i) => x.effet && memo.coches[i] && POSES[x.effet]);
  const depart = setTimeout(() => choisir(memo.choisi ?? (lu.exemple ? 1 : Math.max(0, premier))), 500);
  vivants.push({ detruire: () => { taille.disconnect(); clearTimeout(depart); } });
}
