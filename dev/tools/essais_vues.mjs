/** Joue les parcours des quatre fonctions, sans fenêtre, et vérifie ce que la coque reçoit. */
import assert from "node:assert/strict";
import { ouvrir } from "./vues.mjs";
const o = await ouvrir();
const bouton = (p, t) => p.evaluate((t) => { const b = [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === t && !b.disabled); if (!b) throw new Error(`bouton absent : ${t}`); b.click(); }, t);
const appels = (p, cmd) => p.evaluate((c) => window.__appels.filter((x) => x.cmd === c).map((x) => x.args), cmd);
const essais = {
  async recherche() {
    const p = await o.page({ vue: "B" });
    await p.keyboard.press("Meta+f");
    assert(await p.evaluate(() => document.activeElement.matches(".cherche input")), "⌘F ouvre l'Atelier et vise le champ");
    assert.equal(await p.locator(".besoin").count(), 6);
    await p.locator(".besoin").nth(2).click();
    const noms = await p.locator(".trouve b").allTextContents();
    assert(noms.includes("Maintenir pour confirmer"), noms.join());
    await p.locator(".trouve .etoile").first().click();
    assert.deepEqual((await appels(p, "pref")).at(-1).cle, "favoris");
    await p.locator(".trouve").first().click();
    assert.equal(await p.locator(".titre h1").textContent(), noms[0]);
    assert.equal(await p.locator(".trouve.on b").textContent(), noms[0]);
    await bouton(p, "Demander à l'IA");
    assert.match(await p.inputValue(".ia input"), /^Trouve ou écris un effet pour ce besoin/);
    await bouton(p, "Envoyer");
    assert.match(await p.inputValue("dialog textarea"), /supprime par erreur[\s\S]*Appli A/);
    await bouton(p, "Confier à l'agent");
    const a = (await appels(p, "agent.lancer"))[0];
    assert(a.effets.length === 0 && a.source.includes("maintenir-pour-confirmer"));
    await p.focus(".cherche input"); await p.keyboard.press("Escape");
    assert.equal(await p.inputValue(".cherche input"), "");
    assert(await p.locator(".liste").isVisible());
    return p;
  },
  async utiliser() { // le chemin d'avant marche toujours, avec « Pour quoi faire »
    const p = await o.page({ vue: "A", sel: "relief-cartes" });
    await p.fill(".ia input", "sur les cartes"); await p.keyboard.press("Enter");
    assert.match(await p.inputValue("dialog textarea"), /relief-cartes[\s\S]*sur les cartes/);
    await bouton(p, "Confier à l'agent");
    assert.deepEqual((await appels(p, "agent.lancer"))[0].effets, ["relief-cartes"]);
    await p.evaluate(() => window.sx.agent({ phase: "accord", fichiers: [{ chemin: "a.css", plus: 3, moins: 0 }] }));
    assert(await p.locator(".echange").isVisible());
    return p;
  },
  async code() {
    const p = await o.page({ vue: "A", sel: "flou-arriere-plan" }, { reponse: { enregistrer: { fait: true } } });
    await p.evaluate(() => { const i = document.querySelector('.reg input[type="range"]'); i.value = 6; i.dispatchEvent(new Event("input")); });
    await bouton(p, "Exporter le code");
    await p.waitForFunction(() => /var flou: Double = 6\b/.test(document.querySelector("dialog pre").textContent));
    const code = await p.locator("dialog pre").textContent();
    assert(code.includes("-> some View") && !code.includes("sx:"));
    await bouton(p, "Copier"); assert.equal((await appels(p, "copier")).at(-1).texte, code);
    await bouton(p, "React"); await p.waitForFunction(() => /FlouArrierePlan\.tsx/.test(document.querySelector("dialog dl").textContent));
    await bouton(p, "Enregistrer…");
    const e = (await appels(p, "enregistrer"))[0];
    assert.equal(e.dossier, "FlouArrierePlan"); assert(e.fichiers.length >= 3);
    for (const f of e.fichiers) assert.match(f.nom, /^[A-Za-z0-9_-]+(\/[A-Za-z0-9_-]+)*\.[a-z]+$/);
    assert.equal((await appels(p, "pref")).at(-1).valeur, "react");
    await p.keyboard.press("Escape");
    assert.equal(await p.locator("dialog[open]").count(), 0);
    return p;
  },
  async signature() {
    const p = await o.page({ vue: "S" });
    await p.evaluate(() => { const i = document.querySelector('.curseur input'); i.value = 1.5; i.dispatchEvent(new Event("input")); });
    assert.equal(await p.locator(".choix.on").count(), 0, "un modèle modifié n'est plus choisi");
    await p.evaluate(() => window.sx.effet("relief-cartes", {})); // un rendu venu d'ailleurs garde le réglage en cours
    assert.equal(await p.locator(".curseur output").first().textContent(), "1.5");
    await bouton(p, "Enregistrer"); await p.keyboard.type("Ma signature"); await p.keyboard.press("Enter");
    assert.equal(await p.locator(".siennes .choix.on b").textContent(), "Ma signature");
    const s = (await appels(p, "pref")).filter((x) => x.cle === "signatures").at(-1).valeur;
    assert.equal(s["Ma signature"].tempo, 1.5);
    await p.evaluate(() => { const i = document.querySelectorAll('.curseur input')[1]; i.value = 1; i.dispatchEvent(new Event("input")); });
    assert.match(await p.locator(".siennes .choix").textContent(), /Modifiée/);
    await bouton(p, "Enregistrer"); assert.match(await p.locator(".siennes .choix").textContent(), /Enregistrée/);
    for (const k of ["SwiftUI", "Pour une IA"]) { await bouton(p, k); assert((await p.locator(".signature pre").textContent()).length > 60); }
    await bouton(p, "Utiliser dans…");
    assert.match(await p.inputValue("dialog textarea"), /«\sMa signature\s» à Appli A/);
    assert.equal(await p.locator('dialog [data-u="but"]').count(), 0);
    await bouton(p, "Fermer");
    await p.hover(".siennes .choix"); await p.locator(".oter").click();
    assert.equal(await p.locator(".siennes .choix").count(), 0);
    return p;
  },
  async ordonnance() {
    const reponse = { nom: "Essai<img src=x onerror=alert(1)>", html: `<div style="padding:20px;background-color:#222;position:fixed;background-image:url(http://x/y.png)" onclick="alert(1)" class="fen"><script>window.__pirate=1</script><img src=x onerror="window.__pirate=1"><iframe src="http://x"></iframe><a href="javascript:1">lien</a><div data-c="liste" style="height:90px;overflow:auto"><div style="height:40px">A <b>120</b></div><div style="height:40px">B <b>340</b></div><div style="height:40px">C <b>560</b></div></div><button data-c="suppr">Supprimer</button></div>`,
      constats: [{ probleme: "La liste continue", pourquoi: "p", effet: "bords-de-defilement", cible: "liste" }, { probleme: "Clic", pourquoi: "p", effet: "maintenir-pour-confirmer", cible: "suppr" }, { probleme: "Sans aperçu", pourquoi: "p", effet: "tri-en-profondeur", cible: "liste" }, { probleme: "x", pourquoi: "y", effet: "inconnu", cible: "liste" }, { probleme: "double", effet: "bords-de-defilement" }],
      retirer: [{ nom: "Pulsation", quoi: "la pulsation du bouton", pourquoi: "a.css:12", cible: "suppr" }], charge: { avant: 80, apres: 10 } };
    const p = await o.page({ vue: "O" }, { reponse: { "photo.analyser": { texte: "Voici :\n```json\n" + JSON.stringify(reponse) + "\n```" } } });
    assert(await p.evaluate(() => [...document.querySelectorAll("button")].find((b) => b.textContent === "Analyser").disabled));
    const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64");
    await p.setInputFiles(".depot input", { name: "c.png", mimeType: "image/png", buffer: png });
    await p.waitForSelector(".depot img");
    await p.selectOption(".projet select", "/a");
    await bouton(p, "Analyser");
    await p.waitForSelector(".pres");
    const a = (await appels(p, "photo.analyser"))[0];
    assert(a.dossier === "/a" && a.delai === 900 && a.consigne.includes("Le code de l'application est dans /a"));
    assert.equal(await p.locator(".pres").count(), 4, "effet inconnu et doublon écartés");
    assert.equal(await p.locator(".ecran img, .ecran script, .ecran iframe, .ecran a, .ecran [onclick]").count(), 0);
    assert.equal(await p.evaluate(() => window.__pirate), undefined);
    assert.equal(await p.evaluate(() => { const s = getComputedStyle(document.querySelector(".ecran .libre > div")); return s.position !== "fixed" && s.backgroundImage === "none"; }), true);
    assert.match(await p.locator(".titre small").textContent(), /^Essai<img src=x onerror=alert\(1\)>/);
    assert.equal(await p.locator(".fx-bords").count(), 1);
    assert.equal(await p.locator(".charge div b").textContent(), "Basse");
    await bouton(p, "Avant");
    assert.equal(await p.locator(".fx-bords").count(), 0);
    assert.equal(await p.locator(".ecran .boucle").count(), 1);
    assert.equal(await p.locator(".charge div b").textContent(), "Élevée");
    await bouton(p, "Après");
    await p.locator(".pres input").nth(3).click();
    assert.equal(await p.locator(".charge div b").textContent(), "Élevée", "animation gardée, charge gardée");
    await p.locator(".pres input").nth(1).click();
    await bouton(p, "Poser les effets cochés");
    const t = await p.inputValue("dialog textarea");
    assert(t.includes("bords-de-defilement") && t.includes("tri-en-profondeur") && !t.includes("maintenir") && !t.includes("Pulsation"), t);
    await bouton(p, "Confier à l'agent");
    assert.deepEqual((await appels(p, "agent.lancer"))[0].effets, ["bords-de-defilement", "tri-en-profondeur"]);
    await p.locator(".lien").click();
    assert.equal(await p.locator(".titre h1").textContent(), "Tri en profondeur");
    await bouton(p, "Ordonnance");
    assert.equal(await p.locator(".pres").count(), 4, "l'ordonnance est gardée d'une vue à l'autre");
    const gardee = (await appels(p, "pref")).filter((x) => x.cle === "ordonnance").at(-1).valeur;
    const q = await o.page({ vue: "O", ordonnance: gardee }); // et d'un lancement à l'autre
    assert.equal(await q.locator(".pres").count(), 4);
    assert.deepEqual(q.erreurs, []); await q.close();
    return p;
  },
  async ordonnanceEnEchec() {
    const p = await o.page({ vue: "O" }, { reponse: { "photo.analyser": { texte: "{pas du json}" } } });
    await p.setInputFiles(".depot input", { name: "c.txt", mimeType: "text/plain", buffer: Buffer.from("rien") });
    await p.waitForSelector(".bloc.erreur"); assert.match(await p.locator(".bloc.erreur").textContent(), /Image illisible/);
    await p.evaluate(() => window.sx.effet("relief-cartes", {}));
    const q = await o.page({ vue: "O", ordonnance: { reponse: { html: "", constats: 3 } } });
    assert(await q.locator(".depot").isVisible(), "une ordonnance abîmée ne bloque pas la vue"); assert.deepEqual(q.erreurs, []); await q.close();
    return p;
  },
  async sansAgent() {
    const p = await o.page({ vue: "O" }, { agent: false });
    await bouton(p, "Copier la consigne");
    const c = (await appels(p, "copier"))[0].texte;
    assert(c.includes("bords-de-defilement :") && c.includes('laisse "retirer" vide'));
    await p.fill(".accueil textarea", JSON.stringify({ nom: "N", html: "<div>x</div>", constats: [] }));
    await bouton(p, "Appliquer");
    assert(await p.locator(".ordonnance .rien").isVisible());
    return p;
  },
};
let echecs = 0;
await Promise.all(Object.entries(essais).map(async ([nom, f]) => {
  try { const p = await f(); assert.deepEqual(p.erreurs, []); console.log("ok   ", nom); }
  catch (e) { echecs++; console.log("ÉCHEC", nom, "\n   ", e.message.split("\n").slice(0, 8).join("\n    ")); }
}));
await o.fermer();
process.exitCode = echecs ? 1 : 0;
