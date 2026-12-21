// Detail layer v2: forests, towns, rivers, lakes, ships, turbines, richer landmarks
import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {M, mat, tex, mesh, mergeGroup, rr, rnd, fbm, sstep, sdCoast, height, LAKES, sdPoly} from './model.js';
import {P, EXT, PLACES, COAST} from './geo.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const ni = g => (g.index ? g.toNonIndexed() : g);
const clean = g => { g = ni(g); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k); if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); return g; };
const merge = gs => mergeGeometries(gs.map(clean));
// sweep a closed 2D profile [[lateral, up], ...] along a curve with a level frame (no Frenet twist)
function sweep(curve, prof, steps) { const v = [], ring = [];
  for (let i = 0; i <= steps; i++) { const u = i / steps, p = curve.getPointAt(u), t = curve.getTangentAt(u), nr = new THREE.Vector3(-t.z, 0, t.x).normalize();
    ring.push(prof.map(([a, b]) => new THREE.Vector3(p.x + nr.x * a, p.y + b, p.z + nr.z * a))); }
  for (let i = 0; i < steps; i++) for (let k = 0; k < prof.length; k++) { const k2 = (k + 1) % prof.length, A = ring[i][k], B = ring[i][k2], C = ring[i + 1][k], D = ring[i + 1][k2];
    v.push(A.x, A.y, A.z, C.x, C.y, C.z, B.x, B.y, B.z, B.x, B.y, B.z, C.x, C.y, C.z, D.x, D.y, D.z); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); return g; }
const rect = (a0, a1, b0, b1) => [[a0, b0], [a1, b0], [a1, b1], [a0, b1]];
const dist = (x, z, [px, pz]) => Math.hypot(x - px, z - pz);

// instanced mesh from a list of {p, s, ry, c}
function inst(name, geo, m, list, parent) {
  if (!list.length) return null;
  const im = new THREE.InstancedMesh(geo, m, list.length); im.name = name; im.castShadow = true; im.receiveShadow = true;
  const o = new THREE.Object3D(), col = new THREE.Color();
  list.forEach((q, i) => { o.position.set(...q.p); o.rotation.set(q.rx || 0, q.ry || 0, q.rz || 0); o.scale.set(...q.s); o.updateMatrix(); im.setMatrixAt(i, o.matrix);
    im.setColorAt(i, col.set(q.c || '#ffffff')); });
  im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
  im.computeBoundingSphere(); im.computeBoundingBox(); parent.add(im); return im;
}
// unit geometries -----------------------------------------------------------
function coniferGeo() { const a = new THREE.ConeGeometry(.5, .62, 7); a.translate(0, .45, 0); const b = new THREE.ConeGeometry(.36, .5, 7); b.translate(0, .76, 0);
  const t = new THREE.CylinderGeometry(.07, .09, .22, 5); t.translate(0, .11, 0); return merge([a, b, t]); }
function broadGeo() { const a = new THREE.IcosahedronGeometry(.46, 1); a.scale(1, .85, 1); a.translate(0, .58, 0); const b = new THREE.IcosahedronGeometry(.3, 0); b.translate(.22, .74, .1);
  const t = new THREE.CylinderGeometry(.06, .08, .3, 5); t.translate(0, .15, 0); return merge([a, b, t]); }
function prismRoof() { // gable roof, ridge along x, spans x ±.56, z ±.62, height 1
  const v = [-.56, 0, -.62, .56, 0, -.62, .56, 1, 0, -.56, 0, -.62, .56, 1, 0, -.56, 1, 0, // back slope
    -.56, 0, .62, -.56, 1, 0, .56, 1, 0, -.56, 0, .62, .56, 1, 0, .56, 0, .62, // front slope
    .56, 0, -.62, .56, 0, .62, .56, 1, 0, -.56, 0, .62, -.56, 0, -.62, -.56, 1, 0]; // gables
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); return clean(g); }
function boxU() { const g = new THREE.BoxGeometry(1, 1, 1); g.translate(0, .5, 0); return g; }
// curved east-asian roof: square (or rectangular) hip roof with up-swept corners
function curvedRoof(rx, rz, h, lift, n = 18) {
  const v = [], uv = [], idx = [];
  for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) {
    const u = i / n * 2 - 1, w = j / n * 2 - 1, m = Math.max(Math.abs(u), Math.abs(w));
    let y = h * Math.pow(1 - m, .62);
    y += lift * Math.pow(Math.abs(u), 6) * Math.pow(Math.abs(w), 6) * 1.0 + lift * .25 * Math.pow(m, 5);
    v.push(u * rx, y, w * rz); uv.push(i / n, j / n);
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const a = i * (n + 1) + j, b = a + n + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}
// lofted bullet-train car body. nose = true -> streamlined head towards +x
export function carGeo(L, W, H, nose) {
  const NS = nose ? 64 : 18, NA = 32, v = [], uv = [], idx = [], n = 3.4;
  const prof = s => { // returns [bot, top, halfW]
    if (!nose) { const e = Math.max(0, (Math.abs(s) - L * .47) / (L * .03)); return [0, H * (1 - .12 * e * e), W / 2 * (1 - .1 * e * e)]; }
    const s0 = -L * .02, t = Math.min(1, Math.max(0, (s - s0) / (L / 2 - s0)));
    let top = H * (1 - .8 * Math.pow(t, 1.45)), bot = H * (.04 + .16 * Math.pow(t, 2.6)), w = W / 2 * (1 - .5 * Math.pow(t, 2.4));
    if (t > .93) { const k = Math.sqrt(Math.max(0, 1 - ((t - .93) / .07) ** 2)); const c = (top + bot) / 2; top = c + (top - c) * k; bot = c - (c - bot) * k; w *= k; }
    if (s < -L * .47) { const e = (-s - L * .47) / (L * .03); top = H * (1 - .12 * e * e); w = W / 2 * (1 - .1 * e * e); }
    return [bot, top, w];
  };
  for (let i = 0; i <= NS; i++) {
    const q = i / NS, s = -L / 2 + L * (nose ? (q < .5 ? q : .5 + (1 - Math.pow(1 - (q - .5) * 2, 1.6)) * .5) : q);
    const [bot, top, w] = prof(s), cy = (top + bot) / 2, hh = (top - bot) / 2;
    for (let j = 0; j <= NA; j++) { const a = j / NA * Math.PI * 2, sa = Math.sin(a), ca = Math.cos(a);
      const y = cy + hh * Math.sign(sa) * Math.pow(Math.abs(sa), 2 / n), z = w * Math.sign(ca) * Math.pow(Math.abs(ca), 2 / n);
      v.push(s, y, z); uv.push((s + L / 2) / L, Math.min(1, Math.max(0, y / H))); }
  }
  for (let i = 0; i < NS; i++) for (let j = 0; j < NA; j++) { const a = i * (NA + 1) + j, b = a + NA + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  // end caps
  for (const [ring, flip] of [[0, 1], [NS, 0]]) { const c = v.length / 3; const [bot, top] = prof(ring ? L / 2 : -L / 2); v.push(ring ? L / 2 : -L / 2, (top + bot) / 2, 0); uv.push(ring ? 1 : 0, .5);
    for (let j = 0; j < NA; j++) { const a = ring * (NA + 1) + j; flip ? idx.push(c, a + 1, a) : idx.push(c, a, a + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}

const CITIES = [ // lon, lat, weight
  [141.35, 43.06, 2.2], [140.87, 38.27, 1.8], [136.9, 35.17, 2.6], [135.5, 34.69, 3], [135.19, 34.69, 1.6], [132.46, 34.39, 1.7], [130.4, 33.59, 2.2],
  [130.88, 33.88, 1.3], [139.64, 35.44, 2.2], [138.38, 34.97, 1], [137.73, 34.71, 1.1], [133.92, 34.66, 1.1], [132.77, 33.84, .9], [130.56, 31.6, 1],
  [130.71, 32.8, 1.1], [136.65, 36.56, 1], [140.73, 41.77, .8], [140.74, 40.82, .8], [141.15, 39.7, .8], [140.1, 39.72, .8], [133.53, 33.56, .8],
  [134.05, 34.34, .9], [129.87, 32.75, .8], [138.19, 36.65, .9], [139.88, 36.56, .8], [140.47, 37.75, .8], [131.6, 33.24, .8], [139.38, 35.33, .8]];
const RIVERS = [ // Shinano, Tone, Ishikari, Kiso, Kitakami, Mogami, Tenryu, Chikugo
  [[138.2, 36.1], [138.15, 36.45], [138.3, 36.75], [138.6, 37.1], [138.85, 37.45], [139.05, 37.93]],
  [[139.05, 36.85], [139.1, 36.4], [139.35, 36.2], [139.8, 36.0], [140.3, 35.85], [140.84, 35.74]],
  [[142.9, 43.7], [142.4, 43.75], [141.95, 43.45], [141.6, 43.2], [141.35, 43.22]],
  [[137.65, 35.95], [137.4, 35.7], [137.1, 35.45], [136.85, 35.25], [136.7, 35.05]],
  [[141.15, 40.05], [141.15, 39.6], [141.1, 39.1], [141.25, 38.7], [141.3, 38.43]],
  [[140.15, 37.85], [140.1, 38.25], [140.3, 38.55], [140.05, 38.8], [139.84, 38.93]],
  [[138.0, 35.85], [137.95, 35.5], [137.85, 35.1], [137.8, 34.68]],
  [[131.0, 33.25], [130.8, 33.35], [130.55, 33.25], [130.35, 33.15]]];

export function buildDetail(root, ctx) {
  const {land, fuji, tokyo, train, temple, rice} = ctx;
  // ---------- materials ----------
  mat('tree', {color: '#ffffff', roughness: .9, flatShading: true});
  mat('house', {color: '#ffffff', roughness: .85});
  mat('roofTile', {color: '#ffffff', roughness: .6, flatShading: true});
  const winT = tex(64, 128, (g, w, h) => { g.fillStyle = '#E6E2DA'; g.fillRect(0, 0, w, h); for (let y = 6; y < h; y += 12) for (let x = 4; x < w; x += 10) { g.fillStyle = rnd() < .2 ? '#E9CF86' : '#8C9AA6'; g.fillRect(x, y, 6, 7); } }, null);
  mat('midrise', {color: '#ffffff', map: winT, roughness: .7});
  mat('river', {color: '#8FB7CF', roughness: .15, metalness: .15});
  mat('lake', {color: '#8DB4CB', roughness: .12, metalness: .15});
  mat('hull', {color: '#ffffff', roughness: .5});
  mat('cont', {color: '#ffffff', roughness: .7});
  mat('white', {color: '#F5F4EF', roughness: .5});
  mat('redcap', {color: '#C8331F', roughness: .5});
  mat('cable', {color: '#7C848C', roughness: .5, metalness: .6});
  mat('bridgeDeck', {color: '#E3E0D8', roughness: .6});
  mat('bogie', {color: '#2E3238', roughness: .6, metalness: .4});
  mat('gangway', {color: '#8E949A', roughness: .8});
  mat('stationRoof', {color: '#C9CED3', roughness: .4, metalness: .5});
  mat('platform', {color: '#BDB6AA', roughness: .9});
  mat('pine', {color: '#2F5134', roughness: .9, flatShading: true});
  mat('moat', {color: '#7FA8BE', roughness: .15, metalness: .2});
  mat('park', {color: '#7E9F5C', roughness: .95});
  mat('yamanote', {color: '#6CB33F', roughness: .5});
  mat('asphalt', {color: '#8E9093', roughness: .9});
  mat('soil', {color: '#A88B66', roughness: 1});
  mat('straw', {color: '#C9A961', roughness: 1});
  const cityT = tex(512, 512, (g, w, h) => { g.fillStyle = '#CFC8BB'; g.fillRect(0, 0, w, h); g.strokeStyle = '#ECE8E0';
    for (let i = 0; i < w; i += 16) { g.lineWidth = i % 64 ? 2 : 5; g.beginPath(); g.moveTo(i, 0); g.lineTo(i, h); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(w, i); g.stroke(); }
    for (let k = 0; k < 160; k++) { g.fillStyle = rnd() < .5 ? 'rgba(126,159,92,.7)' : 'rgba(180,172,158,.6)'; g.fillRect(Math.floor(rr(0, 32)) * 16 + 2, Math.floor(rr(0, 32)) * 16 + 2, 12, 12); } }, null);
  mat('cityGround', {map: cityT, roughness: .95});
  const raked = tex(256, 256, (g, w, h) => { g.fillStyle = '#DDD3C1'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(150,135,110,.35)'; g.lineWidth = 1.4;
    for (let r = 4; r < 190; r += 5) { g.beginPath(); g.arc(w / 2, h / 2, r, 0, Math.PI * 2); g.stroke(); } }, null);
  mat('raked', {map: raked, roughness: 1});

  const TOKYO = P(...PLACES.tokyo), FUJI = P(...PLACES.fuji), KY = P(...PLACES.kyoto), TEMPLE = [KY[0] - .006, KY[1] - .04], RICE = P(...PLACES.niigata);
  const cityXY = CITIES.map(([lo, la, w]) => [...P(lo, la), w]).filter(([x, z]) => sdCoast(x, z) > .002);
  const lakeIn = (x, z) => LAKES.some(l => sdPoly(l, x, z) > -.004);
  const busy = (x, z, pad = 0) => dist(x, z, TOKYO) < .1 + pad || dist(x, z, FUJI) < .097 + pad || dist(x, z, TEMPLE) < .065 + pad || dist(x, z, RICE) < .06 + pad || lakeIn(x, z);
  const nearCity = (x, z) => { let b = 9; for (const [cx, cz, w] of cityXY) b = Math.min(b, dist(x, z, [cx, cz]) / (.02 * Math.sqrt(w))); return b; };

  // ---------- FORESTS ----------
  const CON = ['#3F5E3A', '#486A40', '#34533A', '#55744A'], BRD = ['#6D8F4A', '#7FA052', '#5E7F45', '#8BA65A'], KOYO = ['#C9783A', '#B5542F', '#D9A441'];
  const con = [], brd = [];
  for (let tries = 0; tries < 90000 && con.length + brd.length < 12500; tries++) {
    const x = rr(EXT.x0, EXT.x1), z = rr(EXT.z0, EXT.z1), sd = sdCoast(x, z); if (sd < .006) continue;
    const h = height(x, z); if (h > .044) continue;
    const dens = sstep(.38, .62, fbm(x * 8 + 11, z * 8 - 3, 4)) * .8 + sstep(.008, .02, h) * .6 - (nearCity(x, z) < 2.4 ? 1 : 0);
    if (rnd() > dens || busy(x, z)) continue;
    const coni = h > .016 ? rnd() < .75 : rnd() < .35, s = rr(.0016, .0026), hh = s * rr(1.4, 2.1) * (coni ? 1.25 : 1);
    const c = coni ? CON[Math.floor(rnd() * 4)] : (rnd() < .08 ? KOYO[Math.floor(rnd() * 3)] : BRD[Math.floor(rnd() * 4)]);
    (coni ? con : brd).push({p: [x, h - .0003, z], s: [s, hh, s], ry: rr(0, 6.3), c});
  }
  inst('land_conifers', coniferGeo(), M.tree, con, land); inst('land_broadleaf', broadGeo(), M.tree, brd, land);

  // ---------- TOWNS ----------
  const bodies = [], roofs = [], mids = [];
  const WALL = ['#F1ECE2', '#E8E1D3', '#F6F3EC', '#DCD4C5', '#EDE6DA'], ROOF = ['#4B5560', '#3E4650', '#6A5446', '#5C6670', '#8A4B3A', '#2F3A44'];
  const addHouse = (x, z, s = 1) => { const h = height(x, z); if (h < .0033) return; const w = rr(.0011, .0019) * s, d = w * rr(.7, 1), hg = rr(.0008, .0012) * s, ry = rr(0, 6.3);
    bodies.push({p: [x, h - .0002, z], s: [w, hg, d], ry, c: WALL[Math.floor(rnd() * 5)]}); roofs.push({p: [x, h - .0002 + hg, z], s: [w, d * .5, d], ry, c: ROOF[Math.floor(rnd() * 6)]}); };
  for (const [cx, cz, w] of cityXY) {
    if (busy(cx, cz, -.02)) continue;
    const R = .02 * Math.sqrt(w), n = Math.round(70 * w);
    for (let i = 0; i < n; i++) { const a = rr(0, 6.3), r = Math.pow(rnd(), .8) * R, x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r; if (sdCoast(x, z) < .0015 || busy(x, z)) continue;
      const hh = rr(.003, .006) + .012 * Math.pow(1 - r / R, 2) * rnd() * w / 2.5, ww = rr(.0018, .0034);
      mids.push({p: [x, height(x, z) - .0002, z], s: [ww, hh, ww * rr(.7, 1.2)], ry: Math.round(rr(0, 4)) * Math.PI / 2 + .3 * (cx - cz), c: ['#ffffff', '#EDE8DF', '#DCE2E7', '#F2EEE6'][Math.floor(rnd() * 4)]}); }
    for (let i = 0; i < 90 * w; i++) { const a = rr(0, 6.3), r = R * rr(.8, 2.4), x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r; if (sdCoast(x, z) < .0015 || busy(x, z)) continue; addHouse(x, z); }
  }
  for (let v = 0, tries = 0; v < 140 && tries < 6000; tries++) { // villages in the lowlands
    const x = rr(EXT.x0, EXT.x1), z = rr(EXT.z0, EXT.z1), sd = sdCoast(x, z); if (sd < .006 || busy(x, z, .01)) continue;
    const h = height(x, z); if (h > .012) continue; v++;
    const n = Math.floor(rr(6, 16)); for (let i = 0; i < n; i++) { const xx = x + rr(-.008, .008), zz = z + rr(-.008, .008); if (sdCoast(xx, zz) > .002 && !busy(xx, zz)) addHouse(xx, zz); }
  }
  inst('land_houses', boxU(), M.house, bodies, land); inst('land_roofs', prismRoof(), M.roofTile, roofs, land); inst('land_midrise', boxU(), M.midrise, mids, land);

  // ---------- RIVERS & LAKES ----------
  const ribbon = (pts, w, lift, dense = .0015) => { const c = new THREE.CatmullRomCurve3(pts.map(([x, z]) => V(x, 0, z))), n = Math.max(8, Math.ceil(c.getLength() / dense)), v = [], idx = [];
    for (let i = 0; i <= n; i++) { const u = i / n, p = c.getPointAt(u), t = c.getTangentAt(u), nx = -t.z, nz = t.x, ww = w * (.45 + .55 * u);
      for (const s of [-1, 1]) { const x = p.x + nx * ww * s, z = p.z + nz * ww * s; let y = -1; for (const [ox, oz] of [[0, 0], [.0012, 0], [-.0012, 0], [0, .0012], [0, -.0012]]) y = Math.max(y, height(x + ox, z + oz)); v.push(x, Math.max(y, .0012) + lift, z); } }
    for (let i = 0; i < n; i++) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; };
  mesh('land_rivers', merge(RIVERS.map(r => ribbon(r.map(p => P(...p)), .0021, .0005))), M.river, land).castShadow = false;
  for (const l of LAKES) { const sh = new THREE.Shape(l.map(([x, z]) => new THREE.Vector2(x, -z))); const g = new THREE.ShapeGeometry(sh, 12); g.rotateX(-Math.PI / 2); g.translate(0, .0037, 0); mesh('land_lake', g, M.lake, land).castShadow = false; }

  // ---------- SEA: boats, ships, lighthouses, bridges ----------
  const boatG = merge([(() => { const g = new THREE.BoxGeometry(1, .28, .34); g.translate(0, .14, 0); const p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getX(i) > 0 && p.getY(i) > .1) p.setX(i, .75); return g; })(),
    (() => { const g = new THREE.BoxGeometry(.32, .26, .26); g.translate(-.18, .4, 0); return g; })()]);
  const boats = [];
  for (let tries = 0; boats.length < 170 && tries < 20000; tries++) { const x = rr(EXT.x0 + .02, EXT.x1 - .02), z = rr(EXT.z0 + .02, EXT.z1 - .02), sd = sdCoast(x, z);
    if (sd > -.006 || sd < -.05) continue; const s = rr(.0024, .0034); boats.push({p: [x, .0008, z], s: [s, s, s], ry: rr(0, 6.3), c: ['#F4F2EC', '#E9EEF2', '#D7E3EA', '#F0E6D6', '#C8D8E0'][Math.floor(rnd() * 5)]}); }
  inst('land_boats', boatG, M.hull, boats, land);
  const shipG = merge([(() => { const g = new THREE.BoxGeometry(1, .16, .17); g.translate(0, .08, 0); const p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getX(i) > 0) p.setZ(i, p.getZ(i) * (p.getY(i) > .1 ? .8 : .5)); return g; })(),
    (() => { const g = new THREE.BoxGeometry(.09, .2, .15); g.translate(-.42, .26, 0); return g; })()]);
  const ships = [], conts = [], CC = ['#C8331F', '#1D4F7A', '#E0A23A', '#2F7D6B', '#7B8A96', '#B85C3A', '#3E5C9A'];
  for (const [lo, la, ry] of [[139.78, 35.4, .4], [135.25, 34.48, -.3], [133.3, 34.25, .1], [132.3, 33.95, .5], [131.05, 34.05, 1.2], [136.85, 34.83, 1.4], [140.75, 41.6, -.6], [141.6, 36.4, 1.3], [130.1, 33.8, .8], [135.6, 33.4, .2], [142.3, 39.1, 1.5]]) {
    const [x, z] = P(lo, la); if (sdCoast(x, z) > -.008) continue; const s = .017;
    ships.push({p: [x, .0006, z], s: [s, s, s], ry, c: ['#2F3A44', '#7A2E24', '#1F3B57'][ships.length % 3]});
    const cs = Math.cos(ry), sn = Math.sin(ry);
    for (let i = 0; i < 9; i++) for (let j = -1; j <= 1; j += 2) for (let k = 0; k < (rnd() < .7 ? 2 : 1); k++) { const lx = (-.28 + i * .075) * s, lz = j * .036 * s;
      conts.push({p: [x + lx * cs + lz * sn, .0006 + .16 * s + k * .062 * s, z - lx * sn + lz * cs], s: [.07 * s, .06 * s, .065 * s], ry, c: CC[Math.floor(rnd() * CC.length)]}); }
  }
  inst('land_ships', shipG, M.hull, ships, land); inst('land_containers', boxU(), M.cont, conts, land);
  // lighthouses on capes
  const lh = [], lc = [];
  for (const pl of Object.values(COAST)) pl.forEach(([lo, la], i) => { if (i % 6) return; const [x, z] = P(lo, la); let bx = x, bz = z; for (let k = 0; k < 20 && sdCoast(bx, bz) < .003; k++) { bx -= x * .004; bz -= z * .004; }
    if (sdCoast(bx, bz) < .002 || busy(bx, bz)) return; const h = height(bx, bz); lh.push({p: [bx, h, bz], s: [.0011, .0055, .0011]}); lc.push({p: [bx, h + .0055, bz], s: [.0015, .0015, .0015]}); });
  inst('land_lighthouse', (() => { const g = new THREE.CylinderGeometry(.35, .5, 1, 10); g.translate(0, .5, 0); return g; })(), M.white, lh, land);
  inst('land_lightcap', (() => { const g = new THREE.ConeGeometry(.55, 1, 10); g.translate(0, .5, 0); return g; })(), M.redcap, lc, land);
  // suspension bridges (Akashi-Kaikyo to Awaji, Seto-Ohashi to Shikoku)
  const bridge = (a, b, name) => {
    const [ax, az] = P(...a), [bx, bz] = P(...b), L = Math.hypot(bx - ax, bz - az), ang = Math.atan2(bz - az, bx - ax), g = new THREE.Group(); g.position.set(ax, 0, az); g.rotation.y = -ang; land.add(g);
    const deckY = .0042, TH = .011, deck = [], tw = [], cab = [];
    { const d = new THREE.BoxGeometry(L, .0008, .0034); d.translate(L / 2, deckY, 0); deck.push(d); }
    for (const t of [.2, .8]) for (const s of [-1, 1]) { const c = new THREE.BoxGeometry(.0009, TH, .0007); c.translate(L * t, TH / 2, s * .0016); tw.push(c); }
    for (const t of [.2, .8]) for (const y of [.004, .0075, .0105]) { const c = new THREE.BoxGeometry(.0009, .0006, .0034); c.translate(L * t, y, 0); tw.push(c); }
    for (const s of [-1, 1]) { const pts = []; for (let i = 0; i <= 60; i++) { const u = i / 60, x = L * u; let y;
        if (u < .2) y = deckY + .001 + (TH - deckY - .001) * (u / .2) ** 1.2; else if (u > .8) y = deckY + .001 + (TH - deckY - .001) * ((1 - u) / .2) ** 1.2; else { const k = (u - .5) / .3; y = deckY + .0012 + (TH - deckY - .0012) * k * k; }
        pts.push(V(x, y, s * .0016)); }
      cab.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 80, .00016, 4));
      for (let i = 2; i < 58; i += 2) { const p = pts[i]; const hg = p.y - deckY; if (hg < .0004) continue; const c = new THREE.CylinderGeometry(.00005, .00005, hg, 3); c.translate(p.x, deckY + hg / 2, p.z); cab.push(c); } }
    mesh(name + '_deck', merge(deck), M.bridgeDeck, g); mesh(name + '_towers', merge(tw), M.redcap, g); mesh(name + '_cables', merge(cab), M.cable, g);
  };
  bridge([135.02, 34.645], [134.92, 34.6], 'land_akashi'); bridge([133.8, 34.53], [133.82, 34.35], 'land_seto');
  // wind turbines on the Sea-of-Japan coast (rotors spin)
  const tws = [], rot = [];
  for (const [lo, la] of [[140.05, 39.9], [140.0, 40.1], [139.95, 40.35], [140.0, 40.6], [140.2, 40.85], [141.75, 44.9], [141.8, 44.6], [141.75, 44.3], [141.65, 44.0], [139.85, 38.95], [139.75, 38.75], [141.15, 41.15]]) {
    let [x, z] = P(lo, la); for (let k = 0; k < 30 && sdCoast(x, z) < .004; k++) x += .002; if (sdCoast(x, z) < .003) continue; const h = height(x, z);
    tws.push({p: [x, h, z], s: [.0005, .012, .0005]}); rot.push({x, y: h + .012, z, a: rr(0, 6.3), sp: rr(1.2, 2)}); }
  inst('land_turbine', (() => { const g = new THREE.CylinderGeometry(.35, .6, 1, 8); g.translate(0, .5, 0); const n = new THREE.BoxGeometry(2.4, .06, 1.4); n.translate(-.3, 1, 0); return merge([g, n]); })(), M.white, tws, land);
  const bladeG = merge([0, 1, 2].map(i => { const b = new THREE.BoxGeometry(.06, .5, .02); b.translate(0, .27, 0); b.rotateX(i * Math.PI * 2 / 3); return b; }));
  const rotors = inst('land_rotors', bladeG, M.white, rot.map(r => ({p: [r.x, r.y, r.z], s: [.012, .012, .012]})), land);
  // tick: spin rotors
  const o3 = new THREE.Object3D();
  const tick = (t) => { if (!rotors) return; rot.forEach((r, i) => { o3.position.set(r.x - .0011, r.y, r.z); o3.rotation.set(r.a + t * r.sp, 0, 0); o3.scale.setScalar(.012); o3.updateMatrix(); rotors.setMatrixAt(i, o3.matrix); }); rotors.instanceMatrix.needsUpdate = true; };

  // ---------- FUJI: forest belt, lakes, shrine ----------
  { const [fx, fz] = FUJI, fp = fuji.getObjectByName('fuji_mountain').geometry.attributes.position, ft = [], fb = [];
    const fujiY = (r, a) => { const i = Math.min(70, Math.round(r / .088 * 70)), j = Math.round(((a % 6.2832) + 6.2832) % 6.2832 / 6.2832 * 200); return fp.getY(i * 201 + j); };
    for (let i = 0; i < 2200; i++) { const a = rr(0, 6.3), r = rr(.046, .086), x = fx + Math.cos(a) * r, z = fz + Math.sin(a) * r;
      if (sstep(.3, .6, fbm(Math.cos(a) * 3 + 5, r * 40, 3)) < rnd() * .9) continue;
      const y = Math.max(fujiY(r, a), height(x, z));
      const coni = r < .07 || rnd() < .5, s = rr(.0017, .0026);
      (coni ? ft : fb).push({p: [x, y - .0003, z], s: [s, s * rr(1.5, 2.2), s], ry: rr(0, 6), c: coni ? CON[Math.floor(rnd() * 4)] : BRD[Math.floor(rnd() * 4)]}); }
    for (let i = 0; i < 1400; i++) { const a = rr(0, 6.3), r = rr(.088, .097), x = fx + Math.cos(a) * r, z = fz + Math.sin(a) * r; if (sdCoast(x, z) < .004) continue; const s = rr(.0016, .0024);
      ft.push({p: [x, height(x, z) - .0003, z], s: [s, s * 1.8, s], ry: rr(0, 6), c: CON[Math.floor(rnd() * 4)]}); }
    inst('fuji_conifers', coniferGeo(), M.tree, ft, fuji); inst('fuji_broadleaf', broadGeo(), M.tree, fb, fuji);
    // five lakes (north foot), simplified as two
    for (const [ox, oz, rx, rz, ry] of [[.012, -.093, .012, .004, .3], [-.03, -.088, .008, .0035, -.4]]) { const g = new THREE.CircleGeometry(1, 32); g.rotateX(-Math.PI / 2); g.scale(rx, 1, rz); g.rotateY(ry);
      const x = fx + ox, z = fz + oz; g.translate(x, height(x, z) + .0006, z); mesh('fuji_lake', g, M.lake, fuji).castShadow = false; }
    // shrine torii at the southern foot
    const tg = new THREE.Group(); tg.position.set(fx + .005, height(fx + .005, fz + .094), fz + .094); fuji.add(tg);
    for (const x of [-.0035, .0035]) mesh('fuji_toriip', new THREE.CylinderGeometry(.0004, .0005, .009, 10), M.shu, tg, [x, .0045, 0]);
    mesh('fuji_toriik', new THREE.BoxGeometry(.0105, .0008, .0009), M.kuro, tg, [0, .0093, 0]); mesh('fuji_toriin', new THREE.BoxGeometry(.009, .0005, .0006), M.shu, tg, [0, .0074, 0]);
  }

  // ---------- TOKYO: street grid, dense blocks, Tokyo Tower, palace, Yamanote, bay ships ----------
  { const [tx, tz] = TOKYO, base = height(tx, tz);
    // remove the old simple boxes
    for (const n of ['tokyo_towers', 'tokyo_blocks', 'tokyo_pads']) { const o = tokyo.getObjectByName(n); if (o) tokyo.remove(o); }
    const gr = new THREE.PlaneGeometry(.2, .14, 110, 77); gr.rotateX(-Math.PI / 2);
    const p = gr.attributes.position, uv = gr.attributes.uv; for (let i = 0; i < p.count; i++) { uv.setXY(i, (p.getX(i) + .1) * 6, (p.getZ(i) + .1) * 6); const x = tx + p.getX(i), z = tz + p.getZ(i), e = Math.hypot(p.getX(i) / .098, p.getZ(i) / .066);
      p.setY(i, sdCoast(x, z) > .0005 && e < 1 ? height(x, z) + .0004 : Math.min(height(x, z), 0) - .004); p.setX(i, x); p.setZ(i, z); }
    gr.computeVertexNormals(); mesh('tokyo_ground', gr, M.cityGround, tokyo).castShadow = false;
    const PAL = P(139.752, 35.685), TT = P(139.7454, 35.6586), SKY = P(...PLACES.skytree);
    const classes = [.007, .013, .022, .036, .052], geoC = classes.map(hc => { const g = boxU(); const uvA = g.attributes.uv; for (let k = 0; k < uvA.count; k++) uvA.setY(k, uvA.getY(k) * hc * 22); return g; });
    const lists = {glassTower: classes.map(() => []), concrete: classes.map(() => []), roofs: []}, cell = .0056;
    for (let gx = -18; gx <= 18; gx++) for (let gz = -12; gz <= 12; gz++) {
      const bx = tx + gx * cell, bz = tz + gz * cell, rN = Math.hypot((bx - tx) / 1.25, (bz - tz) / .8);
      if (rN > .072 || dist(bx, bz, PAL) < .009 || dist(bx, bz, TT) < .004 || dist(bx, bz, SKY) < .005) continue;
      const k = Math.floor(rr(1, 4.2));
      for (let q = 0; q < k; q++) { const w = rr(.0018, .0028), d = rr(.0018, .0028), x = bx + rr(-1, 1) * (cell / 2 - w / 2 - .0006), z = bz + rr(-1, 1) * (cell / 2 - d / 2 - .0006);
        if (sdCoast(x, z) < .003) continue;
        const f = Math.pow(Math.max(0, 1 - rN / .072), 1.8), hh = .004 + .05 * f * Math.pow(rnd(), 1.3) + rr(0, .004), ci = classes.findIndex(c => c >= hh * .8); const cI = ci < 0 ? classes.length - 1 : ci;
        const glass = hh > .016 ? rnd() < .8 : rnd() < .3, b0 = height(x, z) - .0002, tint = glass ? ['#ffffff', '#E4ECF2', '#D6E2EA', '#F1F3F4'][Math.floor(rnd() * 4)] : ['#ffffff', '#F2EDE4', '#E6E0D6', '#DAD6CF'][Math.floor(rnd() * 4)];
        lists[glass ? 'glassTower' : 'concrete'][cI].push({p: [x, b0, z], s: [w, hh, d], c: tint});
        if (hh > .026 && rnd() < .7) { lists[glass ? 'glassTower' : 'concrete'][0].push({p: [x, b0 + hh, z], s: [w * .62, hh * .14, d * .62], c: tint}); }
        if (rnd() < .65) lists.roofs.push({p: [x + rr(-.3, .3) * w, b0 + hh, z + rr(-.3, .3) * d], s: [w * rr(.25, .45), .0007, d * rr(.25, .45)], c: ['#B9BDC1', '#9EA4AA', '#D0D2D3'][Math.floor(rnd() * 3)]});
      } }
    for (const k of ['glassTower', 'concrete']) lists[k].forEach((l, i) => inst('tokyo_' + k + i, geoC[i], M[k], l, tokyo));
    inst('tokyo_rooftop', boxU(), M.house, lists.roofs, tokyo);
    // imperial palace: green island with moat and pines
    { const [px, pz] = PAL, b = height(px, pz); const moat = new THREE.CylinderGeometry(.0085, .0085, .0006, 40); moat.scale(1, 1, .8); moat.translate(px, b + .0003, pz); mesh('tokyo_moat', moat, M.moat, tokyo).castShadow = false;
      const park = new THREE.CylinderGeometry(.0072, .0074, .0012, 40); park.scale(1, 1, .8); park.translate(px, b + .0004, pz); mesh('tokyo_park', park, M.park, tokyo);
      const pin = []; for (let i = 0; i < 80; i++) { const a = rr(0, 6.3), r = Math.sqrt(rnd()) * .0065; const s = rr(.0011, .0016); pin.push({p: [px + Math.cos(a) * r, b + .001, pz + Math.sin(a) * r * .8], s: [s, s * 1.3, s], ry: rr(0, 6), c: ['#3F5E3A', '#4F7044', '#5E7F45'][Math.floor(rnd() * 3)]}); }
      inst('tokyo_trees', broadGeo(), M.tree, pin, tokyo); }
    // Yamanote line (elevated green ring)
    { const c = P(139.735, 35.69), pts = []; for (let i = 0; i < 64; i++) { const a = i / 64 * Math.PI * 2, x = c[0] + Math.cos(a) * .019, z = c[1] + Math.sin(a) * .034; pts.push(V(x, Math.max(height(x, z), .003) + .0012, z)); }
      mesh('tokyo_yamanote', new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 200, .00045, 5, true), M.yamanote, tokyo); }
    // Tokyo Tower: 4-leg lattice in international orange & white bands
    { const [x0, z0] = TT, b = height(x0, z0), H = .066, parts = {shu: [], white: []};
      const half = y => .0068 * Math.pow(1 - y / H, 1.9) + .0004;
      for (let lvl = 0; lvl < 26; lvl++) { const y0 = H * .86 * lvl / 26, y1 = H * .86 * (lvl + 1) / 26, band = Math.floor(lvl / 2.6) % 2 ? 'white' : 'shu';
        const corners = (y) => [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([a, c]) => V(x0 + a * half(y), b + y, z0 + c * half(y)));
        const A = corners(y0), B = corners(y1);
        const rod = (p, q, r) => { const len = p.distanceTo(q), g = new THREE.CylinderGeometry(r, r, len, 4); g.translate(0, len / 2, 0); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), q.clone().sub(p).normalize())); g.translate(p.x, p.y, p.z); parts[band].push(g); };
        for (let k = 0; k < 4; k++) { rod(A[k], B[k], .0003); rod(A[k], B[(k + 1) % 4], .00011); rod(B[k], A[(k + 1) % 4], .00011); rod(B[k], B[(k + 1) % 4], .00012); }
      }
      for (const [y, r] of [[.22, .0046], [.4, .0026]]) { const g = new THREE.BoxGeometry(r * 2, .0028, r * 2); g.translate(x0, b + H * y, z0); parts.white.push(g); }
      const ant = new THREE.CylinderGeometry(.00025, .0006, H * .16, 6); ant.translate(x0, b + H * .92, z0); parts.shu.push(ant);
      mesh('tokyo_tower_red', merge(parts.shu), M.redcap, tokyo); mesh('tokyo_tower_white', merge(parts.white), M.white, tokyo);
      tokyo.userData.tower = [x0, b + H, z0];
    }
    // ships in the bay
    const bs = []; for (let i = 0; i < 26; i++) { const x = tx + rr(.0, .07), z = tz + rr(.02, .09); if (sdCoast(x, z) > -.004) continue; const s = rr(.0026, .0036); bs.push({p: [x, .0008, z], s: [s, s, s], ry: rr(0, 6.3), c: '#F2F0EA'}); }
    inst('tokyo_boats', boatG, M.hull, bs, tokyo);
  }

  // ---------- SHINKANSEN: parapets, catenary, stations, bogies, pantographs ----------
  { const {curve, cars, CL} = train.userData, L = curve.getLength(), CW = .0042, CH = .0045;
    const sh = (a0, a1, y0, y1) => { const x0 = Math.min(a0, a1), x1 = Math.max(a0, a1); return new THREE.Shape([new THREE.Vector2(x0, y0), new THREE.Vector2(x1, y0), new THREE.Vector2(x1, y1), new THREE.Vector2(x0, y1)]); };
    const oldV = train.getObjectByName('train_viaduct'); if (oldV) train.remove(oldV);
    mesh('train_viaduct', merge([sweep(curve, rect(-.0045, .0045, -.0012, .0012), 900), sweep(curve, rect(.0039, .0045, .0012, .0026), 900), sweep(curve, rect(-.0045, -.0039, .0012, .0026), 900)]), M.viaduct, train);
    const poles = [], n = Math.floor(L / .02);
    const frame = u => { const p = curve.getPointAt(u), t = curve.getTangentAt(u), nr = V(-t.z, 0, t.x).normalize(); return {p, t, nr}; };
    for (let i = 1; i < n; i++) { const {p, nr} = frame(i / n), b = p.clone().addScaledVector(nr, .0042);
      const g = new THREE.CylinderGeometry(.00018, .00022, .0085, 5); g.translate(b.x, p.y + .0012 + .00425, b.z); poles.push(g);
      const arm = new THREE.CylinderGeometry(.0001, .0001, .0044, 4); arm.rotateX(Math.PI / 2); arm.rotateY(-Math.atan2(nr.z, nr.x) + Math.PI / 2); const m = p.clone().addScaledVector(nr, .0021); arm.translate(m.x, p.y + .0094, m.z); poles.push(arm); }
    const wire = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(curve.getSpacedPoints(500).map(p => p.clone().add(V(0, .0086, 0)))), 900, .00007, 3);
    poles.push(wire); mesh('train_catenary', merge(poles), M.cable, train).castShadow = false;
    // stations: Tokyo, Nagoya, Kyoto, Shin-Osaka
    const near = (lo, la) => { const [x, z] = P(lo, la); let best = 0, bd = 9; for (let i = 0; i <= 600; i++) { const q = curve.getPointAt(i / 600), d = (q.x - x) ** 2 + (q.z - z) ** 2; if (d < bd) { bd = d; best = i / 600; } } return best; };
    const plat = [], roofs = [];
    for (const [lo, la] of [[139.767, 35.681], [136.882, 35.17], [135.758, 34.985], [135.5, 34.733]]) {
      const u = Math.min(.985, Math.max(.015, near(lo, la))), du = .022 / L;
      for (const s of [-1, 1]) { const pts = [], rts = []; for (let k = -6; k <= 6; k++) { const {p, nr} = frame(Math.min(1, Math.max(0, u + k * du / 6))); pts.push(p.clone().addScaledVector(nr, s * .0068).add(V(0, .0003, 0))); rts.push(p.clone().addScaledVector(nr, s * .0058).add(V(0, .0095, 0))); }
        plat.push(sweep(new THREE.CatmullRomCurve3(pts), rect(-.0024, .0024, -.0011, .0011), 24));
        roofs.push(sweep(new THREE.CatmullRomCurve3(rts), rect(-.0036, .0036, -.00025, .00025), 24));
        for (let k = -5; k <= 5; k += 2) { const {p, nr} = frame(Math.min(1, Math.max(0, u + k * du / 6))), b = p.clone().addScaledVector(nr, s * .0072); const c = new THREE.CylinderGeometry(.00016, .00016, .0083, 4); c.translate(b.x, p.y + .0053, b.z); roofs.push(c); } }
    }
    mesh('train_platform', merge(plat), M.platform, train); mesh('train_stationroof', merge(roofs), M.stationRoof, train);
    // car bodies: replace with lofted shapes, add bogies, gangways, pantographs
    const headT = (front) => tex(512, 64, (g, w, h) => { g.fillStyle = '#F7F7F4'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#1D4F9C'; g.beginPath(); g.moveTo(0, 40); g.lineTo(w * .5, 40); g.quadraticCurveTo(w * .8, 44, w, 56); g.lineTo(w, 60); g.lineTo(0, 48); g.fill(); g.fillRect(0, 51, w * .52, 3);
      g.fillStyle = '#2B3440'; for (let x = 12; x < w * .44; x += 22) g.fillRect(x, 20, 14, 10);
      g.beginPath(); g.moveTo(w * .53, 30); g.quadraticCurveTo(w * .6, 14, w * .7, 22); g.lineTo(w * .66, 32); g.closePath(); g.fill(); }, null);
    const headM = mat('trainHead', {map: headT(true), roughness: .28, metalness: .1});
    const bogG = (() => { const parts = [new THREE.BoxGeometry(.0032, .0007, .0034)]; parts[0].translate(0, .0011, 0);
      for (const x of [-.0011, .0011]) for (const z of [-.0018, .0018]) { const w = new THREE.CylinderGeometry(.00045, .00045, .0003, 12); w.rotateX(Math.PI / 2); w.translate(x, .00095, z); parts.push(w); }
      return merge(parts); })();
    const panto = (() => { const p = []; const b = new THREE.BoxGeometry(.0016, .0003, .0016); b.translate(0, .00015, 0); p.push(b);
      for (const [a, x] of [[.9, -.0003], [-.9, .0003]]) { const r = new THREE.BoxGeometry(.00009, .0018, .00009); r.rotateZ(a); r.translate(x - .0002 * Math.sign(a), .0009, 0); p.push(r); }
      const bar = new THREE.BoxGeometry(.0003, .0001, .0034); bar.translate(0, .0017, 0); p.push(bar); return merge(p); })();
    cars.forEach((car, k) => {
      for (const ch of [...car.children]) car.remove(ch);
      const head = k === 0 || k === 5;
      const g = carGeo(CL * .985, CW, CH, head); if (k === 5) g.rotateY(Math.PI);
      mesh('train_car', g, head ? headM : M.train, car, [0, .0014, 0]);
      const xs = head ? (k === 0 ? [-CL * .34, CL * .1] : [CL * .34, -CL * .1]) : [-CL * .34, CL * .34];
      for (const x of xs) mesh('train_bogie', bogG, M.bogie, car, [x, 0, 0]);
      if (k < 5) mesh('train_gangway', new THREE.BoxGeometry(CL * .04, CH * .62, CW * .7), M.gangway, car, [-CL * .5, .0014 + CH * .36, 0]);
      if (k === 2 || k === 4) mesh('train_panto', panto, M.bogie, car, [0, .0014 + CH, 0]);
    });
  }

  // ---------- TEMPLE: curved roofs, railings, wall, pond with bridge, pines, raked garden, more torii ----------
  { const T = temple.children.find(c => c.isGroup && !c.name); const pg = T.children.find(c => c.isGroup && c.children.some(m => m.name === 'temple_storey'));
    // swap box-lathe roofs on the pagoda for up-swept curved roofs
    const roofsOld = pg.children.filter(m => m.name === 'temple_roof'), rg = [];
    roofsOld.forEach((m, i) => { const s = 1 - i * .085, w = .0095 * s, r = w * .9; const g = curvedRoof(r, r, .0026, .0014); g.translate(0, m.position.y - .0003, 0); rg.push(g);
      const under = curvedRoof(r * .98, r * .98, .0018, .0014, 8); under.scale(1, -.25, 1); under.translate(0, m.position.y - .0003, 0); rg.push(under); pg.remove(m);
    });
    mesh('temple_pagodaroof', merge(rg), M.tile, pg); M.tile.side = THREE.DoubleSide;
    // balcony railings per storey
    const rails = []; let y = .003;
    for (let i = 0; i < 5; i++) { const s = 1 - i * .085, w = .0095 * s, h = .0058, rw = w * .62 + .0006;
      for (const [rx, rz, ry] of [[0, rw, 0], [0, -rw, 0], [rw, 0, 1], [-rw, 0, 1]]) { const b = new THREE.BoxGeometry(rw * 2, .00025, .0002); b.rotateY(ry * Math.PI / 2); b.translate(rx, y + .0009, rz); rails.push(b);
        for (let q = -3; q <= 3; q++) { const p = new THREE.BoxGeometry(.00015, .0009, .00015); p.translate(ry ? rx : q * rw / 3.3, y + .00045, ry ? q * rw / 3.3 : rz); rails.push(p); } }
      y += h + .0028; }
    mesh('temple_rails', merge(rails), M.shu, pg);
    // main hall: curved hip-and-gable roof + steps + veranda + ridge ornaments
    const hall = T.children.find(c => c.isGroup && c.children.some(m => m.name === 'temple_hall'));
    const oldR = hall.children.find(m => m.name === 'temple_hallroof'); if (oldR) hall.remove(oldR);
    { const g = curvedRoof(.0135, .0092, .0062, .0019, 22); g.translate(0, .0094, 0); mesh('temple_hallroof', g, M.tile, hall);
      const ridge = new THREE.BoxGeometry(.012, .0008, .0007); ridge.translate(0, .0158, 0); const orn = [ridge];
      for (const x of [-.0062, .0062]) { const c = new THREE.ConeGeometry(.0005, .0016, 6); c.translate(x, .0166, 0); orn.push(c); }
      mesh('temple_ridge', merge(orn), M.kuro, hall); mesh('temple_shachi', (() => { const a = new THREE.SphereGeometry(.00045, 10, 8); a.translate(-.0062, .0176, 0); const b = new THREE.SphereGeometry(.00045, 10, 8); b.translate(.0062, .0176, 0); return merge([a, b]); })(), M.gold, hall);
      const st = []; for (let i = 0; i < 4; i++) { const b = new THREE.BoxGeometry(.008, .0006, .0012); b.translate(0, .0003 + i * .0006, .0094 - i * .0009 + .0018); st.push(b); }
      const ver = new THREE.BoxGeometry(.023, .0005, .0148); ver.translate(0, .0027, 0); st.push(ver);
      mesh('temple_steps', merge(st), M.wood, hall);
      const lat = []; for (let i = 0; i < 9; i++) for (const s of [-1, 1]) { const b = new THREE.BoxGeometry(.0018, .0045, .0001); b.translate(-.0084 + i * .0021, .0062, s * .0061); lat.push(b); }
      mesh('temple_shoji', merge(lat), M.plaster, hall); }
    // precinct wall (tsuiji) on the west and north
    const wall = [], cap = [];
    for (let i = 0; i < 46; i++) { const a0 = (110 + i * 220 / 46) * Math.PI / 180, a1 = (110 + (i + 1) * 220 / 46) * Math.PI / 180, R = .047;
      const x0 = Math.cos(a0) * R, z0 = Math.sin(a0) * R, x1 = Math.cos(a1) * R, z1 = Math.sin(a1) * R, len = Math.hypot(x1 - x0, z1 - z0) + .0002, ang = Math.atan2(z1 - z0, x1 - x0);
      const w = new THREE.BoxGeometry(len, .0034, .0011); w.rotateY(-ang); w.translate((x0 + x1) / 2, .002 + .0017, (z0 + z1) / 2); wall.push(w);
      const c = curvedRoof(len / 2 + .0001, .0011, .0007, .0001, 4); c.rotateY(-ang); c.translate((x0 + x1) / 2, .0054, (z0 + z1) / 2); cap.push(c);
      const st = new THREE.BoxGeometry(len, .00025, .00116); st.rotateY(-ang); st.translate((x0 + x1) / 2, .0044, (z0 + z1) / 2); cap.push(st); }
    mesh('temple_wall', merge(wall), M.plaster, T); mesh('temple_wallcap', merge(cap), M.tile, T);
    // raked gravel garden replaces the plain ground top
    { const g = new THREE.CircleGeometry(.046, 64); g.rotateX(-Math.PI / 2); g.translate(0, .00215, 0); mesh('temple_raked', g, M.raked, T).castShadow = false; }
    // pond with arched red bridge
    { const g = new THREE.CircleGeometry(1, 40); g.rotateX(-Math.PI / 2); g.scale(.0105, 1, .0072); g.translate(-.031, .0023, .021); mesh('temple_pond', g, M.lake, T).castShadow = false;
      const rim = []; for (let i = 0; i < 30; i++) { const a = i / 30 * Math.PI * 2, s = rr(.0006, .0011); const r = new THREE.DodecahedronGeometry(s, 0); r.scale(1, .6, 1); r.translate(-.031 + Math.cos(a) * .0108, .0024, .021 + Math.sin(a) * .0075); rim.push(r); }
      mesh('temple_pondrocks', merge(rim), M.stone, T);
      const arch = new THREE.CatmullRomCurve3([V(-.031, .0025, .012), V(-.031, .0045, .021), V(-.031, .0025, .030)]);
      const deck = new THREE.TubeGeometry(arch, 24, .0007, 4); deck.scale(1, 1, 1);
      const bp = [deck]; for (const s of [-1, 1]) { const r = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(arch.getPoints(10).map(p => p.clone().add(V(s * .0011, .0012, 0)))), 24, .00012, 4); bp.push(r);
        for (let i = 1; i < 10; i++) { const p = arch.getPoint(i / 10); const c = new THREE.CylinderGeometry(.0001, .0001, .0012, 4); c.translate(p.x + s * .0011, p.y + .0006, p.z); bp.push(c); } }
      mesh('temple_bridge', merge(bp), M.shu, T); }
    // pines and stepping stones
    { const pines = []; for (const [x, z] of [[-.038, .0], [-.04, .033], [-.02, .038], [.0, -.036], [-.036, -.022], [.03, -.03], [-.012, .041]]) {
        const tr = new THREE.CylinderGeometry(.0003, .0005, .006, 6); tr.translate(x, .002 + .003, z); pines.push({g: tr, m: 'bark'});
        for (let k = 0; k < 4; k++) { const d = new THREE.IcosahedronGeometry(.0028 - k * .0004, 1); d.scale(1.4, .35, 1.2); d.translate(x + rr(-.0015, .0015), .0058 + k * .0014, z + rr(-.0015, .0015)); pines.push({g: d, m: 'pine'}); } }
      mesh('temple_pinetrunk', merge(pines.filter(p => p.m === 'bark').map(p => p.g)), M.bark, T); mesh('temple_pine', merge(pines.filter(p => p.m === 'pine').map(p => p.g)), M.pine, T);
      const ss = []; for (let i = 0; i < 16; i++) { const t = i / 15, x = -.004 - .014 * t + .002 * Math.sin(t * 9), z = .024 - .03 * t; const c = new THREE.CylinderGeometry(.0011, .0012, .0005, 9); c.scale(1, 1, .8); c.translate(x, .0024, z); ss.push(c); }
      mesh('temple_stones', merge(ss), M.stone, T); }
    // remove sakura that now sit in the pond
    // more senbon torii: second, denser row
    const SB2 = new THREE.Group(); T.add(SB2);
    const torii = (grp, s, pos, ry) => { const g = new THREE.Group(); g.position.set(...pos); g.rotation.y = ry; g.scale.setScalar(s); grp.add(g);
      for (const x of [-.0062, .0062]) mesh('temple_tp', new THREE.CylinderGeometry(.00075, .0009, .016, 10), M.shu, g, [x, .008, 0]);
      mesh('temple_tk', new THREE.BoxGeometry(.0185, .0012, .0012), M.kuro, g, [0, .0158, 0]); mesh('temple_tn', new THREE.BoxGeometry(.0165, .0008, .0007), M.shu, g, [0, .0122, 0]); };
    for (let i = 0; i < 40; i++) { const t = i / 39; torii(SB2, .36, [.034 + t * .01 + .004 * Math.sin(t * 5 + 1), .002, .03 - t * .046], Math.atan2(.01, -.046)); }
    mergeGroup(SB2, 'temple_senbon2');
  }

  // ---------- RICE: dense plants, harvest colours, more houses, road, poles, trees ----------
  { const R = rice.children.find(c => c.isGroup); const old = R.getObjectByName('rice_plants'); if (old) R.remove(old);
    const blade = merge([0, 1, 2, 3].map(i => { const c = new THREE.ConeGeometry(.12, 1, 3); c.translate(0, .5, 0); c.rotateZ((i - 1.5) * .22); c.rotateY(i * 1.4); return c; }));
    const pl = [], COLS = [['#7DAA45', '#86B34B', '#6E9C3D'], ['#B8B04A', '#C9B456', '#A9A443'], ['#D6B45A', '#C9A04B', '#E0C068']];
    for (let i = -3; i <= 3; i++) for (let j = -2; j <= 2; j++) { if ((i + j + 7) % 3 === 0) continue; const step = (j + 2) * .0012, x = i * .0105, z = j * .0105, cs = COLS[(((i * 7 + j * 3) % 3) + 3) % 3];
      for (let a = 0; a < 9; a++) for (let b = 0; b < 9; b++) { const hh = rr(.0022, .0031); pl.push({p: [x - .0040 + a * .001, step + .0007, z - .0040 + b * .001], s: [.0011, hh, .0011], ry: rr(0, 6.3), c: cs[Math.floor(rnd() * 3)]}); } }
    inst('rice_plants', blade, M.tree, pl, R);
    // extra farmhouses (gassho) with detailed thatch layers
    const ly = (x, z) => { const wx = R.position.x + x, wz = R.position.z + z; return sdCoast(wx, wz) > .003 ? height(wx, wz) - R.position.y : null; };
    const house = (x, z, ry, s) => { if (ly(x, z) === null) return; const g = new THREE.Group(); g.position.set(x, Math.max(0, ly(x, z)), z); g.rotation.y = ry; g.scale.setScalar(s); R.add(g);
      mesh('rice_house', new THREE.BoxGeometry(.012, .004, .008), M.wood, g, [0, .002, 0]);
      const rs = new THREE.Shape([new THREE.Vector2(-.0062, 0), new THREE.Vector2(.0062, 0), new THREE.Vector2(0, .0115)]);
      const rgm = new THREE.ExtrudeGeometry(rs, {depth: .0145, bevelEnabled: true, bevelSize: .0005, bevelThickness: .0005, bevelSegments: 2}); rgm.translate(0, 0, -.00725); rgm.rotateY(Math.PI / 2);
      mesh('rice_roof', rgm, M.thatch, g, [0, .004, 0]);
      const lay = []; for (let k = 1; k < 6; k++) { const yy = .004 + k * .0018, hw = .0062 * (1 - k * .0018 / .0115); for (const sd of [-1, 1]) { const b = new THREE.BoxGeometry(.0152, .00035, .0011); b.rotateX(sd * -Math.atan2(.0115, .0062)); b.translate(0, yy, sd * (hw + .0003)); lay.push(b); } }
      mesh('rice_thatchlayers', merge(lay), M.straw, g);
      const wi = []; for (const sd of [-1, 1]) for (const yy of [.0065, .0092]) { const w = new THREE.BoxGeometry(.0002, .0011, yy > .008 ? .0012 : .0024); w.translate(sd * .0074, yy, 0); wi.push(w); }
      mesh('rice_win', merge(wi), M.kuro, g); };
    for (const o of [...R.children]) if (o.isGroup && o.children.some(m => m.name === 'rice_house')) R.remove(o);
    house(.05, -.018, 0, .85); house(.051, .016, .3, .75); house(.073, -.034, -.2, .7); house(.075, -.002, .5, .7); house(.072, .033, .1, .7);
    // road + utility poles with wires
    const road = new THREE.BoxGeometry(.006, .0005, .064); road.translate(.038, .0009, 0); mesh('rice_road', road, M.soil, R);
    const pp = []; const tops = []; for (let k = -3; k <= 3; k++) { const z = k * .0095, c = new THREE.CylinderGeometry(.00012, .00016, .0075, 5); c.translate(.0345, .00375, z); pp.push(c); tops.push(V(.0345, .0072, z)); const arm = new THREE.BoxGeometry(.0016, .00012, .00012); arm.translate(.0345, .0071, z); pp.push(arm); }
    for (const dx of [-.0006, .0006]) pp.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(tops.map(p => p.clone().add(V(dx, -.0003, 0)))), 60, .00004, 3));
    mesh('rice_poles', merge(pp), M.wood, R);
    // kei truck
    { const kt = new THREE.Group(); kt.position.set(.038, .0005, .02); R.add(kt);
      mesh('rice_truck', merge([(() => { const b = new THREE.BoxGeometry(.0016, .0013, .0016); b.translate(0, .0009, -.0012); return b; })(), (() => { const b = new THREE.BoxGeometry(.0016, .0006, .0026); b.translate(0, .0006, .0009); return b; })()]), M.white, kt);
      mesh('rice_wheels', merge([[-.0007, -.0012], [.0007, -.0012], [-.0007, .0015], [.0007, .0015]].map(([x, z]) => { const w = new THREE.CylinderGeometry(.0003, .0003, .0002, 10); w.rotateZ(Math.PI / 2); w.translate(x, .0003, z); return w; })), M.bogie, kt); }
    // forest edge behind the fields + persimmon trees
    const fe = [], pm = [];
    for (let i = 0; i < 700; i++) { const x = rr(-.07, .09), z = rr(-.06, .05); if (Math.abs(x) < .044 && Math.abs(z) < .034) continue; if (x > .03 && x < .088 && z > -.046 && z < .046) continue; const y = ly(x, z); if (y === null) continue; const s = rr(.0018, .0028); fe.push({p: [x, y - .0003, z], s: [s, s * rr(1.6, 2.2), s], ry: rr(0, 6), c: CON[Math.floor(rnd() * 4)]}); }
    for (const [x, z] of [[.056, -.002], [.055, .022], [.074, -.012], [.03, -.028]]) { if (ly(x, z) === null) continue; const s = rr(.0034, .0042); pm.push({p: [x, ly(x, z) - .0003, z], s: [s, s * 1.2, s], ry: rr(0, 6), c: ['#6D8F4A', '#7FA052'][Math.floor(rnd() * 2)]}); }
    inst('rice_forest', coniferGeo(), M.tree, fe, R); inst('rice_trees', broadGeo(), M.tree, pm, R);
    const fr = []; for (const [x, z] of [[.056, -.002], [.055, .022], [.074, -.012]]) for (let k = 0; k < 7; k++) { const f = new THREE.SphereGeometry(.00028, 6, 4); f.translate(x + rr(-.0016, .0016), rr(.0028, .0046), z + rr(-.0016, .0016)); fr.push(f); }
    mat('kaki', {color: '#E27A2C', roughness: .5}); mesh('rice_kaki', merge(fr), M.kaki, R);
    // scarecrow
    { const sc = [new THREE.CylinderGeometry(.0001, .0001, .004, 4)]; sc[0].translate(.006, .003, .006); const arm = new THREE.BoxGeometry(.0026, .00012, .00012); arm.translate(.006, .0042, .006); sc.push(arm);
      const hd = new THREE.SphereGeometry(.00045, 8, 6); hd.translate(.006, .0053, .006); sc.push(hd); const hat = new THREE.ConeGeometry(.0008, .0005, 10); hat.translate(.006, .0059, .006); sc.push(hat); mesh('rice_scarecrow', merge(sc), M.straw, R); }
  }

  return tick;
}
