import base64, json, subprocess
from meta import META

# ---- line icons (64x64) for the comparisons ----
IC = {
 'pearls': '<path class="s" d="M6 14c6 26 20 40 26 40s20-14 26-40"/><circle class="sr" cx="14" cy="34" r="5"/><circle class="sr" cx="24" cy="46" r="5.5"/><circle class="sr" cx="40" cy="46" r="5.5"/><circle class="sr" cx="50" cy="34" r="5"/><circle class="s" cx="32" cy="54" r="3"/><circle class="s" cx="8" cy="22" r="2"/><circle class="s" cx="56" cy="22" r="2"/>',
 'giant': '<path class="s" d="M4 56L26 16l8 10 6-6 20 36z"/><path class="sr" d="M22 40c3 3 7 3 10 0M36 40c3 3 7 3 10 0"/><path class="s" d="M44 8h8l-8 8h8M54 0h6l-6 6h6"/>',
 'puzzle': '<path class="s" d="M8 12h16c0-8 12-8 12 0h16v16c-8 0-8 12 0 12v16H36c0 8-12 8-12 0H8V40c8 0 8-12 0-12z"/><path class="sr" d="M30 22l4 8-4 6 4 8"/>',
 'ant': '<circle class="s" cx="16" cy="30" r="7"/><circle class="s" cx="31" cy="32" r="5"/><path class="s" d="M36 32c0-8 22-8 22 2s-22 8-22-2z"/><path class="sr" d="M28 28l-6-12M34 28l2-12M30 37l-8 14M34 37l4 14M40 38l6 12M12 24l-4-10M18 23l2-11"/>',
 'arrow': '<path class="s" d="M6 32h48"/><path class="sr" d="M42 20l14 12-14 12"/><path class="s" d="M6 32l-2-10h8l4 10-4 10H4z"/>',
 'door': '<path class="s" d="M14 58V6h36v52M8 58h48"/><path class="sr" d="M14 6l20 6v52l-20-6z"/><circle class="s" cx="29" cy="34" r="1.6"/>',
 'person': '<circle class="s" cx="32" cy="14" r="8"/><path class="s" d="M18 58V36c0-8 6-12 14-12s14 4 14 12v22M24 58V44M40 58V44"/><path class="sr" d="M6 50h10M48 50h10M10 46v8M54 46v8"/>',
 'tree': '<path class="s" d="M32 60V30M32 44l-10-8M32 38l10-8"/><path class="sr" d="M32 6c10 0 18 7 18 16 0 8-8 12-18 12S14 30 14 22c0-9 8-16 18-16z"/><path class="s" d="M20 60c4-4 8-4 12 0 4-4 8-4 12 0"/>',
}
svg = lambda k: f'<svg viewBox="0 0 64 64">{IC[k]}</svg>'
cnt = lambda n, f='': f'<span class="cnt" data-to="{n}" data-f="{f}">{n}</span>'

def kanji(i):
    k, rd, de, col = META[i]
    chars = ''.join(f'<span class="kc">{c}</span>' for c in k)
    return f'<div class="kanji a-kanji">{chars}<small>{rd}<em>{de}</em></small></div>'

def sec(i, scene, inner, cls=''):
    return f'\n  <section class="slide {cls}" id="s{i+1}" data-scene="{scene}" data-acc="{META[i][3]}">\n    {kanji(i)}\n    {inner}\n  </section>'

S = []
# 1 title
S.append(sec(0, 'hero', '''<div class="kick a-wipe">Länderporträt</div>
    <div class="h h1 a-split">Japan</div>
    <div class="by a-up">Präsentation von Marko <span>· 13 Folien</span></div>'''))
# 2 agenda
AG = [('Inselstaat', 2), ('Vulkan Fuji', 3), ('Erdbeben', 4), ('Tokio', 5), ('Shinkansen', 6), ('Schreine', 7), ('Reis', 8), ('Eine Reise', 9), ('Fazit', 10)]
rows = ''.join(f'<div class="ag a-row" style="top:{240 + n * 82}px"><i style="color:{META[m][3]}">{n+1:02d}</i><span>{t}</span><em style="color:{META[m][3]}">{META[m][0] if len(META[m][0]) < 3 else META[m][0][:2]}</em><div class="ln"></div></div>' for n, (t, m) in enumerate(AG))
S.append(sec(1, 'agenda', f'<div class="kick a-wipe">Gliederung</div>{rows}'))
# 3-9 topic slides
PART = [
 (2, 'lage', '01 — Lage', 'Inselstaat', cnt(14125, 'sp'), 'Inseln, neu gezählt im Jahr 2023', 'pearls', 'ICH VERGLEICHE ES MIT', 'einer Perlenkette'),
 (3, 'fuji', '02 — Vulkan', 'Fuji', cnt(3776, 'sp') + '<u>m</u>', 'der höchste Berg Japans', 'giant', 'ICH VERGLEICHE IHN MIT', 'einem schlafenden Riesen'),
 (4, 'quake', '03 — Natur', 'Erdbeben', cnt(4), 'Erdplatten treffen sich unter Japan', 'puzzle', 'ICH VERGLEICHE ES MIT', 'vier Puzzleteilen'),
 (5, 'tokyo', '04 — Hauptstadt', 'Tokio', cnt(14) + '<u>Mio.</u>', 'Menschen, mehr als in ganz Bayern', 'ant', 'ICH VERGLEICHE ES MIT', 'einem Ameisenhaufen'),
 (6, 'train', '05 — Technik', 'Shinkansen', cnt(320) + '<u>km/h</u>', 'so schnell fährt er heute, seit 1964', 'arrow', 'ICH VERGLEICHE IHN MIT', 'einem Pfeil'),
 (7, 'temple', '06 — Religion', 'Schreine', '<small>über</small>' + cnt(100000, 'sp'), 'Schreine im ganzen Land', 'door', 'DAS TORII IST WIE', 'eine Tür zwischen zwei Welten'),
 (8, 'rice', '07 — Essen', 'Reis', cnt(53) + '<u>kg</u>', 'isst ein Mensch in Japan pro Jahr', 'person', 'SO SCHWER WIE', 'ein Schüler aus unserer Klasse'),
]
for i, sc, kick, t, num, cap, ic, small, word in PART:
    S.append(sec(i, sc, f'''<div class="kick a-wipe">{kick}</div>
    <div class="h t a-split">{t}</div>
    <div class="num a-up">{num}</div>
    <div class="cap a-up">{cap}</div>
    <div class="cmp"><div class="ic a-ic">{svg(ic)}</div><div><small class="a-up">{small}</small><b class="a-split">{word}</b></div></div>''', 'part'))
# 10 journey
STOPS = [('東京', 'Tokio', 'Stadt'), ('富士', 'Fuji', 'Natur'), ('地震', 'Warnsystem', 'Technik'), ('京都', 'Kyoto', 'Tradition'), ('米', 'Mittagessen', 'Reis &amp; Sushi')]
stops = ''.join(f'<div class="stop" style="left:{60 + n * 215}px"><div class="o">{k}</div><b>{a}</b><p>{b}</p></div>' for n, (k, a, b) in enumerate(STOPS))
S.append(sec(9, 'reise', f'''<div class="kick a-wipe">08 — Zusammenspiel</div>
    <div class="h t a-split">Eine Reise</div>
    <div class="num a-up">{cnt(135)}<u>Min.</u></div>
    <div class="cap a-up">mit dem Shinkansen von Tokio nach Kyoto, etwa 450 km</div>
    <div id="route"><div id="rtrack"></div><div id="rfill"></div><div id="rdot"></div>{stops}</div>''', 'part'))
# 11 fazit
CH = [(2, 'Inselstaat', 'über 14 000 Inseln'), (3, 'Fuji', 'schlafender Vulkan'), (4, 'Erdbeben', '4 Erdplatten'), (5, 'Tokio', '14 Mio. Menschen'),
      (6, 'Shinkansen', 'bis 320 km/h'), (7, 'Schreine', 'Tor zur heiligen Welt'), (8, 'Reis', '53 kg pro Jahr')]
chips = ''.join(f'<div class="chip a-chip" style="left:{330 + (n % 2) * 450}px;top:{470 + (n // 2) * 112}px"><div class="k l{len(META[m][0])}" style="background:{META[m][3]}">{META[m][0]}</div><div><b>{t}</b><p>{p}</p></div></div>' for n, (m, t, p) in enumerate(CH))
treeic = svg('tree').replace('class="s"', 'class="s" style="stroke:#fff"').replace('class="sr"', 'class="sr" style="stroke:#F2B6C6"')
chips += f'<div class="chip a-chip" style="left:780px;top:{470 + 3 * 112}px"><div class="k" style="background:var(--ink)">{treeic}</div><div><b>Wie ein Baum</b><p>alte Wurzeln, neue Blätter</p></div></div>'
S.append(sec(10, 'fazit', f'''<div class="kick a-wipe">09 — Fazit</div>
    <div class="h t a-split" style="left:324px;top:296px">Alt &amp; Neu</div>{chips}''', 'part'))
# 12 danke
S.append(sec(11, 'danke', '''<div class="kick a-wipe" style="left:330px;top:290px">Vielen Dank fürs Zuhören</div>
    <div class="h h1 a-split">Danke!</div>
    <div class="h h2 a-split">Fragen?</div>'''))
# 13 sources
Q = [
 ('AccuWeather / CNN (06.03.2023): Japan just found 7,000 islands it didn\u2019t know it had (14 125 Inseln, GSI)', 'accuweather.com/en/travel/japan-discovered-7000-islands-territory-recount/1492944'),
 ('Japan Experience: Mount Fuji in numbers (3 776 m, Ausbruch 1707, UNESCO 2013)', 'japan-experience.com/plan-your-trip/to-know/japanese-history/mount-fuji-in-numbers'),
 ('Bayerische Zugspitzbahn: Die Zugspitze (2 962 m)', 'zugspitze.de/de/Unsere-Bergwelten/Die-Gebiete/Zugspitze'),
 ('nippon.com (07.10.2019): Nearly 20% of Large Earthquakes Happen in Japan (18,5 %, 4 Platten)', 'nippon.com/en/japan-data/h00549/'),
 ('GO TOKYO: Tokio – Überblick (ca. 14 Millionen Einwohner)', 'gotokyo.org/de/plan/tokyo-outline/'),
 ('Bayerisches Landesamt für Statistik: Bevölkerung Bayern', 'statistik.bayern.de'),
 ('TOKYO SKYTREE (offizielle Seite): About (634 m)', 'tokyo-skytree.jp/en/about/'),
 ('nippon.com (01.10.2014): The Shinkansen Turns 50 (1964, 210 km/h, 320 km/h)', 'nippon.com/en/features/h00078/'),
 ('Japan Experience: Shinto Shrines / Torii (über 100 000 Schreine)', 'japan-experience.com/plan-your-trip/to-know/understanding-japan/shinto-shrines'),
 ('nippon.com (11.06.2026): Reisverbrauch pro Kopf (4,435 kg im Monat); UNESCO: Washoku (2013)', 'nippon.com/en/articles/-/55058 · ich.unesco.org'),
 ('Kyoto City Tourism: Getting to Kyoto (ca. 135 Min.); Ekitan: Tokyo–Kyoto (ca. 450 km); JR East: Erdbeben-Frühwarnsystem', 'kyoto.travel · ekitan.com · jreast.co.jp'),
 ('Webseite programmiert mit Claude Code (Anthropic); Code: three.js (3D-Darstellung) und GSAP (Animationen)', 'claude.com/claude-code · threejs.org · gsap.com'),
 ('3D-Modell, Karte und Grafiken: selbst erstellt; Schriften: Zen Old Mincho, Zen Kaku Gothic New (SIL OFL)', 'fonts.google.com'),
]
lis = ''.join(f'<li class="a-li">{a} <span>– {b}</span></li>' for a, b in Q)
S.append(sec(12, 'none', f'<div class="kick a-wipe">Anhang</div><div class="h t a-split">Quellen</div><ul>{lis}</ul>'))

slides = ''.join(S)
open('out/slides.txt', 'w').write(slides)
subprocess.run(['python3', 'tools/subset.py', 'notes.json', 'meta.py', 'out/slides.txt', 'src/page.html'], check=True, capture_output=True)
subprocess.run(['npx', 'esbuild', 'src/main.js', '--bundle', '--minify', '--format=iife', '--outfile=out/main.js', '--log-level=warning'], check=True)
b64 = lambda p: base64.b64encode(open(p, 'rb').read()).decode()
h = open('src/page.html').read()
h = h.replace('__SLIDES__', slides)
for k, f in [('__MINB__', 'MinchoBlack'), ('__MIN7__', 'MinchoBold'), ('__GOTM__', 'GothicMedium'), ('__GOTB__', 'GothicBold'), ('__GOTK__', 'GothicBlack')]:
    h = h.replace(k, b64(f'fonts/{f}.woff2'))
h = h.replace('__NOTESJSON__', json.dumps(json.load(open('notes.json')), ensure_ascii=False).replace('</', '<\\/'))
h = h.replace('__JS__', open('out/main.js').read().replace('</script', '<\\/script'))
open('out/index.html', 'w').write(h)
print(len(h))
