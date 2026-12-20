s = open('src/main.js').read()
a = s.index('function makeBrush() {'); b = s.index('// ---------------- navigation')
NEW = r'''function makeBrush() {
  // organic sumi brush stroke: ragged edges, rounded head, dry-brush streaks (kasure) at the tail
  let sd = 11; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const shape = (w, h, skew) => {
    const n = 60, top = [], bot = [];
    for (let i = 0; i <= n; i++) { const t = i / n, x = t * w, bulge = Math.sin(t * Math.PI) * 40;
      top.push([x + skew, -h / 2 - bulge + (rnd() - .5) * 70 + Math.sin(i * .9) * 26]);
      bot.push([x - skew, h / 2 + bulge + (rnd() - .5) * 70 + Math.cos(i * .6) * 30]); }
    const head = []; for (let i = 1; i < 12; i++) { const a = -Math.PI / 2 + i / 12 * Math.PI, sn = Math.sin(a);
      head.push([w + Math.cos(a) * 160 + (rnd() - .5) * 30 - sn * skew, sn * h / 2]); }
    const tail = []; for (let i = 0; i < 22; i++) { const f = (i + .5) / 22; tail.push([-(rnd() ** 2) * 260 - 10 - skew * (1 - 2 * f), h / 2 - (i + rnd()) * h / 22]); }
    const P = a => a.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join('L');
    return 'M' + P(top) + 'L' + P(head) + 'L' + P(bot.reverse()) + 'L' + P(tail) + 'Z'; };
  const streaks = (h, skew) => { let d = ''; for (let i = 0; i < 46; i++) { const t = rnd(), y = -h / 2 + t * h, x0 = -320 - rnd() * 520 - skew * (1 - 2 * t), l = 160 + rnd() * 460, th = 2 + rnd() * 10;
      d += `M${x0.toFixed(1)},${y.toFixed(1)}l${l.toFixed(1)},${(-th * .3).toFixed(1)}l0,${th.toFixed(1)}l${(-l).toFixed(1)},${(th * .2).toFixed(1)}Z`; } return d; };
  $('#brush .b1').setAttribute('d', shape(1500, 1500, 300) + streaks(1500, 300));
  $('#brush .b2').setAttribute('d', shape(820, 1500, 300) + streaks(1500, 300));
}

'''
s = s[:a] + NEW + s[b:]
s = s.replace("concat($$('#rtrack,#rfill,#rdot', s))", "concat($$('#rtrack,#rfill,#rdot,.stop', s))")
s = s.replace("gsap.fromTo('#brush .stroke', {x: -2600}, {x: 2700, duration: 1.15,", "gsap.fromTo('#brush .stroke', {x: -2900}, {x: 3100, duration: 1.2,")
open('src/main.js', 'w').write(s)
print('patched')
