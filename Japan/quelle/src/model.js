// Procedural 3D diorama "Japan" — layered paper relief map with landmarks
import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {P, EXT, COAST, PLATES, SEAMS, PLACES, ROUTE} from './geo.js';
import {buildDetail} from './detail.js';

// ---------- helpers ----------
let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const rr = (a, b) => a + (b - a) * rnd();
function hash(x, y) { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); }
function vnoise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const fbm = (x, y, o = 5) => { let s = 0, a = .5, f = 1; for (let i = 0; i < o; i++) { s += a * vnoise(x * f, y * f); a *= .5; f *= 2.03; } return s; };
const ridge = (x, y) => { let s = 0, a = .55, f = 1; for (let i = 0; i < 5; i++) { s += a * (1 - Math.abs(vnoise(x * f, y * f) * 2 - 1)); a *= .5; f *= 2.1; } return s; };
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

const M = {}; // materials
function mat(name, o) {
  const m = o.physical ? new THREE.MeshPhysicalMaterial(o) : new THREE.MeshStandardMaterial(o);
  delete m.physical; m.name = name; M[name] = m; return m;
}
function tex(w, h, draw, rep) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); }
  return t;
}
function mesh(name, geo, m, parent, pos, rot, scl) {
  const o = new THREE.Mesh(geo, m); o.name = name; o.castShadow = true; o.receiveShadow = true;
  if (pos) o.position.set(...pos); if (rot) o.rotation.set(...rot); if (scl) o.scale.set(...(Array.isArray(scl) ? scl : [scl, scl, scl]));
  parent.add(o); return o;
}

function mergeGroup(group, name) {
  // merge all meshes below `group` into one mesh per material (fewer draw calls)
  group.updateMatrixWorld(true); const inv = group.matrixWorld.clone().invert(), by = new Map(), kill = [];
  group.traverse(o => { if (!o.isMesh || Array.isArray(o.material)) return; const g = o.geometry.clone().applyMatrix4(inv.clone().multiply(o.matrixWorld));
    const gg = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(gg.attributes)) if (!['position', 'normal', 'uv'].includes(k)) gg.deleteAttribute(k);
    (by.get(o.material) || by.set(o.material, []).get(o.material)).push(gg); kill.push(o); });
  kill.forEach(o => o.parent.remove(o)); for (const ch of [...group.children]) if (!ch.isMesh) group.remove(ch);
  for (const [m, gs] of by) mesh(name + '_' + m.name, mergeGeometries(gs), m, group);
}
// ---------- coast signed distance ----------
const polys = Object.values(COAST).map(pl => pl.map(([lo, la]) => P(lo, la)));
function sdCoast(x, z) {
  let best = 1e9, inside = false;
  for (const pl of polys) {
    let ins = false;
    for (let i = 0, j = pl.length - 1; i < pl.length; j = i++) {
      const [xi, zi] = pl[i], [xj, zj] = pl[j];
      if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) ins = !ins;
      const dx = xj - xi, dz = zj - zi, t = Math.max(0, Math.min(1, ((x - xi) * dx + (z - zi) * dz) / (dx * dx + dz * dz)));
      const ex = xi + t * dx - x, ez = zi + t * dz - z, d = ex * ex + ez * ez;
      if (d < best) best = d;
    }
    if (ins) inside = true;
  }
  const d = Math.sqrt(best);
  return inside ? d : -d;
}
export function sdPoly(pl, x, z) { let best = 1e9, ins = false;
  for (let i = 0, j = pl.length - 1; i < pl.length; j = i++) { const [xi, zi] = pl[i], [xj, zj] = pl[j];
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) ins = !ins;
    const dx = xj - xi, dz = zj - zi, t = Math.max(0, Math.min(1, ((x - xi) * dx + (z - zi) * dz) / (dx * dx + dz * dz))); best = Math.min(best, (xi + t * dx - x) ** 2 + (zi + t * dz - z) ** 2); }
  return ins ? Math.sqrt(best) : -Math.sqrt(best); }
// Lake Biwa (simplified outline)
export const LAKES = [[[136.0,35.52],[136.12,35.46],[136.21,35.36],[136.14,35.22],[136.02,35.1],[135.93,35.0],[135.87,35.02],[135.93,35.13],[135.97,35.28],[135.95,35.42]].map(([lo, la]) => P(lo, la))];
const gauss = (x, z, [cx, cz], r) => Math.exp(-((x - cx) ** 2 + (z - cz) ** 2) / (r * r));
const ALPS = P(137.6, 36.2), HOKK = P(142.8, 43.6), TOHOKU = P(140.8, 39.5), FUJI = P(...PLACES.fuji), RICEP = P(...PLACES.niigata);
const TERR = 0.0042; // paper layer thickness
export function height(x, z) {
  const sd = sdCoast(x, z);
  if (sd < 0) return -0.004 - 0.022 * sstep(0, .09, -sd) - .004 * fbm(x * 14, z * 14, 3);
  const m = ridge(x * 7 + 3, z * 7 - 1);
  let h = .0034 + sstep(0, .06, sd) * (.004 + .03 * Math.pow(m, 2.2));
  h += .028 * gauss(x, z, ALPS, .12) * m + .012 * gauss(x, z, HOKK, .1) * m + .01 * gauss(x, z, TOHOKU, .12) * m;
  h = Math.max(.0034, h * (1 - .75 * gauss(x, z, FUJI, .07))); // flat base around Fuji, mountain is a separate model
  h = Math.max(.0034, h * (1 - .93 * gauss(x, z, RICEP, .08))); // flat plain for the rice fields
  h = Math.min(h, .003 + sd * 1.1); // gentle coasts
  for (const l of LAKES) { const ls = sdPoly(l, x, z); if (ls > -.012) h = Math.min(h, .0022 + Math.max(0, -ls) * .25); }
  // soft terraces: stacked paper sheets
  const q = h / TERR, f = q - Math.floor(q);
  return (Math.floor(q) + sstep(.72, 1, f)) * TERR;
}
export const landAt = (x, z) => sdCoast(x, z);

// ---------- build ----------
export function buildJapan() {
  const root = new THREE.Group();
  // materials ---------------------------------------------------------------
  const paper = tex(256, 256, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) { g.strokeStyle = `rgba(120,100,70,${rr(.02, .07)})`; g.lineWidth = rr(.3, 1.2); g.beginPath(); const x = rr(0, w), y = rr(0, h), a = rr(0, 6.3), l = rr(3, 18); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); } }, [40, 40]);
  mat('terrain', {vertexColors: true, roughness: .92, metalness: 0, map: paper, flatShading: false});
  // seigaiha wave pattern for the water
  const wave = tex(128, 64, (g, w, h) => { g.fillStyle = '#7FA9C4'; g.fillRect(0, 0, w, h); g.lineWidth = 1.6;
    for (let row = -2; row < 7; row++) for (let col = -1; col < 4; col++) { const cx = col * 64 + (row % 2 ? 32 : 0), cy = row * 16 + 32;
      g.fillStyle = '#7FA9C4'; g.beginPath(); g.arc(cx, cy, 32, Math.PI, 0); g.fill();
      for (let k = 4; k >= 1; k--) { g.strokeStyle = `rgba(255,255,255,${.18 + k * .04})`; g.beginPath(); g.arc(cx, cy, 32 * k / 4 - 1, Math.PI, 0); g.stroke(); } } }, [60, 50]);
  mat('water', {map: wave, color: '#ffffff', transparent: true, opacity: .7, roughness: .2, metalness: .1, depthWrite: false});
  M.water.userData.o0 = .7;
  mat('waterSide', {color: '#6B9CBB', transparent: true, opacity: .5, roughness: .3, depthWrite: false}); M.waterSide.userData.o0 = .5;
  mat('seabed', {color: '#5E7C8E', roughness: .95});
  const strata = tex(64, 512, (g, w, h) => { const cols = ['#A68F73', '#B9A386', '#8F7A62', '#C7B293', '#9C8467', '#B09A7C'];
    let y = 0; let i = 0; while (y < h) { const t = rr(14, 46); g.fillStyle = cols[i++ % cols.length]; g.fillRect(0, y, w, t); y += t; }
    for (let k = 0; k < 400; k++) { g.fillStyle = `rgba(60,40,20,${rr(.05, .18)})`; g.fillRect(rr(0, w), rr(0, h), rr(1, 3), rr(1, 2)); } }, [6, 7]);
  for (const k in PLATES) { mat('plateCap_' + k, {color: PLATES[k].col, roughness: .9}); mat('plateSide_' + k, {color: PLATES[k].col, map: strata, roughness: .95}); }
  mat('magma', {color: '#E2552B', emissive: '#E2552B', emissiveIntensity: 1.2, roughness: .5});
  mat('arrow', {color: '#B23F0E', roughness: .5});
  mat('fujiRock', {vertexColors: true, roughness: .85, map: paper, emissive: '#ffffff', emissiveIntensity: .1});
  mat('cloud', {color: '#FFFFFF', roughness: 1, transparent: true, opacity: .85, depthWrite: true}); M.cloud.userData.o0 = .85;
  const win = tex(64, 256, (g, w, h) => { g.fillStyle = '#8796A3'; g.fillRect(0, 0, w, h);
    for (let y = 4; y < h; y += 9) for (let x = 3; x < w; x += 8) { g.fillStyle = rnd() < .25 ? '#F3D98B' : (rnd() < .5 ? '#C9D6DF' : '#A9BAC6'); g.fillRect(x, y, 5, 6); } }, [1, 1]);
  const win2 = tex(64, 256, (g, w, h) => { g.fillStyle = '#E9E5DC'; g.fillRect(0, 0, w, h);
    for (let y = 5; y < h; y += 10) { g.fillStyle = '#7F8C96'; g.fillRect(2, y, w - 4, 4); } }, [1, 1]);
  mat('glassTower', {map: win, roughness: .25, metalness: .35});
  mat('concrete', {map: win2, roughness: .7});
  mat('cityBase', {color: '#D8D2C6', roughness: .9});
  mat('skytree', {color: '#E9EEF2', roughness: .35, metalness: .45});
  mat('skytreeDeck', {color: '#BFCAD3', roughness: .2, metalness: .6});
  mat('rail', {color: '#9AA0A6', roughness: .4, metalness: .7});
  mat('viaduct', {color: '#D9D4CB', roughness: .85});
  const trainT = tex(512, 64, (g, w, h) => { g.fillStyle = '#F7F7F4'; g.fillRect(0, 0, w, h); g.fillStyle = '#1D4F9C'; g.fillRect(0, 40, w, 8); g.fillRect(0, 51, w, 3);
    g.fillStyle = '#2B3440'; for (let x = 10; x < w - 10; x += 22) g.fillRect(x, 20, 14, 10); }, null);
  mat('train', {map: trainT, roughness: .3, metalness: .1});
  mat('trainNose', {color: '#F7F7F4', roughness: .25});
  mat('trainGlass', {color: '#1F2833', roughness: .1, metalness: .5});
  mat('trainStripe', {color: '#1D4F9C', roughness: .4});
  mat('shu', {color: '#D2381E', roughness: .55});
  mat('kuro', {color: '#24211F', roughness: .6});
  mat('wood', {color: '#5B3A28', roughness: .8});
  mat('plaster', {color: '#F1ECE2', roughness: .9});
  mat('tile', {color: '#3E4650', roughness: .55, metalness: .2});
  mat('gold', {color: '#C9A341', roughness: .3, metalness: .9});
  mat('stone', {color: '#A8A39A', roughness: .95});
  mat('gravel', {color: '#D6CBB8', roughness: 1});
  mat('bark', {color: '#4A3428', roughness: .9});
  mat('blossom', {color: '#F2B6C6', roughness: .8});
  mat('blossom2', {color: '#E99AB0', roughness: .8});
  mat('paddy', {color: '#9DC6C7', roughness: .15, metalness: .2});
  mat('dike', {color: '#B49B78', roughness: .95});
  mat('rice', {color: '#7DAA45', roughness: .8});
  mat('thatch', {color: '#8C7350', roughness: 1});
  mat('petal', {color: '#F6C3D0', roughness: .7, side: THREE.DoubleSide});
  mat('islet', {color: '#8FA872', roughness: .9, map: paper});

  // ---------- LAND: terrain ----------
  const land = new THREE.Group(); land.name = 'landRoot'; root.add(land);
  const W = EXT.x1 - EXT.x0, D = EXT.z1 - EXT.z0, NX = 290, NZ = 244;
  const tg = new THREE.PlaneGeometry(W, D, NX, NZ); tg.rotateX(-Math.PI / 2);
  const pos = tg.attributes.position, col = new Float32Array(pos.count * 3), c = new THREE.Color();
  const C_ = s => new THREE.Color(s);
  const pal = {deep: C_('#4E6B7E'), shal: C_('#7895A2'), sand: C_('#E6D9BC'), low: C_('#A9BC80'), mid: C_('#7E9A5F'), hi: C_('#5D7A4E'), rock: C_('#958A78'), snow: C_('#F3F1EA')};
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i), h = height(x, z); pos.setY(i, h);
    if (h < 0) c.copy(pal.deep).lerp(pal.shal, sstep(-.03, -.004, h));
    else if (h < .0036) c.copy(pal.sand);
    else if (h < .012) c.copy(pal.low).lerp(pal.mid, sstep(.004, .012, h));
    else if (h < .025) c.copy(pal.mid).lerp(pal.hi, sstep(.012, .025, h));
    else if (h < .038) c.copy(pal.hi).lerp(pal.rock, sstep(.025, .038, h));
    else c.copy(pal.rock).lerp(pal.snow, sstep(.038, .045, h));
    if (h > 0) { const layer = Math.floor(h / TERR); c.offsetHSL(0, 0, (layer % 2 ? .025 : -.01)); }
    col.set([c.r, c.g, c.b], i * 3);
  }
  tg.setAttribute('color', new THREE.BufferAttribute(col, 3)); tg.computeVertexNormals();
  const terrain = mesh('land_terrain', tg, M.terrain, land); terrain.castShadow = false;
  // seabed skirt walls
  const YB = -.036;
  const skirtGeo = [];
  const edge = (ax, az, bx, bz, n) => { const v = [], idx = [];
    for (let i = 0; i <= n; i++) { const x = ax + (bx - ax) * i / n, z = az + (bz - az) * i / n, h = height(x, z); v.push(x, h, z, x, YB, z); }
    for (let i = 0; i < n; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; };
  skirtGeo.push(edge(EXT.x0, EXT.z1, EXT.x1, EXT.z1, 120), edge(EXT.x1, EXT.z1, EXT.x1, EXT.z0, 100), edge(EXT.x1, EXT.z0, EXT.x0, EXT.z0, 120), edge(EXT.x0, EXT.z0, EXT.x0, EXT.z1, 100));
  const sk = mesh('land_skirt', mergeGeometries(skirtGeo), M.seabed, land); sk.material.side = THREE.DoubleSide;
  // water top + sides
  const wt = new THREE.PlaneGeometry(W, D, 1, 1); wt.rotateX(-Math.PI / 2);
  const water = mesh('land_water', wt, M.water, land, [0, .0012, 0]); water.castShadow = false; water.userData.flow = true; water.renderOrder = 2;
  const ws = [];
  for (const [w, px, pz, ry] of [[W, 0, EXT.z1, 0], [W, 0, EXT.z0, Math.PI], [D, EXT.x1, 0, Math.PI / 2], [D, EXT.x0, 0, -Math.PI / 2]]) {
    const g = new THREE.PlaneGeometry(w, -YB + .0012); g.rotateY(ry); g.translate(px, (YB + .0012) / 2, pz); ws.push(g); }
  const wsm = mesh('land_waterside', mergeGeometries(ws), M.waterSide, land); wsm.castShadow = false; wsm.renderOrder = 2;
  // islets: thousands of small islands (merged)
  const isl = []; let tries = 0;
  while (isl.length < 320 && tries++ < 40000) {
    const x = rr(EXT.x0 + .03, EXT.x1 - .03), z = rr(EXT.z0 + .03, EXT.z1 - .03), sd = sdCoast(x, z);
    if (sd > -.004 || sd < (rnd() < .2 ? -.16 : -.05)) continue;
    const r = rr(.002, .0075), g = new THREE.ConeGeometry(r, rr(.003, .009), 7, 2); g.translate(0, rr(.001, .004), 0);
    const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) * rr(.7, 1.3));
    g.rotateY(rr(0, 6)); g.translate(x, -.002, z); isl.push(g);
  }
  mesh('land_islets', mergeGeometries(isl), M.islet, land);

  // ---------- PLATES (plinth) ----------
  const plates = new THREE.Group(); plates.name = 'plateRoot'; root.add(plates);
  for (const k in PLATES) {
    const pl = PLATES[k], sh = new THREE.Shape(pl.pts.map(([lo, la]) => { const [x, z] = P(lo, la); return new THREE.Vector2(x, -z); }));
    const g = new THREE.ExtrudeGeometry(sh, {depth: .11, bevelEnabled: true, bevelThickness: .004, bevelSize: .004, bevelSegments: 3, curveSegments: 4});
    g.rotateX(-Math.PI / 2); g.translate(0, YB - .115, 0);
    const m = mesh('plate_' + k, g, [M['plateCap_' + k], M['plateSide_' + k]], plates); m.userData.dir = pl.dir;
    const [cx, cz] = P(...pl.pts.reduce((a, p) => [a[0] + p[0] / pl.pts.length, a[1] + p[1] / pl.pts.length], [0, 0])); m.userData.label = [cx, YB, cz];
  }
  // magma seams between plates
  for (const [i, s] of SEAMS.entries()) {
    const curve = new THREE.CatmullRomCurve3(s.map(([lo, la]) => { const [x, z] = P(lo, la); return new THREE.Vector3(x, YB - .002, z); }));
    mesh('plate_seam' + i, new THREE.TubeGeometry(curve, 120, .0045, 8), M.magma, plates).userData.nobox = true;
  }
  // arrows: plate motion
  const arrow = (from, ang) => { const g = new THREE.Group(); g.name = 'arr';
    mesh('plate_arrowshaft', new THREE.CylinderGeometry(.008, .008, .12, 16), M.arrow, g, [0, 0, 0], [0, 0, Math.PI / 2]);
    mesh('plate_arrowhead', new THREE.ConeGeometry(.024, .05, 24), M.arrow, g, [-.085, 0, 0], [0, 0, Math.PI / 2]);
    const [x, z] = P(...from); g.position.set(x, YB + .02, z); g.rotation.y = ang; plates.add(g); };
  arrow([144.6, 36.5], .25); arrow([137.5, 31.6], -1.1);

  // ---------- FUJI ----------
  const fuji = new THREE.Group(); fuji.name = 'fujiRoot'; root.add(fuji);
  { const [fx, fz] = FUJI, R0 = .088, HH = .074, NR = 70, NA = 200, v = [], cl = [], idx = [];
    const base = height(fx, fz) - .002;
    for (let i = 0; i <= NR; i++) { const r = R0 * i / NR;
      for (let j = 0; j <= NA; j++) { const a = j / NA * Math.PI * 2, t = r / R0;
        let y = HH * Math.pow(1 - t, 1.7);
        if (t < .1) y = HH * Math.pow(.9, 1.7) - .006 * (1 - t / .1) ** 2; // crater
        const gully = (Math.abs(Math.sin(a * 23 + Math.sin(a * 5) * 2)) ** 6) * .003 * sstep(.1, .5, t) * (1 - t);
        y -= gully + .0015 * fbm(Math.cos(a) * 6 * t + 9, Math.sin(a) * 6 * t, 3) * t;
        if (t > .9) y -= .008 * sstep(.9, 1, t);
        const rx = r * (1 + .05 * Math.sin(a * 3) * t);
        v.push(fx + Math.cos(a) * rx, base + y, fz + Math.sin(a) * rx);
        const snowLine = .5 + .12 * Math.sin(a * 9 + 1) * Math.sin(a * 4) + .08 * fbm(a * 3, 1, 3);
        const s = 1 - sstep(snowLine - .03, snowLine + .02, t) + gully * 200 * (t < snowLine + .1 ? .0 : 0);
        const cc = new THREE.Color('#8A7D86').lerp(new THREE.Color('#7E9A5F'), sstep(.62, .95, t)).lerp(new THREE.Color('#F7F6F2'), Math.min(1, s));
        if (gully > .0012 && s > .5) cc.lerp(new THREE.Color('#B9B6C4'), .3);
        cl.push(cc.r, cc.g, cc.b);
      } }
    for (let i = 0; i < NR; i++) for (let j = 0; j < NA; j++) { const a = i * (NA + 1) + j, b = a + NA + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3));
    const uvs = []; for (let i = 0; i < v.length; i += 3) uvs.push(v[i] * 30, v[i + 2] * 30);
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    g.setIndex(idx); g.computeVertexNormals();
    mesh('fuji_mountain', g, M.fujiRock, fuji);
    // clouds ring
    const cloud = new THREE.Group(); cloud.name = 'fuji_clouds'; fuji.add(cloud); cloud.position.set(fx, base + .036, fz);
    for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2 + rr(-.15, .15), r = rr(.06, .08);
      if (i % 4 === 3) continue;
      const p = new THREE.Group(); p.position.set(Math.cos(a) * r, rr(-.003, .004), Math.sin(a) * r); cloud.add(p);
      for (let k = 0; k < 3; k++) mesh('fuji_cloud', new THREE.IcosahedronGeometry(rr(.0035, .006), 2), M.cloud, p, [rr(-.006, .006), rr(0, .002), rr(-.004, .004)], null, [1.3, .55, 1]).castShadow = false; }
    cloud.userData.spinY = .05;
    // small shrine torii at the foot
  }

  // ---------- TOKYO ----------
  const tokyo = new THREE.Group(); tokyo.name = 'tokyoRoot'; root.add(tokyo);
  { const [tx, tz] = P(...PLACES.tokyo), towers = {glassTower: [], concrete: []}, pads = [];
    for (let i = 0; i < 900 && (towers.glassTower.length + towers.concrete.length) < 210; i++) {
      const a = rr(0, 6.28), r = Math.pow(rnd(), .7) * .068, x = tx + Math.cos(a) * r * 1.25, z = tz + Math.sin(a) * r * .8;
      if (sdCoast(x, z) < .003) continue;
      const w = rr(.003, .0065), d = rr(.003, .0065), hgt = (.006 + .042 * Math.pow(1 - r / .068, 2.2) * rnd()) + .004, base = height(x, z);
      const g = new THREE.BoxGeometry(w, hgt, d); g.translate(x, base + hgt / 2, z);
      const uv = g.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setY(k, uv.getY(k) * hgt * 22);
      (rnd() < .55 ? towers.glassTower : towers.concrete).push(g);
      if (rnd() < .4) { const p = new THREE.BoxGeometry(w * 1.5, .0012, d * 1.5); p.translate(x, base + .0006, z); pads.push(p); }
    }
    mesh('tokyo_towers', mergeGeometries(towers.glassTower), M.glassTower, tokyo);
    mesh('tokyo_blocks', mergeGeometries(towers.concrete), M.concrete, tokyo);
    mesh('tokyo_pads', mergeGeometries(pads), M.cityBase, tokyo);
    // Skytree
    const [sx, sz] = P(...PLACES.skytree), sb = height(sx, sz), SH = .12, parts = [], deckG = [];
    const legR = y => .0085 * (1 - y / SH) ** 1.4 + .0018;
    for (let k = 0; k < 3; k++) { const pts = []; for (let i = 0; i <= 30; i++) { const y = SH * .62 * i / 30, a = k / 3 * Math.PI * 2 + y * 8; pts.push(new THREE.Vector3(sx + Math.cos(a) * legR(y), sb + y, sz + Math.sin(a) * legR(y))); }
      parts.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, .00055, 6)); }
    for (let i = 0; i < 40; i++) { const y = SH * .62 * i / 40, r = legR(y); const g = new THREE.TorusGeometry(r, .00018, 4, 24); g.rotateX(Math.PI / 2); g.translate(sx, sb + y, sz); parts.push(g);
      for (let k = 0; k < 6; k++) { const a0 = k / 6 * Math.PI * 2, a1 = a0 + Math.PI / 3, y1 = y + SH * .62 / 40, r1 = legR(y1);
        const p0 = new THREE.Vector3(sx + Math.cos(a0) * r, sb + y, sz + Math.sin(a0) * r), p1 = new THREE.Vector3(sx + Math.cos(a1) * r1, sb + y1, sz + Math.sin(a1) * r1);
        const len = p0.distanceTo(p1), c2 = new THREE.CylinderGeometry(.00025, .00025, len, 3); c2.translate(0, len / 2, 0);
        c2.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), p1.clone().sub(p0).normalize())); c2.translate(p0.x, p0.y, p0.z); parts.push(c2); } }
    const core = new THREE.CylinderGeometry(.0016, .0024, SH * .9, 16); core.translate(sx, sb + SH * .45, sz); parts.push(core);
    const ant = new THREE.CylinderGeometry(.0004, .0011, SH * .18, 8); ant.translate(sx, sb + SH * .91, sz); parts.push(ant);
    mesh('tokyo_skytree', mergeGeometries(parts.map(g => g.index ? g.toNonIndexed() : g)), M.skytree, tokyo);
    for (const [y, r, h] of [[.58, .0042, .004], [.73, .0031, .0025]]) { const g = new THREE.CylinderGeometry(r, r * .9, h, 32); g.translate(sx, sb + SH * y, sz); deckG.push(g);
      const rim = new THREE.TorusGeometry(r * 1.02, .0005, 6, 40); rim.rotateX(Math.PI / 2); rim.translate(sx, sb + SH * y + h / 2, sz); deckG.push(rim.toNonIndexed()); }
    mesh('tokyo_decks', mergeGeometries(deckG.map(g => g.index ? g.toNonIndexed() : g)), M.skytreeDeck, tokyo);
    tokyo.userData.sky = [sx, sb + SH, sz];
  }

  // ---------- SHINKANSEN ----------
  const train = new THREE.Group(); train.name = 'trainRoot'; root.add(train);
  const routePts = ROUTE.map(([lo, la]) => { const [x, z] = P(lo, la); return new THREE.Vector3(x, Math.max(height(x, z), 0) + .008, z); });
  const curve = new THREE.CatmullRomCurve3(routePts, false, 'centripetal');
  { const deckShape = new THREE.Shape([new THREE.Vector2(-.0012, -.0045), new THREE.Vector2(.0012, -.0045), new THREE.Vector2(.0012, .0045), new THREE.Vector2(-.0012, .0045)]);
    mesh('train_viaduct', new THREE.ExtrudeGeometry(deckShape, {steps: 600, bevelEnabled: false, extrudePath: curve}), M.viaduct, train);
    for (const off of [-.0018, .0018]) { const pts = curve.getSpacedPoints(400).map((p, i, a) => { const t = curve.getTangentAt(i / (a.length - 1)), n = new THREE.Vector3(-t.z, 0, t.x).normalize(); return p.clone().addScaledVector(n, off).add(new THREE.Vector3(0, .0014, 0)); });
      mesh('train_rail', new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 600, .00028, 4), M.rail, train); }
    const pil = [], L = curve.getLength(), n = Math.floor(L / .011);
    for (let i = 0; i <= n; i++) { const p = curve.getPointAt(i / n), gh = height(p.x, p.z), hh = p.y - Math.max(gh, -.03) - .0012; if (hh <= .001) continue;
      const g = new THREE.CylinderGeometry(.0012, .0016, hh, 8); g.translate(p.x, p.y - .0012 - hh / 2, p.z); pil.push(g); }
    mesh('train_pillars', mergeGeometries(pil), M.viaduct, train);
  }
  // train cars: head, 3 middle, tail
  const cars = []; const CL = .019, CW = .0042, CH = .0045;
  for (let k = 0; k < 6; k++) {
    const car = new THREE.Group(); car.name = 'car'; train.add(car); cars.push(car);
    const head = k === 0 || k === 5;
    const bodyL = head ? CL * .6 : CL;
    const body = new RoundedBoxGeometry(bodyL, CH, CW, 3, .0013); const uv = body.attributes.uv;
    mesh('train_car', body, M.train, car, [head ? (k === 0 ? -CL * .2 : CL * .2) : 0, CH / 2 + .0014, 0]);
    if (head) { const ng = new THREE.SphereGeometry(1, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2); ng.rotateZ(k === 0 ? Math.PI / 2 : -Math.PI / 2);
      const s = k === 0 ? 1 : -1; const nose = mesh('train_nose', ng, M.trainNose, car, [s * (CL * .1), CH * .42 + .0014, 0], null, [CL * .4, CH * .62, CW * .5]);
      const wg = new THREE.SphereGeometry(1, 24, 10, 0, Math.PI * 2, 0, Math.PI / 3.2); wg.rotateZ(k === 0 ? Math.PI / 2.6 : -Math.PI / 2.6);
      mesh('train_window', wg, M.trainGlass, car, [s * (CL * .06), CH * .62 + .0014, 0], null, [CL * .2, CH * .32, CW * .4]);
      const st = new THREE.BoxGeometry(CL * .5, CH * .12, CW * 1.01); mesh('train_stripe', st, M.trainStripe, car, [s * CL * .15, CH * .3 + .0014, 0]); }
  }
  train.userData = {curve, cars, CL};

  // ---------- TEMPLE (Kyoto) ----------
  const temple = new THREE.Group(); temple.name = 'templeRoot'; root.add(temple);
  { const [kx0, kz0] = P(...PLACES.kyoto), kx = kx0 - .006, kz = kz0 - .04, kb = Math.max(height(kx, kz), .004), T = new THREE.Group(); T.position.set(kx, kb, kz); temple.add(T);
    mesh('temple_ground', new THREE.CylinderGeometry(.05, .053, .0025, 64), M.gravel, T, [0, .0008, 0]);
    // pagoda (5 storeys)
    const pg = new THREE.Group(); pg.position.set(.016, .002, -.012); T.add(pg);
    const roofGeo = (r) => { const pts = [new THREE.Vector2(r * 1.02, -.0006), new THREE.Vector2(r, 0), new THREE.Vector2(r * .82, .0011), new THREE.Vector2(r * .55, .0022), new THREE.Vector2(r * .3, .003), new THREE.Vector2(.0001, .0034)];
      const g = new THREE.LatheGeometry(pts, 4); g.rotateY(Math.PI / 4); return g; };
    mesh('temple_base', new THREE.BoxGeometry(.016, .003, .016), M.stone, pg, [0, .0015, 0]);
    let y = .003;
    for (let i = 0; i < 5; i++) { const s = 1 - i * .085, w = .0095 * s, h = .0058;
      mesh('temple_storey', new THREE.BoxGeometry(w, h, w), M.plaster, pg, [0, y + h / 2, 0]);
      for (const [px, pz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) mesh('temple_post', new THREE.BoxGeometry(.0008, h, .0008), M.shu, pg, [px * w / 2, y + h / 2, pz * w / 2]);
      mesh('temple_beam', new THREE.BoxGeometry(w * 1.12, .0009, w * 1.12), M.wood, pg, [0, y + h - .0004, 0]);
      const bk = new THREE.Group(); pg.add(bk);
      for (let b = 0; b < 12; b++) { const t = (b + .5) / 12 - .5; for (const [rx, rz, ry] of [[t, .5, 0], [t, -.5, 0], [.5, t, 1], [-.5, t, 1]]) mesh('temple_bracket', new THREE.BoxGeometry(.0007, .0006, .0012), M.wood, bk, [rx * w * 1.15, y + h + .0001, rz * w * 1.15], [0, ry * Math.PI / 2, 0]); }
      mergeGroup(bk, 'temple_brackets' + i);
      mesh('temple_roof', roofGeo(w * 1.25 / Math.SQRT2 * 1.4), M.tile, pg, [0, y + h + .0008, 0]);
      y += h + .0028; }
    for (let i = 0; i < 9; i++) mesh('temple_sorin', new THREE.TorusGeometry(.0011 - i * .00005, .00025, 6, 20), M.gold, pg, [0, y + .001 + i * .0011, 0], [Math.PI / 2, 0, 0]);
    mesh('temple_spire', new THREE.CylinderGeometry(.0002, .0004, .014, 8), M.gold, pg, [0, y + .006, 0]);
    // main hall
    const hall = new THREE.Group(); hall.position.set(-.018, .002, -.018); T.add(hall);
    mesh('temple_hallbase', new THREE.BoxGeometry(.024, .0025, .016), M.stone, hall, [0, .00125, 0]);
    mesh('temple_hall', new THREE.BoxGeometry(.02, .007, .012), M.plaster, hall, [0, .006, 0]);
    for (let i = 0; i < 7; i++) for (const s of [-1, 1]) mesh('temple_col', new THREE.CylinderGeometry(.0005, .0005, .007, 8), M.shu, hall, [-.009 + i * .003, .006, s * .0062]);
    const hr = new THREE.Shape([new THREE.Vector2(-.0095, 0), new THREE.Vector2(.0095, 0), new THREE.Vector2(.0055, .0065), new THREE.Vector2(-.0055, .0065)]);
    const hg = new THREE.ExtrudeGeometry(hr, {depth: .025, bevelEnabled: true, bevelSize: .0006, bevelThickness: .0006, bevelSegments: 2}); hg.translate(0, 0, -.0125); hg.rotateY(Math.PI / 2);
    mesh('temple_hallroof', hg, M.tile, hall, [0, .0095, 0]);
    // great torii
    const torii = (grp, s, pos, ry) => { const g = new THREE.Group(); g.position.set(...pos); g.rotation.y = ry; g.scale.setScalar(s); grp.add(g);
      for (const x of [-.0062, .0062]) { mesh('temple_toriipillar', new THREE.CylinderGeometry(.00075, .0009, .016, 16), M.shu, g, [x, .008, 0], [0, 0, x > 0 ? .04 : -.04]);
        mesh('temple_toriifoot', new THREE.CylinderGeometry(.0011, .0011, .0012, 16), M.kuro, g, [x, .0006, 0]); }
      mesh('temple_nuki', new THREE.BoxGeometry(.0165, .0009, .0007), M.shu, g, [0, .0122, 0]);
      const kas = new THREE.Shape(); kas.moveTo(-.0115, .0011); kas.quadraticCurveTo(0, -.0006, .0115, .0011); kas.lineTo(.0112, .0019); kas.quadraticCurveTo(0, .0003, -.0112, .0019); kas.closePath();
      const kg = new THREE.ExtrudeGeometry(kas, {depth: .0012, bevelEnabled: false}); kg.translate(0, 0, -.0006);
      mesh('temple_kasagi', kg, M.kuro, g, [0, .0155, 0]);
      mesh('temple_shimaki', new THREE.BoxGeometry(.0185, .0011, .001), M.shu, g, [0, .0158, 0]);
      mesh('temple_gakuzuka', new THREE.BoxGeometry(.0008, .0028, .0008), M.shu, g, [0, .014, 0]); return g; };
    torii(T, 1.25, [-.004, .002, .026], .15);
    // senbon torii path (Fushimi Inari)
    const SB = new THREE.Group(); T.add(SB);
    for (let i = 0; i < 18; i++) { const t = i / 17; torii(SB, .42, [.026 + t * .014 + .004 * Math.sin(t * 5), .002, .036 - t * .05], Math.atan2(.014, -.05)); }
    mergeGroup(SB, 'temple_senbon');
    // stone lanterns
    const LN = new THREE.Group(); T.add(LN);
    for (const [x, z] of [[-.012, .03], [.004, .032], [-.02, .008], [-.008, .008]]) { const l = new THREE.Group(); l.position.set(x, .002, z); LN.add(l);
      mesh('temple_lantern', new THREE.CylinderGeometry(.0006, .0009, .003, 8), M.stone, l, [0, .0015, 0]);
      mesh('temple_lantern', new THREE.BoxGeometry(.0018, .0015, .0018), M.stone, l, [0, .0037, 0]);
      mesh('temple_lantern', new THREE.ConeGeometry(.0018, .0012, 4), M.stone, l, [0, .0051, 0], [0, Math.PI / 4, 0]); }
    mergeGroup(LN, 'temple_lanterns');
    // sakura trees
    const blos = [[], []], trunks = [];
    for (let i = 0; i < 34; i++) { const a = rr(0, 6.28), r = rr(.026, .05), x = Math.cos(a) * r, z = Math.sin(a) * r; if (x > .015 && z > -.01) continue; if (Math.hypot(x + .031, z - .021) < .017) continue;
      const th = rr(.004, .007), tg2 = new THREE.CylinderGeometry(.0004, .0007, th, 6); tg2.translate(x, .002 + th / 2, z); trunks.push(tg2);
      for (let k = 0; k < 6; k++) { const g = new THREE.IcosahedronGeometry(rr(.0022, .0036), 1); g.translate(x + rr(-.003, .003), .002 + th + rr(-.0005, .0025), z + rr(-.003, .003)); blos[k % 2].push(g); } }
    mesh('temple_trunks', mergeGeometries(trunks), M.bark, T); mesh('temple_blossom', mergeGeometries(blos[0]), M.blossom, T); mesh('temple_blossom2', mergeGeometries(blos[1]), M.blossom2, T);
    temple.userData.anchor = {torii: [kx - .004, kb + .02, kz + .026], pagoda: [kx + .016, kb + .045, kz - .012]};
  }

  // ---------- RICE (Niigata) ----------
  const rice = new THREE.Group(); rice.name = 'riceRoot'; root.add(rice);
  { const [nx, nz] = P(...PLACES.niigata), nb = Math.max(height(nx, nz), .004), R = new THREE.Group(); R.position.set(nx, nb, nz); rice.add(R);
    const paddies = [], dikes = [], plants = [];
    for (let i = -3; i <= 3; i++) for (let j = -2; j <= 2; j++) { const step = (j + 2) * .0012, x = i * .0105, z = j * .0105;
      const p = new THREE.BoxGeometry(.0095, .0008, .0095); p.translate(x, step + .0004, z); paddies.push(p);
      for (const [dx, dz, w, d] of [[0, .0051, .0105, .0009], [.0051, 0, .0009, .0105]]) { const dk = new THREE.BoxGeometry(w, .0018, d); dk.translate(x + dx, step + .0009, z + dz); dikes.push(dk); }
      for (let a = 0; a < 5; a++) for (let b = 0; b < 5; b++) { if ((i + j + 7) % 3 === 0) continue; const g = new THREE.ConeGeometry(.00045, .0026, 4); g.translate(x - .0036 + a * .0018, step + .0021, z - .0036 + b * .0018); plants.push(g); } }
    const base = new THREE.BoxGeometry(.078, .003, .058); base.translate(0, -.0012, 0); dikes.push(base);
    mesh('rice_paddies', mergeGeometries(paddies), M.paddy, R); mesh('rice_dikes', mergeGeometries(dikes), M.dike, R); mesh('rice_plants', mergeGeometries(plants), M.rice, R);
    // farmhouse with steep thatched roof (gassho style)
    const fh = new THREE.Group(); fh.position.set(.047, .0, -.012); R.add(fh);
    mesh('rice_house', new THREE.BoxGeometry(.012, .004, .008), M.wood, fh, [0, .002, 0]);
    const rs = new THREE.Shape([new THREE.Vector2(-.0058, 0), new THREE.Vector2(.0058, 0), new THREE.Vector2(0, .011)]);
    const rg = new THREE.ExtrudeGeometry(rs, {depth: .014, bevelEnabled: true, bevelSize: .0005, bevelThickness: .0005, bevelSegments: 2}); rg.translate(0, 0, -.007); rg.rotateY(Math.PI / 2);
    mesh('rice_roof', rg, M.thatch, fh, [0, .004, 0]);
    rice.userData.anchor = [nx, nb + .01, nz];
  }

  // ---------- PETALS (sakura wind) ----------
  const pg2 = new THREE.ShapeGeometry((() => { const s = new THREE.Shape(); s.moveTo(0, 0); s.bezierCurveTo(.0012, .0006, .0014, .0018, .0006, .0024); s.lineTo(0, .002); s.lineTo(-.0006, .0024); s.bezierCurveTo(-.0014, .0018, -.0012, .0006, 0, 0); return s; })(), 4); const petals = new THREE.InstancedMesh(pg2, M.petal, 520); petals.name = 'fx_petals';
  petals.castShadow = false; const pd = [];
  for (let i = 0; i < 520; i++) pd.push({x: rr(-1, 1), y: rr(.02, .32), z: rr(-.8, .8), s: rr(.6, 1.4), r: rr(0, 6), v: rr(.6, 1.4)});
  petals.userData.pd = pd; root.add(petals);

  const tick = buildDetail(root, {land, fuji, tokyo, train, temple, rice});
  root.userData = {train, curve, petals, water, cloud: fuji.getObjectByName('fuji_clouds'), terrain, tick};
  return root;
}
export {M, mat, tex, mesh, mergeGroup, rr, rnd, fbm, sstep, sdCoast};
