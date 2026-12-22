/* =====================================================================
   3D PERSONAJ (Three.js)
   Bosh: head3d.js. Smoking, yorug'lik va harakatlar: shu faylda
   ===================================================================== */
import * as THREE from "three";
import { buildHead, COLORS } from "./head3d.js?v=5";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

const cfg = typeof CONFIG !== "undefined" ? CONFIG : { avatar3d: true };
const box = document.getElementById("avatar");

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const lerp = THREE.MathUtils.lerp;

/* ---------- Pidjak: yelkadan ko'krakkacha silliq sirt ---------- */
const TORSO = [[.56, .46, -1.30], [.66, .56, -1.38], [.92, .62, -1.47], [1.28, .68, -1.60], [1.62, .74, -1.80], [1.83, .78, -2.06], [1.93, .84, -2.42], [1.97, .90, -2.9], [1.97, .92, -3.5]];
const TX = 2.05, TY0 = -1.25, TY1 = -3.5, TZ = -.74;                // rasm chiziladigan soha
function torsoGeometry() {
  const curve = new THREE.CatmullRomCurve3(TORSO.map(a => new THREE.Vector3(...a))), n = 90, m = 160, pos = [], uv = [], idx = [], p = new THREE.Vector3();
  for (let j = 0; j <= n; j++) { curve.getPoint(j / n, p);
    for (let i = 0; i <= m; i++) {
      const a = (i / m - .5) * Math.PI * 1.5, sx = Math.sin(a), cz = Math.cos(a);
      const x = p.x * Math.sign(sx) * Math.abs(sx) ** .92; let z = TZ + p.y * Math.sign(cz) * Math.abs(cz) ** .8;
      z += .05 * Math.exp(-(((Math.abs(x) - .75) / .5) ** 2) - (((p.z + 2.35) / .5) ** 2)) * (cz > 0);        // ko'krak
      z -= .10 * Math.exp(-(((Math.abs(x) - 1.52) / .09) ** 2)) * smooth(-2.1, -2.6, p.z) * (cz > 0);           // qo'l va tana orasidagi burma
      pos.push(x, p.z, z); uv.push((x + TX) / (2 * TX), (p.z - TY1) / (TY0 - TY1));
    } }
  for (let j = 0; j < n; j++) for (let i = 0; i < m; i++) { const a = j * (m + 1) + i, b = a + m + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals(); return g;
}
/* Matolar: rang, bo'rtma (bump) va yaltiroqlik uchun bitta chizma */
function suitTexture(kind) {
  const c = document.createElement("canvas"); c.width = 2048; c.height = 1124; const g = c.getContext("2d"), k = 2048 / (2 * TX);
  const pick = (color, bump, rough) => kind === "color" ? color : kind === "bump" ? `rgb(${bump},${bump},${bump})` : `rgb(0,${rough},0)`;
  g.fillStyle = pick("#17171d", 110, 215); g.fillRect(0, 0, 2048, 1124);
  // to'qima
  const im = g.getImageData(0, 0, 2048, 1124), d = im.data, amp = kind === "color" ? 5 : kind === "bump" ? 26 : 12;
  for (let y = 0; y < 1124; y++) for (let x = 0; x < 2048; x++) { const n = (((x + y) % 4 < 2 ? .5 : -.5) + (Math.random() - .5) * .9) * amp, i = (y * 2048 + x) * 4; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
  g.putImageData(im, 0, 0);
  g.setTransform(k, 0, 0, -k, TX * k, TY0 * k);                       // endi birliklar 3D bilan bir xil
  const path = f => { g.beginPath(); f(g); g.closePath(); };
  const shade = (x0, y0, x1, y1, w, a) => { if (kind !== "color") return; g.save(); g.filter = "blur(14px)"; g.strokeStyle = `rgba(0,0,0,${a})`; g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); g.restore(); };
  [-1, 1].forEach(s => shade(s * 1.5, -2.15, s * 1.52, -3.5, .09, .8));
  // ko'ylak
  path(q => { q.moveTo(-.62, -1.25); q.quadraticCurveTo(-.36, -2.1, 0, -3.02); q.quadraticCurveTo(.36, -2.1, .62, -1.25); });
  g.fillStyle = pick("#eceaf0", 96, 170); g.fill();
  g.save(); g.clip();
  for (let x = -.6; x < .61; x += .052) { if (Math.abs(x) < .07) continue; g.strokeStyle = pick("rgba(90,88,115,.30)", 70, 170); g.lineWidth = .008; g.beginPath(); g.moveTo(x, -1.2); g.lineTo(x, -3.1); g.stroke(); }
  g.strokeStyle = pick("rgba(80,78,105,.45)", 60, 170); g.lineWidth = .01; for (const x of [-.07, .07]) { g.beginPath(); g.moveTo(x, -1.2); g.lineTo(x, -3.1); g.stroke(); }
  if (kind === "color") { const s = g.createLinearGradient(0, -1.3, 0, -1.85); s.addColorStop(0, "rgba(40,36,60,.75)"); s.addColorStop(1, "rgba(40,36,60,0)"); g.fillStyle = s; g.fillRect(-1, -2, 2, .8); }   // iyak soyasi
  g.restore();
  // atlas yoqalar
  for (const s of [-1, 1]) {
    path(q => { q.moveTo(s * .60, -1.27); q.quadraticCurveTo(s * .86, -1.52, s * .93, -1.92); q.lineTo(s * 1.10, -1.86); q.quadraticCurveTo(s * .82, -2.62, s * .02, -3.22); q.lineTo(s * -.01, -3.02); q.quadraticCurveTo(s * .34, -2.1, s * .50, -1.27); });
    g.save(); if (kind === "color") { g.shadowColor = "rgba(0,0,0,.9)"; g.shadowBlur = 26; g.shadowOffsetX = s * 6; g.shadowOffsetY = 8; }
    if (kind === "color") { const l = g.createLinearGradient(s * .3, -1.4, s * 1.0, -2.3); l.addColorStop(0, "#0b0b10"); l.addColorStop(.5, "#1c1b26"); l.addColorStop(.62, "#121119"); l.addColorStop(1, "#08080c"); g.fillStyle = l; } else g.fillStyle = pick("", 190, 92);
    g.fill(); g.restore();
    g.strokeStyle = pick("rgba(120,115,150,.28)", 215, 92); g.lineWidth = .008; g.stroke();
    // yoqa kesigi
    g.strokeStyle = pick("rgba(0,0,0,.95)", 40, 200); g.lineWidth = .016; g.beginPath(); g.moveTo(s * .93, -1.92); g.lineTo(s * .60, -1.80); g.stroke();
  }
  // pidjak o'rta chizig'i
  g.strokeStyle = pick("rgba(0,0,0,.9)", 40, 215); g.lineWidth = .02; g.beginPath(); g.moveTo(.02, -3.2); g.lineTo(.05, -3.5); g.stroke();
  // ko'krak cho'ntagi va ro'molcha
  g.save(); g.translate(1.27, -2.2); g.rotate(.06);
  path(q => { q.moveTo(-.17, 0); q.lineTo(-.165, .065); q.lineTo(.165, .075); q.lineTo(.17, 0); });
  g.fillStyle = pick("#e9e7ef", 200, 170); g.fill();
  g.strokeStyle = pick("rgba(80,78,105,.55)", 120, 170); g.lineWidth = .007; for (const [a, b, e, f] of [[-.165, .04, .165, .05]]) { g.beginPath(); g.moveTo(a, b); g.lineTo(e, f); g.stroke(); }
  g.fillStyle = pick("#1c1c23", 165, 215); g.fillRect(-.2, -.075, .4, .08); g.strokeStyle = pick("rgba(0,0,0,.8)", 60, 215); g.strokeRect(-.2, -.075, .4, .08);
  g.restore();
  const t = new THREE.CanvasTexture(c); t.anisotropy = 8; if (kind === "color") t.colorSpace = THREE.SRGBColorSpace; return t;
}

/* ---------- Oq ko'ylak yoqasi: tik qismi va tashqariga qayrilgan uchlari ---------- */
function collarGeometry() {
  const m = 120, n = 14, pos = [], idx = [];
  for (let i = 0; i <= m; i++) {
    const a = .05 + (Math.PI * 2 - .10) * i / m, fr = Math.cos(a) * .5 + .5, tip = smooth(.80, 1, fr);
    for (let j = 0; j <= n; j++) {
      const t = j / n, out = smooth(.3, .5, t), top = lerp(-1.02, -1.23, fr ** 1.6);
      const y = t < .4 ? lerp(top - .28, top, t / .4) : lerp(top, top - .20 - .20 * tip, (t - .4) / .6);
      const r = .585 + .035 * out + .075 * out * (t - .4) / .6 + (t < .4 ? .02 * (1 - t / .4) : 0);
      pos.push(Math.sin(a) * r + .005, y, -.62 + Math.cos(a) * r * .86);
    }
  }
  for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) { const a = i * (n + 1) + j, b = a + n + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

/* ===================================================================== */
function build() {
  // WebGL bo'lmasa shu yerda xato chiqadi va sahifa suratni ko'rsatadi
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  box.innerHTML = ""; box.classList.add("is3d");
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.NeutralToneMapping;                    
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  box.appendChild(renderer.domElement);

  const scene = new THREE.Scene(), pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), .04).texture; scene.environmentIntensity = .42;
  const camera = new THREE.PerspectiveCamera(24, 1, .1, 50);
  camera.position.set(0, -.36, 9.2); camera.lookAt(0, -.36, 0);
  const char = new THREE.Group(); scene.add(char);
  const mesh = (parent, geo, mat, pos = [0, 0, 0], scale = [1, 1, 1], rot = [0, 0, 0]) => { const m = new THREE.Mesh(geo, mat); m.position.set(...pos); m.scale.set(...scale); m.rotation.set(...rot); m.castShadow = m.receiveShadow = true; parent.add(m); return m; };

  /* ---------- Bosh ---------- */
  const { head, set } = buildHead(), neck = new THREE.Group();
  neck.position.set(0, -.80, -.62); head.position.set(0, .90, .16); head.scale.setScalar(.90); neck.add(head); char.add(neck);
  const REST = { smile: .75 };

  /* ---------- Tana ---------- */
  const body = new THREE.Group(); body.position.y = .2; char.add(body);
  mesh(body, new THREE.CylinderGeometry(.43, .55, 1.3, 48), new THREE.MeshPhysicalMaterial({ color: COLORS.skin, roughness: .55 }), [0, -1.1, -.66], [1, 1, .85]);
  const jacket = mesh(body, torsoGeometry(), new THREE.MeshPhysicalMaterial({ map: suitTexture("color"), bumpMap: suitTexture("bump"), bumpScale: 2.4, roughnessMap: suitTexture("rough"), roughness: 1, sheen: .35, sheenColor: new THREE.Color(0x4a4860), sheenRoughness: .6, side: THREE.DoubleSide }));
  const white = new THREE.MeshPhysicalMaterial({ color: 0xf1eff5, roughness: .75, sheen: .3, side: THREE.DoubleSide });
  mesh(body, collarGeometry(), white);
  const satin = new THREE.MeshPhysicalMaterial({ color: 0x0c0c11, roughness: .34, clearcoat: .35, clearcoatRoughness: .4, sheen: .5, sheenColor: new THREE.Color(0x34324a), sheenRoughness: .35 });
  [[-1.93, -.055], [-2.24, 0], [-2.55, .035]].forEach(([y, z]) => mesh(body, new THREE.SphereGeometry(.036, 20, 14), satin, [0, y, z], [1, 1, .55]));
  // babochka
  const bow = new THREE.Group(); bow.position.set(.005, -1.47, .02); bow.rotation.x = -.06; bow.scale.setScalar(1.12); body.add(bow);
  const w = new THREE.Shape(); w.moveTo(0, .05); w.bezierCurveTo(.1, .07, .2, .15, .32, .165); w.bezierCurveTo(.365, .06, .365, -.06, .32, -.165); w.bezierCurveTo(.2, -.15, .1, -.07, 0, -.05); w.closePath();
  const wing = new THREE.ExtrudeGeometry(w, { depth: .05, steps: 1, bevelEnabled: true, bevelThickness: .04, bevelSize: .025, bevelSegments: 8, curveSegments: 24 }); wing.translate(0, 0, -.03);
  { const p = wing.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, p.getZ(i) * lerp(.7, 1.15, clamp(x / .32)) + .014 * Math.sin(y * 42) * (1 - clamp(x / .26))); } wing.computeVertexNormals(); }   // burmalar
  [-1, 1].forEach(s => mesh(bow, wing, satin, [s * .035, 0, 0], [s, 1, 1], [0, s * .16, s * -.03]));
  mesh(bow, new THREE.CapsuleGeometry(.055, .05, 8, 20), satin, [0, 0, .035], [1.05, 1, .85]);

  /* ---------- Yorug'lik ---------- */
  const key = new THREE.DirectionalLight(0xfff1e6, 1.55); key.position.set(2.2, 3, 6); key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -.0006; key.shadow.normalBias = .03; key.shadow.radius = 6;
  Object.assign(key.shadow.camera, { left: -2.6, right: 2.6, top: 2.2, bottom: -3.6, near: 1, far: 14 }); scene.add(key);
  scene.add(new THREE.HemisphereLight(0xe6deff, 0x20162c, .7));
  const rimL = new THREE.SpotLight(0x8b5cf6, 26, 12, .8, .8); rimL.position.set(-3.6, 1.6, -1.6); scene.add(rimL);
  const rimR = new THREE.SpotLight(0xb48cff, 18, 12, .8, .8); rimR.position.set(3.6, 1.2, -1.4); scene.add(rimR);
  for (const l of [rimL, rimR]) { l.target.position.set(0, -.6, -.4); scene.add(l.target); }

  /* ---------- Harakatlar ---------- */
  let tx = 0, ty = 0, lastMove = -1e4, hover = 0;
  const setT = (x, y) => { tx = (x / innerWidth - .5) * 2; ty = (y / innerHeight - .5) * 2; lastMove = performance.now(); };
  addEventListener("pointermove", e => setT(e.clientX, e.clientY), { passive: true });
  document.addEventListener("mouseover", e => { hover = e.target.closest("a,button,.card,.chip") ? 1 : 0; });
  const resize = () => { const w = box.clientWidth, h = box.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); };
  new ResizeObserver(resize).observe(box); resize();

  const loader = document.getElementById("loader"), still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const clock = new THREE.Clock(); let last = 0, nextBlink = 2.5, intro = 0, smile = REST.smile, brow = 0, lx = 0, ly = 0;
  const frame = () => {
    const t = clock.getElapsedTime(), f = Math.min(4, (t - last) * 60); last = t;    // 60/120/144 Hz ekranlarda tezlik bir xil
    const ease = k => 1 - Math.pow(1 - k, f);
    if (!loader || loader.classList.contains("done")) intro = Math.min(1, intro + (still ? 1 : .018 * f));
    const e = 1 - Math.pow(1 - intro, 3); char.scale.setScalar(.8 + .2 * e); char.position.y = -.6 * (1 - e);
    renderer.domElement.style.opacity = e;
    // sichqoncha tinch tursa — o'zicha atrofga qaraydi
    const idle = performance.now() - lastMove > 3000;
    const gx = still ? 0 : idle ? Math.sin(t * .5) * .55 : tx, gy = still ? 0 : idle ? Math.sin(t * .37) * .2 : ty;
    neck.rotation.y += (clamp(gx, -1, 1) * .42 - neck.rotation.y) * ease(.07);
    neck.rotation.x += (clamp(gy, -1, 1) * .16 - neck.rotation.x) * ease(.07);
    neck.rotation.z += (-gx * .035 - neck.rotation.z) * ease(.05);
    char.rotation.y += (gx * .09 - char.rotation.y) * ease(.045);
    const br = still ? 0 : Math.sin(t * 1.35); jacket.scale.z = 1 + br * .008; char.position.y += br * .006;       // nafas
    smile += (REST.smile + hover * .55 - smile) * ease(.09); brow += (hover - brow) * ease(.12);
    lx += (clamp(gx, -1, 1) - lx) * ease(.16); ly += (clamp(gy, -1, 1) - ly) * ease(.16);
    let b = 0; const d = t - nextBlink;
    if (d > 0 && d < .2) b = Math.sin(d / .2 * Math.PI); else if (d >= .2) nextBlink = t + 2 + Math.random() * 3.5;
    set({ blink: still ? 0 : b, smile, brow, lookX: lx, lookY: ly });
    renderer.render(scene, camera);
  };
  // faqat ekranda ko'ringanda chiziladi — batareya va protsessor tejaladi
  new IntersectionObserver(([e]) => renderer.setAnimationLoop(e.isIntersecting ? frame : null)).observe(box);
  renderer.render(scene, camera);
  if (location.hostname === "localhost") window.__a = { neck, char, set, key, scene, camera, renderer, setT };
}

if (cfg.avatar3d && box) {
  try { build(); dispatchEvent(new Event("avatar:ready")); }
  catch (err) { console.warn("3D personaj yuklanmadi, rasm ko'rsatiladi:", err); dispatchEvent(new Event("avatar:fail")); }
}
