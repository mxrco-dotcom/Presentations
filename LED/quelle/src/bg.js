// The living background: a white circuit-board landscape full of parts, an LED matrix wall,
// an RGB ring, an LED strip and seven-segment displays.
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {M, mat, tex, mesh, inst, M4, rnd, rr, POS} from './kit.js';

const ZONES = [
  [-11, 6, -4.5, 3.6],                 // hero breadboard + battery
  [POS.chip[0] - 5, POS.chip[0] + 5, POS.chip[2] - 5, POS.chip[2] + 5],
  [POS.smd[0] - 5.5, POS.smd[0] + 5.5, POS.smd[2] - 5.5, POS.smd[2] + 5.5],
  [POS.bulbs[0] - 7, POS.bulbs[0] + 7, POS.bulbs[2] - 3.4, POS.bulbs[2] + 3.4],
  [POS.color[0] - 4.8, POS.color[0] + 4.8, POS.color[2] - 3.6, POS.color[2] + 3.6],
  [-17, 25, -37, -31.4],               // LED matrix wall
  [-25, -17, -6, 2],                   // RGB ring
];
const free = (x, z, pad = 0) => !ZONES.some(([a, b, c, d]) => x > a - pad && x < b + pad && z > c - pad && z < d + pad);

function pcbTexture() {
  return tex(2048, 2048, (c, w, h) => {
    c.fillStyle = '#0D1018'; c.fillRect(0, 0, w, h);
    // faint glass-fibre weave
    c.globalAlpha = .06; c.fillStyle = '#3a4560';
    for (let y = 0; y < h; y += 6) c.fillRect(0, y, w, 1);
    for (let x = 0; x < w; x += 6) c.fillRect(x, 0, 1, h);
    c.globalAlpha = 1;
    // copper traces under the white solder mask (soft gold) — 45° routing
    c.lineCap = 'round'; c.lineJoin = 'round';
    for (let i = 0; i < 260; i++) {
      c.strokeStyle = rnd() < .8 ? 'rgba(190,132,64,.42)' : 'rgba(91,123,255,.35)'; c.lineWidth = rnd() < .85 ? 3 + rnd() * 3 : 10;
      let x = rnd() * w, y = rnd() * h; c.beginPath(); c.moveTo(x, y);
      for (let k = 0; k < 4; k++) { const d = [[1, 0], [0, 1], [1, 1], [1, -1], [-1, 0], [0, -1]][Math.floor(rnd() * 6)]; const L = 40 + rnd() * 260; x += d[0] * L; y += d[1] * L; c.lineTo(x, y); }
      c.stroke();
      c.fillStyle = 'rgba(214,160,80,.75)'; c.beginPath(); c.arc(x, y, 6, 0, 7); c.fill();
    }
    // pads and silkscreen labels
    c.font = '600 22px monospace'; c.fillStyle = 'rgba(235,240,255,.32)';
    const names = ['R', 'C', 'D', 'U', 'LED', 'Q', 'L', 'J'];
    for (let i = 0; i < 160; i++) { const x = rnd() * w, y = rnd() * h; c.fillText(names[Math.floor(rnd() * names.length)] + Math.floor(1 + rnd() * 99), x, y);
      if (rnd() < .4) { c.strokeStyle = 'rgba(235,240,255,.22)'; c.lineWidth = 2; c.strokeRect(x - 6, y + 8, 40 + rnd() * 60, 24 + rnd() * 30); } }
    c.fillStyle = 'rgba(214,160,80,.6)';
    for (let i = 0; i < 400; i++) { const x = rnd() * w, y = rnd() * h; c.fillRect(x, y, 10 + rnd() * 8, 6 + rnd() * 6); }
  }, [5, 5]);
}

export function buildWorld(world, U) {
  mat('pcb', {color: 0xffffff, roughness: .5, metalness: .1, map: pcbTexture()});
  mat('pcbEdge', {color: 0x1A1F2B, roughness: .7});
  mat('smdBlack', {color: 0x22252B, roughness: .45});
  mat('capTan', {color: 0xC8AE84, roughness: .55});
  mat('icBody', {color: 0x1D1F24, roughness: .55});
  mat('icPin', {color: 0xD3D7DD, metalness: 1, roughness: .25});
  mat('elAlu', {color: 0xDADDE2, metalness: .9, roughness: .3});
  mat('elSleeve', {color: 0x22326E, roughness: .4});
  mat('via', {color: 0xD8C07A, metalness: 1, roughness: .3});
  mat('header', {color: 0x18191D, roughness: .5});
  mat('ledLit', {color: 0xffffff, toneMapped: false});
  mat('ledOff', {color: 0x1E222C, roughness: .35});
  mat('matrixFrame', {color: 0x171B24, roughness: .45, metalness: .3});
  mat('matrixBoard', {color: 0x07080C, roughness: .7});
  mat('ringBoard', {color: 0x121620, roughness: .5});
  mat('stripBase', {color: 0x161A22, roughness: .4});
  mat('segOff', {color: 0x101217, roughness: .5});
  mat('xtal', {color: 0xE3E6EA, metalness: 1, roughness: .2});
  mat('usb', {color: 0xC9CED6, metalness: 1, roughness: .28});
  // basic materials keep a slightly different name for the lit LEDs
  const lit = new THREE.MeshBasicMaterial({color: 0xffffff, toneMapped: false}); lit.name = 'ledEmit'; M.ledEmit = lit;

  const bg = new THREE.Group(); bg.name = 'bgRoot'; world.add(bg);
  // the board itself
  mesh('bg_pcb', new THREE.BoxGeometry(96, .16, 80), [M.pcbEdge, M.pcbEdge, M.pcb, M.pcbEdge, M.pcbEdge, M.pcbEdge], bg, [0, -.08, -6]).castShadow = false;

  // ---- scattered SMD parts ----
  const resB = [], resC = [], capB = [], capC = [], vias = [], leds = [], ledCols = [];
  const pal = [0x2433FF, 0x2433FF, 0x19C37D, 0xFF2030, 0xFFB01A, 0xffffff, 0x00A6FF];
  for (let i = 0; i < 5200; i++) {
    const x = rr(-46, 46), z = rr(-38, 32); if (!free(x, z, .4)) continue;
    const ry = rnd() < .5 ? 0 : Math.PI / 2, k = rnd();
    if (k < .34) { resB.push(M4([x, .05, z], [0, ry, 0])); const dx = Math.cos(ry) * .085, dz = -Math.sin(ry) * .085; resC.push(M4([x + dx, .05, z + dz], [0, ry, 0]), M4([x - dx, .05, z - dz], [0, ry, 0])); }
    else if (k < .62) { capB.push(M4([x, .055, z], [0, ry, 0])); const dx = Math.cos(ry) * .085, dz = -Math.sin(ry) * .085; resC.push(M4([x + dx, .05, z + dz], [0, ry, 0]), M4([x - dx, .05, z - dz], [0, ry, 0])); }
    else if (k < .74) { leds.push(M4([x, .06, z], [0, ry, 0])); ledCols.push(new THREE.Color(pal[Math.floor(rnd() * pal.length)])); }
    else vias.push(M4([x, .004, z]));
  }
  inst('bg_res', new THREE.BoxGeometry(.13, .07, .125), M.smdBlack, bg, resB);
  inst('bg_cap', new THREE.BoxGeometry(.13, .09, .125), M.capTan, bg, capB);
  inst('bg_term', new THREE.BoxGeometry(.04, .085, .13), M.tin, bg, resC);
  inst('bg_via', new THREE.CylinderGeometry(.05, .05, .012, 10, 1, true), M.via, bg, vias);
  const ledPk = inst('bg_ledPkg', new THREE.BoxGeometry(.22, .1, .16), M.ledOff, bg, leds);
  const ledTop = inst('bg_ledLit', new THREE.CylinderGeometry(.055, .055, .02, 12), M.ledEmit, bg, leds.map(m => m.clone().multiply(new THREE.Matrix4().makeTranslation(0, .055, 0))), ledCols);
  U.bgLeds = {mesh: ledTop, base: ledCols.map(c => c.clone()), n: leds.length};

  // ---- ICs (SOIC + QFP) with real pins ----
  const icB = [], pins = [], qB = [], dots = [];
  for (let i = 0; i < 520; i++) {
    const x = rr(-44, 44), z = rr(-25, 30); if (!free(x, z, 1.2)) continue;
    const ry = Math.floor(rnd() * 4) * Math.PI / 2, c = Math.cos(ry), s = Math.sin(ry);
    const rot = (dx, dz) => [x + dx * c + dz * s, z - dx * s + dz * c];
    if (rnd() < .78) { // SOIC-8/14/16
      const n = [4, 7, 8][Math.floor(rnd() * 3)], L = n * .127 + .1;
      icB.push(M4([x, .09, z], [0, ry, 0], [L, 1, 1]));
      for (let j = 0; j < n; j++) for (const sd of [-1, 1]) { const [px, pz] = rot(-L / 2 + .1 + j * .127, sd * .33); pins.push(M4([px, .04, pz], [0, ry, 0])); }
      const [dx, dz] = rot(-L / 2 + .12, -.12); dots.push(M4([dx, .181, dz]));
    } else { // QFP-64
      const L = 1.0; qB.push(M4([x, .09, z], [0, ry, 0]));
      for (let j = 0; j < 16; j++) for (let sd = 0; sd < 4; sd++) { const t = -L / 2 + .09 + j * .055; const [px, pz] = sd === 0 ? rot(t, -.6) : sd === 1 ? rot(t, .6) : sd === 2 ? rot(-.6, t) : rot(.6, t);
        pins.push(M4([px, .04, pz], [0, ry + (sd > 1 ? Math.PI / 2 : 0), 0], [.45, 1, .6])); }
      const [dx, dz] = rot(-L / 2 + .15, -L / 2 + .15); dots.push(M4([dx, .181, dz]));
    }
  }
  inst('bg_ic', new RoundedBoxGeometry(1, .17, .5, 2, .02), M.icBody, bg, icB);
  inst('bg_qfp', new RoundedBoxGeometry(1, .17, 1, 2, .02), M.icBody, bg, qB);
  inst('bg_pin', new THREE.BoxGeometry(.05, .05, .2), M.icPin, bg, pins);
  inst('bg_icDot', new THREE.CylinderGeometry(.03, .03, .005, 12), M.ledOff, bg, dots);

  // ---- electrolytic capacitors, crystals, pin headers ----
  const el = [], elTop = [], xt = [], hd = [], hp = [];
  for (let i = 0; i < 260; i++) {
    const x = rr(-44, 44), z = rr(-25, 30); if (!free(x, z, 1)) continue;
    const k = rnd();
    if (k < .45) { const r = .3 + rnd() * .35, h = .5 + rnd() * 1.1; el.push(M4([x, h / 2, z], [0, 0, 0], [r, h, r])); elTop.push(M4([x, h + .002, z], [0, rnd() * 3, 0], [r, 1, r])); }
    else if (k < .65) xt.push(M4([x, .17, z], [0, Math.floor(rnd() * 2) * Math.PI / 2, 0]));
    else { const n = 4 + Math.floor(rnd() * 12), ry = Math.floor(rnd() * 2) * Math.PI / 2; hd.push(M4([x, .125, z], [0, ry, 0], [n, 1, 1]));
      for (let j = 0; j < n; j++) { const o = (-n / 2 + .5 + j) * .254; hp.push(M4([x + Math.cos(ry) * o, .5, z - Math.sin(ry) * o])); } }
  }
  inst('bg_el', new THREE.CylinderGeometry(1, 1, 1, 40, 1), M.elSleeve, bg, el);
  const topTex = tex(256, 256, (c, w, h) => { c.fillStyle = '#DADDE2'; c.fillRect(0, 0, w, h); c.strokeStyle = '#9aa1ab'; c.lineWidth = 10; c.beginPath(); c.moveTo(40, 128); c.lineTo(216, 128); c.moveTo(128, 40); c.lineTo(128, 216); c.stroke(); c.fillStyle = '#2433FF'; c.fillRect(0, 0, 40, h); });
  mat('elTop', {color: 0xffffff, metalness: .8, roughness: .35, map: topTex});
  inst('bg_elTop', new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2), M.elTop, bg, elTop);
  inst('bg_xtal', new RoundedBoxGeometry(1.1, .34, .45, 4, .16), M.xtal, bg, xt);
  inst('bg_header', new RoundedBoxGeometry(.254, .25, .254, 1, .02), M.header, bg, hd);
  inst('bg_hpin', new THREE.BoxGeometry(.064, 1, .064), M.gold, bg, hp);

  // ---- LED matrix wall (64 × 32 pixels, 5 mm pitch) scrolling text ----
  const mw = new THREE.Group(); mw.name = 'bg_matrixRoot'; mw.position.set(4, 0, -34); bg.add(mw);
  const MX = 64, MY = 32, P = .5;
  mesh('bg_mframe', new RoundedBoxGeometry(MX * P + 1.2, MY * P + 1.2, .9, 4, .2), M.matrixFrame, mw, [0, MY * P / 2 + 1.6, 0]);
  mesh('bg_mboard', new THREE.BoxGeometry(MX * P + .2, MY * P + .2, .1), M.matrixBoard, mw, [0, MY * P / 2 + 1.6, .47]);
  for (const x of [-12, 12]) mesh('bg_mleg', new RoundedBoxGeometry(1.2, 2.2, 2.4, 3, .2), M.matrixFrame, mw, [x, 1.1, 0]);
  const px = []; for (let j = 0; j < MY; j++) for (let i = 0; i < MX; i++) px.push(M4([(i - MX / 2 + .5) * P, 1.6 + (MY - j - .5) * P, .53], [Math.PI / 2, 0, 0]));
  const pxm = inst('bg_mpx', new THREE.SphereGeometry(.17, 10, 4, 0, Math.PI * 2, 0, Math.PI / 2), M.ledEmit, mw, px, px.map(() => new THREE.Color(0x2a2c33)));
  U.matrix = {mesh: pxm, MX, MY};
  // ---- RGB ring (24 LEDs) ----
  const ring = new THREE.Group(); ring.name = 'bg_ringRoot'; ring.position.set(-21, 0, -2); bg.add(ring);
  const rs = new THREE.Shape(); rs.absarc(0, 0, 3.4, 0, Math.PI * 2, false); const rh = new THREE.Path(); rh.absarc(0, 0, 2.6, 0, Math.PI * 2, true); rs.holes.push(rh);
  mesh('bg_ringPcb', new THREE.ExtrudeGeometry(rs, {depth: .16, bevelEnabled: false, curveSegments: 96}), M.ringBoard, ring, [0, .16, 0], [-Math.PI / 2, 0, 0]);
  const rl = [], rlt = []; for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; rl.push(M4([Math.cos(a) * 3, .24, Math.sin(a) * 3], [0, -a, 0])); rlt.push(M4([Math.cos(a) * 3, .32, Math.sin(a) * 3], [0, -a, 0])); }
  inst('bg_ringPkg', new RoundedBoxGeometry(.5, .16, .5, 2, .04), M.ppa, ring, rl);
  U.ring = inst('bg_ringLit', new THREE.CylinderGeometry(.18, .18, .03, 20), M.ledEmit, ring, rlt, rlt.map(() => new THREE.Color(0xffffff)));
  // ---- LED strip snaking along the front edge ----
  const sp = []; for (let i = 0; i <= 200; i++) { const u = i / 200; sp.push(new THREE.Vector3(-40 + u * 80, .03, 15 + Math.sin(u * 9) * 1.6)); }
  const sc = new THREE.CatmullRomCurve3(sp);
  const N = 120, sb = [], st = [];
  for (let i = 0; i < N; i++) { const u = i / (N - 1), p = sc.getPointAt(u), t = sc.getTangentAt(u), ry = Math.atan2(-t.z, t.x); sb.push(M4([p.x, .14, p.z], [0, ry, 0])); st.push(M4([p.x, .23, p.z], [0, ry, 0])); }
  mesh('bg_strip', new THREE.TubeGeometry(sc, 600, .3, 4, false), M.stripBase, bg, [0, -.18, 0], null, [1, .35, 1]).castShadow = false;
  inst('bg_stripPkg', new RoundedBoxGeometry(.5, .16, .5, 2, .04), M.ppa, bg, sb);
  U.strip = inst('bg_stripLit', new THREE.CylinderGeometry(.19, .19, .03, 20), M.ledEmit, bg, st, st.map(() => new THREE.Color(0xffffff)));
  // ---- seven-segment displays (show the current in mA) ----
  U.seg = [];
  const segG = new RoundedBoxGeometry(.5, .06, .1, 2, .03);
  for (const [x, z, n] of [[4.6, -2.3, 3]]) {
    const g = new THREE.Group(); g.name = 'bg_segRoot'; g.position.set(x, 0, z); bg.add(g);
    mesh('bg_segBody', new RoundedBoxGeometry(n * .95 + .3, .7, 1.5, 3, .06), M.matrixFrame, g, [0, .35, 0]);
    for (let d = 0; d < n; d++) {
      const ox = (d - (n - 1) / 2) * .95, list = [];
      const S7 = [[0, .5, 0], [.3, .25, 1], [.3, -.25, 1], [0, -.5, 0], [-.3, -.25, 1], [-.3, .25, 1], [0, 0, 0]];
      for (const [sx, sz, v] of S7) list.push(M4([ox + sx, .71, -sz * 1.1], [0, v ? Math.PI / 2 : 0, 0]));
      U.seg.push(inst('bg_seg', segG, M.ledEmit, g, list, list.map(() => new THREE.Color(0x3a3d44))));
    }
  }
}
