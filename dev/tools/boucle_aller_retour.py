"""Boucle sans fondu : le plan est joué à l'aller puis au retour, en ralentissant aux extrémités.
Le décor est figé sur la première image ; seules les zones de zones.json bougent.
  python boucle_aller_retour.py plan.mp4 zones.json sortie.mp4
"""
import json, subprocess, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

video, zones, sortie = sys.argv[1:4]
W, H = map(int, subprocess.check_output(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries",
    "stream=width,height", "-of", "csv=p=0", video], text=True).strip().split(",")[:2])
b = subprocess.run(["ffmpeg", "-v", "error", "-i", video, "-f", "rawvideo", "-pix_fmt", "rgb24", "-"],
                   capture_output=True, check=True).stdout
f = np.frombuffer(b, np.uint8).reshape(-1, H, W, 3)[8:]
z = json.load(open(zones))
m = Image.new("L", (W, H))
for p in z["bouge"]:
    ImageDraw.Draw(m).polygon([tuple(pt) for pt in p], fill=255)
m = np.asarray(m.filter(ImageFilter.GaussianBlur(z.get("flou", 4))), np.float32)[..., None] / 255
fixe = f[0] * (1 - m)
N = len(f) - 1
# vitesse maximale égale à 1,15 fois celle du plan
total = int(round(np.pi * N / 1.15))
p = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", "24",
                      "-i", "-", "-c:v", "libx264", "-crf", "23", "-pix_fmt", "yuv420p", "-movflags", "+faststart", "-an", sortie],
                     stdin=subprocess.PIPE)
for i in range(total):
    x = N * (1 - np.cos(2 * np.pi * i / total)) / 2
    k = min(int(x), N - 1)
    t = x - k
    img = f[k] * (1 - t) + f[k + 1] * t
    p.stdin.write(np.clip(fixe + img * m, 0, 255).astype(np.uint8).tobytes())
p.stdin.close()
assert p.wait() == 0
print(total, "images")
