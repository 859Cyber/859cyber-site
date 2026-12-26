# Generates a seamless-ish topographic contour SVG for the guide cards.
import numpy as np, matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
rng = np.random.default_rng(859)
W, H = 480, 320
x = np.linspace(0, 2*np.pi, 241); y = np.linspace(0, 2*np.pi*H/W, 161)
X, Y = np.meshgrid(x, y)
Z = np.zeros_like(X)
for k in range(1, 6):
    for _ in range(3):
        a, b = rng.integers(-k, k+1, 2)
        ph = rng.uniform(0, 2*np.pi)
        Z += np.cos(a*X + b*Y*W/H + ph) / k**1.4
cs = plt.contour(X*W/(2*np.pi), Y*W/(2*np.pi), Z, levels=14)
paths = []
for segs in cs.allsegs:
    for s in segs:
        if len(s) < 8: continue
        s = s[::2]
        d = 'M' + ' L'.join(f'{p[0]:.0f} {p[1]:.0f}' for p in s)
        paths.append(d)
svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}">'
       f'<path fill="none" stroke="#00FAFC" stroke-opacity=".10" stroke-width="1" d="{" ".join(paths)}"/></svg>')
open('public/brand/topo.svg', 'w').write(svg)
print(len(svg), 'bytes', len(paths), 'paths')
