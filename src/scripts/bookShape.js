// Rounds the book: replaces the flat spine and flat page edge with thin curved strips,
// and trims the top and bottom so they follow those curves. Each strip gets its own
// lighting, which is what makes the edges read as rounded instead of flat panels.
// Without JavaScript the flat faces stay in place, so the book still looks fine.

const SPINE_SEGS = 9;
const FORE_SEGS = 7;
const SPINE_BULGE = 0.22;   // how far the spine bows out, as a share of the book's thickness
const FORE_BULGE = 0.12;    // the page block bows out a little less

export function shapeBook(b) {
  const { body, faces } = b;
  body.querySelectorAll('.b3d-seg').forEach((n) => n.remove());

  const w = body.offsetWidth, h = body.offsetHeight, t = faces.spine.offsetWidth;
  if (!w || !h || !t) return;
  const spineSrc = faces.spine.currentSrc || faces.spine.src;

  b.segs = [
    ...arc({ body, n: SPINE_SEGS, t, h, bulge: SPINE_BULGE * t, x0: -w / 2, dir: -1, kind: 'spine', src: spineSrc }),
    ...arc({ body, n: FORE_SEGS, t: t - 0.5, h: h - 3, bulge: FORE_BULGE * t, x0: w / 2 - 1.5, dir: 1, kind: 'fore' }),
  ];
  body.classList.add('is-curved');

  // Top and bottom: widen to cover both bulges, then clip to the curved outline.
  const sB = SPINE_BULGE * t, fB = FORE_BULGE * t;
  for (const cap of [faces.top, faces.bottom]) {
    const W = w - 1.5 + sB + fB;
    cap.style.width = `${W}px`;
    cap.style.marginLeft = `${-w / 2 - sB}px`;
    cap.style.clipPath = `polygon(${outline(W, t, sB, fB)})`;
  }
}

// Strips placed along a circular arc that bows `bulge` px out from x0, spanning the thickness.
function arc({ body, n, t, h, bulge, x0, dir, kind, src }) {
  const R = ((t / 2) ** 2 + bulge ** 2) / (2 * bulge);
  const a = Math.asin(Math.min(1, t / 2 / R));          // half the arc's angle
  const cx = x0 - dir * (R - bulge);                    // circle center, inside the book
  const segW = 2 * R * Math.sin(a / n) + 0.6;            // +0.6px so strips overlap, no seams
  const out = [];
  for (let k = 0; k < n; k++) {
    // phi runs from the back cover (-a) to the front cover (+a)
    const phi = -a + ((k + 0.5) * 2 * a) / n;
    const x = cx + dir * R * Math.cos(phi);
    const z = R * Math.sin(phi);
    const yaw = dir < 0 ? phi * 180 / Math.PI - 90 : 90 - phi * 180 / Math.PI;
    const el = document.createElement('span');
    el.className = `b3d-seg b3d-seg-${kind}`;
    el.setAttribute('aria-hidden', 'true');
    const s = el.style;
    s.width = `${segW}px`;
    s.height = `${h}px`;
    s.marginLeft = `${-segW / 2}px`;
    s.marginTop = `${-h / 2}px`;
    s.transform = `translate3d(${x.toFixed(2)}px, 0, ${z.toFixed(2)}px) rotateY(${yaw.toFixed(2)}deg)`;
    // Each strip shows its own slice of the full texture.
    const fullW = segW * n;
    const slice = dir < 0 ? k : n - 1 - k;               // keep the spine text reading the right way
    s.backgroundSize = `${fullW}px ${h}px`;
    s.backgroundPosition = `${-slice * segW}px 0`;
    if (src) s.backgroundImage = `url("${src}")`;
    // The page edge's outermost strips carry a thin line of cover color: the cover board's edge.
    if (kind === 'fore' && (k === 0 || k === n - 1)) {
      // On the page edge the strip's left side faces the front cover.
      s.boxShadow = k === 0 ? 'inset -1.5px 0 0 var(--cb)' : 'inset 1.5px 0 0 var(--cb)';
    }
    body.appendChild(el);
    out.push({ el, yaw, edge: Math.abs(phi) / a });
  }
  return out;
}

// Outline of the top/bottom face: straight long sides, arcs at the spine and page ends.
function outline(W, t, sB, fB) {
  const pts = [];
  const steps = 10;
  const bow = (bulge, y) => {                           // how far the arc reaches at height y
    if (bulge <= 0) return 0;
    const R = ((t / 2) ** 2 + bulge ** 2) / (2 * bulge);
    return Math.sqrt(Math.max(0, R * R - (y - t / 2) ** 2)) - (R - bulge);
  };
  for (let i = 0; i <= steps; i++) { const y = (t * i) / steps; pts.push([sB - bow(sB, y), y]); }
  for (let i = steps; i >= 0; i--) { const y = (t * i) / steps; pts.push([W - fB + bow(fB, y), y]); }
  return pts.map(([x, y]) => `${x.toFixed(2)}px ${y.toFixed(2)}px`).join(', ');
}
