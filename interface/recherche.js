/* Recherche par besoin : « on ne voit pas que la liste continue » mène aux effets qui règlent ce problème.
   Tout se passe sur le Mac : les mots de la fiche (dans la langue choisie), plus une table de besoins. */
const net = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const VIDES = {
  fr: "a au aux avec ce ces cette comment dans de des du elle en est et il ils je la le les leur lui ma me mes mon ne nos on ou par pas plus pour qu que qui quand sa se ses si son sont sur ta te tes ton trop tu un une vu y sans faut fait faire etre avoir quoi rien bien tout tous toute cela ca comme mais voit savoir sait veux veut mettre",
  en: "a an and are as at be but by can do does for from get has have how i if in is it its me my not of on or our so that the their them there they this to too up us want we what when where which who why will with you your see show make",
  es: "a al algo como con cuando de del donde el ella en es esta este esto ha hay la las le lo los mas me mi muy no nos o para pero por que se si sin su sus te tu un una y ya ver hacer quiero mostrar",
  it: "a ai al alla che chi come con da dal dei del della di dove e gli ha ho i il in io la le lo ma mi mio ne nel nella non o per piu puo quando se si su sua suo tra troppo un una vedere fare voglio mostrare",
};
const FINS = /(ements?|amientos?|aciones|acion|azioni|azione|ations?|ings?|ies|ees?|ed|er|ez|ent|ar|ir|are|ere|ire|es|os|as|s|e|i|o|a|y)$/;
const vides = Object.fromEntries(Object.entries(VIDES).map(([l, m]) => [l, new Set(m.split(" "))]));
const racines = (s, langue) => net(s).split(/[^a-z0-9]+/).filter((m) => m.length > 1 && !vides[langue].has(m)).map((m) => (m.length > 4 ? m.replace(FINS, "") : m).slice(0, 7));

/* besoin : [français, anglais, espagnol, italien], puis les effets qui y répondent, du plus au moins direct */
const BESOINS = [
  [/continu|suite|coupe|defil|en dessous|scroll/, /continu|scroll|cut off|more below|below the/, /continu|desplaz|cortad|debajo|mas abajo/, /continu|scorr|tagliat|sotto/, ["bords-de-defilement", "lueurs-hors-champ", "entete-condense", "suivi-de-lecture"]],
  [/attent|attend|\blong|\blent|chargement|patient/, /\bwait|\bslow|loading|\blong|takes time/, /esper|\blent|cargand|tarda|\blarg/, /attes|attend|\blent|caricament|\blung/, ["progression-fantome", "squelette-souffle", "bain-revelateur", "progression-liquide"]],
  [/erreur|supprim|efface|danger|accident|irrevers|definiti/, /mistake|delet|remove|danger|accident|irrevers|by error/, /error|elimin|borr|peligr|accident|irrevers/, /error|elimin|cancell|pericol|sbagli|irrevers/, ["maintenir-pour-confirmer", "annulation-differee", "poids-des-actions", "validation-de-champ"]],
  [/chang|modifi|nouveau|differ|mis a jour/, /chang|updated|\bnew\b|differ/, /cambi|modific|nuev|difer/, /cambi|modific|nuov|divers/, ["sillage-changements", "repere-nouveaute", "onde-de-consequence", "loupe-du-temps"]],
  [/secret|confident|prive|cache|partage.*ecran|sensible/, /secret|confident|privat|hide|screen.*shar|shar.*screen|sensitive/, /secret|confiden|privad|ocult|compart.*pantalla|sensible/, /segret|riservat|privat|nascond|condivi.*schermo|sensibil/, ["buee-de-discretion", "verre-depoli"]],
  [/charge\b|chargee?s?\b|fouillis|beaucoup|encombr|noye|dense/, /clutter|crowded|too much|too many|overload|dense/, /cargad|recargad|demasiad|satura|denso/, /affollat|troppe|troppi|confus|sovraccar|denso/, ["focus-contextuel", "texte-concentre", "sediment-du-filtre", "densite-vivante"]],
  [/hors ligne|connexion|reseau|deconnect/, /offline|connection|network|disconnect/, /sin conexion|conexion|\bred\b|desconect/, /offline|connession|\brete\b|disconness/, ["givre-hors-ligne"]],
  [/\bia\b|agent|robot|assistant/, /\bai\b|agent|robot|assistant/, /\bia\b|agente|robot|asistente/, /\bia\b|agente|robot|assistente/, ["fil-de-l-agent", "brouillon-au-crayon", "encre-qui-seche"]],
  [/photo|contrast|illisible|lisib|image/, /photo|contrast|unreadable|legib|readab|picture/, /foto|contrast|ilegible|legib|imagen/, /foto|contrast|illeggibil|leggib|immagin/, ["contraste-local", "bain-revelateur", "mise-au-point"]],
  [/ancien|perim|vieill|fraich|a jour/, /\bold\b|stale|outdated|fresh|up to date/, /antigu|caducad|viej|fresc|al dia/, /vecchi|scadut|aggiornat|fresc/, ["patine-des-donnees", "loupe-du-temps"]],
  [/depos|gliss|deplac|ranger/, /\bdrag|\bdrop\b|move|reorder/, /arrastr|solt|mover|orden/, /trascin|rilasci|spost|riordin/, ["ombre-d-atterrissage", "cibles-accueillantes", "reordonnement-souple", "zone-de-depot"]],
  [/selection|choisi|coch/, /select|chosen|picked|checked/, /seleccion|elegid|marcad/, /selezion|scelt|spunt/, ["selection-fusionnee", "lumiere-du-voisin", "encre-selection", "pastille-glissante"]],
  [/perd|retrouv|reprendre|sa place|ou j/, /\blost\b|lose|find.*again|resume|my place|left off/, /perd|encontrar|retom|donde me/, /perd|ritrov|riprend|dove ero|il segno/, ["trace-tiede", "mots-qui-coulent", "suivi-de-lecture"]],
  [/limite|quota|plein|bientot|echeance|retard/, /limit|quota|\bfull\b|deadline|overdue|soon/, /limite|cuota|llen|plazo|retras/, /limite|quota|pien|scadenz|ritardo/, ["jauge-incandescente", "ombre-de-l-echeance"]],
  [/prevision|incertain|avenir|estim/, /forecast|uncertain|future|estimat/, /previs|inciert|futuro|estim/, /prevision|incert|futuro|stim/, ["brume-d-incertitude", "progression-fantome"]],
  [/compar|choix entre|version/, /compar|choose between|version/, /compar|elegir entre|version/, /confront|sceglier|version/, ["balance-des-choix", "loupe-du-temps"]],
];
const LANGUES = ["fr", "en", "es", "it"];
export const FREQUENTS = {
  fr: ["on ne voit pas que la liste continue", "l'attente paraît longue", "on supprime par erreur", "on ne voit pas ce qui a changé", "l'écran est trop chargé", "montrer ce que fait l'IA"],
  en: ["you can't tell the list continues", "the wait feels long", "people delete things by mistake", "you can't see what changed", "the screen is cluttered", "show what the AI is doing"],
  es: ["no se ve que la lista continúa", "la espera se hace larga", "se borra algo por error", "no se ve qué ha cambiado", "la pantalla está muy recargada", "mostrar lo que hace la IA"],
  it: ["non si vede che l'elenco continua", "l'attesa sembra lunga", "si elimina per errore", "non si vede che cosa è cambiato", "lo schermo è troppo affollato", "mostrare che cosa fa l'IA"],
};

/** cat : les fiches dans la langue choisie. Rend une fonction besoin → effets, du plus au moins utile. */
export function creerRecherche(cat, langue) {
  const l = LANGUES.includes(langue) ? langue : "en", i = LANGUES.indexOf(l);
  const index = cat.map((f) => ({ f, champs: [[f.nom, 5], [f.resume, 3], [(f.usages ?? []).join(" "), 2], [f.role, 2]].map(([t, p]) => [new Set(racines(t ?? "", l)), p]) }));
  const rarete = new Map();
  const rare = (r) => {
    if (!rarete.has(r)) rarete.set(r, Math.log(1 + index.length / (1 + index.filter((x) => x.champs.some(([m]) => m.has(r))).length)));
    return rarete.get(r);
  };
  return (besoin, max = 5) => {
    const mots = [...new Set(racines(besoin, l))], brut = net(besoin), bonus = new Map();
    if (brut.trim().length < 3) return [];
    for (const b of BESOINS) if (b[i].test(brut)) b[4].forEach((id, k) => bonus.set(id, (bonus.get(id) ?? 0) + 16 - k * 2));
    const notes = index.map(({ f, champs }) => {
      let s = bonus.get(f.id) ?? 0;
      if (net(f.nom).includes(brut.trim())) s += 40; // on tape simplement le nom d'un effet
      for (const m of mots) for (const [mot, p] of champs) if (mot.has(m)) s += p * rare(m);
      return { f, s };
    }).filter((x) => x.s > 5).sort((a, b) => b.s - a.s);
    return notes.filter((x) => x.s > notes[0].s * 0.42).slice(0, max).map((x) => x.f);
  };
}
