"""Trace the 859Cyber square logo PNG into a 3-colour SVG (cyan, orange, white) with potrace."""
import sys
import cv2
import numpy as np
import potrace

SRC, OUT = sys.argv[1], sys.argv[2]
Y0, Y1 = (int(sys.argv[3]), int(sys.argv[4])) if len(sys.argv) > 4 else (0, 99999)
PAD = 4
CYAN, ORANGE, WHITE = '#00FAFC', '#FE7002', '#FFFFFF'
SCALE = 2  # trace at 2x for smoother curves, output in source pixel units

img = cv2.imread(SRC, cv2.IMREAD_COLOR)  # BGR
img[:Y0] = 0; img[Y1:] = 0
img = cv2.resize(img, None, fx=SCALE, fy=SCALE, interpolation=cv2.INTER_CUBIC)
img = cv2.GaussianBlur(img, (3, 3), 0)
b, g, r = [img[:, :, i].astype(np.int16) for i in range(3)]

masks = {
    CYAN: (b > 140) & (g > 140) & (r < 110),
    ORANGE: (r > 170) & (g > 40) & (g < 170) & (b < 110),
    WHITE: (r > 170) & (g > 170) & (b > 170),
}

def path_d(curve_list):
    parts = []
    f = lambda p: f'{p.x / SCALE:.2f} {p.y / SCALE:.2f}'
    for curve in curve_list:
        parts.append('M' + f(curve.start_point))
        for s in curve.segments:
            if s.is_corner:
                parts.append('L' + f(s.c) + 'L' + f(s.end_point))
            else:
                parts.append('C' + f(s.c1) + ' ' + f(s.c2) + ' ' + f(s.end_point))
        parts.append('Z')
    return ''.join(parts)

paths = []
allm = np.zeros(img.shape[:2], bool)
for color, m in masks.items():
    m = cv2.morphologyEx(m.astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3), np.uint8)).astype(bool)
    allm |= m
    bm = potrace.Bitmap(~m)
    plist = bm.trace(turdsize=40, turnpolicy=potrace.POTRACE_TURNPOLICY_MINORITY, alphamax=1.0,
                     opticurve=True, opttolerance=0.2)
    paths.append(f'<path fill="{color}" fill-rule="evenodd" d="{path_d(plist)}"/>')

ys, xs = np.nonzero(allm)
x0, y0 = xs.min() / SCALE - PAD, ys.min() / SCALE - PAD
w, h = xs.max() / SCALE + PAD - x0, ys.max() / SCALE + PAD - y0
svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{x0:.1f} {y0:.1f} {w:.1f} {h:.1f}">'
       + ''.join(paths) + '</svg>')
open(OUT, 'w').write(svg)
print(OUT, len(svg), 'bytes')
