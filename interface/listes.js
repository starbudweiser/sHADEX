/** Les listes de sHADEX : le menu natif (non animable) est remplacé par l'effet « Liste déroulante ». */
import { animerListe } from "../effets/liste-deroulante/effet.js";

export function animerLesListes(actif, reglages, reduit) {
  let ouvert = null;

  const fermer = (tout = false) => {
    const o = ouvert;
    if (!o) return;
    ouvert = null;
    o.menu.style.pointerEvents = "none";
    if (tout) { o.anim.arreter(); o.menu.remove(); } else o.anim.fermer(() => o.menu.remove());
  };

  const ouvrir = (s) => {
    const menu = document.createElement("div");
    menu.className = "menu-liste";
    menu.setAttribute("popover", "manual");
    menu.setAttribute("role", "listbox");
    const options = [...s.options].map((o, i) => {
      const b = document.createElement("button");
      b.type = "button";
      b.setAttribute("role", "option");
      b.setAttribute("aria-selected", String(i === s.selectedIndex));
      b.textContent = o.textContent;
      b.onclick = () => {
        fermer();
        s.focus();
        if (s.selectedIndex === i) return;
        s.selectedIndex = i;
        s.dispatchEvent(new Event("input", { bubbles: true }));
        s.dispatchEvent(new Event("change", { bubbles: true }));
      };
      menu.append(b);
      return b;
    });
    (s.closest("dialog") ?? document.body).append(menu);
    menu.showPopover();
    const p = s.getBoundingClientRect();
    menu.style.minWidth = `${p.width}px`;
    const bas = innerHeight - p.bottom - 10;
    const haut = bas < Math.min(menu.scrollHeight, 200) && p.top > bas;
    menu.style.maxHeight = `${Math.min(320, haut ? p.top - 10 : bas)}px`;
    menu.style.left = `${Math.max(6, Math.min(p.left, innerWidth - menu.offsetWidth - 6))}px`;
    menu.style.top = `${haut ? p.top - menu.offsetHeight - 4 : p.bottom + 4}px`;
    const anim = animerListe(menu, options, reglages(), reduit(), haut);
    ouvert = { s, menu, options, anim };
    const b = options[s.selectedIndex] ?? options[0];
    b?.focus();
    anim.viser(b);
  };

  const cible = (e) => (actif() && e.target instanceof HTMLSelectElement && !e.target.disabled ? e.target : null);

  addEventListener("mousedown", (e) => {
    if (ouvert?.menu.contains(e.target)) return;
    const s = cible(e);
    const meme = ouvert?.s === s;
    fermer();
    if (!s) return;
    e.preventDefault();
    if (!meme) ouvrir(s);
  }, true);

  addEventListener("keydown", (e) => {
    if (ouvert) {
      const { options, s, anim } = ouvert;
      const i = options.indexOf(document.activeElement);
      const pas = { ArrowDown: 1, ArrowUp: -1 }[e.key];
      if (pas) {
        e.preventDefault();
        const b = options[(i + pas + options.length) % options.length];
        b.focus();
        anim.viser(b);
      } else if (e.key === "Escape" || e.key === "Tab") {
        /* Échap ferme la liste, pas le dialogue qui la porte */
        if (e.key === "Escape") e.preventDefault();
        fermer();
        s.focus();
      }
      return;
    }
    const s = cible(e);
    if (s && [" ", "Enter", "ArrowDown", "ArrowUp"].includes(e.key)) {
      e.preventDefault();
      ouvrir(s);
    }
  }, true);

  addEventListener("scroll", (e) => { if (ouvert && !ouvert.menu.contains(e.target)) fermer(true); }, true);
  addEventListener("resize", () => fermer(true));
  addEventListener("blur", () => fermer(true));
}
