import base64, json, subprocess

# ---- line icons (64x64), drawn on with stroke animation ----
IC = {
 'bat': '<rect class="s" x="10" y="18" width="40" height="30" rx="4"/><path class="s" d="M50 27h5v12h-5"/><path class="sa" d="M20 33h10M25 28v10M38 33h6"/>',
 'res': '<path class="s" d="M4 32h10"/><path class="sa" d="M14 32l4-9 6 18 6-18 6 18 6-18 6 18 4-9"/><path class="s" d="M50 32h10"/>',
 'led': '<path class="s" d="M4 34h14M46 34h14"/><path class="sa" d="M18 20v28l26-14z"/><path class="s" d="M44 20v28"/><path class="s" d="M38 14l8-8M44 16l8-8"/><path class="s" d="M42 6h4v4M48 8h4v4"/>',
 'pn': '<rect class="s" x="6" y="14" width="52" height="38" rx="3"/><path class="s" d="M32 14v38"/><path class="sa" d="M14 33h8M45 29v8M41 33h8"/><circle class="sa" cx="19" cy="24" r="1.5"/>',
 'light': '<circle class="sa" cx="32" cy="32" r="9"/><path class="s" d="M32 6v9M32 49v9M6 32h9M49 32h9M13 13l6 6M45 45l6 6M51 13l-6 6M19 45l-6 6"/>',
 'diode': '<path class="s" d="M6 32h14M44 32h14"/><path class="sa" d="M20 18v28l24-14z"/><path class="s" d="M44 18v28"/>',
 'layers': '<rect class="s" x="8" y="12" width="48" height="16" rx="2"/><rect class="sa" x="8" y="36" width="48" height="16" rx="2"/><path class="s" d="M18 20h4M42 44h6M45 41v6"/>',
 'photon': '<path class="sa" d="M6 40c4-12 8-12 12 0s8 12 12 0 8-12 12 0 8 12 12 0"/><path class="s" d="M52 28l6 0 0 6"/>',
 'prism': '<path class="s" d="M32 8l22 40H10z"/><path class="sa" d="M2 32l20 2M44 30l16-8M44 34l16 2M44 38l16 10"/>',
 'white': '<circle class="s" cx="32" cy="32" r="22"/><path class="sa" d="M32 10a22 22 0 0 1 0 44"/><path class="s" d="M10 32h44"/>',
 'leaf': '<path class="s" d="M12 52C12 26 28 12 54 10c-2 26-16 42-42 42z"/><path class="sa" d="M12 52L40 24"/>',
 'clock': '<circle class="s" cx="32" cy="32" r="24"/><path class="sa" d="M32 16v16l11 8"/>',
}
svg = lambda k: f'<svg viewBox="0 0 64 64">{IC[k]}</svg>'
cnt = lambda n, f='': f'<span class="cnt" data-to="{n}" data-f="{f}">{n}</span>'

def seg_svg():
    def hseg(x0, x1, yc): return f'{x0+3},{yc} {x0+7},{yc-4} {x1-7},{yc-4} {x1-3},{yc} {x1-7},{yc+4} {x0+7},{yc+4}'
    def vseg(xc, y0, y1): return f'{xc},{y0+3} {xc+4},{y0+7} {xc+4},{y1-7} {xc},{y1-3} {xc-4},{y1-7} {xc-4},{y0+7}'
    segs = {'a': hseg(2, 38, 4), 'b': vseg(36, 4, 36), 'c': vseg(36, 36, 68), 'd': hseg(2, 38, 68), 'e': vseg(4, 36, 68), 'f': vseg(4, 4, 36), 'g': hseg(2, 38, 36)}
    out = ''
    for d in range(2):
        out += f'<g transform="translate({d*50} 0) skewX(-7)">' + ''.join(f'<polygon class="sg" data-d="{d}" data-s="{k}" points="{p}"/>' for k, p in segs.items()) + '</g>'
    return f'<svg viewBox="0 0 96 72">{out}</svg>'

def sec(i, scene, inner, cls='', scale='1 cm'):
    return f'\n  <section class="slide {cls}" id="s{i+1}" data-scene="{scene}" data-scale="{scale}">\n    {inner}\n  </section>'

S = []
# 1 title (no presenter name – asked explicitly)
S.append(sec(0, 'hero', '''<div class="kick a-wipe">Physik · Elektronik</div>
    <div class="h h1 a-flick">LED</div>
    <div class="sub a-up">Funktionsweise einer Leuchtdiode</div>
    <div class="rule a-rule"></div>''', scale='1 cm'))
# 2 agenda
AG = ['Was ist eine LED?', 'Aufbau', 'Halbleiter', 'pn-Übergang', 'Licht entsteht', 'Farben', 'Weißes Licht', 'Effizienz', 'Zusammenspiel', 'Fazit']
rows = ''.join(f'<div class="ag a-row" style="top:{336 + n * 56}px"><i>{n+1:02d}</i><span>{t}</span><em></em><div class="ln"></div></div>' for n, t in enumerate(AG))
S.append(sec(1, 'agenda', f'<div class="kick a-wipe">Gliederung</div><div class="h t a-split">Inhalt</div>{rows}', scale='10 cm'))
# 3-10 topic slides
PART = [
 (2, 'grund', '01 — Grundlagen', 'Leuchtdiode', cnt(1962), 'baute Nick Holonyak die erste rote LED', '1 cm'),
 (3, 'aufbau', '02 — Aufbau', 'Aufbau', '<small>Ø</small>' + cnt(5) + '<u>mm</u>', 'misst das Gehäuse einer Standard-LED', '1 mm'),
 (4, 'chipSplit', '03 — Material', 'Halbleiter', cnt(2) + '<u>Schichten</u>', 'n-Schicht und p-Schicht im Chip', '1 nm'),
 (5, 'chipPN', '04 — Grenze', 'pn-Übergang', cnt(36, 'v') + '<u>V</u>', 'braucht eine blaue LED, damit Strom fließt', '1 nm'),
 (6, 'chipLight', '05 — Licht', 'Licht entsteht', cnt(1) + '<u>Photon</u>', 'pro Elektron, das in ein Loch fällt', '1 nm'),
 (7, 'color', '06 — Farbe', 'Farben', cnt(450) + '<u>nm</u>', 'Wellenlänge von blauem Licht', '1 cm'),
 (8, 'white', '07 — Weiß', 'Weißes Licht', cnt(2014), 'Nobelpreis für die blaue LED', '1 mm'),
 (9, 'eff', '08 — Effizienz', 'Effizienz', '<small>bis</small>' + cnt(90) + '<u>%</u>', 'weniger Strom als eine Glühlampe', '5 cm'),
]
GAP = '''<div id="gap" class="a-gap"><svg viewBox="0 0 300 230">
  <path class="bd" d="M0 20H300"/><path class="bd" d="M0 210H300"/>
  <path class="ga" d="M40 130V210" stroke="#E8212E"/><path class="ga" d="M110 100V210" stroke="#FFB01A"/><path class="ga" d="M180 70V210" stroke="#19C37D"/><path class="ga" d="M250 30V210" stroke="#2433FF"/>
  <path class="gt" d="M28 130h24M98 100h24M168 70h24M238 30h24" stroke="#111318"/>
</svg><p>Bandlücke: rot → blau</p></div>'''
for i, sc, kick, t, num, cap, scl in PART:
    extra = GAP if sc == 'color' else ''
    S.append(sec(i, sc, f'''<div class="kick a-wipe">{kick}</div>
    <div class="h t a-split">{t}</div>
    <div class="num a-up">{num}</div>
    <div class="rule a-rule"></div>
    <div class="cap a-up">{cap}</div>{extra}''', 'part', scl))
# 11 Zusammenspiel: follow the current
STOPS = [('bat', 'Batterie', '9 V'), ('res', 'Widerstand', '270 Ω'), ('led', 'Anode', 'langes Bein'), ('pn', 'pn-Übergang', 'Elektron + Loch'), ('light', 'Licht', 'Photon, blau')]
stops = ''.join(f'<div class="stop" style="left:{60 + n * 220}px"><div class="o">{svg(k)}</div><b>{a}</b><p>{b}</p></div>' for n, (k, a, b) in enumerate(STOPS))
S.append(sec(10, 'team', f'''<div class="kick a-wipe">09 — Zusammenspiel</div>
    <div class="h t a-split">Stromkreis</div>
    <div class="num a-up">{cnt(20)}<u>mA</u></div>
    <div class="rule a-rule"></div>
    <div class="cap a-up">fließen durch die LED</div>
    <div id="route"><div id="rtrack"></div><div id="rfill"></div><div id="rdot"></div>{stops}</div>''', 'part', '1 cm'))
# 12 Fazit
CH = [('diode', 'Diode', 'Strom nur in eine Richtung'), ('layers', 'Halbleiter', 'n-Schicht und p-Schicht'), ('pn', 'pn-Übergang', 'Elektron fällt ins Loch'), ('photon', 'Photon', 'so entsteht Licht'),
      ('prism', 'Material', 'bestimmt die Farbe'), ('white', 'Leuchtstoff', 'Blau + Gelb = Weiß'), ('leaf', 'Effizienz', 'bis 90 % weniger Strom'), ('clock', 'Lebensdauer', 'etwa 25 000 Stunden')]
chips = ''.join(f'<div class="chip a-chip" style="left:{160 + (n % 2) * 560}px;top:{360 + (n // 2) * 132}px"><div class="k a-ic">{svg(k)}</div><div><b>{t}</b><p>{p}</p></div></div>' for n, (k, t, p) in enumerate(CH))
S.append(sec(11, 'fazit', f'<div class="kick a-wipe">10 — Fazit</div><div class="h t a-split">Fazit</div>{chips}', 'part', '10 cm'))
# 13 Danke
S.append(sec(12, 'danke', '''<div class="kick a-wipe">Vielen Dank fürs Zuhören</div>
    <div class="h h1 a-split">Danke!</div>
    <div class="h h2 a-split">Fragen?</div>''', scale='1 cm'))
# 14 Quellen
Q = [
 ('Schülerlexikon Physik (Duden Learnattack): Leuchtdiode – Aufbau, pn-Übergang, Rekombination', 'lernhelfer.de/schuelerlexikon/physik/artikel/leuchtdiode'),
 ('Deutsche Physikalische Gesellschaft: physik konkret Nr. 50 „Licht aus Halbleitern“ (Bandlücke, 450 nm / 560 nm, Leuchtstoff, < 10 % Glühlampe)', 'dpg-physik.de/veroeffentlichungen/publikationen/physikkonkret'),
 ('Spektrum der Wissenschaft (07.10.2014): Nobelpreis für Physik 2014 für blaue LEDs', 'spektrum.de/news/nobelpreis-fuer-physik-2014-fuer-blaue-leds/1311659'),
 ('The Nobel Prize: The Nobel Prize in Physics 2014 – Akasaki, Amano, Nakamura', 'nobelprize.org/prizes/physics/2014/summary'),
 ('University of Illinois, ECE (2022): Nick Holonyak Jr., pioneer of LED lighting (1962, rote LED, GaAsP); GE Press Release (2012)', 'ece.illinois.edu/news/51161 · ge.com/news'),
 ('Mikrocontroller.net: Artikel „LED“ (Flussspannung rot 1,8 V, blau 3,6 V; 20 mA; Vorwiderstand)', 'mikrocontroller.net/articles/LED'),
 ('Studyflix: LED-Vorwiderstand berechnen (R = (U − U_LED) / I)', 'studyflix.de/elektrotechnik/led-vorwiderstand-berechnen-5552'),
 ('Verbraucherzentrale (2025): LED-Lampen – worauf Sie beim Kauf achten sollten (25 000 Stunden)', 'verbraucherzentrale.de/wissen/umwelt-haushalt/nachhaltigkeit'),
 ('EnBW Blog (2025): Energiesparende Beleuchtung – 80 bis 90 % weniger Energie, Glühlampe ca. 1 000 Stunden', 'enbw.com/blog/wohnen/energie-sparen'),
 ('Webseite programmiert mit Claude Code (Anthropic); Code: three.js (3D-Darstellung) und GSAP (Animationen)', 'claude.com/claude-code · threejs.org · gsap.com'),
 ('3D-Modelle und Grafiken: selbst erstellt; Schriften: Unbounded, IBM Plex Sans, IBM Plex Mono (SIL OFL)', 'fonts.google.com'),
]
lis = ''.join(f'<li class="a-li">{a} <span>– {b}</span></li>' for a, b in Q)
S.append(sec(13, 'none', f'<div class="kick a-wipe">Anhang</div><div class="h t a-split">Quellen</div><ul>{lis}</ul>', scale='—'))

slides = ''.join(S)
open('out/slides.txt', 'w').write(slides)
subprocess.run(['python3', 'tools/subset.py', 'notes.json', 'out/slides.txt', 'src/page.html'], check=True, capture_output=True)
subprocess.run(['npx', 'esbuild', 'src/main.js', '--bundle', '--minify', '--format=iife', '--outfile=out/main.js', '--log-level=warning'], check=True)
b64 = lambda p: base64.b64encode(open(p, 'rb').read()).decode()
h = open('src/page.html').read()
h = h.replace('__SLIDES__', slides).replace('__SEG__', seg_svg())
for k, f in [('__UNB__', 'Unbounded'), ('__PLEX__', 'PlexSans'), ('__MONOM__', 'MonoMedium'), ('__MONOS__', 'MonoSemi')]:
    h = h.replace(k, b64(f'fonts/{f}.woff2'))
h = h.replace('__NOTESJSON__', json.dumps(json.load(open('notes.json')), ensure_ascii=False).replace('</', '<\\/'))
h = h.replace('__JS__', open('out/main.js').read().replace('</script', '<\\/script'))
open('out/index.html', 'w').write(h)
print(len(h))
