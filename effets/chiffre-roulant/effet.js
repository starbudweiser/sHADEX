/**
 * chiffre-roulant : chaque chiffre d'un nombre défile comme un compteur jusqu'à sa valeur.
 */

const CSS = `
.fx-roulant [data-fx-chiffre]{display:inline-flex;line-height:1.2em;height:1.2em;overflow:hidden;font-variant-numeric:tabular-nums}
.fx-roulant.fx-roulant-fondu [data-fx-chiffre]{-webkit-mask:linear-gradient(transparent,#000 16%,#000 84%,transparent);mask:linear-gradient(transparent,#000 16%,#000 84%,transparent)}
.fx-roulant .fx-roulant-col>span{display:block;transform:translateY(calc(var(--fx-roulant-n,0)*-1.2em))}
.fx-roulant .fx-roulant-col b{display:block;height:1.2em;font:inherit;text-align:center}
.fx-roulant .fx-roulant-sep{width:.26em}
.fx-roulant.fx-roulant-joue .fx-roulant-col>span{transition:transform var(--fx-roulant-d,.7s) cubic-bezier(.22,.9,.2,1);
 transition-delay:calc(var(--fx-roulant-i,0)*var(--fx-roulant-e,60ms))}
[data-fx-reduit] .fx-roulant .fx-roulant-col>span,[data-fx-reduit].fx-roulant .fx-roulant-col>span{transition:none!important}
`;

export const effet = {
  id: "chiffre-roulant",
  version: 1,
  nom: "Chiffre roulant",
  famille: "transition",
  resume: "Le nombre défile jusqu'à sa valeur, puis s'arrête net et doux.",
  role: "Attirer l'œil une fois sur un total qui vient de changer, et montrer qu'il a bien été recalculé.",
  usages: ["Total d'un tableau de bord", "Nombre de téléchargements", "Montant mis à jour"],
  origine: "sHADEX",
  themes: ["sombre", "clair"],
  cibles: ["[data-fx-chiffre] (data-fx-valeur : entier positif)"],
  parametres: [
    {"cle": "duree", "nom": "Durée", "type": "plage", "min": 0.3, "max": 1.4, "pas": 0.05, "defaut": 0.7, "unite": "s"},
    {"cle": "decalage", "nom": "Décalage entre chiffres", "type": "plage", "min": 0, "max": 160, "pas": 5, "defaut": 60, "unite": "ms"},
    {"cle": "tours", "nom": "Tours complets", "type": "plage", "min": 0, "max": 3, "pas": 1, "defaut": 1},
    {"cle": "fondu", "nom": "Bords fondus", "type": "interrupteur", "defaut": true},
  ],
  cout: {"repos": "Aucun calcul.", "actif": "Une transition CSS par chiffre, une seule fois.", "gpu": "Composition pendant le défilement seulement. Faible."},
  mouvementReduit: "La valeur finale s'affiche directement.",
  swift: {"piste": "SwiftUI : Text(valeur, format: .number).monospacedDigit().contentTransition(.numericText(value: Double(valeur))) avec withAnimation(.snappy(duration: 0.7)).", "fichier": "swiftui.swift"},
  textes: {
    en: {"nom": "Rolling number", "resume": "The number rolls to its value, then settles softly.", "role": "Draw the eye once to a total that has just changed, and show that it was recalculated.", "usages": ["Dashboard total", "Download count", "Updated amount"], "cout": {"repos": "No work.", "actif": "One CSS transition per digit, once.", "gpu": "Compositing while rolling only. Low."}, "mouvementReduit": "The final value is shown straight away.", "parametres": {"duree": "Duration", "decalage": "Delay between digits", "tours": "Full turns", "fondu": "Faded edges"}},
    es: {"nom": "Cifra rodante", "resume": "El número rueda hasta su valor y se detiene con suavidad.", "role": "Atraer la mirada una vez hacia un total que acaba de cambiar y mostrar que se ha recalculado.", "usages": ["Total de un panel", "Número de descargas", "Importe actualizado"], "cout": {"repos": "Sin cálculo.", "actif": "Una transición CSS por cifra, una sola vez.", "gpu": "Composición solo durante el giro. Bajo."}, "mouvementReduit": "El valor final se muestra directamente.", "parametres": {"duree": "Duración", "decalage": "Desfase entre cifras", "tours": "Vueltas completas", "fondu": "Bordes difuminados"}},
    it: {"nom": "Numero che scorre", "resume": "Il numero scorre fino al suo valore e si ferma dolcemente.", "role": "Attirare lo sguardo una volta su un totale appena cambiato e mostrare che è stato ricalcolato.", "usages": ["Totale di un cruscotto", "Numero di download", "Importo aggiornato"], "cout": {"repos": "Nessun calcolo.", "actif": "Una transizione CSS per cifra, una sola volta.", "gpu": "Composizione solo durante lo scorrimento. Basso."}, "mouvementReduit": "Il valore finale appare subito.", "parametres": {"duree": "Durata", "decalage": "Sfasamento tra le cifre", "tours": "Giri completi", "fondu": "Bordi sfumati"}},
  },
  vue: {
    html: `<strong class="vg-roulant-n" data-fx-chiffre data-fx-valeur="2486"></strong>`,
    css: `.vg-chiffre-roulant .vg-roulant-n{font-size:56px;font-weight:600;letter-spacing:-.02em;color:var(--text-strong)}
.vg-chiffre-roulant.grande .vg-roulant-n{font-size:120px}`,
    force: { duree: 0.7, tours: 1 },
  },

  monter(racine, reglages, ctx) {
    const liberer = injecter("fx-chiffre-roulant-css", CSS);
    racine.classList.add("fx-roulant");
    let r = { ...reglages };
    const cibles = Array.from(racine.querySelectorAll("[data-fx-chiffre]"));
    const origines = cibles.map((c) => c.textContent);
    const valeur = (c, i) => Math.max(0, Math.round(Number(c.dataset.fxValeur ?? origines[i].replace(/\D/g, "")) || 0));

    const construire = () => {
      cibles.forEach((c, k) => {
        const texte = valeur(c, k).toLocaleString("fr-FR");
        c.setAttribute("role", "img");
        c.setAttribute("aria-label", texte);
        let i = 0;
        c.innerHTML = Array.from(texte, (ch) => {
          if (!/\d/.test(ch)) return `<span class="fx-roulant-sep" aria-hidden="true"></span>`;
          const fin = r.tours * 10 + Number(ch);
          const bande = Array.from({ length: fin + 1 }, (_, n) => `<b>${n % 10}</b>`).join("");
          return `<span class="fx-roulant-col" aria-hidden="true" style="--fx-roulant-i:${i++}" data-fin="${fin}"><span style="--fx-roulant-n:${fin}">${bande}</span></span>`;
        }).join("");
      });
    };
    const appliquer = () => {
      racine.style.setProperty("--fx-roulant-d", `${r.duree}s`);
      racine.style.setProperty("--fx-roulant-e", `${r.decalage}ms`);
      racine.classList.toggle("fx-roulant-fondu", !!r.fondu);
    };
    const jouer = () => {
      racine.classList.remove("fx-roulant-joue");
      construire();
      if (ctx.mouvementReduit()) return;
      const bandes = racine.querySelectorAll(".fx-roulant-col>span");
      bandes.forEach((b) => b.style.setProperty("--fx-roulant-n", "0"));
      void racine.offsetWidth;
      racine.classList.add("fx-roulant-joue");
      bandes.forEach((b) => b.style.setProperty("--fx-roulant-n", b.parentElement.dataset.fin));
    };
    appliquer();
    construire();
    // une nouvelle valeur posée par l'appli relance le défilement
    const veille = new MutationObserver(jouer);
    cibles.forEach((c) => veille.observe(c, { attributes: true, attributeFilter: ["data-fx-valeur"] }));
    return {
      regler(n) {
        r = { ...r, ...n };
        appliquer();
        racine.classList.remove("fx-roulant-joue");
        construire();
      },
      rejouer: jouer,
      detruire() {
        veille.disconnect();
        cibles.forEach((c, i) => {
          c.textContent = origines[i];
          c.removeAttribute("role");
          c.removeAttribute("aria-label");
        });
        racine.classList.remove("fx-roulant", "fx-roulant-joue", "fx-roulant-fondu");
        racine.style.removeProperty("--fx-roulant-d");
        racine.style.removeProperty("--fx-roulant-e");
        liberer();
      },
    };
  },
};

/** feuille de style partagée entre les instances, retirée avec la dernière */
function injecter(id, css) {
  let s = document.getElementById(id);
  if (!s) {
    s = document.createElement("style");
    s.id = id;
    s.textContent = css;
    document.head.appendChild(s);
  }
  s.dataset.n = String((Number(s.dataset.n) || 0) + 1);
  return () => {
    s.dataset.n = String(Number(s.dataset.n) - 1);
    if (Number(s.dataset.n) <= 0) s.remove();
  };
}
