// Real 3D rendering for the books (three.js / WebGL).
// One shared WebGL renderer draws each book, then the picture is copied into that book's own
// small canvas. Only books that move get redrawn. If WebGL isn't available, the CSS books
// from books.js stay as they are.

import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const IN_H = 8.5, IN_W = 5.5;      // trim size in inches; thickness comes from each book
const BOARD = 0.03;                // cover board thickness
const FOV = 26;

let renderer, scene, camera, keyLight, loader, envTex, shadowTex, pagesV, pagesH;

export function createGL() {
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
  } catch {
    return null;
  }
  if (!renderer.getContext()) return null;
  renderer.setPixelRatio(1);                                  // we size the drawing buffer ourselves
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.setClearColor(0x000000, 0);

  scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  scene.environmentIntensity = 0.55;

  keyLight = new THREE.DirectionalLight(0xffffff, 2.2);       // soft key from the upper left
  keyLight.position.set(-4, 5, 6);
  scene.add(keyLight);
  const rim = new THREE.DirectionalLight(0x00fafc, 0.9);       // brand-cyan rim light from behind
  rim.position.set(5, 2, -5);
  scene.add(rim);
  const warm = new THREE.DirectionalLight(0xfe7002, 0.25);     // a touch of orange bounce from below
  warm.position.set(2, -4, 3);
  scene.add(warm);

  camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 100);
  loader = new THREE.TextureLoader();
  pagesV = tex('/books/pages_v_gl.webp');
  pagesH = tex('/books/pages_h_gl.webp');
  shadowTex = makeShadowTexture();

  return { addBook, render };
}

function tex(url) {
  const t = loader.load(url);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return t;
}

// Soft contact shadow under the book (a blurred ellipse, drawn once).
function makeShadowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grd.addColorStop(0, 'rgba(0,0,0,0.85)');
  grd.addColorStop(0.5, 'rgba(0,0,0,0.35)');
  grd.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

// Build one book. `info` comes from books.json; `onReady` fires when its textures have loaded.
function addBook(info, onReady) {
  const t = info.size.thicknessIn;
  const color = new THREE.Color(info.colors.background);
  const slug = info.slug;
  let pending = 3;
  const done = () => { if (--pending === 0) onReady(); };
  const load = (face) => {
    const tx = loader.load(`/books/${slug}_${face}.webp`, done, undefined, done);
    tx.colorSpace = THREE.SRGBColorSpace;
    tx.anisotropy = renderer.capabilities.getMaxAnisotropy();
    return tx;
  };

  // Laminated cover: a little gloss on top of the print, like a soft-touch matte paperback.
  const coverMat = (map) => new THREE.MeshPhysicalMaterial({
    map, roughness: 0.55, metalness: 0, clearcoat: 0.35, clearcoatRoughness: 0.45,
  });
  const edgeMat = new THREE.MeshStandardMaterial({ color, roughness: 0.6 });
  // Paper: the stripes double as a bump map, so each page catches the light a little differently.
  const pageEdge = (map, tint = 0xffffff) => new THREE.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 3, roughness: 0.85, color: tint });

  const group = new THREE.Group();

  // Front and back boards. Box face order: +x, -x, +y, -y, +z, -z.
  const boardGeo = new RoundedBoxGeometry(IN_W, IN_H, BOARD, 2, 0.012);
  const front = new THREE.Mesh(boardGeo, [edgeMat, edgeMat, edgeMat, edgeMat, coverMat(load('front')), edgeMat]);
  front.position.z = t / 2 - BOARD / 2;
  const back = new THREE.Mesh(boardGeo, [edgeMat, edgeMat, edgeMat, edgeMat, edgeMat, coverMat(load('back'))]);
  back.position.z = -t / 2 + BOARD / 2;
  group.add(front, back);

  // Page block: tucked 0.04" in from the fore-edge and 0.04" from top and bottom.
  const inset = 0.04;
  const pagesGeo = new RoundedBoxGeometry(IN_W - inset, IN_H - inset * 2, t - BOARD * 2, 2, 0.01);
  const pageSide = new THREE.MeshStandardMaterial({ color: 0xece4d2, roughness: 0.95 });
  // The top faces the key light, so it's toned down to keep the paper from blowing out.
  const pages = new THREE.Mesh(pagesGeo, [pageEdge(pagesV), pageSide, pageEdge(pagesH, 0xcfc6b4), pageEdge(pagesH, 0xcfc6b4), pageSide, pageSide]);
  pages.position.x = -inset / 2;
  group.add(pages);

  // Spine: a shallow curve from the back board to the front board.
  const bulge = Math.max(0.04, t * 0.22);
  const R = ((t / 2) ** 2 + bulge ** 2) / (2 * bulge);
  const a = Math.asin(Math.min(1, t / 2 / R));
  const spineGeo = new THREE.CylinderGeometry(R, R, IN_H, 32, 1, true, -Math.PI / 2 - a, 2 * a);
  const spine = new THREE.Mesh(spineGeo, coverMat(load('spine')));
  spine.position.x = -IN_W / 2 - bulge + R;
  group.add(spine);

  // Close off the top and bottom of the spine curve so you can't see inside it.
  const cap = new THREE.Shape();
  const steps = 24;
  for (let i = 0; i <= steps; i++) {
    const th = -a + (2 * a * i) / steps;
    const x = -IN_W / 2 - bulge + R - R * Math.cos(th);
    const z = R * Math.sin(th);
    if (i === 0) cap.moveTo(x, z); else cap.lineTo(x, z);
  }
  cap.lineTo(-IN_W / 2, -t / 2);
  const capGeo = new THREE.ShapeGeometry(cap);
  const capMat = new THREE.MeshStandardMaterial({ color, roughness: 0.6, side: THREE.DoubleSide });
  for (const y of [IN_H / 2, -IN_H / 2]) {
    const m = new THREE.Mesh(capGeo, capMat);
    m.rotation.x = Math.PI / 2;                 // shape's y becomes the book's depth (z)
    m.position.y = y;
    group.add(m);
  }

  // Contact shadow, fixed under the book (it doesn't turn with it).
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(IN_W * 1.7, IN_W * 0.9),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = -IN_H / 2 - 0.25;

  const holder = new THREE.Group();     // turns with the book
  holder.add(group);
  const world = new THREE.Group();
  world.add(holder, shadow);
  world.visible = false;
  scene.add(world);
  return { world, holder };
}

// Draw one book into its own 2D canvas.
// `fill` is how much of the canvas height the book should take up (0..1).
function render(book, canvas, rxDeg, ryDeg, fill) {
  const w = canvas.width, h = canvas.height;
  if (!w || !h) return;
  if (renderer.domElement.width !== w || renderer.domElement.height !== h) renderer.setSize(w, h, false);
  camera.aspect = w / h;
  const dist = IN_H / (2 * Math.tan((FOV * Math.PI) / 360) * fill);
  camera.position.set(0, dist * 0.12, dist);
  camera.lookAt(0, -0.2, 0);
  camera.updateProjectionMatrix();

  book.holder.rotation.set((rxDeg * Math.PI) / 180, (ryDeg * Math.PI) / 180, 0, 'XYZ');
  book.world.visible = true;
  renderer.render(scene, camera);
  book.world.visible = false;

  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, w, h);
  ctx.drawImage(renderer.domElement, 0, 0);
}
