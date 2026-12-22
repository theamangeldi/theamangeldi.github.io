/* =====================================================================
   3D PERSONAJNING BOSHI — to'liq kod bilan yasalgan, surat ishlatilmaydi
   Yuz silliq "loy" kabi shakllardan (SDF) yig'iladi, soch alohida tutamlardan
   Ranglarni COLORS dan o'zgartirish mumkin
   ===================================================================== */
import * as THREE from "three";

export const COLORS = {
  skin: 0xeeb896, blush: 0xe07f68, lip: 0xc4695f, shade: 0xc98468,
  hair: 0x17141a, hairLight: 0x3a3340, fade: 0x2a2429, brow: 0x1d1719,
  iris: "#6b3d22", irisDark: "#2a150c",
};

const LITE = innerWidth < 900;                                        // telefonda yengilroq model
const { hypot, abs, max, min, sin, cos, PI } = Math;
const clamp = (v, a = 0, b = 1) => min(b, max(a, v));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;
const gauss = (d, s) => Math.exp(-(d * d) / (s * s));
const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
const rng = (s => () => ((s = Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9 | 0) >>> 0) / 4294967296)(77);   // har safar bir xil soch

/* ---------- "Loy" shakllar ---------- */
const smin = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * .25; };
const smax = (a, b, k) => -smin(-a, -b, k);
const ball = (x, y, z, cx, cy, cz, r) => hypot(x - cx, y - cy, z - cz) - r;
const egg = (x, y, z, cx, cy, cz, a, b, c) => {
  const px = x - cx, py = y - cy, pz = z - cz, k0 = hypot(px / a, py / b, pz / c), k1 = hypot(px / a / a, py / b / b, pz / c / c);
  return k1 < 1e-6 ? -min(a, b, c) : k0 * (k0 - 1) / k1;
};
const rod = (x, y, z, a, b, r) => {
  const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], px = x - a[0], py = y - a[1], pz = z - a[2];
  const h = clamp((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz));
  return hypot(px - bx * h, py - by * h, pz - bz * h) - r;
};
const SKULL = { c: [0, .28, -.10], r: [.965, .93, 1.0] };

/* x har doim >= 0: yuz simmetrik, yarmi hisoblanadi */
function baseSDF(x, y, z) {
  let d = egg(x, y, z, ...SKULL.c, ...SKULL.r);
  d = smin(d, egg(x, y, z, 0, -.26, .16, .80, .80, .74), .22);       // yuz
  d = smin(d, ball(x, y, z, .43, -.22, .48, .325), .22);              // yonoq
  d = smin(d, egg(x, y, z, 0, -.90, .52, .27, .19, .24), .22);
  d = smin(d, rod(x, y, z, [.56, -.46, .08], [.24, -.86, .42], .15), .20);   // jag' chizig'i       // iyak
  d = smin(d, rod(x, y, z, [.12, .42, .80], [.50, .40, .66], .09), .16);   // qosh suyagi
  return d;
}
function march(f, ox, oy, oz, dx, dy, dz, t) { for (let i = 0; i < 60; i++) { const d = f(ox + dx * t, oy + dy * t, oz + dz * t); if (abs(d) < 2e-4) break; t -= d * .8; } return t; }
const EYE = { x: .365, y: .09, r: .232 };
const Z = {};                                                         // yuz ustidagi tayanch chuqurliklar
const baseZ = (x, y) => march(baseSDF, abs(x), y, 0, 0, 0, 1, 1.6);
Z.eye = baseZ(EYE.x, EYE.y) - .205; Z.nose = baseZ(0, -.22); Z.brow = baseZ(0, .2); Z.mouth = baseZ(0, -.55); Z.lipSide = baseZ(.23, -.53);

function faceSDF(x, y, z) {
  let d = baseSDF(x, y, z); if (z < .1) return d;
  d = smax(d, -egg(x, y, z, EYE.x + .015, EYE.y + .01, Z.eye + .17, .25, .17, .20), .15);                  // ko'z chuqurchasi
  // burun
  d = smin(d, rod(x, y, z, [0, .17, Z.brow - .035], [0, -.17, Z.nose + .085], .075), .13);
  d = smin(d, egg(x, y, z, 0, -.225, Z.nose + .105, .122, .108, .115), .06);
  d = smin(d, egg(x, y, z, .112, -.262, Z.nose + .03, .072, .066, .085), .05);
  d = smax(d, -egg(x, y, z, .052, -.335, Z.nose + .09, .030, .028, .042), .03);
  d = smax(d, -rod(x, y, z, [0, -.36, Z.mouth + .075], [0, -.44, Z.mouth + .07], .022), .05);      // lab usti chuqurchasi
  // lablar
  const m = Z.mouth, s = Z.lipSide;
  let lip = smin(rod(x, y, z, [0, -.507, m + .012], [.075, -.500, m + .004], .030), rod(x, y, z, [.075, -.500, m + .002], [.225, -.530, s - .010], .014), .04);
  lip = smin(lip, smin(rod(x, y, z, [0, -.600, m + .008], [.08, -.594, m], .042), rod(x, y, z, [.08, -.590, m - .002], [.20, -.545, s - .018], .016), .05), .012);
  d = smin(d, lip, .045);
  d = smax(d, -rod(x, y, z, [0, -.550, m + .062], [.10, -.546, m + .050], .010), .022);              // og'iz chizig'i
  d = smax(d, -rod(x, y, z, [.10, -.546, m + .050], [.25, -.512, s + .018], .010), .022);
  d = smax(d, -egg(x, y, z, 0, -.715, m + .10, .15, .035, .06), .07);                               // pastki lab osti
  return d;
}
const O = [0, -.08, .12];                                             // nurlar chiqadigan markaz

/* Yuz geometriyasi: old tomonda to'r zichroq */
function headGeometry() {
  const NX = LITE ? 104 : 150, NY = LITE ? 138 : 200, W = 2 * NX + 1, n = W * (NY + 1), pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3), idx = [];
  const skin = new THREE.Color(COLORS.skin), blush = new THREE.Color(COLORS.blush), lipC = new THREE.Color(COLORS.lip), shade = new THREE.Color(COLORS.shade), c = new THREE.Color();
  const put = (k, x, y, z, nx, ny, nz) => { pos.set([x, y, z], k * 3); nor.set([nx, ny, nz], k * 3); col.set([c.r, c.g, c.b], k * 3); };
  for (let j = 0; j <= NY; j++) {
    const v = j / NY, th = PI * (v + .085 * sin(2 * PI * v)), st = sin(th), ct = cos(th); let t0 = 1.9;
    for (let i = 0; i <= NX; i++) {
      const u = i / NX, ph = PI * (.36 * u + .64 * u * u * u), dx = st * sin(ph), dy = ct, dz = st * cos(ph);
      const t = march(faceSDF, ...O, dx, dy, dz, i ? min(1.9, t0 + .12) : 1.9); t0 = t;
      const x = max(0, O[0] + dx * t), y = O[1] + dy * t, z = O[2] + dz * t, e = .004;
      let nx = faceSDF(x + e, y, z) - faceSDF(abs(x - e), y, z), ny = faceSDF(x, y + e, z) - faceSDF(x, y - e, z), nz = faceSDF(x, y, z + e) - faceSDF(x, y, z - e);
      const l = hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
      const front = smooth(.2, .6, z);
      c.copy(skin);
      c.lerp(blush, clamp(.46 * gauss(hypot(x - .52, (y + .20) * 1.15), .27) + .34 * gauss(hypot(x, y + .24), .15) + .14 * gauss(hypot(x, y + .95), .22)) * front);
      c.lerp(shade, (.42 * gauss(hypot((x - EYE.x) * .8, y - EYE.y), .25) + .5 * gauss(hypot(x - .055, y + .335), .045)) * front);
      const top = -.474 + .010 * smooth(.0, .07, x) - .052 * smooth(.08, .25, x), bot = -.645 + .125 * smooth(.05, .25, x) ;
      const lip = smooth(top + .012, top - .012, y) * smooth(bot - .014, bot + .012, y) * smooth(.255, .225, x) * front;
      c.lerp(lipC, .62 * lip); if (lip > 0) c.multiplyScalar(1 - .6 * lip * gauss(y + .549 - .035 * smooth(.08, .25, x), .013));
      put(j * W + NX + i, x, y, z, nx, ny, nz); put(j * W + NX - i, -x, y, z, -nx, ny, nz);
    }
  }
  for (let j = 0; j < NY; j++) for (let i = 0; i < W - 1; i++) { const a = j * W + i, b = a + W; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.BufferAttribute(nor, 3)); g.setAttribute("color", new THREE.BufferAttribute(col, 3)); g.setIndex(idx);
  // tabassum: og'iz burchaklari tashqariga va yuqoriga, yonoqlar ko'tariladi
  const sm = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2]; if (z < .3) continue;
    const s = Math.sign(x), a = gauss(hypot(abs(x) - .24, y + .53), .13), ch = gauss(hypot(abs(x) - .46, y + .28), .20);
    sm.set([s * .045 * a, .062 * a + .030 * ch, -.018 * a + .032 * ch], i * 3);
  }
  g.morphAttributes.position = [new THREE.BufferAttribute(sm, 3)]; g.morphTargetsRelative = true;
  return g;
}

/* ---------- Tutamlar: soch, qosh, kiprik uchun ingichkalashuvchi trubkalar ---------- */
class Strands {
  constructor() { this.p = []; this.c = []; this.i = []; }
  add(pts, ups, radius, flat, color, taper) {
    const n = pts.length - 1, R = 7, start = this.p.length / 3, T = V(), S = V(), U = V();
    for (let k = 0; k <= n; k++) {
      T.copy(pts[min(n, k + 1)]).sub(pts[max(0, k - 1)]).normalize(); S.crossVectors(T, ups[k]).normalize(); U.crossVectors(S, T);
      const r = radius * taper(k / n), sh = lerp(.62, 1.12, k / n);
      for (let j = 0; j < R; j++) { const a = j / R * PI * 2, cs = cos(a) * r, sn = sin(a) * r * flat;
        this.p.push(pts[k].x + S.x * cs + U.x * sn, pts[k].y + S.y * cs + U.y * sn, pts[k].z + S.z * cs + U.z * sn); this.c.push(color.r * sh, color.g * sh, color.b * sh); }
    }
    for (let k = 0; k < n; k++) for (let j = 0; j < R; j++) { const a = start + k * R + j, b = start + k * R + (j + 1) % R; this.i.push(a, a + R, b, b, a + R, b + R); }
  }
  geometry() { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(this.c, 3)); g.setIndex(this.i); g.computeVertexNormals(); return g; }
}

/* ---------- Soch ---------- */
const scalp = (d, h = 0, out = V()) => out.set(SKULL.c[0] + d.x * (SKULL.r[0] + h), SKULL.c[1] + d.y * (SKULL.r[1] + h), SKULL.c[2] + d.z * (SKULL.r[2] + h));
/* Soch chizig'idan qancha ichkarida: >0 — soch bor */
function inside({ x, y, z }) {
  const a = abs(x);
  const front = .50 + .05 * smooth(0, .3, a) - .05 * smooth(.42, .62, a), side = lerp(-.10, front, smooth(.18, .62, z)), back = lerp(-.10, -.72, smooth(0, -.7, z));
  const burn = -.26 * gauss(z - .16, .10) * smooth(.8, .93, a);          // chakka sochi
  return y - ((z > 0 ? side : back) + burn);
}
function hairCap() {
  const g = new THREE.SphereGeometry(1, 150, 100), p = g.attributes.position, d = V(), q = V(), col = [], a = new THREE.Color(COLORS.fade), b = new THREE.Color(COLORS.hair), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    d.fromBufferAttribute(p, i).normalize(); const m = inside(d), top = smooth(.25, .7, d.y);
    scalp(d, lerp(-.10 - .5 * smooth(-.04, -.25, m), .016 + .07 * top, smooth(-.03, .05, m)), q); p.setXYZ(i, q.x, q.y, q.z);
    c.copy(a).lerp(b, smooth(-.1, .5, d.y)); col.push(c.r, c.g, c.b);
  }
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); return g;
}
function hairStrands() {
  const out = new Strands(), d = V(), f = V(), n = V(), dark = new THREE.Color(COLORS.hair), light = new THREE.Color(COLORS.hairLight), c = new THREE.Color();
  const grow = (len, H, r, flat, steps) => {
    const pts = [], ups = [], q = d.clone(), wob = (rng() - .5) * .5;
    for (let k = 0; k <= steps; k++) {
      const t = k / steps; n.set(q.x / SKULL.r[0], q.y / SKULL.r[1], q.z / SKULL.r[2]).normalize();
      pts.push(scalp(q, H * (.18 + .82 * smooth(0, .42, t) - .34 * smooth(.6, 1, t)) + .010)); ups.push(n.clone());
      const top = smooth(.38, .62, q.y);
      // yo'nalish: tepada o'ngga va orqaga taraladi, yonda pastga
      f.set(lerp(.10 * Math.sign(q.x), .86 + wob * .4, top), lerp(-1, .1, top), lerp(-.42, -.50 + wob, top)).normalize();
      f.addScaledVector(q, -f.dot(q)); q.addScaledVector(f, len / steps).normalize();
    }
    c.copy(dark).lerp(light, rng() ** 2 * .75);
    out.add(pts, ups, r, flat, c, t => (.5 + .5 * smooth(0, .25, t)) * (1 - smooth(.55, 1, t) * .92));
  };
  const N = LITE ? 1900 : 2600;
  for (let i = 0; i < N; i++) {                                       // bosh ustida teng tarqalgan ildizlar
    const y = 1 - 2 * (i + .5) / N, s = Math.sqrt(1 - y * y), a = i * 2.399963; d.set(s * cos(a), y, s * sin(a));
    const m = inside(d); if (m < .012) continue;
    const top = smooth(.40, .66, d.y), quiff = smooth(.15, .6, d.z) * top, part = gauss(d.x + .52, .07) * smooth(.1, .5, d.z);
    if (top < .12) { if (i % 2) grow(.13 + rng() * .06, .018, .016, .6, 4); continue; }
    grow(lerp(.24, .78, top) * (.8 + rng() * .4), (lerp(.05, .20, top) + .15 * quiff) * (.82 + rng() * .3) * (1 - .6 * part), lerp(.022, .040, top) * (.75 + rng() * .5), .8, 11);
  }
  return out.geometry();
}

/* ---------- Quloq ---------- */
function earGeometry() {
  const g = new THREE.SphereGeometry(1, 56, 44), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), r = hypot(x, y), a = Math.atan2(y, x);
    const w = .150 * lerp(.70, 1.08, smooth(-1, .35, y)), relief = z > 0 ? .055 * gauss(r - .84, .13) * smooth(-.95, -.4, y) - .070 * gauss(hypot(x + .18, y + .08), .42) + .026 * gauss(r - .56, .10) * smooth(-.6, .2, sin(a)) : 0;
    p.setXYZ(i, x * w, y * .265 + .02 * x, z * .062 + relief);
  }
  g.computeVertexNormals(); return g;
}

/* ---------- Ko'z rasmi: rangdor parda, qorachiq, oqi ---------- */
function eyeTexture() {
  const c = document.createElement("canvas"); c.width = c.height = 1024; const g = c.getContext("2d"), R = 236;
  g.translate(512, 512);
  let q = g.createRadialGradient(0, 0, R, 0, 0, 512); q.addColorStop(0, "#fbf7f4"); q.addColorStop(.6, "#f1e7e4"); q.addColorStop(1, "#d9b9b2"); g.fillStyle = q; g.fillRect(-512, -512, 1024, 1024);
  g.save(); g.filter = "blur(5px)"; g.fillStyle = "#150b08"; g.beginPath(); g.arc(0, 0, R, 0, 7); g.fill(); g.restore();
  q = g.createRadialGradient(0, 40, 60, 0, 0, R - 14); q.addColorStop(0, "#9a5c33"); q.addColorStop(.55, COLORS.iris); q.addColorStop(1, COLORS.irisDark); g.fillStyle = q; g.beginPath(); g.arc(0, 0, R - 16, 0, 7); g.fill();
  for (let i = 0; i < 260; i++) { const a = i / 260 * PI * 2 + rng() * .02, r0 = 104 + rng() * 14, r1 = 150 + rng() * 62; g.strokeStyle = rng() > .5 ? `rgba(222,150,92,${.10 + rng() * .25})` : `rgba(20,8,4,${.15 + rng() * .3})`; g.lineWidth = 1.5 + rng() * 2.5; g.beginPath(); g.moveTo(cos(a) * r0, sin(a) * r0); g.lineTo(cos(a + .02) * r1, sin(a + .02) * r1); g.stroke(); }
  q = g.createLinearGradient(0, -R, 0, R); q.addColorStop(0, "rgba(8,3,2,.72)"); q.addColorStop(.5, "rgba(8,3,2,0)"); q.addColorStop(1, "rgba(255,170,100,.20)"); g.fillStyle = q; g.beginPath(); g.arc(0, 0, R - 14, 0, 7); g.fill();
  g.save(); g.filter = "blur(3px)"; g.fillStyle = "#050303"; g.beginPath(); g.arc(0, 0, 108, 0, 7); g.fill(); g.restore();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

/* ===================================================================== */
export function buildHead() {
  const head = new THREE.Group();
  const add = (parent, geo, mat, pos = [0, 0, 0], rot = [0, 0, 0]) => { const m = new THREE.Mesh(geo, mat); m.position.set(...pos); m.rotation.set(...rot); m.castShadow = m.receiveShadow = true; parent.add(m); return m; };
  const skinP = { roughness: .50, specularIntensity: .55, sheen: .55, sheenRoughness: .5, sheenColor: new THREE.Color(0xff8a70), clearcoat: .10, clearcoatRoughness: .5 };
  const skin = new THREE.MeshPhysicalMaterial({ ...skinP, color: COLORS.skin });
  const earC = new THREE.MeshPhysicalMaterial({ ...skinP, color: new THREE.Color(COLORS.skin).lerp(new THREE.Color(COLORS.blush), .38) });
  const lidC = new THREE.MeshPhysicalMaterial({ ...skinP, color: new THREE.Color(COLORS.skin).lerp(new THREE.Color(COLORS.shade), .14), side: THREE.DoubleSide });
  const dark = new THREE.MeshStandardMaterial({ color: 0x120c0c, roughness: .55 });
  const hairM = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .5, specularIntensity: .7, sheen: .7, sheenColor: new THREE.Color(0x6b6280), sheenRoughness: .35, anisotropy: .6 });

  const face = add(head, headGeometry(), new THREE.MeshPhysicalMaterial({ ...skinP, vertexColors: true }));
  add(head, hairCap(), new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .75, sheen: .4, sheenColor: new THREE.Color(0x5c5468) }));
  add(head, hairStrands(), hairM);
  const eg = earGeometry();
  for (const s of [-1, 1]) { const e = add(head, eg, earC, [s * .985, .02, -.06], [0, s * 1.02, s * -.10]); if (s < 0) e.scale.x = -1; if (s < 0) e.material = Object.assign(earC.clone(), { side: THREE.DoubleSide }); }

  /* Ko'zlar: ko'z olmasi + harakatlanuvchi qovoqlar */
  const map = eyeTexture(), balls = [], lids = [], sparks = [], R = EYE.r;
  const eyeG = new THREE.SphereGeometry(R, 56, 44); { const p = eyeG.attributes.position, uv = eyeG.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, .5 + p.getX(i) / R * .5, .5 + p.getY(i) / R * .5); }
  const eyeM = new THREE.MeshPhysicalMaterial({ map, roughness: .22, clearcoat: 1, clearcoatRoughness: .03, envMapIntensity: 1.3 });
  const lidG = new THREE.SphereGeometry(R * 1.05, 48, 24, 0, PI * 2, 0, PI / 2), spark = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const lashLine = (r0, up) => { const s = new Strands(), pts = [], ups = []; for (let k = 0; k <= 26; k++) { const a = lerp(-1.32, 1.32, k / 26); pts.push(V(sin(a) * R * 1.05, 0, cos(a) * R * 1.05)); ups.push(V(0, 1, 0)); } s.add(pts, ups, r0, 1, new THREE.Color(1, 1, 1), t => .05 + .95 * smooth(0, .3, t) * smooth(1, .85, t));
    if (up) for (let k = 0; k < 15; k++) { const a = lerp(-1.0, 1.12, k / 14), b = V(sin(a), 0, cos(a)), l = .035 + .035 * smooth(0, 1.1, abs(a)); s.add([0, .5, 1].map(t => b.clone().multiplyScalar(R * 1.075 + l * t).add(V(sin(a) * .02 * t, .035 * t * t, 0))), [0, 0, 0].map(() => V(0, 1, 0)), .006, 1, new THREE.Color(1, 1, 1), t => 1 - .85 * t); }
    return s.geometry(); };
  const lashUp = lashLine(.0135, false), lashLo = lashLine(.0035, false);
  for (const s of [-1, 1]) {
    const e = new THREE.Group(); e.position.set(s * EYE.x, EYE.y, Z.eye); e.rotation.set(0, s * .20, s * .07); head.add(e);
    const b = add(e, eyeG, eyeM); b.userData.rest = -s * .16; balls.push(b);
    const hl = new THREE.Mesh(new THREE.SphereGeometry(.021, 16, 12), spark); hl.position.set(.055 - s * .02, .068, R * .955); hl.scale.z = .3; e.add(hl); sparks.push(hl);
    const up = new THREE.Group(), lo = new THREE.Group(); e.add(up, lo);
    add(up, lidG, lidC); add(up, lashUp, dark);
    const lm = add(lo, lidG, lidC); lm.rotation.x = PI; add(lo, lashLo, dark);
    lids.push([up, lo]);
  }

  /* Qoshlar */
  const faceZ = (x, y) => march(faceSDF, abs(x), y, 0, 0, 0, 1, 1.6), browC = new THREE.Color(COLORS.brow);
  const brows = [-1, 1].map(s => {
    const st = new Strands(), at = (t, w = 0, lift = .018) => { const x = .135 + .47 * t, y = .405 + .075 * sin(PI * min(1, t * .92 + .05)) - .045 * t + w; return V(s * x, y, faceZ(x, y) + lift); };
    const line = [], ups = []; for (let k = 0; k <= 20; k++) { line.push(at(k / 20, 0, .004)); ups.push(V(0, 0, 1)); }
    st.add(line, ups, .050, .5, browC, t => (.62 + .38 * smooth(0, .25, t)) * (1 - .78 * smooth(.5, 1, t)));
    for (let k = 0; k < 90; k++) { const t = rng() * .9, w = (rng() - .5) * .062 * (1 - .6 * t), a = at(t, w, .016), b = at(min(1, t + .09), w * .5 + .010 * (1 - t), .030), c = at(min(1.02, t + .17), w * .15 + .004, .016); st.add([a, b, c], [V(0, 0, 1), V(0, 0, 1), V(0, 0, 1)], .0085, .8, browC, u => 1 - .8 * u); }
    return add(head, st.geometry(), new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .6, sheen: .4, sheenColor: new THREE.Color(0x5a5060) }));
  });

  /* Mimika: blink 0..1, smile 0..1, brow 0..1, qarash -1..1 */
  const set = ({ blink = 0, smile = 0, brow = 0, lookX = 0, lookY = 0 }) => {
    face.morphTargetInfluences[0] = smile;
    for (const [up, lo] of lids) { const o = .60 + .05 * brow - lookY * .07; up.rotation.x = lerp(-o, .20, blink); lo.rotation.x = lerp(.42 - .10 * smile, .22, blink); }
    sparks.forEach(h => { h.visible = blink < .25; });
    balls.forEach(b => { b.rotation.y = b.userData.rest + lookX * .30; b.rotation.x = lookY * .20; });
    brows.forEach((b, i) => { b.position.y = brow * .05 - blink * .010; b.rotation.z = (i ? -1 : 1) * .02 * brow; });
  };
  set({}); return { head, set };
}
