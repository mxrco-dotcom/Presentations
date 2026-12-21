// shared helpers for the procedural LED lab
import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';

let seed = 11;
export const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
export const rr = (a, b) => a + (b - a) * rnd();
export const setSeed = s => { seed = s; };

export const M = {}; // all materials by name
export function mat(name, o) {
  const phys = o.physical; delete o.physical;
  const m = phys ? new THREE.MeshPhysicalMaterial(o) : new THREE.MeshStandardMaterial(o);
  m.name = name; M[name] = m; return m;
}
export function tex(w, h, draw, rep) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); }
  return t;
}
export function mesh(name, geo, m, parent, pos, rot, scl) {
  const o = new THREE.Mesh(geo, m); o.name = name; o.castShadow = true; o.receiveShadow = true;
  if (pos) o.position.set(...pos); if (rot) o.rotation.set(...rot);
  if (scl != null) o.scale.set(...(Array.isArray(scl) ? scl : [scl, scl, scl]));
  parent.add(o); return o;
}
// instanced mesh from a list of matrices (+ optional colours)
export function inst(name, geo, m, parent, list, colors) {
  const im = new THREE.InstancedMesh(geo, m, list.length); im.name = name; im.castShadow = false; im.receiveShadow = true;
  list.forEach((mx, i) => im.setMatrixAt(i, mx));
  if (colors) colors.forEach((c, i) => im.setColorAt(i, c));
  im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere(); parent.add(im); return im;
}
const _o = new THREE.Object3D();
export function M4(p, r = [0, 0, 0], s = [1, 1, 1]) {
  _o.position.set(...p); _o.rotation.set(...r); _o.scale.set(...(Array.isArray(s) ? s : [s, s, s])); _o.updateMatrix(); return _o.matrix.clone();
}
// merge everything below a group into one mesh per material
export function mergeGroup(group, name) {
  group.updateMatrixWorld(true); const inv = group.matrixWorld.clone().invert(), by = new Map(), kill = [];
  group.traverse(o => { if (!o.isMesh || o.isInstancedMesh || Array.isArray(o.material) || o.userData.keep) return;
    const g = o.geometry.clone().applyMatrix4(inv.clone().multiply(o.matrixWorld));
    const gg = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(gg.attributes)) if (!['position', 'normal', 'uv'].includes(k)) gg.deleteAttribute(k);
    if (!gg.attributes.uv) gg.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(gg.attributes.position.count * 2), 2));
    (by.get(o.material) || by.set(o.material, []).get(o.material)).push(gg); kill.push(o); });
  kill.forEach(o => o.parent.remove(o));
  for (const [m, gs] of by) mesh(name + '_' + m.name, mergeGeometries(gs), m, group);
}
// radial glow sprite texture
const glowCache = {};
export function glowTex(col) {
  if (glowCache[col]) return glowCache[col];
  return glowCache[col] = tex(256, 256, (g) => {
    const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    gr.addColorStop(0, col + 'ff'); gr.addColorStop(.18, col + 'aa'); gr.addColorStop(.45, col + '33'); gr.addColorStop(1, col + '00');
    g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  });
}
export function glow(name, col, parent, pos, size, op = .9) {
  const m = new THREE.SpriteMaterial({map: glowTex(col), transparent: true, depthWrite: false, opacity: op, blending: THREE.AdditiveBlending});
  m.name = 'glow' + col; const s = new THREE.Sprite(m); s.name = name; s.position.set(...pos); s.scale.set(size, size, 1);
  s.userData.nobox = true; s.userData.op0 = op; parent.add(s); return s;
}
// lathe helper: profile [[r,y],...]
export const lathe = (pts, seg = 64) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);
// tube along points
export const tube = (pts, r, seg = 64, rs = 10) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), seg, r, rs, false);

export const POS = {
  hero: [0, 0, 0], chip: [11, 0, -7], smd: [-12.5, 0, 4], bulbs: [12, 0, 7.5], color: [-6.5, 0, -10.5], battery: [-7.4, 0, -2.6],
};
