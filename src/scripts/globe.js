// Interactive dotted globe for the hero. Plain 2D canvas, no 3D library.
// Simulated activity only: arcs are random, not real attack data.
import { LAND_B64 } from './land.js';

const CYAN = '#00FAFC';
const ORANGE = '#FE7002';
const ARC_RATE = 1;
const TILT_DEG = 0;

export function startGlobe(wrap, canvas) {
  const bin = atob(LAND_B64);
  const D = Math.PI / 180;
  const isLand = (lat, lon) => {
    const r = Math.min(179, Math.max(0, Math.floor(90 - lat)));
    const c = Math.min(359, Math.max(0, Math.floor(lon + 180)));
    const i = r * 360 + c;
    return (bin.charCodeAt(i >> 3) >> (i & 7)) & 1;
  };
  const vec = (lat, lon) => [Math.cos(lat * D) * Math.sin(lon * D), Math.sin(lat * D), Math.cos(lat * D) * Math.cos(lon * D)];

  const dots = [];
  const N = 16000, g = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < N; i++) {
    const y = 1 - (i / (N - 1)) * 2, r = Math.sqrt(1 - y * y), t = g * i;
    const v = [Math.cos(t) * r, y, Math.sin(t) * r];
    const lat = Math.asin(v[1]) / D, lon = Math.atan2(v[0], v[2]) / D;
    const land = isLand(lat, lon);
    if (land || i % 7 === 0) dots.push({ v, land });
  }
  const grat = [];
  for (let lat = -60; lat <= 60; lat += 30) { const line = []; for (let lon = -180; lon <= 180; lon += 4) line.push(vec(lat, lon)); grat.push(line); }
  for (let lon = -180; lon < 180; lon += 30) { const line = []; for (let lat = -88; lat <= 88; lat += 4) line.push(vec(lat, lon)); grat.push(line); }

  const HOME = vec(39.05, -84.5); // Northern Kentucky
  const CITIES = [[47.6,-122.3],[37.8,-122.4],[32.8,-96.8],[41.9,-87.6],[40.7,-74],[43.7,-79.4],[19.4,-99.1],[-23.5,-46.6],[-34.6,-58.4],[4.7,-74.1],[51.5,-0.1],[48.9,2.35],[50.1,8.7],[40.4,-3.7],[59.3,18.1],[52.2,21],[6.5,3.4],[-1.3,36.8],[-26.2,28],[30,31.2],[25.2,55.3],[19.1,72.9],[12.97,77.6],[1.35,103.8],[22.3,114.2],[31.2,121.5],[35.7,139.7],[37.6,127],[14.6,121],[-33.9,151.2],[-37.8,145],[-6.2,106.8]].map(([a, o]) => vec(a, o));

  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const tilt = -TILT_DEG * D;
  const S = { yaw: 1.5, pitch: tilt, vy: 0, vp: 0, drag: false, lx: 0, ly: 0, arcs: [], spawn: 0, last: performance.now(), w: 0, dpr: 1 };

  const rot = (v) => {
    const cy = Math.cos(S.yaw), sy = Math.sin(S.yaw), cp = Math.cos(S.pitch), sp = Math.sin(S.pitch);
    const x = v[0] * cy + v[2] * sy, z1 = -v[0] * sy + v[2] * cy;
    return [x, v[1] * cp - z1 * sp, v[1] * sp + z1 * cp];
  };
  const slerp = (a, b, t, w) => {
    const s = Math.sin(w), k1 = Math.sin((1 - t) * w) / s, k2 = Math.sin(t * w) / s;
    return [a[0] * k1 + b[0] * k2, a[1] * k1 + b[1] * k2, a[2] * k1 + b[2] * k2];
  };
  const spawn = () => {
    const from = CITIES[(Math.random() * CITIES.length) | 0];
    const to = Math.random() < 0.35 ? HOME : CITIES[(Math.random() * CITIES.length) | 0];
    if (to === from) return;
    const w = Math.acos(Math.max(-1, Math.min(1, from[0] * to[0] + from[1] * to[1] + from[2] * to[2])));
    if (w < 0.15) return;
    S.arcs.push({ a: from, b: to, w, t: 0, dur: 1.3 + w * 0.7, hit: 0, col: Math.random() < 0.75 ? ORANGE : '#D8F7F8' });
  };
  const rgba = (hex, a) => {
    const n = parseInt(hex.slice(1), 16);
    return 'rgba(' + (n >> 16 & 255) + ',' + (n >> 8 & 255) + ',' + (n & 255) + ',' + Math.max(0, Math.min(1, a)).toFixed(3) + ')';
  };

  canvas.addEventListener('pointerdown', (e) => {
    S.drag = true; S.lx = e.clientX; S.ly = e.clientY; S.vy = S.vp = 0;
    try { canvas.setPointerCapture(e.pointerId); } catch (_) { /* ignore */ }
    wake();
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!S.drag) return;
    const dx = e.clientX - S.lx, dy = e.clientY - S.ly;
    S.lx = e.clientX; S.ly = e.clientY;
    S.vy = dx * 0.006; S.vp = dy * 0.006;
    S.yaw += S.vy; S.pitch = Math.max(-1.2, Math.min(1.2, S.pitch + S.vp));
  });
  const up = () => { S.drag = false; };
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);

  const ctx = canvas.getContext('2d');
  let raf = 0, visible = true;

  function draw(now) {
    const dt = Math.min(0.05, (now - S.last) / 1000); S.last = now;
    const reduce = motionQuery.matches;
    const dpr = Math.min(2, window.devicePixelRatio || 1), W = wrap.clientWidth;
    if (!W) return;
    if (W !== S.w || dpr !== S.dpr) { S.w = W; S.dpr = dpr; canvas.width = W * dpr; canvas.height = W * dpr; }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, W);

    if (!S.drag) {
      S.vy *= 0.95; S.vp *= 0.92;
      S.yaw += S.vy + (reduce ? 0 : dt * 0.1);
      S.pitch = Math.max(-1.2, Math.min(1.2, S.pitch + S.vp));
      S.pitch += (tilt - S.pitch) * 0.01;
    }
    const cx = W / 2, cy = W / 2, R = W * 0.4, u = W / 640;
    const P = (v) => [cx + v[0] * R, cy - v[1] * R];

    const halo = ctx.createRadialGradient(cx, cy, R * 0.9, cx, cy, R * 1.3);
    halo.addColorStop(0, rgba(CYAN, 0.22)); halo.addColorStop(0.35, rgba(CYAN, 0.07)); halo.addColorStop(1, rgba(CYAN, 0));
    ctx.fillStyle = halo; ctx.fillRect(0, 0, W, W);
    const body = ctx.createRadialGradient(cx - R * 0.35, cy - R * 0.4, R * 0.1, cx, cy, R);
    body.addColorStop(0, '#0A1618'); body.addColorStop(1, '#050708');
    ctx.fillStyle = body; ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fill();

    ctx.lineWidth = 1;
    for (const line of grat) {
      let prev = null;
      for (const v of line) {
        const r = rot(v), pt = P(r), vis = r[2] > 0;
        if (prev && vis && prev.vis) { ctx.strokeStyle = 'rgba(140,160,170,' + (0.1 * r[2]).toFixed(3) + ')'; ctx.beginPath(); ctx.moveTo(prev.x, prev.y); ctx.lineTo(pt[0], pt[1]); ctx.stroke(); }
        prev = { x: pt[0], y: pt[1], vis };
      }
    }

    for (const d of dots) {
      const r = rot(d.v);
      if (r[2] <= 0.02) continue;
      const [x, y] = P(r), lit = Math.pow(r[2], 0.6);
      if (d.land) {
        const s = (0.8 + 1.1 * lit) * u;
        ctx.fillStyle = rgba(CYAN, 0.18 + 0.72 * lit);
        ctx.fillRect(x - s / 2, y - s / 2, s, s);
      } else {
        const s = 0.9 * u;
        ctx.fillStyle = 'rgba(140,150,165,' + (0.16 * lit).toFixed(3) + ')';
        ctx.fillRect(x - s / 2, y - s / 2, s, s);
      }
    }

    const rim = ctx.createRadialGradient(cx, cy, R * 0.82, cx, cy, R * 1.02);
    rim.addColorStop(0, rgba(CYAN, 0)); rim.addColorStop(0.85, rgba(CYAN, 0.1)); rim.addColorStop(1, rgba(CYAN, 0));
    ctx.fillStyle = rim; ctx.beginPath(); ctx.arc(cx, cy, R * 1.02, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = rgba(CYAN, 0.45); ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();

    for (const v of CITIES) {
      const r = rot(v);
      if (r[2] <= 0) continue;
      const [x, y] = P(r);
      ctx.fillStyle = 'rgba(255,255,255,' + (0.35 + 0.5 * r[2]).toFixed(3) + ')';
      ctx.beginPath(); ctx.arc(x, y, 1.6 * u, 0, Math.PI * 2); ctx.fill();
    }

    // With reduced motion: no travelling arcs, just the still globe and the home marker.
    if (!reduce) {
      S.spawn -= dt * ARC_RATE;
      if (S.spawn <= 0 && S.arcs.length < 22) { spawn(); S.spawn = 0.28; }
    } else {
      S.arcs = [];
    }

    ctx.lineCap = 'round';
    for (const a of S.arcs) {
      if (a.t < 1) a.t = Math.min(1, a.t + dt / a.dur); else a.hit += dt;
      const head = a.t, tail = Math.max(0, head - 0.45), steps = 36, lift = 0.05 + 0.32 * (a.w / Math.PI);
      const out = a.t < 1 ? 1 : Math.max(0, 1 - a.hit * 1.4);
      let prev = null, hx = 0, hy = 0, hv = false;
      for (let i = 0; i <= steps; i++) {
        const t = tail + (head - tail) * (i / steps);
        const p = slerp(a.a, a.b, t, a.w), h = 1 + Math.sin(Math.PI * t) * lift;
        const r = rot([p[0] * h, p[1] * h, p[2] * h]);
        const vis = r[2] > 0 || r[0] * r[0] + r[1] * r[1] > 1;
        const pt = P(r);
        if (prev && vis && prev.vis) {
          const f = (i / steps) * out;
          ctx.strokeStyle = rgba(a.col, 0.9 * f); ctx.lineWidth = (0.8 + 1.6 * f) * u;
          ctx.beginPath(); ctx.moveTo(prev.x, prev.y); ctx.lineTo(pt[0], pt[1]); ctx.stroke();
        }
        prev = { x: pt[0], y: pt[1], vis };
        hx = pt[0]; hy = pt[1]; hv = vis;
      }
      if (a.t < 1 && hv) {
        const gl = ctx.createRadialGradient(hx, hy, 0, hx, hy, 7 * u);
        gl.addColorStop(0, rgba(a.col, 0.9)); gl.addColorStop(1, rgba(a.col, 0));
        ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(hx, hy, 7 * u, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(hx, hy, 1.4 * u, 0, Math.PI * 2); ctx.fill();
      }
      if (a.t < 0.25) {
        const r = rot(a.a);
        if (r[2] > 0) { const [x, y] = P(r), k = a.t / 0.25; ctx.strokeStyle = rgba(a.col, 0.6 * (1 - k)); ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(x, y, (2 + k * 8) * u, 0, Math.PI * 2); ctx.stroke(); }
      }
      if (a.t >= 1) {
        const r = rot(a.b);
        if (r[2] > 0) {
          const [x, y] = P(r), k = Math.min(1, a.hit / 0.9);
          ctx.strokeStyle = rgba(CYAN, 1 - k); ctx.lineWidth = 1.5 * u;
          ctx.beginPath(); ctx.arc(x, y, (3 + k * 16) * u, 0, Math.PI * 2); ctx.stroke();
          ctx.strokeStyle = rgba(CYAN, 0.6 * (1 - k)); ctx.lineWidth = 1 * u;
          ctx.beginPath(); ctx.arc(x, y, (2 + k * 9) * u, 0, Math.PI * 2); ctx.stroke();
        }
      }
    }
    S.arcs = S.arcs.filter((a) => a.hit < 0.9);

    const hr = rot(HOME);
    if (hr[2] > 0) {
      const [x, y] = P(hr), pulse = reduce ? 0.35 : (now / 1000) % 1.6 / 1.6;
      ctx.strokeStyle = rgba(ORANGE, 0.85 * (1 - pulse)); ctx.lineWidth = 1.5 * u;
      ctx.beginPath(); ctx.arc(x, y, (5 + pulse * 18) * u, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = ORANGE; ctx.beginPath();
      for (let k = 0; k < 10; k++) { const rr = (k % 2 ? 2.4 : 6) * u, an = -Math.PI / 2 + k * Math.PI / 5; ctx.lineTo(x + Math.cos(an) * rr, y + Math.sin(an) * rr); }
      ctx.closePath(); ctx.fill();
      ctx.font = '600 ' + Math.round(12 * u + 2) + 'px "JetBrains Mono", monospace';
      ctx.fillStyle = 'rgba(5,6,7,0.7)'; ctx.fillRect(x + 8 * u, y - 22 * u, 34 * u, 16 * u);
      ctx.fillStyle = ORANGE; ctx.fillText('859', x + 11 * u, y - 9.5 * u);
    }
  }

  // Run only while the globe is on screen and the tab is visible; with reduced motion,
  // draw a single frame and redraw only while someone drags it.
  function loop(now) {
    raf = 0;
    draw(now);
    const settling = Math.abs(S.vy) > 0.0005 || Math.abs(S.vp) > 0.0005;
    if (visible && !document.hidden && (!motionQuery.matches || S.drag || settling)) raf = requestAnimationFrame(loop);
  }
  function wake() {
    if (!raf && visible && !document.hidden) { S.last = performance.now(); raf = requestAnimationFrame(loop); }
  }

  new IntersectionObserver((entries) => {
    visible = entries.some((e) => e.isIntersecting);
    if (visible) wake();
  }).observe(wrap);
  document.addEventListener('visibilitychange', wake);
  motionQuery.addEventListener('change', wake);
  window.addEventListener('resize', wake);
  wake();
}
