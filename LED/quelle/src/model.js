// Procedural 3D "LED lab": hero 5 mm LED on a breadboard circuit, magnified chip, SMD white LED,
// colour LEDs, light bulbs. Units: 1 = 1 cm (real sizes for the hero and the circuit).
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {M, mat, tex, mesh, inst, M4, rr, rnd, glow, lathe, tube, mergeGroup, POS} from './kit.js';
export {POS};
import {buildWorld} from './bg.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const PITCH = .254;


function materials() {
  mat('epoxy', {physical: true, color: 0xC8D2FF, roughness: .02, metalness: 0, transparent: true, opacity: .5, clearcoat: 1, clearcoatRoughness: .02, ior: 1.5, envMapIntensity: 1.6, depthWrite: false, side: THREE.DoubleSide});
  mat('epoxyRed', {physical: true, color: 0xE8212E, roughness: .18, transparent: true, opacity: .72, clearcoat: 1, clearcoatRoughness: .05, emissive: 0xE8212E, emissiveIntensity: 0});
  mat('epoxyAmber', {physical: true, color: 0xFFB01A, roughness: .18, transparent: true, opacity: .72, clearcoat: 1, clearcoatRoughness: .05, emissive: 0xFFB01A, emissiveIntensity: 0});
  mat('epoxyGreen', {physical: true, color: 0x19C37D, roughness: .18, transparent: true, opacity: .72, clearcoat: 1, clearcoatRoughness: .05, emissive: 0x19C37D, emissiveIntensity: 0});
  mat('epoxyBlue', {physical: true, color: 0x3348FF, roughness: .18, transparent: true, opacity: .72, clearcoat: 1, clearcoatRoughness: .05, emissive: 0x3348FF, emissiveIntensity: 0});
  mat('leadframe', {color: 0xD9DCE2, metalness: 1, roughness: .22});
  mat('cup', {color: 0xF2F4F7, metalness: 1, roughness: .08});
  mat('dieBlue', {color: 0x1B2BFF, emissive: 0x3D55FF, emissiveIntensity: .2, roughness: .35, metalness: .2});
  mat('dieRed', {color: 0xB0101C, emissive: 0xFF2030, emissiveIntensity: .2, roughness: .35});
  mat('dieAmber', {color: 0xB57A00, emissive: 0xFFB01A, emissiveIntensity: .2, roughness: .35});
  mat('dieGreen', {color: 0x0C8A55, emissive: 0x19E08A, emissiveIntensity: .2, roughness: .35});
  mat('gold', {color: 0xE8B64A, metalness: 1, roughness: .2});
  mat('tin', {color: 0xC9CDD2, metalness: .9, roughness: .3});
  mat('bbBody', {color: 0xE2E4E8, roughness: .55});
  mat('bbHole', {color: 0x2A2D33, roughness: .8});
  mat('bbClip', {color: 0xB9BEC6, metalness: .8, roughness: .35});
  mat('resBody', {color: 0xE9D4A8, roughness: .5});
  mat('wireRed', {color: 0xE0262F, roughness: .45});
  mat('wireBlack', {color: 0x1A1C20, roughness: .45});
  mat('wireBlue', {color: 0x2433FF, roughness: .45});
  mat('batBody', {color: 0xE6E8EC, roughness: .35, metalness: .2});
  mat('batSteel', {color: 0xC8CCD2, metalness: 1, roughness: .25});
  mat('clipPlastic', {color: 0x2B2E35, roughness: .55});
  mat('flow', {color: 0x2433FF, emissive: 0x2433FF, emissiveIntensity: .9, roughness: .3});
  // chip exhibit
  mat('pedestal', {color: 0xC9CDD6, roughness: .7});
  mat('acrylic', {physical: true, color: 0xffffff, roughness: .05, transparent: true, opacity: .28, clearcoat: 1, depthWrite: false});
  mat('sapphire', {physical: true, color: 0xBFD6FF, roughness: .1, transparent: true, opacity: .42, clearcoat: 1, depthWrite: false});
  mat('nGaN', {physical: true, color: 0x7C90FF, roughness: .25, transparent: true, opacity: .3, depthWrite: false, side: THREE.DoubleSide});
  mat('pGaN', {physical: true, color: 0xFF8A50, roughness: .25, transparent: true, opacity: .3, depthWrite: false, side: THREE.DoubleSide});
  mat('mqwA', {color: 0x5A3CFF, roughness: .3, transparent: true, opacity: .75, emissive: 0x5A3CFF, emissiveIntensity: .25});
  mat('mqwB', {color: 0xD8DCF5, roughness: .3, transparent: true, opacity: .6});
  mat('ito', {physical: true, color: 0xE8F7F1, roughness: .1, transparent: true, opacity: .5, depthWrite: false});
  mat('padGold', {color: 0xF0BE50, metalness: 1, roughness: .18});
  mat('atomGa', {color: 0x7E8596, roughness: .35, metalness: .2});
  mat('atomN', {color: 0x6E86FF, roughness: .4});
  mat('donor', {color: 0x2433FF, emissive: 0x2433FF, emissiveIntensity: .35, roughness: .3});
  mat('acceptor', {color: 0xFF6A1A, emissive: 0xFF6A1A, emissiveIntensity: .3, roughness: .3});
  mat('bond', {color: 0xB8BDC8, roughness: .5});
  mat('electron', {color: 0x2433FF, emissive: 0x3B4CFF, emissiveIntensity: 1.2, roughness: .25});
  mat('hole', {color: 0xFF5A1A, emissive: 0xFF5A1A, emissiveIntensity: .8, roughness: .3});
  mat('photon', {color: 0x2433FF, emissive: 0x2E40FF, emissiveIntensity: 1.1, roughness: .3, transparent: true});
  mat('zone', {color: 0xFFFFFF, transparent: true, opacity: .0, depthWrite: false, emissive: 0xffffff, emissiveIntensity: .3, side: THREE.DoubleSide});
  // smd exhibit
  mat('ppa', {color: 0xFBFBF8, roughness: .45});
  mat('ppaInner', {color: 0xFFFFFF, roughness: .15, metalness: .05});
  mat('silverPad', {color: 0xE4E7EC, metalness: 1, roughness: .12});
  mat('phosphor', {physical: true, color: 0xFFD21A, roughness: .45, transparent: true, opacity: .82, emissive: 0xFFC21A, emissiveIntensity: .15, depthWrite: false});
  mat('lightBlue', {color: 0x4F63FF, transparent: true, opacity: .16, depthWrite: false, side: THREE.DoubleSide, emissive: 0x4F63FF, emissiveIntensity: .6});
  mat('lightWhite', {color: 0xFFFFFF, transparent: true, opacity: .22, depthWrite: false, side: THREE.DoubleSide, emissive: 0xFFF8E8, emissiveIntensity: .8});
  // bulbs
  mat('glass', {physical: true, color: 0xffffff, roughness: .02, transparent: true, opacity: .2, clearcoat: 1, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 1.8});
  mat('frost', {physical: true, color: 0xFFFFFF, roughness: .6, transparent: true, opacity: .78, emissive: 0xFFFFFF, emissiveIntensity: .05});
  mat('brass', {color: 0xD7C28A, metalness: 1, roughness: .28});
  mat('insulator', {color: 0x15161A, roughness: .25});
  mat('filament', {color: 0xFFB060, emissive: 0xFF9A30, emissiveIntensity: 2.2, roughness: .4});
  mat('moly', {color: 0x9097A0, metalness: 1, roughness: .3});
  mat('stemGlass', {physical: true, color: 0xF0FFF8, roughness: .05, transparent: true, opacity: .45, depthWrite: false});
  mat('ledBody', {color: 0xF4F4F1, roughness: .5});
  mat('alu', {color: 0xD0D4DA, metalness: .85, roughness: .32});
  mat('mcpcb', {color: 0xF2F2EE, roughness: .4});
  mat('socket', {color: 0xF1EFEA, roughness: .45});
  mat('heat', {color: 0xFF7A1A, emissive: 0xFF7A1A, emissiveIntensity: .6, transparent: true, opacity: .5, depthWrite: false});
  mat('lightCone', {color: 0xffffff, transparent: true, opacity: .16, depthWrite: false, side: THREE.DoubleSide});
}

// ---------- a classic 5 mm LED (origin = bottom of the flange) ----------
function makeLED(prefix, epoxyName, dieName, glowCol, legLen = .5) {
  const g = new THREE.Group(); g.name = prefix + 'Root';
  // epoxy body: flange + cylinder + dome
  const prof = [[0, 0], [.285, 0], [.29, .006], [.29, .094], [.284, .1], [.252, .1], [.25, .108]];
  for (let i = 0; i <= 24; i++) prof.push([.25, .108 + (.61 - .108) * i / 24]);
  for (let i = 1; i <= 40; i++) { const a = i / 40 * Math.PI / 2; prof.push([Math.max(.0005, .25 * Math.cos(a)), .61 + .25 * Math.sin(a)]); }
  const dome = lathe(prof, 160);
  // flat side of the flange marks the cathode (−x)
  const p = dome.attributes.position;
  for (let i = 0; i < p.count; i++) if (p.getY(i) < .101 && p.getX(i) < -.262) p.setX(i, -.262);
  dome.computeVertexNormals();
  const em = M[epoxyName].clone(), dm = M[dieName].clone();
  const body = mesh(prefix + '_epoxy', dome, em, g); body.userData.epoxy = true; body.renderOrder = 5; body.castShadow = false;
  // lead frame inside: cathode post with reflector cup, anode post
  const cat = new THREE.Group(), ano = new THREE.Group(); g.add(cat, ano);
  mesh(prefix + '_postK', new RoundedBoxGeometry(.06, .34, .028, 2, .006), M.leadframe, cat, [-.07, .17, 0]);
  mesh(prefix + '_cup', lathe([[.0, .0], [.045, .0], [.05, .004], [.085, .075], [.092, .08], [.098, .072], [.06, -.01], [.0, -.012]], 72), M.cup, cat, [-.07, .335, 0]);
  mesh(prefix + '_postA', new RoundedBoxGeometry(.05, .36, .028, 2, .006), M.leadframe, ano, [.08, .18, 0]);
  mesh(prefix + '_anvil', new RoundedBoxGeometry(.11, .03, .035, 2, .008), M.leadframe, ano, [.095, .36, 0]);
  const die = mesh(prefix + '_die', new RoundedBoxGeometry(.03, .018, .03, 2, .003), dm, cat, [-.07, .345, 0]); die.userData.die = true;
  mesh(prefix + '_glue', new THREE.CylinderGeometry(.022, .026, .006, 24), M.tin, cat, [-.07, .337, 0]);
  // gold bond wire
  mesh(prefix + '_bond', tube([[-.07, .355, 0], [-.05, .47, 0], [.02, .52, 0], [.08, .44, 0], [.095, .377, 0]], .0028, 72, 8), M.gold, g);
  mesh(prefix + '_ball', new THREE.SphereGeometry(.006, 12, 8), M.gold, g, [-.07, .356, 0]);
  // legs (bend out to the breadboard pitch, anode a bit longer with a little kink)
  const L = legLen;
  mesh(prefix + '_legK', tube([[-.07, .02, 0], [-.07, -.08, 0], [-.11, -.16, 0], [-PITCH / 2, -.24, 0], [-PITCH / 2, -L - .2, 0]], .021, 80, 8), M.leadframe, cat);
  mesh(prefix + '_legA', tube([[.08, .02, 0], [.08, -.06, 0], [.1, -.12, 0], [.13, -.16, 0], [PITCH / 2, -.22, 0], [PITCH / 2, -L - .2, 0]], .021, 80, 8), M.leadframe, ano);
  // the glow when the LED is on
  const gl = glow(prefix + '_glow', glowCol, g, [0, .5, 0], 1.6, 0); gl.userData.ledGlow = true;
  g.userData = {die, body, glow: gl, cat, ano};
  return g;
}

// ---------- breadboard ----------
function breadboard(name, parent, cols, pos) {
  const g = new THREE.Group(); g.name = name + 'Root'; g.position.set(...pos); parent.add(g);
  const W = cols * PITCH + .6, D = 5.5, H = .85;
  const top = tex(2048, 1380, (c, w, h) => {
    c.fillStyle = '#F7F7F4'; c.fillRect(0, 0, w, h);
    const sx = w / W, sz = h / D;
    c.fillStyle = '#E4E5E0'; c.fillRect(0, h / 2 - .15 * sz, w, .3 * sz);
    const rail = (z, col) => { c.fillStyle = col; c.fillRect(.4 * sx, (z + D / 2) * sz - 2, w - .8 * sx, 4); };
    rail(-2.05, '#E0262F'); rail(-2.62, '#2433FF'); rail(2.05, '#E0262F'); rail(2.62, '#2433FF');
    c.fillStyle = '#5B616B'; c.font = '600 26px monospace'; c.textAlign = 'center';
    for (let k = 0; k < cols; k += 5) c.fillText(String(k + 1), ((k - (cols - 1) / 2) * PITCH + W / 2) * sx, (D / 2 - .277 - 4 * PITCH - .28) * sz);
    'abcde'.split('').forEach((l, r) => c.fillText(l, .22 * sx, (D / 2 - .277 - (4 - r) * PITCH) * sz + 9));
    'fghij'.split('').forEach((l, r) => c.fillText(l, .22 * sx, (D / 2 + .277 + r * PITCH) * sz + 9));
    c.fillStyle = '#E0262F'; c.font = '700 40px monospace'; c.fillText('+', W * sx - .25 * sx, (D / 2 - 2.05) * sz + 13);
    c.fillStyle = '#2433FF'; c.fillText('−', W * sx - .25 * sx, (D / 2 - 2.62) * sz + 13);
  });
  const bodyMat = M.bbBody.clone(); bodyMat.name = 'bbTop'; bodyMat.map = top; M.bbTop = bodyMat;
  mesh(name + '_body', new RoundedBoxGeometry(W, H, D, 4, .08), [M.bbBody, M.bbBody, bodyMat, M.bbBody, M.bbBody, M.bbBody], g, [0, H / 2, 0]);
  const holes = [];
  const zs = [];
  for (let r = 0; r < 5; r++) { zs.push(-.277 - r * PITCH, .277 + r * PITCH); }
  for (let k = 0; k < cols; k++) for (const z of zs) holes.push(M4([(k - (cols - 1) / 2) * PITCH, H + .001, z]));
  for (const rz of [-2.05, -2.62, 2.05, 2.62]) for (let k = 1; k < cols - 1; k++) if (k % 6 !== 0) holes.push(M4([(k - (cols - 1) / 2) * PITCH, H + .001, rz + (rz < 0 ? .14 : -.14)]));
  inst(name + '_holes', new THREE.BoxGeometry(.085, .004, .085), M.bbHole, g, holes);
  // feet
  for (const x of [-W / 2 + .4, W / 2 - .4]) for (const z of [-D / 2 + .4, D / 2 - .4]) mesh(name + '_foot', new THREE.CylinderGeometry(.18, .2, .06, 20), M.bbHole, g, [x, -.02, z]);
  return {g, W, D, H, colX: k => (k - (cols - 1) / 2) * PITCH, rowZ: r => (r < 5 ? -.277 - (4 - r) * PITCH : .277 + (r - 5) * PITCH)};
}

// ---------- axial resistor with colour bands (270 Ω: red, violet, brown, gold) ----------
function resistor(name, parent, a, b, y) {
  const g = new THREE.Group(); g.name = name; parent.add(g);
  const bandTex = tex(512, 64, (c, w, h) => {
    c.fillStyle = '#E9D4A8'; c.fillRect(0, 0, w, h);
    [['#D0202A', .26], ['#7A2BD6', .38], ['#6B3A1A', .5], ['#C9A24A', .76]].forEach(([col, u]) => { c.fillStyle = col; c.fillRect(u * w - 18, 0, 36, h); });
  });
  bandTex.wrapS = THREE.RepeatWrapping;
  const rm = M.resBody.clone(); rm.name = 'resBands'; rm.map = bandTex; M.resBands = rm;
  // body profile along y, rotated to lie along the a→b direction
  const prof = [[0, -.33], [.08, -.33], [.115, -.3], [.12, -.24], [.105, -.18], [.1, -.1], [.1, .1], [.105, .18], [.12, .24], [.115, .3], [.08, .33], [0, .33]];
  const geo = lathe(prof, 48);
  // remap uv.y to body length for the band texture
  const uv = geo.attributes.uv, ps = geo.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (ps.getY(i) + .33) / .66, uv.getX(i));
  const mid = V((a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2), dir = V(b[0] - a[0], 0, b[1] - a[1]).normalize();
  const body = mesh(name + '_body', geo, rm, g, [mid.x, mid.y, mid.z]);
  body.quaternion.setFromUnitVectors(V(0, 1, 0), dir);
  for (const [end, s] of [[a, -1], [b, 1]]) {
    const e = mid.clone().addScaledVector(dir, s * .33);
    const k = [end[0] - dir.x * s * .03, end[1] - dir.z * s * .03];
    mesh(name + '_leg', tube([[e.x, y, e.z], [e.x + dir.x * s * .12, y, e.z + dir.z * s * .12], [k[0], y - .06, k[1]], [end[0], y - .2, end[1]], [end[0], .55, end[1]]], .016, 40, 8), M.tin, g);
  }
  return g;
}

// ---------- 9 V battery with snap clip ----------
function battery(parent, pos) {
  const g = new THREE.Group(); g.name = 'team_batRoot'; g.position.set(...pos); parent.add(g);
  const L = 4.85, Wd = 2.65, H = 1.75; // lying flat, terminals toward +x
  const lab = tex(1024, 512, (c, w, h) => {
    const gr = c.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, '#ECEEF2'); gr.addColorStop(.62, '#ECEEF2'); gr.addColorStop(.62, '#2433FF'); gr.addColorStop(1, '#2433FF');
    c.fillStyle = gr; c.fillRect(0, 0, w, h);
    c.fillStyle = '#111318'; c.font = '800 190px sans-serif'; c.textBaseline = 'middle'; c.fillText('9V', 70, h / 2 + 6);
    c.font = '600 44px monospace'; c.fillText('ALKALINE · 6LR61', 76, h / 2 + 130);
    c.fillStyle = 'rgba(255,255,255,.85)'; c.font = '700 64px monospace'; c.fillText('+', w - 180, h / 2 - 90); c.fillText('−', w - 180, h / 2 + 100);
  });
  const lm = M.batBody.clone(); lm.name = 'batLabel'; lm.map = lab; lm.color.set(0xffffff); M.batLabel = lm;
  mesh('team_batBody', new RoundedBoxGeometry(L, H, Wd, 6, .14), [M.batBody, M.batBody, lm, M.batBody, M.batBody, M.batBody], g, [0, H / 2, 0]);
  mesh('team_batCap', new RoundedBoxGeometry(.08, H - .06, Wd - .06, 2, .03), M.batSteel, g, [L / 2 + .01, H / 2, 0]);
  // terminals: + (round) and − (hexagon)
  mesh('team_batPlus', new THREE.CylinderGeometry(.28, .3, .3, 40), M.batSteel, g, [L / 2 + .18, H / 2, -.63], [0, 0, Math.PI / 2]);
  mesh('team_batMinus', new THREE.CylinderGeometry(.42, .42, .26, 6), M.batSteel, g, [L / 2 + .16, H / 2, .63], [0, 0, Math.PI / 2]);
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; mesh('team_batFin', new THREE.BoxGeometry(.24, .05, .14), M.batSteel, g, [L / 2 + .26, H / 2 + Math.cos(a) * .3, .63 + Math.sin(a) * .3], [a, 0, 0]); }
  // snap clip
  mesh('team_clip', new RoundedBoxGeometry(.45, H * .82, Wd * .92, 4, .1), M.clipPlastic, g, [L / 2 + .55, H / 2, 0]);
  for (const z of [-.63, .63]) mesh('team_clipRing', new THREE.TorusGeometry(.26, .05, 10, 32), M.batSteel, g, [L / 2 + .33, H / 2, z], [0, Math.PI / 2, 0]);
  return g;
}

export function buildLab() {
  materials();
  const world = new THREE.Group(); world.name = 'world';
  const U = world.userData; U.anchor = {}; U.ticks = [];

  // ===== hero LED on the breadboard circuit =====
  const team = new THREE.Group(); team.name = 'teamRoot'; world.add(team);
  const bb = breadboard('team_bb', team, 30, [0, 0, 0]);
  const hero = makeLED('led', 'epoxy', 'dieBlue', '#3D55FF', .55);
  hero.position.set(0, bb.H + .55, bb.rowZ(2)); world.add(hero);
  U.hero = hero; U.anchor.die = V(-.07, bb.H + .55 + .345, bb.rowZ(2)); U.anchor.top = V(0, bb.H + .55 + .86, bb.rowZ(2));
  U.anchor.lens = V(.16, bb.H + .55 + .72, bb.rowZ(2)); U.anchor.legA = V(PITCH / 2, bb.H + .18, bb.rowZ(2)); U.anchor.legK = V(-PITCH / 2, bb.H + .14, bb.rowZ(2));
  U.anchor.cup = V(-.15, bb.H + .55 + .38, bb.rowZ(2)); U.anchor.bond = V(.03, bb.H + .55 + .52, bb.rowZ(2));
  // the resistor: from the anode column (k=15, row a) to the + rail
  const kA = 15, kK = 14, xA = bb.colX(kA), xK = bb.colX(kK);
  const kR = 19, xR = bb.colX(kR), zA = bb.rowZ(0), zB = bb.rowZ(1), zC = bb.rowZ(2), RP = -2.05 + .14, RM = -2.62 + .14;
  resistor('team_res', team, [xA, zB], [xR, zB], bb.H + .3);
  U.anchor.res = V((xA + xR) / 2, bb.H + .32, zB);
  // flat pre-bent jumper wires (hug the board like a real kit)
  const flat = (x, z0, z1, h = .09) => [[x, bb.H - .2, z0], [x, bb.H + h * .7, z0], [x, bb.H + h, z0 + (z1 > z0 ? .12 : -.12)], [x, bb.H + h, z1 + (z1 > z0 ? -.12 : .12)], [x, bb.H + h * .7, z1], [x, bb.H - .2, z1]];
  const jR = flat(xR, zA, RP), jK = flat(xK, zA, RM, .1);
  mesh('team_jR', tube(jR, .045, 80, 10), M.wireRed, team);
  mesh('team_jK', tube(jK, .045, 80, 10), M.wireBlack, team);
  // battery + snap wires to the rails
  const xr = bb.colX(3), xk = bb.colX(5);
  const bat = battery(team, POS.battery);
  const bp = POS.battery, tx = bp[0] + 4.85 / 2 + .78;
  const wR = [[tx, .9, bp[2] - .45], [tx + .8, .95, bp[2] - .4], [tx + 1.8, 1.4, -2.3], [xr - .3, bb.H + .45, RP], [xr, bb.H + .12, RP], [xr, bb.H - .2, RP]];
  const wK = [[tx, .8, bp[2] + .45], [tx + 1, .7, bp[2] + .2], [tx + 2.2, 1.2, -2.6], [xk - .4, bb.H + .45, RM], [xk, bb.H + .12, RM], [xk, bb.H - .2, RM]];
  mesh('team_wR', tube(wR, .05, 120, 10), M.wireRed, team);
  mesh('team_wK', tube(wK, .05, 120, 10), M.wireBlack, team);
  for (const w of [wR, wK, jR, jK]) for (const e of [0, 5]) if (w !== wR && w !== wK || e === 5) mesh('team_tip', new THREE.CylinderGeometry(.034, .034, .3, 12), M.tin, team, [w[e][0], bb.H + .02, w[e][2]]);
  // current path for the flow particles (conventional current: + → resistor → LED → − )
  const ledY = bb.H + .55, y0 = bb.H + .06;
  const path = [...wR.slice(0, 5), [xR, y0, RP], [xR, bb.H + .12, RP - .2], [xR, bb.H + .12, zA + .15], [xR, y0, zA], [xR, y0, zB], [xR, bb.H + .3, zB],
    [xA, bb.H + .3, zB], [xA, y0, zB], [xA, y0, zC], [PITCH / 2, ledY - .2, zC], [.09, ledY + .37, zC], [.02, ledY + .52, zC], [-.07, ledY + .35, zC], [-.07, ledY - .1, zC], [-PITCH / 2, y0, zC],
    [xK, y0, zA], [xK, bb.H + .13, zA - .15], [xK, bb.H + .13, RM + .2], [xK, y0, RM], [xk, y0, RM], ...wK.slice(0, 4).reverse()];
  const curve = new THREE.CatmullRomCurve3(path.map(p => V(...p)), false, 'centripetal', .2);
  const NF = 140, flow = new THREE.InstancedMesh(new THREE.SphereGeometry(.03, 12, 8), M.flow, NF); flow.name = 'team_flow'; flow.userData.nobox = true; flow.frustumCulled = false;
  team.add(flow);
  U.flow = {curve, mesh: flow, n: NF};
  U.stops = {bat: V(tx, 1.1, bp[2]), res: U.anchor.res, led: U.anchor.lens, pn: U.anchor.die, light: U.anchor.top};

  // ===== colour LEDs on a second breadboard =====
  const cRoot = new THREE.Group(); cRoot.name = 'colorRoot'; world.add(cRoot);
  const bb2 = breadboard('color_bb', cRoot, 22, POS.color);
  U.colorLEDs = [];
  [['epoxyRed', 'dieRed', '#FF2030'], ['epoxyAmber', 'dieAmber', '#FFB01A'], ['epoxyGreen', 'dieGreen', '#19E08A'], ['epoxyBlue', 'dieBlue', '#3D55FF']].forEach(([e, d, col], i) => {
    const l = makeLED('color', e, d, col, .55); const x = POS.color[0] + bb2.colX(3 + i * 5) + PITCH / 2;
    l.position.set(x, bb2.H + .55, POS.color[2] + bb2.rowZ(2)); cRoot.add(l); U.colorLEDs.push(l);
    // a soft cone of coloured light above it
    const cm = M.lightCone.clone(); cm.name = 'cone' + i; cm.color.set(col); M['cone' + i] = cm;
    const cone = mesh('color_cone', new THREE.CylinderGeometry(1.1, .2, 3.2, 48, 1, true), cm, l, [0, .86 + 1.6, 0]); cone.userData.nobox = true; cone.castShadow = false; cone.userData.cone = true;
    l.userData.cone = cone;
  });
  U.anchor.colors = U.colorLEDs.map(l => l.position.clone().add(V(0, .9, 0)));

  // ===== magnified chip exhibit =====
  buildChip(world, U);
  // ===== SMD white LED exhibit =====
  buildSMD(world, U);
  // ===== light bulbs =====
  buildBulbs(world, U);
  // ===== the living background: white PCB city, LED matrix, rings, strips =====
  buildWorld(world, U);
  return world;
}

// ---------------- magnified semiconductor chip (cross-section) ----------------
function buildChip(world, U) {
  const root = new THREE.Group(); root.name = 'chipRoot'; root.position.set(...POS.chip); world.add(root);
  mesh('chip_ped', new RoundedBoxGeometry(8, 1.4, 8, 6, .25), M.pedestal, root, [0, .7, 0]);
  mesh('chip_plate', new RoundedBoxGeometry(7.2, .12, 7.2, 3, .05), M.acrylic, root, [0, 1.46, 0]).userData.nobox = true;
  const base = 1.52, Wd = 5.2, Dp = 5.2;
  const st = new THREE.Group(); st.name = 'chip_stack'; st.position.y = base; root.add(st);
  // sapphire substrate with patterned cones (PSS)
  mesh('chip_sapph', new THREE.BoxGeometry(Wd, .7, Dp), M.sapphire, st, [0, .35, 0]).renderOrder = 2;
  const cones = []; for (let i = 0; i < 26; i++) for (let j = 0; j < 26; j++) cones.push(M4([-Wd / 2 + .1 + i * .2, .76, -Dp / 2 + .1 + j * .2]));
  inst('chip_pss', new THREE.ConeGeometry(.07, .12, 14), M.sapphire, st, cones);
  // n-GaN (full width), active zone + p-GaN only on the left (mesa), n-pad on the exposed step
  const nH = 1.1, ny0 = .7, xm = 1.4; // mesa edge
  const nBox = mesh('chip_n', new THREE.BoxGeometry(Wd, nH, Dp), M.nGaN, st, [0, ny0 + nH / 2, 0]); nBox.renderOrder = 3;
  const pG = new THREE.Group(); pG.name = 'chip_pStack'; st.add(pG); U.pStack = pG;
  const pW = xm + Wd / 2, pX = (-Wd / 2 + xm) / 2, y1 = ny0 + nH;
  for (let i = 0; i < 9; i++) mesh('chip_mqw', new THREE.BoxGeometry(pW, .028, Dp), i % 2 ? M.mqwB : M.mqwA, pG, [pX, y1 + .014 + i * .03, 0]);
  const pH = .7, py0 = y1 + .27;
  const pBox = mesh('chip_p', new THREE.BoxGeometry(pW, pH, Dp), M.pGaN, pG, [pX, py0 + pH / 2, 0]); pBox.renderOrder = 3;
  mesh('chip_ito', new THREE.BoxGeometry(pW, .05, Dp), M.ito, pG, [pX, py0 + pH + .025, 0]);
  // finger electrodes + p-pad
  for (let i = 0; i < 4; i++) mesh('chip_finger', new RoundedBoxGeometry(pW - .5, .06, .08, 2, .02), M.padGold, pG, [pX, py0 + pH + .08, -1.95 + i * 1.3]);
  mesh('chip_pPad', new THREE.CylinderGeometry(.45, .45, .2, 48), M.padGold, pG, [pX - .4, py0 + pH + .15, 0]);
  mesh('chip_nPad', new THREE.CylinderGeometry(.4, .4, .2, 48), M.padGold, st, [(xm + Wd / 2) / 2, y1 + .1, 0]);
  // gold bond wires leaving the pads
  mesh('chip_wireP', tube([[pX - .4, py0 + pH + .25, 0], [pX - .6, py0 + pH + 1.4, -.3], [pX - 1.8, py0 + pH + 2.1, -1.2]], .035, 40, 8), M.gold, pG);
  mesh('chip_wireN', tube([[(xm + Wd / 2) / 2, y1 + .2, 0], [2.3, y1 + 1.6, .4], [3.4, y1 + 2.4, 1.4]], .035, 40, 8), M.gold, st);
  // crystal lattice: atoms (Ga/N, donors in n, acceptors in p) + bonds
  const ga = [], nn = [], dn = [], ac = [], bonds = [];
  const sp = .26;
  const addLayer = (x0, x1, yA, ny, doping, list) => {
    for (let ix = 0; x0 + .13 + ix * sp < x1 - .05; ix++) for (let iz = 0; -Dp / 2 + .13 + iz * sp < Dp / 2 - .05; iz++) for (let iy = 0; iy < ny; iy++) {
      const x = x0 + .13 + ix * sp, z = -Dp / 2 + .13 + iz * sp, y = yA + iy * sp;
      const odd = (ix + iz + iy) % 2;
      const r = rnd();
      if (r < .035) (doping === 'n' ? dn : ac).push(M4([x, y, z], [0, 0, 0], .075 / .05));
      else (odd ? nn : ga).push(M4([x, y, z], [0, 0, 0], odd ? .8 : 1));
      if (x + sp < x1 - .05) bonds.push(M4([x + sp / 2, y, z], [0, 0, Math.PI / 2], [1, sp, 1]));
      if (z + sp < Dp / 2 - .05) bonds.push(M4([x, y, z + sp / 2], [Math.PI / 2, 0, 0], [1, sp, 1]));
      if (iy < ny - 1) bonds.push(M4([x, y + sp / 2, z], [0, 0, 0], [1, sp, 1]));
      list && list.push([x, y, z]);
    }
  };
  addLayer(-Wd / 2, Wd / 2, ny0 + .14, 4, 'n');
  const gaP = [], nnP = [], acP = [], bondsP = [];
  { const save = [ga.length, nn.length, ac.length, bonds.length];
    addLayer(-Wd / 2, xm, py0 + .1, 2, 'p');
    gaP.push(...ga.splice(save[0])); nnP.push(...nn.splice(save[1])); acP.push(...ac.splice(save[2])); bondsP.push(...bonds.splice(save[3])); }
  const ico = new THREE.IcosahedronGeometry(.05, 1), bondG = new THREE.CylinderGeometry(.012, .012, 1, 6, 1, true);
  inst('chip_ga', ico, M.atomGa, st, ga); inst('chip_nAt', ico, M.atomN, st, nn); inst('chip_donor', ico, M.donor, st, dn); inst('chip_bond', bondG, M.bond, st, bonds);
  inst('chip_gaP', ico, M.atomGa, pG, gaP); inst('chip_nAtP', ico, M.atomN, pG, nnP); inst('chip_acc', ico, M.acceptor, pG, acP); inst('chip_bondP', bondG, M.bond, pG, bondsP);
  // depletion zone (pn junction) — a glowing sheet between the layers
  const zone = mesh('chip_zone', new THREE.BoxGeometry(pW + .02, .3, Dp + .02), M.zone, st, [pX, y1 + .13, 0]); zone.userData.nobox = true; zone.renderOrder = 4;
  // charge carriers: electrons (n) and holes (p) travel in pairs to the junction and recombine → photon
  const NE = 64, eM = new THREE.InstancedMesh(new THREE.SphereGeometry(.085, 20, 14), M.electron, NE); eM.name = 'chip_e'; eM.frustumCulled = false; st.add(eM);
  const hM = new THREE.InstancedMesh(new THREE.TorusGeometry(.085, .028, 10, 28), M.hole, NE); hM.name = 'chip_h'; hM.frustumCulled = false; pG.add(hM);
  const NP = 22, wave = [];
  for (let i = 0; i <= 120; i++) { const u = i / 120; wave.push(V(Math.sin(u * Math.PI * 6) * .2 * Math.sin(u * Math.PI), u * 2.2, 0)); }
  const phG = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(wave), 160, .07, 8, false);
  const phM = new THREE.InstancedMesh(phG, M.photon, NP); phM.name = 'chip_ph'; phM.frustumCulled = false; st.add(phM);
  const carriers = [];
  for (let i = 0; i < NE; i++) carriers.push({x: -Wd / 2 + .35 + rnd() * (pW - .7), z: -Dp / 2 + .35 + rnd() * (Dp - .7), ph: rnd(), sp: .18 + rnd() * .12, j: rnd() * 6});
  U.chip = {root, st, pG, zone, eM, hM, phM, carriers, NE, NP, y1, ny0, py0, pH, photons: [], xm};
  U.anchor.nLayer = V(POS.chip[0] - 2.2, base + ny0 + .5, POS.chip[2] + Dp / 2);
  U.anchor.pLayer = V(POS.chip[0] - 2.2, base + py0 + .45, POS.chip[2] + Dp / 2);
  U.anchor.junction = V(POS.chip[0] - 1.2, base + y1 + .13, POS.chip[2] + Dp / 2);
  U.anchor.nPad = V(POS.chip[0] + 1.95, base + y1 + .2, POS.chip[2]);
  U.anchor.photon = V(POS.chip[0] - .6, base + py0 + pH + 1.2, POS.chip[2]);
}

// ---------------- SMD white LED (5050 package, magnified 12×) ----------------
function buildSMD(world, U) {
  const root = new THREE.Group(); root.name = 'smdRoot'; root.position.set(...POS.smd); world.add(root);
  mesh('smd_ped', new RoundedBoxGeometry(9, 1.2, 9, 6, .25), M.pedestal, root, [0, .6, 0]);
  const S = 1.2, base = 1.2; // 12× : 5 mm → 6 units
  const g = new THREE.Group(); g.position.y = base; root.add(g);
  // housing with round cavity
  const sh = new THREE.Shape(); const w = 5 * S / 2, r = .25;
  sh.moveTo(-w + r, -w); sh.lineTo(w - .7, -w); sh.lineTo(w, -w + .7); sh.lineTo(w, w - r); sh.quadraticCurveTo(w, w, w - r, w); sh.lineTo(-w + r, w); sh.quadraticCurveTo(-w, w, -w, w - r); sh.lineTo(-w, -w + r); sh.quadraticCurveTo(-w, -w, -w + r, -w);
  const hole = new THREE.Path(); hole.absarc(0, 0, 2.1 * S, 0, Math.PI * 2, true); sh.holes.push(hole);
  const hGeo = new THREE.ExtrudeGeometry(sh, {depth: 1.6 * S, bevelEnabled: true, bevelSize: .05, bevelThickness: .05, bevelSegments: 3, curveSegments: 96});
  mesh('smd_housing', hGeo, M.ppa, g, [0, 0, 0], [-Math.PI / 2, 0, 0]);
  // reflective cavity wall (cone) + floor with lead frame pads
  mesh('smd_wall', lathe([[1.7 * S, .25], [2.1 * S, 1.6 * S - .02]], 96), M.ppaInner, g);
  mesh('smd_floor', new THREE.CylinderGeometry(1.75 * S, 1.75 * S, .22, 96), M.ppa, g, [0, .14, 0]);
  [[-1.05, 0], [0, 0], [1.05, 0]].forEach(([x], i) => mesh('smd_pad', new RoundedBoxGeometry(.9 * S, .05, 2.8 * S, 2, .02), M.silverPad, g, [x * S, .27, 0]));
  // three blue chips with bond wires
  U.smdDies = []; const sdm = M.dieBlue.clone();
  [-1.05, 0, 1.05].forEach((x, i) => {
    const d = mesh('smd_die', new RoundedBoxGeometry(.6, .22, .6, 2, .03), sdm, g, [x * S, .4, -.5 * S]); U.smdDies.push(d);
    mesh('smd_bondA', tube([[x * S - .15, .52, -.5 * S], [x * S - .2, 1.2, .1], [x * S - .25, .3, .9 * S]], .022, 40, 6), M.gold, g);
    mesh('smd_bondB', tube([[x * S + .15, .52, -.5 * S], [x * S + .35, 1.1, -1], [x * S + .3, .3, -1.6 * S]], .022, 40, 6), M.gold, g);
  });
  // J-leads on two sides
  for (const s of [-1, 1]) for (const x of [-1.6, 0, 1.6]) {
    mesh('smd_lead', new RoundedBoxGeometry(.9, .12, .7, 2, .04), M.silverPad, g, [x * S, .06, s * (w + .3)]);
    mesh('smd_leadUp', new RoundedBoxGeometry(.9, .7, .12, 2, .04), M.silverPad, g, [x * S, .35, s * (w + .02)]);
  }
  // yellow phosphor (silicone + phosphor) filling the cavity — lifts off on its slide
  const ph = new THREE.Group(); ph.name = 'smd_phRoot'; g.add(ph);
  const phm = mesh('smd_phosphor', lathe([[0, .5], [1.75 * S, .5], [2.08 * S, 1.6 * S - .04], [1.6, 1.6 * S + .02], [0, 1.6 * S + .06]], 96), M.phosphor, ph);
  // phosphor grains
  const grains = []; for (let i = 0; i < 1600; i++) { const a = rnd() * Math.PI * 2, rr2 = Math.sqrt(rnd()) * 1.9 * S, y = .6 + rnd() * 1.3; grains.push(M4([Math.cos(a) * rr2, y, Math.sin(a) * rr2], [rnd() * 3, rnd() * 3, 0], .5 + rnd())); }
  mat('grain', {color: 0xF5B800, roughness: .5, emissive: 0xFFB000, emissiveIntensity: .2});
  inst('smd_grain', new THREE.IcosahedronGeometry(.035, 0), M.grain, ph, grains);
  U.smdPh = ph;
  // light: blue under the phosphor, white above it
  const bl = mesh('smd_blueLight', new THREE.CylinderGeometry(2.3, 1.6, 2.6, 64, 1, true), M.lightBlue, g, [0, 1.9, 0]); bl.userData.nobox = true; bl.castShadow = false;
  const wl = mesh('smd_whiteLight', new THREE.CylinderGeometry(4.6, 2.4, 5.5, 64, 1, true), M.lightWhite, g, [0, 1.92 + 2.75 + .2, 0]); wl.userData.nobox = true; wl.castShadow = false;
  U.smdLights = {bl, wl, glow: glow('smd_glow', '#FFF4D8', g, [0, 2.6, 0], 7, 0)};
  U.anchor.smdChip = V(POS.smd[0] - 1.05 * S, base + .5, POS.smd[2] - .5 * S);
  U.anchor.smdPh = V(POS.smd[0] + 1.6, base + 2.0, POS.smd[2] + 1.2);
}

// ---------------- incandescent bulb vs LED bulb (A60, E27, real size) ----------------
function e27(name, parent, y0) {
  // threaded brass shell (rings by radius modulation) + black glass insulator + foot contact
  const prof = []; const H = 2.3;
  for (let i = 0; i <= 220; i++) { const u = i / 220, y = y0 + .5 + u * H; prof.push([1.32 + .1 * Math.sin(u * Math.PI * 2 * 5.5) * Math.min(1, u * 8, (1 - u) * 8), y]); }
  prof.unshift([1.0, y0 + .5]); prof.push([1.38, y0 + .5 + H]); prof.push([1.36, y0 + .5 + H + .25]);
  mesh(name + '_thread', lathe(prof, 96), M.brass, parent);
  mesh(name + '_ins', lathe([[0, y0 + .05], [.55, y0 + .05], [.75, y0 + .2], [1.0, y0 + .5], [1.0, y0 + .56], [0, y0 + .56]], 64), M.insulator, parent);
  mesh(name + '_tip', lathe([[0, y0 - .06], [.3, y0 - .04], [.38, y0 + .05], [0, y0 + .06]], 48), M.brass, parent);
}
function buildBulbs(world, U) {
  const root = new THREE.Group(); root.name = 'bulbRoot'; root.position.set(...POS.bulbs); world.add(root);
  const socket = (x) => { mesh('bulb_socket', lathe([[0, 0], [2.1, 0], [2.2, .1], [2.2, 2.4], [1.55, 2.5], [1.5, 2.55], [0, 2.55]], 96), M.socket, root, [x, 0, 0]);
    for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; mesh('bulb_rib', new THREE.BoxGeometry(.08, 2.1, .18), M.socket, root, [x + Math.cos(a) * 2.2, 1.2, Math.sin(a) * 2.2], [0, -a, 0]); } };
  // --- incandescent (left) ---
  const gx = -3.6, gb = new THREE.Group(); gb.name = 'bulb_glueh'; gb.position.set(gx, 0, 0); root.add(gb); socket(gx);
  e27('bulb_gE27', gb, 2.0);
  const a60 = [[1.36, 4.8], [1.5, 5.4], [2.1, 6.4], [2.8, 7.6], [3.0, 8.6], [2.85, 9.6], [2.3, 10.4], [1.4, 10.95], [0, 11.15]];
  const glassG = lathe(a60.map(([r, y]) => [r, y]).flatMap((p, i, A) => i ? [[(A[i - 1][0] + p[0]) / 2, (A[i - 1][1] + p[1]) / 2], p] : [p]), 128);
  const gl = mesh('bulb_glass', glassG, M.glass, gb); gl.castShadow = false; gl.renderOrder = 6;
  mesh('bulb_stem', lathe([[1.0, 4.85], [.9, 5.3], [.45, 6.0], [.28, 6.8], [.22, 7.4], [0, 7.5]], 48), M.stemGlass, gb).renderOrder = 4;
  // lead wires + supports + coiled-coil filament
  const fy = 8.6; const coil = [];
  for (let i = 0; i <= 900; i++) { const u = i / 900; const x = -1.0 + 2.0 * u; const a = u * Math.PI * 2 * 60; coil.push(V(x, fy + Math.sin(u * Math.PI) * .25 + Math.cos(a) * .06, Math.sin(a) * .06)); }
  mesh('bulb_filament', new THREE.TubeGeometry(new THREE.CatmullRomCurve3(coil), 3000, .012, 5, false), M.filament, gb);
  mesh('bulb_leadL', tube([[-.12, 6.8, 0], [-.4, 7.6, 0], [-1.0, fy, 0]], .025, 30, 6), M.moly, gb);
  mesh('bulb_leadR', tube([[.12, 6.8, 0], [.4, 7.6, 0], [1.0, fy, 0]], .025, 30, 6), M.moly, gb);
  for (const x of [-.45, 0, .45]) mesh('bulb_support', tube([[0, 7.4, 0], [x * .6, 8.0, .25], [x, fy + .18 * Math.cos(x * 2), 0]], .012, 24, 5), M.moly, gb);
  U.glueh = {glow: glow('bulb_gGlow', '#FFB060', gb, [0, fy, 0], 7, 0)};
  // heat shimmer particles
  const NH = 60, heat = new THREE.InstancedMesh(new THREE.SphereGeometry(.09, 10, 8), M.heat, NH); heat.name = 'bulb_heat'; heat.frustumCulled = false; heat.userData.nobox = true; gb.add(heat);
  U.heat = {mesh: heat, n: NH, p: Array.from({length: NH}, () => ({a: rnd() * 6.3, r: 1 + rnd() * 2.2, ph: rnd(), s: .6 + rnd()}))};
  // --- LED bulb (right) ---
  const lx = 3.6, lb = new THREE.Group(); lb.name = 'bulb_led'; lb.position.set(lx, 0, 0); root.add(lb); socket(lx);
  e27('bulb_lE27', lb, 2.0);
  mesh('bulb_neck', lathe([[1.36, 4.75], [1.5, 4.9], [1.9, 5.8], [2.45, 6.9], [2.6, 7.2], [2.62, 7.35], [0, 7.35]], 96), M.ledBody, lb);
  for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2; mesh('bulb_fin', new RoundedBoxGeometry(.12, 1.9, .5, 2, .04), M.alu, lb, [Math.cos(a) * 2.02, 6.15, Math.sin(a) * 2.02], [0, -a, Math.atan2(.55, 1.9) * 0 - .45 * Math.cos(0)]); }
  mesh('bulb_board', new THREE.CylinderGeometry(2.4, 2.4, .12, 96), M.mcpcb, lb, [0, 7.42, 0]);
  const pkg = []; const yel = [];
  for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2, r = i < 10 ? 1.75 : .8; const aa = i < 10 ? a : (i - 10) / 4 * Math.PI * 2; pkg.push(M4([Math.cos(aa) * r, 7.55, Math.sin(aa) * r], [0, -aa, 0])); yel.push(M4([Math.cos(aa) * r, 7.62, Math.sin(aa) * r], [0, -aa, 0])); }
  inst('bulb_pkg', new RoundedBoxGeometry(.56, .16, .3, 2, .03), M.ppa, lb, pkg);
  inst('bulb_yel', new RoundedBoxGeometry(.42, .04, .2, 2, .015), M.phosphor, lb, yel);
  const dome = new THREE.Group(); dome.name = 'bulb_domeRoot'; lb.add(dome);
  mesh('bulb_dome', lathe([[2.6, 7.3], [2.95, 8.2], [3.0, 8.9], [2.8, 9.8], [2.2, 10.6], [1.3, 11.05], [0, 11.2]].flatMap((p, i, A) => i ? [[(A[i - 1][0] + p[0]) / 2, (A[i - 1][1] + p[1]) / 2], p] : [p]), 128), M.frost, dome);
  U.ledBulb = {dome, glow: glow('bulb_lGlow', '#FFF6E0', lb, [0, 9, 0], 8, 0)};
  U.anchor.glueh = V(POS.bulbs[0] + gx + 1.1, 8.7, POS.bulbs[2]);
  U.anchor.ledbulb = V(POS.bulbs[0] + lx + 1.5, 8.0, POS.bulbs[2]);
}
