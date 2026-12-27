import { shapeBook } from './bookShape.js';
import bookData from '../data/books.json';

// Interactive 3D books. Drag to turn, tap/Enter to flip, arrow keys to rotate.
// Only books that are moving are animated; everything stops when nothing moves.
// Reduced motion: no auto-spin and no coasting, turns snap into place.

const REST = 28;            // resting angle: front cover plus spine showing
const TILT = -7;            // resting tilt: a little of the top shows
const SPIN = 9;             // auto-spin speed for the hero book, degrees per second
let started = false;

export function initBooks() {
  if (started) return;      // the component script runs once per page, but guard anyway
  started = true;

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const books = [...document.querySelectorAll('[data-book]')].map(setup);
  const active = new Set();
  let raf = 0, last = 0;

  function setup(stage) {
    const body = stage.querySelector('[data-book-body]');
    const faces = {
      front: body.querySelector('.b3d-front'),
      back: body.querySelector('.b3d-back'),
      spine: body.querySelector('.b3d-spine'),
      fore: body.querySelector('.b3d-fore'),
      top: body.querySelector('.b3d-top'),
      bottom: body.querySelector('.b3d-bottom'),
    };
    const b = {
      stage, body, faces,
      ry: REST, rx: TILT, vy: 0, target: REST,
      auto: stage.hasAttribute('data-autospin'), visible: true,
      drag: false, moved: 0, lx: 0, ly: 0, lt: 0, idleAt: 0, segs: [],
    };
    reshape(b);

    stage.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      b.drag = true; b.moved = 0; b.vy = 0;
      b.lx = e.clientX; b.ly = e.clientY; b.lt = performance.now();
      stage.setPointerCapture(e.pointerId);
      stage.classList.add('is-dragging');
      wake(b);
    });
    stage.addEventListener('pointermove', (e) => {
      if (!b.drag) return;
      const now = performance.now();
      const dx = e.clientX - b.lx, dy = e.clientY - b.ly;
      const dt = Math.max(1, now - b.lt) / 1000;
      b.moved += Math.abs(dx) + Math.abs(dy);
      b.ry += dx * 0.5;
      b.rx = clamp(b.rx - dy * 0.15, -24, 10);
      b.vy = (dx * 0.5) / dt;
      b.lx = e.clientX; b.ly = e.clientY; b.lt = now;
      draw(b);
    });
    const release = () => {
      if (!b.drag) return;
      b.drag = false;
      stage.classList.remove('is-dragging');
      if (b.moved < 6) { flip(b); return; }       // a tap, not a drag
      if (reduce.matches) b.vy = 0;
      b.idleAt = performance.now();
      b.target = nearestRest(b.ry + b.vy * 0.25);
      wake(b);
    };
    stage.addEventListener('pointerup', release);
    stage.addEventListener('pointercancel', release);
    stage.addEventListener('lostpointercapture', release);

    stage.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flip(b); }
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();
        b.vy = 0;
        b.target = b.ry + (e.key === 'ArrowRight' ? 30 : -30);
        b.free = true;                              // arrow keys may stop at any angle
        wake(b);
      }
    });
    return b;
  }

  function flip(b) {
    b.vy = 0; b.free = false;
    b.target = nearestRest(b.ry) + 180;
    b.idleAt = performance.now();
    wake(b);
  }

  // Resting angles are the front view (28) and the back view (208), every full turn.
  function nearestRest(a) {
    return REST + Math.round((a - REST) / 180) * 180;
  }

  function wake(b) {
    active.add(b);
    if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); }
  }

  function tick(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    for (const b of active) {
      if (b.drag) continue;
      if (reduce.matches) {
        b.ry = b.target; b.rx = TILT; b.vy = 0;
      } else if (Math.abs(b.vy) > 20) {
        b.ry += b.vy * dt;                          // coast after a fling
        b.vy *= Math.exp(-dt * 3.5);
        b.target = nearestRest(b.ry + b.vy * 0.25);
      } else {
        b.vy = 0;
        if (b.auto && b.visible && !document.hidden && now - b.idleAt > 2500) {
          b.ry += SPIN * dt;                        // hero book drifts like the globe
          b.target = b.ry;
        } else {
          b.ry += (b.target - b.ry) * Math.min(1, dt * 7);
        }
        b.rx += (TILT - b.rx) * Math.min(1, dt * 5);
      }
      draw(b);
      const still = !b.drag && b.vy === 0 && Math.abs(b.target - b.ry) < 0.05 && Math.abs(TILT - b.rx) < 0.05;
      const spinning = b.auto && b.visible && !document.hidden && !reduce.matches;
      if (still && !spinning) { b.ry = b.target; b.rx = TILT; b.free = false; draw(b); active.delete(b); }
    }
    raf = active.size ? requestAnimationFrame(tick) : 0;
  }

  // Build the rounded spine and page edge once the spine image has a size.
  function reshape(b) {
    const go = () => { shapeBook(b); draw(b); };
    if (b.faces.spine.complete && b.faces.spine.naturalWidth) go();
    else { draw(b); b.faces.spine.addEventListener('load', go, { once: true }); }
  }
  let resizeTimer = 0;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => books.forEach((b) => { reshape(b); sizeCanvas(b); draw(b); }), 150);
  });

  function draw(b) {
    if (b.gl) {
      // Real 3D: CSS tilt is negative-is-up, three.js is the opposite.
      gl.render(b.gl, b.canvas, -b.rx, b.ry, b.fill);
      return;
    }
    b.body.style.transform = `rotateX(${b.rx.toFixed(2)}deg) rotateY(${b.ry.toFixed(2)}deg)`;
    // Lighting: one soft key light a little to the viewer's left. Every face and strip is
    // shaded by which way it points, so the curved edges pick up a gradient.
    const lit = (yaw) => 0.5 + 0.5 * Math.max(0, Math.cos(((b.ry + yaw + 25) * Math.PI) / 180));
    b.faces.front.style.filter = `brightness(${lit(0).toFixed(3)})`;
    b.faces.back.style.filter = `brightness(${lit(180).toFixed(3)})`;
    b.faces.spine.style.filter = `brightness(${lit(-90).toFixed(3)})`;
    b.faces.fore.style.filter = `brightness(${(lit(90) * 0.95).toFixed(3)})`;
    for (const sg of b.segs) {
      const shade = lit(sg.yaw) * (1 - 0.22 * sg.edge ** 3);   // a little darker where it meets a cover
      sg.el.style.filter = `brightness(${shade.toFixed(3)})`;
    }
    // The top catches more light the further the book tips toward you.
    b.faces.top.style.filter = `brightness(${(0.8 + 0.01 * Math.max(0, -b.rx)).toFixed(3)})`;
  }

  // Upgrade to real 3D (three.js) when a book scrolls into view, if WebGL works.
  // Each book's textures load the first time it comes near the screen.
  let gl = null, glLoading = null;
  const info = Object.fromEntries(bookData.books.map((x) => [x.slug, x]));
  function sizeCanvas(b) {
    if (!b.canvas) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    b.canvas.width = Math.round(b.stage.clientWidth * dpr);
    b.canvas.height = Math.round(b.stage.clientHeight * dpr);
    b.fill = b.body.offsetHeight / b.stage.clientHeight;
  }
  function upgrade(b) {
    if (b.glStarted) return;
    b.glStarted = true;
    glLoading ??= import('./booksGL.js').then((m) => (gl = m.createGL()));
    glLoading.then(() => {
      if (!gl || !info[b.stage.dataset.slug]) return;      // no WebGL: keep the CSS book
      const canvas = document.createElement('canvas');
      canvas.className = 'b3d-canvas';
      canvas.setAttribute('aria-hidden', 'true');
      b.stage.appendChild(canvas);
      b.canvas = canvas;
      sizeCanvas(b);
      const mesh = gl.addBook(info[b.stage.dataset.slug], () => {
        b.gl = mesh;
        b.stage.classList.add('is-gl');
        draw(b);
      });
    }).catch(() => {});
  }
  const near = new IntersectionObserver((entries) => {
    for (const en of entries) {
      if (!en.isIntersecting) continue;
      const b = books.find((x) => x.stage === en.target);
      if (b) { upgrade(b); near.unobserve(en.target); }
    }
  }, { rootMargin: '300px 0px' });
  books.forEach((b) => near.observe(b.stage));

  // Hero book: start spinning once, pause when scrolled out of view or the tab is hidden.
  const autos = books.filter((b) => b.auto);
  if (autos.length) {
    const io = new IntersectionObserver((entries) => {
      for (const en of entries) {
        const b = autos.find((x) => x.stage === en.target);
        if (!b) continue;
        b.visible = en.isIntersecting;
        if (b.visible) wake(b);
      }
    });
    autos.forEach((b) => { b.idleAt = performance.now() - 2000; io.observe(b.stage); });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) autos.forEach(wake); });
    reduce.addEventListener?.('change', () => autos.forEach(wake));
  }
}

function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
