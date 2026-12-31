"""Noms partagés par erreur entre effets : tous cohabitent dans la page du Catalogue.
   python3 dev/tools/collisions.py   (rien d'affiché = aucun conflit)"""
import collections, glob, os, re
src = {os.path.basename(os.path.dirname(f)): open(f).read() for f in glob.glob("effets/*/effet.js")}
rangs = {"classe": r"(?<![\w-])\.(fx-[\w-]+)|classList\.\w+\(\"(fx-[\w-]+)\"|className = \"(fx-[\w-]+)|class=\\?\"(fx-[\w-]+)",
         "@property": r"@property\s+(--[\w-]+)", "@keyframes": r"@keyframes\s+([\w-]+)", "feuille": r"injecter\(\"([\w-]+)\""}
for nom, rx in rangs.items():
    vus = collections.defaultdict(set)
    for k, s in src.items():
        for g in re.findall(rx, s):
            for n in ([g] if isinstance(g, str) else g):
                if n: vus[n].add(k)
    for n, k in sorted(vus.items()):
        if len(k) > 1: print(f"{nom} {n} : {', '.join(sorted(k))}")
declarees = {n: k for k, s in src.items() for n in re.findall(r"@property\s+(--[\w-]+)", s)}
for n, k in declarees.items():
    for a, s in src.items():
        if a != k and re.search(re.escape(n) + r"(?![\w-])", s): print(f"variable {n} : déclarée par {k}, lue par {a}")
