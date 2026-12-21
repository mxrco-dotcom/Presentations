import {MP4, WEBM} from './nosleep.js';
import * as THREE from 'three';
import {buildLab, POS} from './model.js';
import {M} from './kit.js';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {EffectComposer} from 'three/examples/jsm/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/examples/jsm/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/examples/jsm/postprocessing/OutputPass.js';
import {gsap} from 'gsap';
import {SplitText} from 'gsap/SplitText';
gsap.registerPlugin(SplitText);

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const stage = $('#stage'), slides = $$('.slide'), N = slides.length;
const R = Math.PI / 180;
const BG = 0x090C14;

// ---------------- stage fit ----------------
let scale = 1, EX = 0, EY = 0, FW = 1920, FH = 1080;
const canvas = $('#gl');
const renderer = new THREE.WebGLRenderer({canvas, antialias: true, powerPreference: 'high-performance'});
let composer = null, bloom = null;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.02;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
function fit() {
  scale = Math.min(innerWidth / 1920, innerHeight / 1080);
  Object.assign(stage.style, {left: (innerWidth - 1920 * scale) / 2 + 'px', top: (innerHeight - 1080 * scale) / 2 + 'px', transform: `scale(${scale})`});
  stage.style.setProperty('--ex', Math.max(0, (innerWidth / scale - 1920) / 2) + 1 + 'px');
  stage.style.setProperty('--ey', Math.max(0, (innerHeight / scale - 1080) / 2) + 1 + 'px');
  EX = Math.max(0, (innerWidth / scale - 1920) / 2); EY = Math.max(0, (innerHeight / scale - 1080) / 2);
  FW = Math.round(1920 + 2 * EX); FH = Math.round(1080 + 2 * EY);
  Object.assign(canvas.style, {left: -EX + 'px', top: -EY + 'px', width: FW + 'px', height: FH + 'px'});
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2) * scale);
  renderer.setSize(FW, FH, false);
  if (composer) { composer.setPixelRatio(renderer.getPixelRatio()); composer.setSize(FW, FH); }
  if (window.__cam) { __cam.aspect = FW / FH; __cam.fov = 2 * Math.atan(Math.tan(15 * R) * FH / 1080) / R; __cam.updateProjectionMatrix(); }
}
addEventListener('resize', fit); fit();
const refit = () => { fit(); setTimeout(fit, 150); setTimeout(fit, 500); };
addEventListener('orientationchange', refit); addEventListener('pageshow', refit);
document.addEventListener('fullscreenchange', refit); document.addEventListener('webkitfullscreenchange', refit);
window.visualViewport?.addEventListener('resize', fit);

// ---------------- 3D ----------------
const scene = new THREE.Scene();
scene.background = new THREE.Color(BG);
scene.fog = new THREE.Fog(BG, 30, 80);
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), .04).texture;
scene.environmentIntensity = .38;
const sun = new THREE.DirectionalLight(0xdfe6ff, 1.5); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, {left: -9, right: 9, top: 9, bottom: -9, near: .5, far: 60});
sun.shadow.bias = -.0004; sun.shadow.normalBias = .02; scene.add(sun, sun.target);
scene.add(new THREE.HemisphereLight(0xaab8ff, 0x10131c, .45));
const fill = new THREE.DirectionalLight(0x6f86ff, .9); fill.position.set(14, 8, -12); scene.add(fill);
const cam = new THREE.PerspectiveCamera(30, 1920 / 1080, .02, 200); window.__cam = cam;
// bloom: only what really glows (LED dies, photons, lit pixels) blooms
composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, cam));
bloom = new UnrealBloomPass(new THREE.Vector2(960, 540), .6, .4, 1.0); composer.addPass(bloom);
composer.addPass(new OutputPass());
fit();

const groups = {};
const GKEY = {led: 'led', team: 'team', color: 'color', chip: 'chip', smd: 'smd', bulb: 'bulb', bg: 'bg'};
let world, W;
function loadModel() {
  world = buildLab(); scene.add(world); world.updateMatrixWorld(true); W = world.userData;
  world.traverse(o => {
    if (!o.isMesh && !o.isSprite) return;
    const k = GKEY[o.name.split('_')[0]] || 'bg';
    (groups[k] ||= {meshes: [], op: 1}).meshes.push(o);
  });
}

// ---------------- camera state & scenes ----------------
const C = {tx: 0, ty: 1.6, tz: -.8, az: 70, el: 18, d: 7, dx: 400, dy: 0, spin: 0, vis: 0,
  power: 0, dome: 1, explode: 0, split: 0, zone: 0, flow: 0, photons: 0, colors: 0, lift: 0, bulbs: 0, ledDome: 0, team: 0, wave: 0};
const ST = {power: 1, dome: 1, explode: 0, split: 0, zone: 0, flow: 0, photons: 0, colors: 0, lift: 0, bulbs: 0, ledDome: 0, team: 0};
const H = [0, 1.62, -.78];
const CH = [POS.chip[0], 3.6, POS.chip[2]];
const SC = {
  hero:      {tgt: [0, 1.75, -.78], d: 6, az: 64, el: 4, dx: 0, dy: -250, power: 1},
  agenda:    {tgt: [1.5, 2, -6], d: 50, az: 76, el: 30, dx: 0, dy: -260, power: 1},
  grund:     {tgt: [0, 1.85, -.78], d: 4.0, az: 104, el: 7, dx: 0, dy: -230, power: 1, spin: .4},
  aufbau:    {tgt: [0, 1.7, -.78], d: 4.8, az: 80, el: 5, dx: 0, dy: -190, power: .35, dome: .14, explode: 1, calls: 'aufbau'},
  chipSplit: {tgt: [CH[0], 4.0, CH[2]], d: 25, az: 178, el: 20, dx: 0, dy: -110, split: 1, power: 0, calls: 'split'},
  chipPN:    {tgt: [CH[0] - .2, 3.3, CH[2]], d: 20, az: 170, el: 12, dx: 0, dy: -120, zone: 1, flow: 1, calls: 'pn'},
  chipLight: {tgt: [CH[0] - .4, 4.3, CH[2]], d: 21, az: 164, el: 16, dx: 0, dy: -130, flow: 1, photons: 1, zone: .5, calls: 'light'},
  color:     {tgt: [POS.color[0] - .2, 2.2, POS.color[2]], d: 17.5, az: 268, el: 18, dx: 0, dy: -150, colors: 1, calls: 'color'},
  white:     {tgt: [POS.smd[0], 3.4, POS.smd[2]], d: 26, az: 118, el: 26, dx: 0, dy: -170, lift: 1, calls: 'white'},
  eff:       {tgt: [POS.bulbs[0], 6.4, POS.bulbs[2]], d: 44, az: 84, el: 10, dx: 0, dy: -150, bulbs: 1, ledDome: 1, calls: 'eff'},
  team:      {tgt: [-3.4, 1.1, -1.6], d: 17, az: 62, el: 34, dx: 330, dy: -120, power: 1, team: 1},
  fazit:     {tgt: [1.5, 2, -4], d: 46, az: 100, el: 26, dx: 560, dy: 0, power: 1, colors: 1, bulbs: 1},
  danke:     {tgt: [0, 1.75, -.78], d: 7.4, az: 52, el: 14, dx: 0, dy: 0, power: 1, spin: 1.2},
  none:      {hide: 1},
};
let curScene = null;
function setScene(name, dur = 1.9) {
  const S = SC[name] || SC.none;
  const wasHidden = !curScene || (SC[curScene] || SC.none).hide; curScene = name;
  if (S.hide) { gsap.to(C, {vis: 0, duration: .5, ease: 'power2.inOut', overwrite: 'auto'}); showCalls(null); return; }
  if (wasHidden) gsap.fromTo(C, {vis: 0}, {vis: 1, duration: 1, delay: .4, ease: 'power2.out', overwrite: 'auto'});
  else gsap.to(C, {vis: 1, duration: .8, overwrite: 'auto'});
  const t = S.tgt;
  const v = {tx: t[0], ty: t[1], tz: t[2], d: S.d, el: S.el, dx: S.dx ?? 430, dy: S.dy ?? 0, spin: S.spin || 0};
  for (const k in ST) v[k] = S[k] ?? (k === 'dome' ? 1 : 0);
  // shortest way round for the azimuth
  let az = S.az; while (az - C.az > 180) az -= 360; while (C.az - az > 180) az += 360; v.az = az;
  gsap.to(C, {...v, duration: dur, ease: 'power3.inOut', overwrite: 'auto'});
  showCalls(S.calls);
}

// ---------------- callouts anchored to 3D points ----------------
const CALLS = {
  aufbau: [['Linse', 'lens', [150, -70]], ['Bonddraht', 'bond', [150, -10]], ['Chip', 'die', [-190, -40]], ['Reflektor', 'cup', [-180, 60]], ['Anode +', 'legA', [140, 50]], ['Kathode −', 'legK', [-150, 70]]],
  split: [['p-Schicht · Löcher', 'pLayer', [-110, -110]], ['n-Schicht · Elektronen', 'nLayer', [-120, 110]]],
  pn: [['pn-Übergang', 'junction', [-140, -90]], ['Pluspol +', 'pPad', [110, -80]], ['Minuspol −', 'nPad', [120, 70]]],
  light: [['Photon', 'photon', [120, -60]], ['pn-Übergang', 'junction', [-140, 80]]],
  color: [['Blau', 'c3', [16, -170]], ['Grün', 'c2', [16, -100]], ['Gelb', 'c1', [16, -170]], ['Rot', 'c0', [16, -100]]],
  white: [['gelber Leuchtstoff', 'smdPh', [-170, -90]], ['blauer Chip', 'smdChip', [-190, 80]]],
  eff: [['Glühlampe · 1 000 h', 'glueh', [-200, -110]], ['LED-Lampe · 25 000 h', 'ledbulb', [60, -170]]],
};
const cl = $('#calls'); let callEls = [];
const tmpV = new THREE.Vector3();
function anchorOf(k) {
  const A = W.anchor;
  if (k[0] === 'c' && k.length === 2) return A.colors[+k[1]];
  if (k === 'pPad') return new THREE.Vector3(POS.chip[0] - 1.2, 1.52 + W.chip.py0 + W.chip.pH + .25, POS.chip[2]);
  return A[k];
}
function showCalls(key) {
  const old = callEls; callEls = [];
  old.forEach(c => gsap.to(c.el, {opacity: 0, duration: .3, onComplete: () => c.el.remove()}));
  if (!key) return;
  CALLS[key].forEach(([label, ak, off], i) => {
    const el = document.createElement('div'); el.className = 'call';
    el.innerHTML = `<svg><line/></svg><i></i><b>${label}</b>`; cl.appendChild(el);
    const c = {k: 0, el, ak, off, line: $('line', el), dot: $('i', el), lab: $('b', el)};
    callEls.push(c);
    gsap.set(c.lab, {clipPath: 'inset(-30% 100% -40% -6%)'}); gsap.set(c.dot, {scale: 0});
    const d = 1.4 + i * .14;
    gsap.set(el, {opacity: 1});
    gsap.fromTo(c.dot, {scale: 0}, {scale: 1, duration: .5, ease: 'back.out(2.4)', delay: d});
    gsap.fromTo(c, {k: 0}, {k: 1, duration: .7, ease: 'power2.inOut', delay: d + .15});
    gsap.fromTo(c.lab, {clipPath: 'inset(-30% 100% -40% -6%)'}, {clipPath: 'inset(-30% -6% -40% -6%)', duration: .7, ease: 'expo.out', delay: d + .6});
  });
}
const screenOf = (p) => { tmpV.copy(p).project(cam); return [(tmpV.x + 1) / 2 * FW - EX, (1 - tmpV.y) / 2 * FH - EY]; };
function drawCalls() {
  for (const c of callEls) {
    const p = livePos(c.ak); if (!p) continue;
    const [x, y] = screenOf(p), k = c.k;
    c.dot.style.transform = `translate(${x}px,${y}px)`;
    const l = c.line; l.setAttribute('x1', x); l.setAttribute('y1', y); l.setAttribute('x2', x + c.off[0] * k); l.setAttribute('y2', y + c.off[1] * k);
    c.lab.style.transform = `translate(${x + c.off[0]}px,${y + c.off[1]}px) translate(${c.off[0] < 0 ? '-100%' : '0'},-50%)`;
  }
}
// anchors that move with the exploded / lifted parts
const lp = new THREE.Vector3();
function livePos(k) {
  const a = anchorOf(k); if (!a) return null; lp.copy(a);
  if (k === 'legA') lp.x += C.explode * .1; if (k === 'legK') lp.x -= C.explode * .1;
  if (k === 'pLayer' || k === 'pPad') lp.y += C.split * 1.6;
  if (k === 'smdPh') lp.y += C.lift * 2.2;
  return lp;
}

// ---------------- per-frame ----------------
const camT = new THREE.Vector3(), camP = new THREE.Vector3(), o3 = new THREE.Object3D(), col = new THREE.Color();
let tBoot = 0;
const MPIX = (() => { // scrolling text for the LED matrix
  const c = document.createElement('canvas'); c.width = 900; c.height = 32; const g = c.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, 900, 32); g.fillStyle = '#fff'; g.font = '800 26px sans-serif'; g.textBaseline = 'middle';
  g.fillText('LED  ·  LICHT  ·  450 nm  ·  pn  ·  ', 4, 17);
  const d = g.getImageData(0, 0, 900, 32).data; const on = new Uint8Array(900 * 32);
  for (let i = 0; i < 900 * 32; i++) on[i] = d[i * 4] > 110 ? 1 : 0;
  let w = 0; for (let x = 899; x >= 0 && !w; x--) for (let y = 0; y < 32; y++) if (on[y * 900 + x]) { w = x + 1; break; }
  return {on, w: w + 30};
})();
const SEG7 = {L: 'fed', E: 'afged', d: 'bcdeg'};
const OFF = new THREE.Color(0x1A1E28);
function drawFrame(t, dt) {
  if (C.spin) C.az += C.spin * dt * 4;
  const az = (C.az + Math.sin(t * .27) * 1.8) * R, el = (C.el + Math.sin(t * .21) * 1.2) * R;
  camT.set(C.tx, C.ty, C.tz);
  camP.set(camT.x - Math.cos(el) * Math.cos(az) * C.d, camT.y + Math.sin(el) * C.d, camT.z + Math.cos(el) * Math.sin(az) * C.d);
  cam.position.copy(camP); cam.lookAt(camT);
  cam.near = Math.max(.02, C.d * .02); cam.far = 220; cam.updateProjectionMatrix();
  cam.setViewOffset(FW, FH, -C.dx, -C.dy, FW, FH);
  // shadow frustum follows the target
  const ss = Math.max(4, Math.min(30, C.d * .55));
  Object.assign(sun.shadow.camera, {left: -ss, right: ss, top: ss, bottom: -ss}); sun.shadow.camera.updateProjectionMatrix();
  sun.target.position.copy(camT); sun.position.set(camT.x - 10, camT.y + 22, camT.z + 12);
  canvas.style.opacity = C.vis;
  const hero = W.hero.userData;
  // --- hero LED: power, transparency, explode ---
  const flick = C.power > .02 && C.power < .98 ? (.75 + .25 * Math.sin(t * 60)) : 1;
  const pw = C.power * flick;
  hero.die.material.emissiveIntensity = .2 + pw * 4.5;
  hero.glow.material.opacity = pw * .75; hero.glow.scale.setScalar(1.3 + pw * .5 + Math.sin(t * 3) * .04);
  hero.body.material.opacity = .5 * C.dome + (1 - C.dome) * .2;
  hero.cat.position.x = -C.explode * .1; hero.ano.position.x = C.explode * .1;
  hero.body.position.y = C.explode * .18;
  // --- colour LEDs ---
  W.colorLEDs.forEach((l, i) => {
    const on = Math.min(1, Math.max(0, C.colors * 1.6 - i * .2));
    const u = l.userData; u.body.material.emissiveIntensity = on * .55; u.die.material.emissiveIntensity = .2 + on * 4;
    u.glow.material.opacity = on * .8; u.cone.material.opacity = on * .2; u.cone.visible = on > .01;
  });
  // --- chip: split layers, carriers, photons ---
  const ch = W.chip;
  ch.pG.position.y = C.split * 1.6;
  M.zone.opacity = C.zone * (.22 + .08 * Math.sin(t * 3));
  const jY = ch.y1 + .13;
  for (let i = 0; i < ch.NE; i++) {
    const q = ch.carriers[i];
    const jig = .03 * (1 - C.flow * .6);
    const f = ((t * q.sp + q.ph) % 1);
    const prog = C.flow * f; // 0..1 travel to the junction
    const ey = ch.ny0 + .15 + (jY - .05 - ch.ny0 - .15) * (C.flow > .01 ? prog / Math.max(C.flow, .001) * C.flow : 0) + Math.sin(t * 3 + q.j) * jig;
    o3.position.set(q.x + Math.sin(t * 2.1 + q.j) * jig, ey, q.z + Math.cos(t * 1.7 + q.j) * jig); o3.rotation.set(0, 0, 0); o3.scale.setScalar(1); o3.updateMatrix(); ch.eM.setMatrixAt(i, o3.matrix);
    const hy = ch.py0 + ch.pH - .15 - (ch.py0 + ch.pH - .15 - (jY + .05)) * (C.flow > .01 ? prog : 0) - ch.y1 * 0 + Math.cos(t * 3 + q.j) * jig;
    o3.position.set(q.x + Math.cos(t * 2.3 + q.j) * jig, hy, q.z + Math.sin(t * 1.9 + q.j) * jig); o3.rotation.set(Math.PI / 2, 0, t + q.j); o3.updateMatrix(); ch.hM.setMatrixAt(i, o3.matrix);
    // recombination: when the pair arrives, launch a photon
    if (C.photons > .5 && f < q.lastF && ch.photons.length < ch.NP) ch.photons.push({x: q.x, z: q.z, t0: t, ry: Math.random() * Math.PI * 2});
    q.lastF = f;
  }
  ch.eM.instanceMatrix.needsUpdate = true; ch.hM.instanceMatrix.needsUpdate = true;
  ch.photons = ch.photons.filter(p => t - p.t0 < 2.2);
  for (let i = 0; i < ch.NP; i++) {
    const p = ch.photons[i];
    if (p) { const a = (t - p.t0) / 2.2; o3.position.set(p.x + Math.sin(p.ry) * a * 1.2, jY + a * 3.4, p.z + Math.cos(p.ry) * a * 1.2); o3.rotation.set(0, p.ry, Math.sin(p.ry) * .4); o3.scale.setScalar(Math.min(1, a * 6) * (1 - a * .4)); }
    else { o3.position.set(0, -50, 0); o3.scale.setScalar(.001); }
    o3.updateMatrix(); ch.phM.setMatrixAt(i, o3.matrix);
  }
  ch.phM.instanceMatrix.needsUpdate = true;
  M.photon.opacity = Math.min(1, C.photons * 1.5);
  // --- SMD: phosphor lifts, blue / white light ---
  W.smdPh.position.y = C.lift * 2.2 + Math.sin(t * 1.4) * .06 * C.lift;
  const sl = W.smdLights; const smdOn = Math.max(C.lift, C.colors * 0);
  const inW = curScene === 'white' ? 1 : 0;
  sl.bl.material.opacity = .2 * smdOn; sl.wl.material.opacity = .22 * (1 - C.lift) * inW;
  sl.glow.material.opacity = .5 * (1 - C.lift) * inW;
  W.smdDies.forEach(d => { d.material.emissiveIntensity = .2 + 4 * smdOn; });
  M.phosphor.opacity = .82 - C.lift * .2;
  // --- bulbs: filament glows, heat rises; LED bulb dome lifts ---
  M.filament.emissiveIntensity = .4 + C.bulbs * 2.6 * (.96 + .04 * Math.sin(t * 40));
  W.glueh.glow.material.opacity = C.bulbs * .7; W.ledBulb.glow.material.opacity = C.bulbs * .55 * (1 - C.ledDome * .6);
  W.ledBulb.dome.position.y = C.ledDome * 2.6;
  const hh = W.heat;
  for (let i = 0; i < hh.n; i++) { const q = hh.p[i]; const a = (t * .25 * q.s + q.ph) % 1;
    o3.position.set(Math.cos(q.a + t * .3) * q.r * (1 + a * .4), 9 + a * 7, Math.sin(q.a + t * .3) * q.r * (1 + a * .4)); o3.rotation.set(0, 0, 0); o3.scale.setScalar(C.bulbs * (1 - a) * 1.6 + .001); o3.updateMatrix(); hh.mesh.setMatrixAt(i, o3.matrix); }
  hh.mesh.instanceMatrix.needsUpdate = true;
  // --- current flow along the circuit ---
  const fl = W.flow;
  for (let i = 0; i < fl.n; i++) { const u = ((i / fl.n) + t * .045) % 1; const p = fl.curve.getPointAt(u);
    o3.position.copy(p); o3.rotation.set(0, 0, 0); o3.scale.setScalar(C.team > .01 ? C.team * (.8 + .2 * Math.sin(t * 6 + i)) : .001); o3.updateMatrix(); fl.mesh.setMatrixAt(i, o3.matrix); }
  fl.mesh.instanceMatrix.needsUpdate = true; fl.mesh.visible = C.team > .01;
  // --- the world lights: power-on ripple from the hero, matrix text, ring, strip ---
  const wave = C.wave; // radius of the power-on ripple
  const bl = W.bgLeds;
  if (bl && (wave < 120 || ((t * 10) | 0) % 2 === 0)) {
    const arr = bl.mesh.instanceMatrix.array;
    for (let i = 0; i < bl.n; i++) { const x = arr[i * 16 + 12], z = arr[i * 16 + 14]; const d = Math.hypot(x, z + .8);
      const on = d < wave ? (.55 + .45 * Math.sin(t * 2 + i * 1.7)) : 0; col.copy(bl.base[i]).multiplyScalar(on).lerp(OFF, on ? 0 : 1); bl.mesh.setColorAt(i, col); }
    bl.mesh.instanceColor.needsUpdate = true;
  }
  const mx = W.matrix; if (mx) {
    const live = wave > 20, off = Math.floor(t * 9) % MPIX.w;
    for (let j = 0; j < mx.MY; j++) for (let i = 0; i < mx.MX; i++) {
      const sx = (i + off) % MPIX.w, on = live && sx < 900 && MPIX.on[j * 900 + sx];
      if (on) col.setHSL(.64 - (i / mx.MX) * .1, 1, .56); else col.set(0x141821);
      mx.mesh.setColorAt(j * mx.MX + i, col);
    }
    mx.mesh.instanceColor.needsUpdate = true;
  }
  if (W.ring) { for (let i = 0; i < 24; i++) { col.setHSL(((i / 24) + t * .15) % 1, 1, wave > 14 ? .55 : .9); if (wave <= 14) col.set(0x1A1E28); W.ring.setColorAt(i, col); } W.ring.instanceColor.needsUpdate = true; }
  if (W.strip) { const n = W.strip.count; for (let i = 0; i < n; i++) { const ph = (i / n * 3 - t * .4) % 1; const on = wave > 18; col.setHSL((ph + 1) % 1, .95, on ? .55 : .92); if (!on) col.set(0x1A1E28); W.strip.setColorAt(i, col); } W.strip.instanceColor.needsUpdate = true; }
  if (W.seg) { const word = 'LEd'; W.seg.forEach((im, d) => { const segs = SEG7[word[d]]; 'abcdefg'.split('').forEach((s, k) => { col.set(segs.includes(s) && wave > 8 ? 0xFF2030 : 0x22262F); im.setColorAt(k, col); }); im.instanceColor.needsUpdate = true; }); }
  // --- group fades: keep only what the slide is about near the camera ---
  if (C.vis > .01 && !window.__noGL) { composer.render(); drawCalls(); }
}

// ---------------- text animation ----------------
const splits = new Map();
function prepSplits() { $$('.a-split').forEach(el => splits.set(el, new SplitText(el, {type: 'lines,chars', mask: 'lines', linesClass: 'ln-m'}))); }
const len = el => { try { return el.getTotalLength(); } catch { return 300; } };
function drawPaths(tl, paths, t0, dur = 1.1, stag = .08) {
  paths.forEach(p => { const l = len(p); p.style.strokeDasharray = `${l} ${l + 60}`; });
  tl.fromTo(paths, {strokeDashoffset: i => len(paths[i]) + 30}, {strokeDashoffset: 0, duration: dur, ease: 'power2.inOut', stagger: stag}, t0);
}
const fmt = (v, f) => { if (f === 'v') return (Math.round(v) / 10).toFixed(1).replace('.', ','); const n = Math.round(v); return f === 'sp' ? String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '\u2009') : String(n); };
function counts(tl, el, t0) {
  $$('.cnt', el).forEach(c => { const to = +c.dataset.to, o = {v: 0};
    tl.fromTo(o, {v: 0}, {v: to, duration: 1.6, ease: 'power3.out', onUpdate: () => c.textContent = fmt(o.v, c.dataset.f)}, t0); });
}
// ---- the title: "LED" as a glowing dot matrix, the dots switch on in a sweep ----
const DM = {pts: null, p: 0};
function dmPrep(cv) {
  const W0 = cv.width, H0 = cv.height, o = document.createElement('canvas'); o.width = W0; o.height = H0;
  const g = o.getContext('2d'); g.fillStyle = '#fff'; g.font = '700 400px SG'; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  g.fillText('LED', W0 / 2, H0 - 22);
  const d = g.getImageData(0, 0, W0, H0).data, st = 15, pts = [];
  for (let y = st / 2; y < H0; y += st) for (let x = st / 2; x < W0; x += st) {
    const on = d[((y | 0) * W0 + (x | 0)) * 4] > 128;
    pts.push({x, y, on, j: Math.random() * .16, tw: Math.random() * 6.28});
  }
  DM.pts = pts; DM.cv = cv; DM.g = cv.getContext('2d');
}
function dmDraw(t = 0) {
  if (!DM.pts) return; const g = DM.g, W0 = DM.cv.width, H0 = DM.cv.height;
  g.clearRect(0, 0, W0, H0);
  for (const q of DM.pts) {
    const edge = Math.min(q.x, W0 - q.x, q.y * 2, (H0 - q.y) * 2) / 160;
    if (!q.on) { g.fillStyle = `rgba(150,165,210,${.09 * Math.min(1, edge)})`; g.beginPath(); g.arc(q.x, q.y, 2.4, 0, 6.29); g.fill(); continue; }
    const lit = Math.max(0, Math.min(1, (DM.p * 1.25 - q.x / W0 - q.j) * 9));
    const fl = lit > 0 && lit < 1 ? (Math.sin(q.tw + t * 50) > 0 ? 1 : .2) : 1;
    if (lit <= 0) { g.fillStyle = 'rgba(150,165,210,.16)'; g.beginPath(); g.arc(q.x, q.y, 3.2, 0, 6.29); g.fill(); continue; }
    g.fillStyle = `rgba(91,123,255,${.22 * lit * fl})`; g.beginPath(); g.arc(q.x, q.y, 9, 0, 6.29); g.fill();
    g.fillStyle = `rgba(${200 + 55 * lit | 0},${215 + 40 * lit | 0},255,${lit * fl})`; g.beginPath(); g.arc(q.x, q.y, 5.4, 0, 6.29); g.fill();
  }
}
function buildIn(s) {
  const tl = gsap.timeline(); let t = .1;
  for (const el of $$('[class*="a-"]', s)) {
    const c = el.classList;
    if (c.contains('a-split')) { const sp = splits.get(el); const n = sp.chars.length;
      tl.fromTo(sp.chars, {yPercent: 145}, {yPercent: 0, duration: 1.05, ease: 'expo.out', stagger: Math.min(.03, .45 / n)}, t); t += .14; }
    else if (c.contains('a-dm')) {
      if (!DM.pts) dmPrep(el);
      tl.fromTo(DM, {p: 0}, {p: 1, duration: 2.2, ease: 'power1.inOut', onUpdate: () => dmDraw(performance.now() / 1000)}, t + .5);
      tl.call(() => { gsap.fromTo(C, {wave: 0}, {wave: 140, duration: 5, ease: 'power1.in'}); }, null, t + 1.2);
      t += .4; }
    else if (c.contains('a-up')) { tl.fromTo(el, {y: 30, opacity: 0}, {y: 0, opacity: 1, duration: .9, ease: 'expo.out'}, t); counts(tl, el, t); t += .1; }
    else if (c.contains('a-meter')) { // the meter display switches on: panel fades in, label types, value counts up
      tl.fromTo(el, {opacity: 0, y: 24}, {opacity: 1, y: 0, duration: .8, ease: 'expo.out'}, t + .1)
        .fromTo($('.lb', el), {clipPath: 'inset(-30% 100% -40% -6%)'}, {clipPath: 'inset(-30% -6% -40% -6%)', duration: .7, ease: 'steps(14)'}, t + .35)
        .fromTo($('.v', el), {opacity: 0}, {opacity: 1, duration: .35, ease: 'steps(4)'}, t + .45);
      counts(tl, el, t + .45); t += .1; }
    else if (c.contains('a-ag')) { tl.fromTo(el, {y: 30, opacity: 0}, {y: 0, opacity: 1, duration: .8, ease: 'expo.out'}, t)
        .call(() => el.classList.add('lit'), null, t + .45); t += .09; }
    else if (c.contains('a-fz')) { tl.fromTo(el, {opacity: 0, x: -30}, {opacity: 1, x: 0, duration: .8, ease: 'expo.out'}, t)
        .fromTo($('em', el), {scale: 0}, {scale: 1, duration: .4, ease: 'back.out(3)'}, t + .2); t += .16; }
    else if (c.contains('a-pill')) { tl.fromTo(el, {opacity: 0, scale: .9}, {opacity: 1, scale: 1, duration: .6, ease: 'expo.out'}, t + .2)
        .fromTo(el, {borderColor: 'rgba(91,123,255,0)'}, {borderColor: 'rgba(91,123,255,1)', duration: .5, ease: 'steps(5)'}, t + .3); t += .1; }
    else if (c.contains('a-li')) { tl.fromTo(el, {y: 16, opacity: 0}, {y: 0, opacity: 1, duration: .6, ease: 'expo.out'}, t); t += .04; }
  }
  if (s.dataset.scene === 'team') routeAnim(tl, t);
  return tl;
}
// Zusammenspiel: the camera follows the current, the stations on the vertical schematic light up
function routeAnim(tl, t0) {
  const stops = $$('.stop'), fillL = $('#rfill'), dotR = $('#rdot');
  tl.set(stops, {opacity: .35}, 0).set(fillL, {scaleY: 0}, 0).set(dotR, {y: 0}, 0).set($$('.stop .o'), {borderColor: 'rgba(242,244,248,.3)', boxShadow: '0 0 0 rgba(0,0,0,0)'}, 0);
  tl.fromTo('#rtrack', {scaleY: 0}, {scaleY: 1, duration: 1.1, ease: 'expo.inOut'}, .2);
  tl.fromTo(stops, {x: -30}, {x: 0, duration: .8, ease: 'expo.out', stagger: .07}, .3);
  stops.forEach(st => drawPaths(tl, $$('svg path,svg rect,svg circle', st), .5, 1, .04));
  const S = W.stops;
  const views = [[S.bat, 13, 58, 30], [S.res, 6.5, 70, 26], [S.led, 4.4, 84, 14], [S.pn, 3.4, 92, 6], [S.light, 9, 70, 16]];
  const Hh = 520, legs = 4; let tt = t0 + .3;
  stops.forEach((st, i) => {
    const [p, d, az, el] = views[i], dur = i ? 1.7 : .9;
    tl.to(C, {tx: p.x, ty: p.y, tz: p.z, d, az, el, dx: 330, dy: -120, duration: dur, ease: 'sine.inOut', overwrite: 'auto'}, tt);
    if (i) tl.to(fillL, {scaleY: i / legs, duration: dur, ease: 'sine.inOut'}, tt).to(dotR, {y: Hh * i / legs, duration: dur, ease: 'sine.inOut'}, tt);
    tt += dur;
    tl.to(st, {opacity: 1, duration: .3}, tt).to($('.o', st), {borderColor: '#7E97FF', boxShadow: '0 0 22px rgba(91,123,255,.7)', duration: .3, ease: 'steps(3)'}, tt);
    if (i === 4) tl.fromTo(C, {power: 0}, {power: 1, duration: .5, ease: 'steps(5)'}, tt - .4);
    tt += .3;
  });
}
function buildOut(s) {
  const tl = gsap.timeline();
  const sp = $$('.a-split', s).flatMap(el => splits.get(el).chars);
  if (sp.length) tl.to(sp, {yPercent: -110, duration: .45, ease: 'power3.in', stagger: .004}, 0);
  tl.to($$('[class*="a-"]:not(.a-split)', s).concat($$('#rtrack,#rfill,#rdot,.stop', s)), {opacity: 0, duration: .4, ease: 'power2.in'}, 0);
  return tl;
}
function resetSlide(s) { gsap.set($$('[class*="a-"], .lb, .v, .o, em', s), {clearProps: 'opacity,transform,clipPath,filter,borderColor,boxShadow'}); $$('.ag', s).forEach(a => a.classList.remove('lit')); }

// ---------------- transitions: five kinds, never the same twice in a row ----------------
// dots = the next slide appears through a growing LED-dot grid · beam = a light line scans downwards ·
// shift = sideways · flicker = the old slide switches off like a failing LED · focus = lens refocus
const TR = ['', 'dots', 'beam', 'shift', 'flicker', 'focus', 'dots', 'beam', 'shift', 'focus', 'flicker', 'dots', 'beam', 'focus'];
const beamEl = $('#beam');
const setMask = (el, r) => { const m = r >= 25 ? 'none' : `radial-gradient(circle at 50% 50%, #000 ${r}px, transparent ${r + .8}px)`;
  el.style.webkitMaskImage = m; el.style.maskImage = m; el.style.webkitMaskSize = el.style.maskSize = '36px 36px'; };
function transition(tl, kind, prev, next, dir, tIn) {
  const k = dir;
  if (kind === 'dots') {
    const o = {r: 0};
    tl.to(prev, {opacity: 0, duration: .5, ease: 'power2.in'}, 0)
      .call(() => setMask(next, 0), null, tIn - .01)
      .to(o, {r: 26, duration: 1.1, ease: 'power2.inOut', onUpdate: () => setMask(next, o.r), onComplete: () => { next.style.webkitMaskImage = next.style.maskImage = ''; }}, tIn);
  } else if (kind === 'beam') {
    const down = k > 0;
    tl.set(beamEl, {visibility: 'visible', y: down ? -10 : 1090}, 0).to(beamEl, {y: down ? 1090 : -10, duration: 1.25, ease: 'power2.inOut'}, 0)
      .set(beamEl, {visibility: 'hidden'}, 1.3)
      .fromTo(prev, {clipPath: 'inset(-20% -20% -20% -20%)'}, {clipPath: down ? 'inset(100% -20% -20% -20%)' : 'inset(-20% -20% 100% -20%)', duration: .62, ease: 'power2.in'}, 0)
      .fromTo(next, {clipPath: down ? 'inset(-20% -20% 100% -20%)' : 'inset(100% -20% -20% -20%)'}, {clipPath: 'inset(-20% -20% -20% -20%)', duration: .72, ease: 'power2.out', onComplete: () => gsap.set(next, {clearProps: 'clipPath'})}, tIn);
  } else if (kind === 'shift') {
    tl.to(prev, {x: -180 * k, opacity: 0, duration: .55, ease: 'power2.in'}, 0)
      .fromTo(next, {x: 220 * k}, {x: 0, duration: 1.1, ease: 'expo.out'}, tIn);
  } else if (kind === 'flicker') {
    [[0, .3], [.07, 1], [.13, .15], [.22, .8], [.3, 0]].forEach(([d, o]) => tl.set(prev, {opacity: o}, d));
    [[0, .7], [.06, .1], [.12, 1], [.2, .4], [.28, 1]].forEach(([d, o]) => tl.set(next, {opacity: o}, tIn + d));
  } else if (kind === 'focus') {
    tl.to(prev, {scale: .96, opacity: 0, filter: 'blur(12px)', duration: .55, ease: 'power2.in'}, 0)
      .fromTo(next, {scale: 1.04, filter: 'blur(14px)'}, {scale: 1, filter: 'blur(0px)', duration: 1, ease: 'expo.out', onComplete: () => gsap.set(next, {clearProps: 'filter'})}, tIn);
  }
}

// ---------------- navigation ----------------
let cur = -1, master = null;
const notes = $('#notes'), ledEls = $$('#leds i');
function go(i, first = false) {
  i = Math.max(0, Math.min(N - 1, i));
  if (i === cur) return;
  if (master) master.progress(1).kill();
  const prev = cur >= 0 ? slides[cur] : null, next = slides[i];
  cur = i;
  master = gsap.timeline();
  setScene(next.dataset.scene, first ? 2.8 : 1.9);
  if (first) { C.power = 0; gsap.to(C, {power: 1, duration: .9, delay: 1.0, ease: 'steps(6)'}); }
  const dir = prev && slides.indexOf(prev) > i ? -1 : 1;
  const tIn = prev ? .55 : .3;
  if (prev) { master.add(buildOut(prev), 0); transition(master, TR[dir > 0 ? i : slides.indexOf(prev)] || 'shift', prev, next, dir, tIn); }
  master.call(() => {
    if (prev) { prev.classList.remove('on'); resetSlide(prev); gsap.set(prev, {clearProps: 'transform,opacity,filter,clipPath'}); prev.style.webkitMaskImage = prev.style.maskImage = ''; }
    next.classList.add('on');
    stage.style.setProperty('--c', next.dataset.c);
    stage.classList.remove('tall', 'side', 'full', 'title'); if (next.dataset.v) stage.classList.add(next.dataset.v);
    ledEls.forEach((l, n) => { l.classList.toggle('past', n < i); l.classList.toggle('cur', n === i); });
  }, null, tIn);
  master.add(buildIn(next), tIn);
  showNotes();
}
function showNotes() {
  const n = window.__NOTES[cur];
  notes.innerHTML = n ? `<h4>${n.head}</h4><div>${n.text}</div><div class="w">${n.w}</div>` : '';
}
const next = () => go(cur + 1), prev = () => go(cur - 1);
addEventListener('keydown', e => {
  if (['ArrowRight', 'ArrowDown', 'PageDown', ' ', 'Enter'].includes(e.key)) { e.preventDefault(); next(); }
  else if (['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace'].includes(e.key)) { e.preventDefault(); prev(); }
  else if (e.key === 'Home') go(0); else if (e.key === 'End') go(N - 1);
  else if (e.key === 'n' || e.key === 'N') notes.classList.toggle('on');
  else if (e.key === 'f' || e.key === 'F') fs();
});
let px = 0, py = 0, lpT = 0, lpDone = false, fsTried = false;
addEventListener('pointerdown', e => {
  px = e.clientX; py = e.clientY; lpDone = false; clearTimeout(lpT);
  lpT = setTimeout(() => { lpDone = true; notes.classList.toggle('on'); }, 700);
});
addEventListener('pointermove', e => { if (Math.abs(e.clientX - px) > 12 || Math.abs(e.clientY - py) > 12) clearTimeout(lpT); });
addEventListener('pointercancel', () => clearTimeout(lpT));
addEventListener('pointerup', e => {
  clearTimeout(lpT);
  if (lpDone) return;
  if (!fsTried) { fsTried = true; try { fs(true); } catch {} }
  if (e.target.closest('#notes')) return;
  const dx = e.clientX - px, dy = e.clientY - py;
  if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) { dx < 0 ? next() : prev(); return; }
  if (Math.abs(dx) < 12 && Math.abs(dy) < 12) { e.clientX < innerWidth * .28 ? prev() : next(); }
});
addEventListener('contextmenu', e => e.preventDefault());
function fs(onlyEnter) {
  const d = document, el = d.documentElement;
  if (d.fullscreenElement || d.webkitFullscreenElement) { if (!onlyEnter) (d.exitFullscreen || d.webkitExitFullscreen).call(d); }
  else { const r = (el.requestFullscreen || el.webkitRequestFullscreen)?.call(el); r?.catch?.(() => {}); }
}

// ---------------- keep screen awake ----------------
let wakeLock = null;
async function keepAwake() {
  try {
    if (!('wakeLock' in navigator) || document.visibilityState !== 'visible' || (wakeLock && !wakeLock.released)) return;
    wakeLock = await navigator.wakeLock.request('screen');
  } catch {}
}
const nsv = document.createElement('video');
nsv.setAttribute('playsinline', ''); nsv.setAttribute('muted', ''); nsv.setAttribute('autoplay', ''); nsv.autoplay = true; nsv.muted = true; nsv.loop = true;
nsv.setAttribute('title', 'Bildschirm bleibt an');
Object.assign(nsv.style, {position: 'fixed', left: '0', top: '0', width: '2px', height: '2px', opacity: '0.01', pointerEvents: 'none', zIndex: '-1'});
for (const [src, type] of [[WEBM, 'video/webm'], [MP4, 'video/mp4']]) { const so = document.createElement('source'); so.src = src; so.type = type; nsv.appendChild(so); }
nsv.addEventListener('timeupdate', () => { if (nsv.currentTime > 1) nsv.currentTime = 0.1; });
document.body.appendChild(nsv);
function keepAwakeVideo() { if (nsv.paused) nsv.play().catch(() => {}); }
keepAwake(); keepAwakeVideo();
addEventListener('load', () => { keepAwake(); keepAwakeVideo(); });
addEventListener('pageshow', () => { keepAwake(); keepAwakeVideo(); });
addEventListener('pointerup', () => { keepAwake(); keepAwakeVideo(); });
addEventListener('touchend', keepAwakeVideo);
addEventListener('keydown', keepAwake);
document.addEventListener('visibilitychange', () => { keepAwake(); if (document.visibilityState === 'visible') keepAwakeVideo(); });

// ---------------- boot ----------------
gsap.ticker.lagSmoothing(0);
let last = performance.now();
gsap.ticker.add(() => { const now = performance.now(); const dt = Math.min((now - last) / 1000, .05); last = now; if (world) drawFrame(now / 1000, dt); });
window.__snap = () => { composer.render(); return canvas.toDataURL('image/png'); };
window.__go = go; window.__C = C; window.__groups = groups; window.__gsap = gsap; window.__scene = scene;
document.fonts.ready.then(() => { loadModel(); }).then(() => {
  prepSplits();
  if (location.hash) history.replaceState(null, '', location.pathname + location.search);
  go(0, true);
  gsap.to('#load', {opacity: 0, duration: .6, onComplete: () => $('#load').remove()});
  window.__ready = true;
});
