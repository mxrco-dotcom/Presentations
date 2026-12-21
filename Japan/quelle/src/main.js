import {MP4, WEBM} from './nosleep.js';
import * as THREE from 'three';
import {buildJapan} from './model.js';
import {P, PLATES, PLACES} from './geo.js';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {gsap} from 'gsap';
import {SplitText} from 'gsap/SplitText';
gsap.registerPlugin(SplitText);

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const stage = $('#stage'), slides = $$('.slide'), N = slides.length;
const R = Math.PI / 180;

// ---------------- stage fit ----------------
let scale = 1;
const canvas = $('#gl');
const renderer = new THREE.WebGLRenderer({canvas, antialias: true, alpha: true, powerPreference: 'high-performance'});
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
function fit() {
  scale = Math.min(innerWidth / 1920, innerHeight / 1080);
  Object.assign(stage.style, {left: (innerWidth - 1920 * scale) / 2 + 'px', top: (innerHeight - 1080 * scale) / 2 + 'px', transform: `scale(${scale})`});
  stage.style.setProperty('--ex', Math.max(0, (innerWidth / scale - 1920) / 2) + 1 + 'px');
  stage.style.setProperty('--ey', Math.max(0, (innerHeight / scale - 1080) / 2) + 1 + 'px');
  // the 3D canvas covers the whole screen (no hard edges on iPad 4:3 or portrait)
  EX = Math.max(0, (innerWidth / scale - 1920) / 2); EY = Math.max(0, (innerHeight / scale - 1080) / 2);
  FW = Math.round(1920 + 2 * EX); FH = Math.round(1080 + 2 * EY);
  Object.assign(canvas.style, {left: -EX + 'px', top: -EY + 'px', width: FW + 'px', height: FH + 'px'});
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2) * scale);
  renderer.setSize(FW, FH, false);
  if (window.__cam) { __cam.aspect = FW / FH; __cam.fov = 2 * Math.atan(Math.tan(15 * Math.PI / 180) * FH / 1080) * 180 / Math.PI; __cam.updateProjectionMatrix(); }
}
let EX = 0, EY = 0, FW = 1920, FH = 1080;
addEventListener('resize', fit); fit();
const refit = () => { fit(); setTimeout(fit, 150); setTimeout(fit, 500); };
addEventListener('orientationchange', refit); addEventListener('pageshow', refit);
document.addEventListener('fullscreenchange', refit); document.addEventListener('webkitfullscreenchange', refit);
window.visualViewport?.addEventListener('resize', fit);

// ---------------- paper background (generated washi fibres) ----------------
{
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d');
  let s = 3; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  g.fillStyle = '#F4F0E8'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 2600; i++) { g.strokeStyle = `rgba(${r() < .5 ? '140,120,90' : '255,255,255'},${.03 + r() * .07})`; g.lineWidth = .4 + r() * 1.1;
    const x = r() * 512, y = r() * 512, a = r() * 6.3, l = 4 + r() * 26; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a + .6) * l * .5, y + Math.sin(a + .6) * l * .5, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
  for (let i = 0; i < 1400; i++) { g.fillStyle = `rgba(120,100,70,${r() * .05})`; g.fillRect(r() * 512, r() * 512, 1.4, 1.4); }
  $('#bg').style.backgroundImage = `url(${c.toDataURL('image/png')})`;
}

// ---------------- 3D ----------------
const scene = new THREE.Scene();
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), .04).texture;
scene.environmentIntensity = .55;
const sun = new THREE.DirectionalLight(0xfff3e2, 2.7); sun.position.set(-.8, 1.5, .55); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, {left: -1.25, right: 1.25, top: 1.25, bottom: -1.25, near: .1, far: 5});
sun.shadow.bias = -.0003; sun.shadow.normalBias = .002; scene.add(sun);
scene.add(new THREE.HemisphereLight(0xffffff, 0xd9ccb6, .85));
const fill = new THREE.DirectionalLight(0xdfe9ff, .6); fill.position.set(1, .6, -.8); scene.add(fill);
const cam = new THREE.PerspectiveCamera(30, 1920 / 1080, .004, 20); window.__cam = cam; fit();

const groups = {}, all = {center: new THREE.Vector3(), rad: 1};
const GKEY = {land: 'land', plate: 'plate', fuji: 'fuji', tokyo: 'tokyo', train: 'train', temple: 'temple', rice: 'rice', fx: 'fx'};
let world, T, petals, water, clouds, terrain;
const roots = {};
function loadModel() {
  world = buildJapan(); scene.add(world); world.updateMatrixWorld(true);
  ({petals, water, cloud: clouds, terrain} = world.userData); T = world.userData.train.userData;
  for (const ch of world.children) roots[ch.name] = ch;
  world.traverse(o => {
    if (!o.isMesh) return;
    const k = GKEY[o.name.split('_')[0]] || 'fx';
    const G = groups[k] ||= {meshes: [], box: new THREE.Box3(), op: 1, glow: 0};
    o.material = Array.isArray(o.material) ? o.material.map(m => m.clone()) : o.material.clone();
    for (const m of [o.material].flat()) { m.userData = {o0: m.userData.o0 ?? (m.transparent ? m.opacity : 1), t0: m.transparent, e0: m.emissive ? m.emissive.clone() : null}; }
    G.meshes.push(o); if (!o.userData.nobox && !o.isInstancedMesh) G.box.expandByObject(o);
  });
  for (const k in groups) { const G = groups[k]; G.center = G.box.getCenter(new THREE.Vector3()); G.rad = G.box.getBoundingSphere(new THREE.Sphere()).radius; }
  all.center.set(0, 0, 0); all.rad = 1.25;
  // plates: remember rest position
  for (const m of groups.plate.meshes) m.userData.p0 = m.position.clone();
  arrows = world.getObjectByName('plateRoot').children.filter(c => c.name === 'arr');
  // station positions along the route (u parameter)
  const near = (lon, lat) => { const [x, z] = P(lon, lat); let best = 0, bd = 9; for (let i = 0; i <= 400; i++) { const p = T.curve.getPointAt(i / 400), d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < bd) { bd = d; best = i / 400; } } return best; };
  U.tokyo = near(139.77, 35.68); U.fuji = near(138.6, 35.1); U.warn = near(137.73, 34.71); U.kyoto = near(135.76, 34.99);
}
let arrows = [];
const U = {};

// ---------------- camera state & scenes ----------------
const C = {tx: 0, ty: 0, tz: .05, az: 90, el: 55, d: 4.2, dx: 430, dy: 0, spin: 0, vis: 0, lift: 0, split: 0, shake: 0, follow: 0, pop: 0, gust: 0, arrow: 0};
const V3 = (a) => new THREE.Vector3(...a);
const at = (lon, lat, y = 0) => { const [x, z] = P(lon, lat); return [x, y, z]; };
const SC = {
  hero:   {tgt: [.08, 0, -.06], d: 3.5, az: 98, el: 56, dx: 470, focus: null},
  agenda: {tgt: [.08, 0, -.06], d: 3.7, az: 82, el: 64, dx: 560, focus: null},
  lage:   {tgt: [.08, 0, -.05], d: 3.55, az: 90, el: 76, dx: 540, focus: null, calls: 'islands'},
  fuji:   {tgt: at(138.73, 35.36, .03), d: .36, az: 112, el: 15, dx: 440, focus: 'fuji'},
  quake:  {tgt: [.06, .0, -.02], d: 4.3, az: 96, el: 30, dx: 620, focus: null, lift: 1, split: 1, calls: 'plates'},
  tokyo:  {tgt: at(139.76, 35.7, .045), d: .42, az: 138, el: 16, dx: 450, focus: 'tokyo', calls: 'tokyo'},
  train:  {d: .13, az: 150, el: 12, dx: 560, dy: 60, focus: 'train', follow: 1},
  temple: {tgt: at(135.72, 35.33, .018), d: .26, az: 122, el: 22, dx: 450, focus: 'temple', calls: 'temple'},
  rice:   {tgt: at(139.66, 37.5, .006), d: .27, az: 100, el: 32, dx: 450, focus: 'rice'},
  reise:  {d: .62, az: 150, el: 30, dx: 420, dy: -110, focus: null, follow: 1},
  fazit:  {tgt: [.08, 0, -.06], d: 3.9, az: 104, el: 58, dx: 600, focus: null},
  danke:  {tgt: [.08, 0, -.06], d: 3.5, az: 96, el: 52, dx: 470, focus: null, spin: 1},
  none:   {hide: 1},
};
let curScene = null;
function setScene(name, dur = 1.8) {
  const S = SC[name] || SC.none;
  const wasHidden = !curScene || (SC[curScene] || SC.none).hide; curScene = name;
  const e = 'power3.inOut';
  if (S.hide) { gsap.to(C, {vis: 0, duration: .5, ease: 'power2.inOut', overwrite: 'auto'}); return; }
  if (wasHidden) gsap.fromTo(C, {vis: 0}, {vis: 1, duration: 1, delay: .5, ease: 'power2.out', overwrite: 'auto'});
  else gsap.to(C, {vis: 1, duration: .8, overwrite: 'auto'});
  const tgt = S.tgt ? S.tgt : [0, 0, 0];
  gsap.to(C, {tx: tgt[0], ty: tgt[1], tz: tgt[2], az: S.az, el: S.el, d: S.d, dx: S.dx ?? 430, dy: S.dy ?? 0, spin: S.spin || 0,
    lift: S.lift || 0, split: S.split || 0, follow: S.follow || 0, arrow: S.split ? 1 : 0, duration: dur, ease: e, overwrite: 'auto'});
  for (const k of ['fuji', 'tokyo', 'train', 'temple', 'rice']) {
    const G = groups[k]; if (!G) continue;
    gsap.to(G, {op: !S.focus || S.focus === k ? 1 : 0, duration: dur * .7, ease: 'power2.inOut', overwrite: 'auto'});
  }
  showCalls(S.calls);
}

// ---------------- callouts anchored to 3D points ----------------
const CALLS = {
  islands: [['Hokkaido', at(142.8, 43.5, .02), [-150, -20]], ['Honshu', at(139.6, 37.6, .02), [110, 30]], ['Shikoku', at(133.5, 33.7, .01), [60, 90]], ['Kyushu', at(130.8, 32.6, .01), [-110, 60]]],
  plates: [['Eurasische Platte', at(133.2, 37.2, -.04), [-60, -70]], ['Nordamerikanische Platte', at(141.6, 41.6, -.04), [-200, -80]], ['Pazifische Platte', at(143.4, 33.6, -.04), [-40, -150]], ['Philippinische Platte', at(136.5, 31.8, -.04), [90, 70]]],
  tokyo: [['Tokyo Skytree · 634 m', null, [70, -70], 'sky']],
  temple: [['Torii', null, [-90, -60], 'torii'], ['Pagode', null, [80, -70], 'pagoda']],
};
const cl = $('#calls'); let callEls = [];
const tmpV = new THREE.Vector3();
function showCalls(key) {
  const old = callEls; callEls = [];
  old.forEach(c => gsap.to(c.el, {opacity: 0, duration: .3, onComplete: () => c.el.remove()}));
  if (!key) return;
  CALLS[key].forEach(([label, p, off, anchor], i) => {
    const el = document.createElement('div'); el.className = 'call';
    el.innerHTML = `<svg><line/></svg><i></i><b>${label}</b>`; cl.appendChild(el);
    let pp = p;
    if (anchor === 'sky') pp = world.getObjectByName('tokyoRoot').userData.sky;
    if (anchor === 'torii' || anchor === 'pagoda') pp = world.getObjectByName('templeRoot').userData.anchor[anchor];
    const c = {k: 0, el, p: V3(pp), off, plate: key === 'plates', line: $('line', el), dot: $('i', el), lab: $('b', el)};
    callEls.push(c);
    const d = 1.1 + i * .15;
    gsap.set(el, {opacity: 1});
    gsap.fromTo(c.dot, {scale: 0}, {scale: 1, duration: .5, ease: 'back.out(2.4)', delay: d});
    gsap.fromTo(c, {k: 0}, {k: 1, duration: .7, ease: 'power2.inOut', delay: d + .15});
    gsap.fromTo(c.lab, {clipPath: 'inset(-30% 100% -40% -6%)'}, {clipPath: 'inset(-30% -6% -40% -6%)', duration: .7, ease: 'expo.out', delay: d + .6});
  });
}
function drawCalls() {
  for (const c of callEls) {
    tmpV.copy(c.p); tmpV.y += C.lift * .2 * (c.plate ? 0 : 1);
    if (c.plate) { tmpV.y = -.036; }
    tmpV.project(cam);
    const x = (tmpV.x + 1) / 2 * FW - EX, y = (1 - tmpV.y) / 2 * FH - EY, k = c.k ?? 0;
    const lx = x + c.off[0], ly = y + c.off[1];
    c.dot.style.transform = `translate(${x}px,${y}px)`;
    const l = c.line; l.setAttribute('x1', x); l.setAttribute('y1', y); l.setAttribute('x2', x + c.off[0] * k); l.setAttribute('y2', y + c.off[1] * k);
    c.lab.style.transform = `translate(${lx + (c.off[0] < 0 ? -1 : 0) * 0}px,${ly}px) translate(${c.off[0] < 0 ? '-100%' : '0'},-50%)`;
  }
}

// ---------------- per-frame ----------------
let trainU = .02, trainAuto = true;
const tmpQ = new THREE.Quaternion(), XA = new THREE.Vector3(1, 0, 0), up = new THREE.Vector3(0, 1, 0), m4 = new THREE.Matrix4();
function placeTrain(u) {
  const {curve, cars, CL} = T, L = curve.getLength();
  cars.forEach((car, k) => {
    let uk = u - k * (CL * 1.02) / L; if (uk < 0) uk = 0;
    const p = curve.getPointAt(uk), t = curve.getTangentAt(uk);
    car.position.copy(p).add(new THREE.Vector3(0, .0012, 0));
    m4.lookAt(new THREE.Vector3(), t.clone().negate(), up); car.quaternion.setFromRotationMatrix(m4); car.rotateY(-Math.PI / 2);
  });
}
const camT = new THREE.Vector3(), camP = new THREE.Vector3();
function drawFrame(t, dt) {
  if (C.spin) C.az += C.spin * dt * 4;
  if (trainAuto) { trainU += dt * .018 * (curScene === 'train' ? .35 : 1); if (trainU > .97) trainU = .02; }
  placeTrain(trainU); if (world.userData.tick) world.userData.tick(t);
  // camera target (optionally following the train)
  camT.set(C.tx, C.ty, C.tz);
  if (C.follow > 0) { const p = T.curve.getPointAt(Math.min(trainU, 1)); camT.lerp(p, C.follow); }
  const az = (C.az + Math.sin(t * .3) * 2.2) * R, el = (C.el + Math.sin(t * .23) * 1.3) * R;
  camP.set(camT.x - Math.cos(el) * Math.cos(az) * C.d, camT.y + Math.sin(el) * C.d, camT.z + Math.cos(el) * Math.sin(az) * C.d);
  // earthquake shake
  const sh = C.split * (Math.max(0, Math.sin(t * 1.3)) ** 6) * .006;
  cam.position.copy(camP); cam.lookAt(camT);
  cam.setViewOffset(FW, FH, -C.dx, -C.dy, FW, FH);
  canvas.style.opacity = C.vis;
  // lift the world (land + landmarks) above the plates
  const ly = C.lift * .2;
  for (const k in roots) if (k !== 'plateRoot') { roots[k].position.y = ly; roots[k].position.x = sh * Math.sin(t * 61); roots[k].position.z = sh * Math.cos(t * 47); }
  for (const m of groups.plate.meshes) if (m.userData.dir) { const d = m.userData.dir; m.position.set(m.userData.p0.x + d[0] * .035 * C.split + sh * Math.sin(t * 53 + d[0]), 0, m.userData.p0.z + d[2] * .035 * C.split); }
  arrows.forEach((a, i) => { a.visible = C.arrow > .02; a.scale.setScalar(Math.max(.001, C.arrow)); a.position.y = -.016 + Math.sin(t * 2 + i) * .004; });
  // fade land a bit while lifted
  for (const k in groups) {
    const G = groups[k], liftFade = (k === 'plate' || k === 'fx') ? 1 : 1 - C.lift * .25;
    const op = G.op * liftFade;
    for (const m of G.meshes) for (const M of [m.material].flat()) {
      const o = op * M.userData.o0; M.opacity = o; const tr = o < .99 || M.userData.t0;
      if (M.transparent !== tr) { M.transparent = tr; M.needsUpdate = true; }
      M.depthWrite = !M.userData.t0 && op > .6; m.visible = o > .01;
    }
  }
  // water flow, clouds, petals
  if (water) { water.material.map.offset.x = t * .012; water.material.map.offset.y = Math.sin(t * .4) * .01; }
  if (clouds) clouds.rotation.y = t * .05;
  if (petals) {
    const pd = petals.userData.pd, o = new THREE.Object3D(), wind = 1 + C.gust * 7;
    for (let i = 0; i < pd.length; i++) { const q = pd[i];
      q.x += dt * .03 * q.v * wind; q.z -= dt * .012 * q.v * wind; q.y -= dt * .006 * q.v; q.r += dt * q.v * 2 * (1 + C.gust * 3);
      if (q.x > 1.05) q.x = -1.05; if (q.z < -.85) q.z = .85; if (q.y < 0) q.y = .32;
      o.position.set(q.x + Math.sin(t * .7 + i) * .01, q.y + ly, q.z); o.rotation.set(q.r, q.r * .7, q.r * .3); o.scale.setScalar(q.s); o.updateMatrix(); petals.setMatrixAt(i, o.matrix); }
    petals.instanceMatrix.needsUpdate = true;
  }
  if (C.vis > .01 && !window.__noGL) { renderer.render(scene, cam); drawCalls(); }
}

// ---------------- text animation ----------------
const splits = new Map();
function prepSplits() { $$('.a-split').forEach(el => splits.set(el, new SplitText(el, {type: 'lines,chars', mask: 'lines', linesClass: 'ln-m'}))); }
const len = el => { try { return el.getTotalLength(); } catch { return 300; } };
function drawPaths(tl, paths, t0, dur = 1.1, stag = .08) {
  paths.forEach(p => { const l = len(p); p.style.strokeDasharray = `${l} ${l + 60}`; });
  tl.fromTo(paths, {strokeDashoffset: i => len(paths[i]) + 30}, {strokeDashoffset: 0, duration: dur, ease: 'power2.inOut', stagger: stag}, t0);
}
const fmt = (v, f) => { const n = Math.round(v); return f === 'sp' ? String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '\u2009') : String(n); };
function counts(tl, el, t0) {
  $$('.cnt', el).forEach(c => { const to = +c.dataset.to, o = {v: 0};
    tl.fromTo(o, {v: 0}, {v: to, duration: 1.6, ease: 'power3.out', onUpdate: () => c.textContent = fmt(o.v, c.dataset.f)}, t0); });
}
function buildIn(s) {
  const tl = gsap.timeline(); let t = .1;
  for (const el of $$('[class*="a-"]', s)) {
    const c = el.classList;
    if (c.contains('a-kanji')) {
      const ch = $$('.kc', el);
      tl.fromTo(ch, {clipPath: 'inset(-20% -10% 100% -10%)', y: -24, scale: 1.08}, {clipPath: 'inset(-20% -10% -20% -10%)', y: 0, scale: 1, duration: 1.1, ease: 'expo.out', stagger: .14}, t);
      const sm = $('small', el); if (sm) tl.fromTo(sm, {opacity: 0, x: -14}, {opacity: 1, x: 0, duration: .8, ease: 'expo.out'}, t + .4);
      t += .1;
    }
    else if (c.contains('a-wipe')) { tl.fromTo(el, {clipPath: 'inset(-30% 100% -40% -6%)'}, {clipPath: 'inset(-30% -6% -40% -6%)', duration: .8, ease: 'expo.out'}, t); t += .08; }
    else if (c.contains('a-split')) { const sp = splits.get(el); const n = sp.chars.length;
      tl.fromTo(sp.chars, {yPercent: 145, rotate: 4}, {yPercent: 0, rotate: 0, duration: 1.05, ease: 'expo.out', stagger: Math.min(.035, .5 / n)}, t); t += .14; }
    else if (c.contains('a-up')) { tl.fromTo(el, {y: 40, opacity: 0}, {y: 0, opacity: 1, duration: .9, ease: 'expo.out'}, t); counts(tl, el, t); t += .1; }
    else if (c.contains('a-row')) { tl.fromTo(el.children[0], {y: 30, opacity: 0}, {y: 0, opacity: 1, duration: .8, ease: 'expo.out'}, t)
        .fromTo(el.children[1], {clipPath: 'inset(-30% 100% -40% -6%)'}, {clipPath: 'inset(-30% -6% -40% -6%)', duration: .9, ease: 'expo.out'}, t + .06)
        .fromTo($('.ln', el), {scaleX: 0}, {scaleX: 1, duration: 1.1, ease: 'expo.inOut'}, t)
        .fromTo($('em', el), {opacity: 0, x: -16}, {opacity: 1, x: 0, duration: .7, ease: 'expo.out'}, t + .3);
      t += .08; }
    else if (c.contains('a-ic')) { tl.fromTo(el, {scale: .7, opacity: 0, rotate: -6}, {scale: 1, opacity: 1, rotate: 0, duration: .9, ease: 'back.out(1.8)'}, t + .2);
      drawPaths(tl, $$('path,circle,line', el), t + .35, 1.3, .1); t += .12; }
    else if (c.contains('a-chip')) { tl.fromTo(el, {x: -40, opacity: 0}, {x: 0, opacity: 1, duration: .8, ease: 'expo.out'}, t);
      tl.fromTo($('.k', el), {scale: 1.6, opacity: 0, rotate: -8}, {scale: 1, opacity: 1, rotate: 0, duration: .5, ease: 'back.out(2.6)'}, t + .1); t += .08; }
    else if (c.contains('a-li')) { tl.fromTo(el, {x: -30, opacity: 0}, {x: 0, opacity: 1, duration: .7, ease: 'expo.out'}, t); t += .05; }
  }
  if (s.dataset.scene === 'reise') routeAnim(tl, t);
  return tl;
}
// journey: the 3D train drives Tokyo -> Kyoto, the stations light up
function routeAnim(tl, t0) {
  const stops = $$('.stop'), fillL = $('#rfill'), dotR = $('#rdot');
  const us = [U.tokyo, U.fuji, U.warn, U.kyoto, U.kyoto + .02];
  tl.set(stops, {filter: 'grayscale(1)', opacity: .4}, 0).set(fillL, {scaleX: 0}, 0).set(dotR, {x: 0}, 0);
  tl.fromTo('#rtrack', {scaleX: 0}, {scaleX: 1, duration: 1.1, ease: 'expo.inOut'}, .2);
  tl.fromTo(stops, {y: 40}, {y: 0, duration: .8, ease: 'back.out(1.6)', stagger: .07}, .3);
  const o = {u: us[0]};
  tl.call(() => { trainAuto = false; trainU = us[0]; }, null, t0);
  const W = 860, legs = us.length - 1; let tt = t0 + .3;
  stops.forEach((st, i) => {
    if (i) { const dur = i === 4 ? .6 : 1.7;
      tl.to(o, {u: us[i], duration: dur, ease: 'sine.inOut', onUpdate: () => { trainU = o.u; }}, tt)
        .to(fillL, {scaleX: i / legs, duration: dur, ease: 'sine.inOut'}, tt).to(dotR, {x: W * i / legs, duration: dur, ease: 'sine.inOut'}, tt);
      tt += dur; }
    tl.to(st, {filter: 'grayscale(0)', opacity: 1, duration: .3}, tt).fromTo($('.o', st), {scale: 1}, {scale: 1.16, duration: .18, yoyo: true, repeat: 1}, tt);
    tt += .25;
  });
  tl.call(() => { trainAuto = true; }, null, tt + 1.5);
}
function buildOut(s) {
  const tl = gsap.timeline();
  const sp = $$('.a-split', s).flatMap(el => splits.get(el).chars);
  if (sp.length) tl.to(sp, {yPercent: -110, duration: .45, ease: 'power3.in', stagger: .005}, 0);
  tl.to($$('[class*="a-"]:not(.a-split)', s).concat($$('#rtrack,#rfill,#rdot,.stop', s)), {opacity: 0, y: -20, duration: .4, ease: 'power2.in'}, 0);
  return tl;
}
function resetSlide(s) { gsap.set($$('[class*="a-"], .a-kanji .kc', s), {clearProps: 'opacity,transform,clipPath,filter'}); }

// ---------------- transitions: a different one for every slide ----------------
// rise = scroll up · side = look sideways · zoom = step through · flip = page tilts away · sheet = washi page turns over
const TR = ['', 'rise', 'side', 'zoom', 'flip', 'sheet', 'side', 'rise', 'zoom', 'sheet', 'flip', 'rise', 'side'];
const sheet = $('#sheet');
function transition(tl, kind, prev, next, dir, tIn) {
  gsap.fromTo(C, {gust: 1}, {gust: 0, duration: 2.2, ease: 'power2.out'});
  const k = dir;
  if (kind === 'rise') {
    tl.to(prev, {y: -220 * k, opacity: 0, duration: .55, ease: 'power2.in'}, 0)
      .fromTo(next, {y: 240 * k}, {y: 0, duration: 1.1, ease: 'expo.out'}, tIn);
  } else if (kind === 'side') {
    tl.to(prev, {x: -420 * k, opacity: 0, duration: .55, ease: 'power2.in'}, 0)
      .fromTo(next, {x: 460 * k}, {x: 0, duration: 1.1, ease: 'expo.out'}, tIn);
  } else if (kind === 'zoom') {
    tl.to(prev, {scale: 1.18, opacity: 0, filter: 'blur(10px)', transformOrigin: '30% 50%', duration: .55, ease: 'power2.in'}, 0)
      .fromTo(next, {scale: .9, filter: 'blur(8px)', transformOrigin: '30% 50%'}, {scale: 1, filter: 'blur(0px)', duration: 1, ease: 'expo.out'}, tIn);
  } else if (kind === 'flip') {
    tl.to(prev, {rotationX: 38 * k, y: -120 * k, opacity: 0, transformPerspective: 1800, transformOrigin: '50% 0%', duration: .55, ease: 'power2.in'}, 0)
      .fromTo(next, {rotationX: -34 * k, y: 140 * k, transformPerspective: 1800, transformOrigin: '50% 100%'}, {rotationX: 0, y: 0, duration: 1.15, ease: 'expo.out'}, tIn);
  } else if (kind === 'sheet') {
    sheet.style.backgroundImage = $('#bg').style.backgroundImage;
    tl.set(sheet, {visibility: 'visible', yPercent: 112 * k, rotation: 2.5 * k}, 0)
      .to(sheet, {yPercent: 0, rotation: 0, duration: .55, ease: 'power3.in'}, 0)
      .to(sheet, {yPercent: -112 * k, rotation: -2 * k, duration: .7, ease: 'power3.out'}, tIn + .02)
      .set(sheet, {visibility: 'hidden'}, tIn + .75);
  }
}

// ---------------- navigation ----------------
let cur = -1, master = null;
const pg = $('#pg b'), bar = $('#bar'), notes = $('#notes');
function go(i, first = false) {
  i = Math.max(0, Math.min(N - 1, i));
  if (i === cur) return;
  if (master) master.progress(1).kill();
  const prev = cur >= 0 ? slides[cur] : null, next = slides[i];
  cur = i;
  const acc = next.dataset.acc || '#C2301C';
  master = gsap.timeline();
  setScene(next.dataset.scene, first ? 2.6 : 1.8);
  if (first) popUp();
  const dir = prev && slides.indexOf(prev) > i ? -1 : 1;
  if (prev) { master.add(buildOut(prev), 0); transition(master, TR[dir > 0 ? i : slides.indexOf(prev)] || 'rise', prev, next, dir, .55); }
  master.to(stage, {'--acc': acc, duration: .6, ease: 'none'}, prev ? .45 : 0);
  const tIn = prev ? .55 : .3;
  master.call(() => { if (prev) { prev.classList.remove('on'); resetSlide(prev); gsap.set(prev, {clearProps: 'transform,opacity,filter'}); } next.classList.add('on'); }, null, tIn);
  master.add(buildIn(next), tIn);
  // hanko seal stamps the page number
  master.call(() => { pg.textContent = String(i + 1).padStart(2, '0'); }, null, tIn);
  master.fromTo('#pg', {scale: 1.7, rotate: -14, opacity: 0}, {scale: 1, rotate: -4, opacity: 1, duration: .45, ease: 'power4.in'}, tIn + .2)
        .fromTo('#pg', {boxShadow: '0 0 0 0 rgba(0,0,0,.18)'}, {boxShadow: '0 0 0 22px rgba(0,0,0,0)', duration: .6, ease: 'power2.out'}, tIn + .65);
  gsap.to(bar, {scaleX: (i + 1) / N, duration: 1.2, ease: 'expo.inOut'});
  showNotes();
}
// pop-up book: the islands rise out of the paper, landmarks spring up
function popUp() {
  terrain.scale.y = .02;
  gsap.to(terrain.scale, {y: 1, duration: 2.2, ease: 'expo.out', delay: .7});
  ['fujiRoot', 'tokyoRoot', 'templeRoot', 'riceRoot', 'trainRoot'].forEach((n, i) => {
    const r = roots[n]; const box = new THREE.Box3().setFromObject(r), c = box.getCenter(new THREE.Vector3());
    // scale each landmark around its own foot point
    r.children.forEach(ch => { ch.userData.s0 ??= ch.scale.clone(); });
    const o = {k: 0}; r.userData.pk = o;
    gsap.fromTo(o, {k: 0}, {k: 1, duration: 1.1, ease: 'back.out(1.9)', delay: 1.3 + i * .16, onUpdate: () => {
      r.scale.set(1, Math.max(.001, o.k), 1); r.position.x = 0; }, onStart: () => {}});
  });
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
let px = 0, py = 0, lp = 0, lpDone = false, fsTried = false;
addEventListener('pointerdown', e => {
  px = e.clientX; py = e.clientY; lpDone = false; clearTimeout(lp);
  lp = setTimeout(() => { lpDone = true; notes.classList.toggle('on'); }, 700);
});
addEventListener('pointermove', e => { if (Math.abs(e.clientX - px) > 12 || Math.abs(e.clientY - py) > 12) clearTimeout(lp); });
addEventListener('pointercancel', () => clearTimeout(lp));
addEventListener('pointerup', e => {
  clearTimeout(lp);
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
window.__snap = () => { renderer.render(scene, cam); return canvas.toDataURL('image/png'); };
window.__go = go; window.__C = C; window.__groups = groups; window.__gsap = gsap;
document.fonts.ready.then(() => { loadModel(); }).then(() => {
  prepSplits();
  if (location.hash) history.replaceState(null, '', location.pathname + location.search);
  go(0, true);
  gsap.to('#load', {opacity: 0, duration: .6, onComplete: () => $('#load').remove()});
  window.__ready = true;
});
