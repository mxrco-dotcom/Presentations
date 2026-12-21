s = open('src/main.js').read()
s = s.replace("""  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2) * scale);
  renderer.setSize(1920, 1080, false);
}""", """  // the 3D canvas covers the whole screen (no hard edges on iPad 4:3 or portrait)
  EX = Math.max(0, (innerWidth / scale - 1920) / 2); EY = Math.max(0, (innerHeight / scale - 1080) / 2);
  FW = Math.round(1920 + 2 * EX); FH = Math.round(1080 + 2 * EY);
  Object.assign(canvas.style, {left: -EX + 'px', top: -EY + 'px', width: FW + 'px', height: FH + 'px'});
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2) * scale);
  renderer.setSize(FW, FH, false);
  if (window.__cam) { __cam.aspect = FW / FH; __cam.fov = 2 * Math.atan(Math.tan(15 * Math.PI / 180) * FH / 1080) * 180 / Math.PI; __cam.updateProjectionMatrix(); }
}
let EX = 0, EY = 0, FW = 1920, FH = 1080;""")
s = s.replace("let scale = 1;\nconst canvas", "let scale = 1;\nconst canvas")
s = s.replace("const cam = new THREE.PerspectiveCamera(30, 1920 / 1080, .004, 20);", "const cam = new THREE.PerspectiveCamera(30, 1920 / 1080, .004, 20); window.__cam = cam; fit();")
s = s.replace("cam.setViewOffset(1920, 1080, -C.dx, -C.dy, 1920, 1080);", "cam.setViewOffset(FW, FH, -C.dx, -C.dy, FW, FH);")
s = s.replace("const x = (tmpV.x + 1) / 2 * 1920, y = (1 - tmpV.y) / 2 * 1080, k = c.k ?? 0;", "const x = (tmpV.x + 1) / 2 * FW - EX, y = (1 - tmpV.y) / 2 * FH - EY, k = c.k ?? 0;")
open('src/main.js', 'w').write(s)
print(s.count('FW'))
