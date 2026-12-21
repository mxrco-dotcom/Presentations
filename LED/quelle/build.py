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

def sec(i, scene, inner, cls='', c='#5B7BFF', v=''):
    return f'\n  <section class="slide {cls}" id="s{i+1}" data-scene="{scene}" data-c="{c}" data-v="{v}">\n    {inner}\n  </section>'

SPEC = ['#FF4A4A', '#FF8A3D', '#FFC23D', '#3BE08F', '#3FD3FF', '#5B7BFF', '#8E6BFF', '#FF5FB0', '#F2F4F8', '#3BE08F']
S = []
# 1 title (no presenter name - asked explicitly): "LED" drawn as a glowing dot matrix
S.append(sec(0, 'hero', '''<canvas id="dm" class="a-dm" width="1400" height="330"></canvas>
    <div class="sub a-up">Funktionsweise einer Leuchtdiode</div>
    <div class="lbl a-up">Physik · Elektronik</div>''', v='title'))
# 2 agenda as a 5 x 2 grid
AG = ['Was ist eine LED?', 'Aufbau', 'Halbleiter', 'pn-Übergang', 'Licht entsteht', 'Farben', 'Weißes Licht', 'Effizienz', 'Zusammenspiel', 'Fazit']
rows = ''.join(f'<div class="ag a-ag" style="left:{110 + (n % 5) * 346}px;top:{640 + (n // 5) * 186}px;--k:{SPEC[n]}"><i>{n+1:02d}</i><span>{t}</span></div>' for n, t in enumerate(AG))
S.append(sec(1, 'agenda', f'<div class="h t a-split">Gliederung</div>{rows}', v='tall'))
# 3-10 topic slides: title + caption bottom left, the key number on a meter display bottom right
PART = [
 (2, 'grund', 'Leuchtdiode', 'Ein Halbleiter, der Strom direkt in Licht verwandelt', 'Erste rote LED', cnt(1962), '#FF4A4A'),
 (3, 'aufbau', 'Aufbau', 'Linse, Chip, Reflektor und zwei Beine', 'Durchmesser', '<small>Ø</small>' + cnt(5) + '<u>mm</u>', '#FFB547'),
 (4, 'chipSplit', 'Halbleiter', 'Eine n-Schicht und eine p-Schicht im Chip', 'Schichten', cnt(2), '#3FD3FF'),
 (5, 'chipPN', 'pn-Übergang', 'Erst ab dieser Spannung fließt Strom', 'Spannung · blau', cnt(36, 'v') + '<u>V</u>', '#5B7BFF'),
 (6, 'chipLight', 'Licht entsteht', 'Ein Elektron fällt in ein Loch', 'Pro Elektron', cnt(1) + '<u>Photon</u>', '#8E7BFF'),
 (7, 'color', 'Farben', 'Das Material bestimmt die Farbe', 'Wellenlänge · blau', cnt(450) + '<u>nm</u>', '#3BE08F'),
 (8, 'white', 'Weißes Licht', 'Blauer Chip plus gelber Leuchtstoff', 'Nobelpreis', cnt(2014), '#FFD36B'),
 (9, 'eff', 'Effizienz', 'Weniger Strom als eine Glühlampe', 'Strom gespart', '<small>bis</small>' + cnt(90) + '<u>%</u>', '#9DFF6A'),
]
meter = lambda lb, v: f'<div class="meter a-meter"><div class="lb">{lb}</div><div class="v">{v}</div></div>'
for i, sc, t, cap, lb, num, c in PART:
    S.append(sec(i, sc, f'''<div class="h t a-split">{t}</div>
    <div class="cap a-up">{cap}</div>
    {meter(lb, num)}''', 'part', c))
# 11 Zusammenspiel: follow the current, vertical schematic on the left
STOPS = [('bat', 'Batterie', '9 V'), ('res', 'Widerstand', '270 Ω'), ('led', 'Anode', 'langes Bein'), ('pn', 'pn-Übergang', 'Elektron + Loch'), ('light', 'Licht', 'Photon, blau')]
stops = ''.join(f'<div class="stop" style="top:{n * 130}px"><div class="o">{svg(k)}</div><div><b>{a}</b><p>{b}</p></div></div>' for n, (k, a, b) in enumerate(STOPS))
S.append(sec(10, 'team', f'''<div class="h t a-split">Stromkreis</div>
    <div class="cap a-up">9 V Batterie, 270 Ω Widerstand, eine LED</div>
    {meter('Strom', cnt(20) + '<u>mA</u>')}
    <div id="route"><div id="rtrack"></div><div id="rfill"></div><div id="rdot"></div>{stops}</div>''', 'part', '#5B7BFF', 'side'))
# 12 Fazit: five sentences, each with its own LED colour
FZ = [('#FF4A4A', 'Strom fließt nur in <b>eine Richtung</b>.'), ('#FFB547', 'Im <b>pn-Übergang</b> fällt ein Elektron in ein Loch.'),
      ('#5B7BFF', 'Dabei entsteht ein <b>Photon</b>, also Licht.'), ('#3BE08F', 'Das <b>Material</b> bestimmt die Farbe.'),
      ('#F2F4F8', 'LEDs brauchen bis zu <b>90 % weniger</b> Strom.')]
fz = ''.join(f'<div class="fz a-fz" style="top:{330 + n * 118}px;--k:{c}"><em></em><span>{t}</span></div>' for n, (c, t) in enumerate(FZ))
S.append(sec(11, 'fazit', f'<div class="h t a-split">Fazit</div>{fz}', '', '#5B7BFF', 'side'))
# 13 Danke
S.append(sec(12, 'danke', '''<div class="h h1 a-split">Danke fürs Zuhören!</div>
    <div class="pill a-pill">Fragen?</div>''', '', '#5B7BFF', 'full'))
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
 ('3D-Modelle und Grafiken: selbst erstellt; Schriften: Space Grotesk, Space Mono (SIL OFL)', 'fonts.google.com'),
]
lis = ''.join(f'<li class="a-li" data-n="{n+1:02d}">{a}<span>{b}</span></li>' for n, (a, b) in enumerate(Q))
S.append(sec(13, 'none', f'<div class="h t a-split">Quellen</div><ol>{lis}</ol>', '', '#5B7BFF', 'full'))

slides = ''.join(S)
open('out/slides.txt', 'w').write(slides)
subprocess.run(['python3', 'tools/subset.py', 'notes.json', 'out/slides.txt', 'src/page.html'], check=True, capture_output=True)
subprocess.run(['npx', 'esbuild', 'src/main.js', '--bundle', '--minify', '--format=iife', '--outfile=out/main.js', '--log-level=warning'], check=True)
b64 = lambda p: base64.b64encode(open(p, 'rb').read()).decode()
h = open('src/page.html').read()
h = h.replace('__SLIDES__', slides).replace('__LEDS__', '<i></i>' * 14)
for k, f in [('__SG__', 'SpaceGrotesk'), ('__SMR__', 'SpaceMonoR'), ('__SMB__', 'SpaceMonoB')]:
    h = h.replace(k, b64(f'fonts/{f}.woff2'))
h = h.replace('__NOTESJSON__', json.dumps(json.load(open('notes.json')), ensure_ascii=False).replace('</', '<\\/'))
h = h.replace('__JS__', open('out/main.js').read().replace('</script', '<\\/script'))
open('out/index.html', 'w').write(h)
print(len(h))
