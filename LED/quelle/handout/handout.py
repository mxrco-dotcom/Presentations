import base64
from PIL import Image
b64 = lambda p: base64.b64encode(open(p, 'rb').read()).decode()
for f in ['hero', 'chip']:
    im = Image.open(f'handout/{f}.png'); im.crop(im.getbbox()).save(f'handout/{f}_c.png')
rows = [
 ('01', 'Leuchtdiode', 'LED = Light Emitting Diode. Eine Diode lässt Strom nur in eine Richtung durch – die LED leuchtet dabei.', '1962', 'erste rote LED (Holonyak)'),
 ('02', 'Aufbau', 'Kunststoff-Linse, Chip in einer Reflektor-Schale, Golddraht. Langes Bein = Anode (+), kurzes Bein = Kathode (−).', 'Ø 5 mm', 'Standard-LED'),
 ('03', 'Halbleiter', 'Durch Dotierung (fremde Atome) entstehen zwei Schichten: n-Schicht mit freien Elektronen, p-Schicht mit Löchern.', '2', 'Schichten'),
 ('04', 'pn-Übergang', 'Grenze zwischen n und p. Durchlassrichtung: + an p, − an n → Strom fließt. Sperrrichtung: kein Strom, kein Licht.', '3,6 V', 'blaue LED (rot: 1,8 V)'),
 ('05', 'Licht entsteht', 'Ein Elektron fällt in ein Loch (Rekombination). Die frei werdende Energie wird als Lichtteilchen (Photon) abgegeben.', '1 Photon', 'pro Rekombination'),
 ('06', 'Farben', 'Das Material bestimmt die Bandlücke („Treppenstufe“): kleine Stufe = rot, große Stufe = blau. Blau: Galliumnitrid.', '450 nm', 'blaues Licht (gelb: 560 nm)'),
 ('07', 'Weißes Licht', 'Blauer Chip + gelber Leuchtstoff → Blau und Gelb zusammen sehen weiß aus. Nobelpreis: Akasaki, Amano, Nakamura.', '2014', 'Nobelpreis Physik'),
 ('08', 'Effizienz', 'Glühlampe: unter 10 % der Energie wird Licht, der Rest Wärme. LED: 80–90 % weniger Strom. 1 000 h gegen 25 000 h.', 'bis 90 %', 'weniger Strom'),
]
COL = ['#FF4A4A', '#FFB547', '#3FD3FF', '#5B7BFF', '#8E7BFF', '#3BE08F', '#FFD36B', '#9DFF6A']
cards = ''.join(f'<div class="cd"><div class="ch"><span class="dt" style="background:{COL[k]}"></span><i>{n}</i><b>{t}</b></div><p>{d}</p><div class="vz"><em>{z}</em> {s}</div></div>' for k, (n, t, d, z, s) in enumerate(rows))
st = [('Batterie', '9 V'), ('Vorwiderstand', '270 Ω'), ('Anode', 'langes Bein'), ('pn-Übergang', 'Elektron + Loch'), ('Licht', 'Photon, blau')]
flow = ''.join(f'<li><b>{a}</b> <small>{b}</small></li>' for a, b in st)
html = f'''<!DOCTYPE html><html lang="de"><head><meta charset="utf-8"><title>Handout – Funktionsweise von LED</title><style>
@font-face{{font-family:G;src:url(data:font/woff2;base64,{b64('fonts/SpaceGrotesk.woff2')});font-weight:300 700}}
@font-face{{font-family:Mo;src:url(data:font/woff2;base64,{b64('fonts/SpaceMonoR.woff2')})}}
@font-face{{font-family:Mo;src:url(data:font/woff2;base64,{b64('fonts/SpaceMonoB.woff2')});font-weight:700}}
@page{{size:A4;margin:0}}*{{box-sizing:border-box;margin:0;padding:0}}
body{{width:210mm;height:297mm;padding:0;font:400 8.6pt/1.38 G,sans-serif;color:#10131A;background:#fff;overflow:hidden}}
.hdr{{background:#0B0E16;color:#F2F4F8;height:52mm;padding:9mm 12mm;display:flex;justify-content:space-between;align-items:center;position:relative;overflow:hidden}}
.hdr:before{{content:'';position:absolute;inset:0;background-image:radial-gradient(circle at 1.2mm 1.2mm,rgba(150,165,210,.22) .45mm,transparent .6mm);background-size:3mm 3mm;-webkit-mask-image:linear-gradient(90deg,transparent 0,#000 70%);mask-image:linear-gradient(90deg,transparent 0,#000 70%)}}
.lb{{font:700 7pt Mo;letter-spacing:.22em;text-transform:uppercase;color:#9BA3B4}}
h1{{font:500 30pt/1 G;letter-spacing:-.035em;margin-top:3mm}}h1 span{{color:#7E97FF}}
.sub{{font:400 11pt/1.2 G;color:#C9CFDB;margin-top:2.4mm}}
.hero{{height:40mm;position:relative;filter:drop-shadow(0 0 6mm rgba(91,123,255,.55))}}
.main{{padding:6mm 12mm 0;display:grid;grid-template-columns:1fr 58mm;gap:7mm}}
h2{{font:700 7.4pt Mo;letter-spacing:.2em;text-transform:uppercase;color:#5C6476;margin:0 0 2.6mm}}
.grid{{display:grid;grid-template-columns:1fr 1fr;gap:3.4mm}}
.cd{{border:.6pt solid #D5D9E1;border-radius:2.6mm;padding:3.4mm 3.4mm 3mm;display:flex;flex-direction:column}}
.ch{{display:flex;align-items:center;gap:1.8mm;margin-bottom:1.2mm}}.ch i{{font:700 7pt Mo;font-style:normal;color:#5C6476}}.ch b{{font:600 10pt G;letter-spacing:-.02em}}
.dt{{width:2.4mm;height:2.4mm;border-radius:50%}}
.cd p{{flex:1;font-size:9pt;line-height:1.42}}
.vz{{margin-top:1.6mm;font:400 7pt Mo;color:#5C6476}}.vz em{{font:700 9.6pt Mo;font-style:normal;color:#10131A;background:#EEF0F4;border-radius:5mm;padding:.3mm 2mm;margin-right:1mm}}
.side ol{{list-style:none;position:relative;padding-left:5mm}}
.side ol:before{{content:'';position:absolute;left:1.1mm;top:2mm;bottom:2mm;width:.7pt;background:#10131A}}
.side li{{position:relative;padding:1.1mm 0}}.side li:before{{content:'';position:absolute;left:-5mm;top:2.2mm;width:2.4mm;height:2.4mm;border-radius:50%;background:#fff;border:.8pt solid #10131A}}
.side li:last-child:before{{background:#5B7BFF;border-color:#5B7BFF;box-shadow:0 0 2mm #5B7BFF}}
.side li b{{font:600 9pt G}}.side li small{{display:block;font:400 7pt Mo;color:#5C6476}}
.calc{{margin-top:2.4mm;font-size:8pt;background:#F3F5F9;border-radius:2mm;padding:2.4mm}}
.chip{{width:100%;margin-top:3mm}}
.merk{{margin-top:3mm;font:500 12pt/1.25 G;letter-spacing:-.02em;border-top:1.2pt solid #10131A;padding-top:2.4mm}}.merk span{{color:#3D5BFF}}
.q{{margin:7mm 12mm 0;padding-top:2.6mm;border-top:.6pt solid #D5D9E1;font-size:6.4pt;line-height:1.36;color:#444;columns:2;column-gap:7mm}}
.q li{{list-style:none;break-inside:avoid}}
</style></head><body>
<div class="hdr"><div><div class="lb">Physik · Elektronik · Handout</div><h1>Funktionsweise<br>von <span>LED</span></h1><div class="sub">Wie aus Strom Licht wird</div></div><img class="hero" src="hero_c.png"></div>
<div class="main"><div><h2>Die LED in acht Schritten</h2><div class="grid">{cards}</div></div>
<div class="side"><h2>Zusammenspiel</h2><ol>{flow}</ol>
<div class="calc">Der <b>Vorwiderstand</b> begrenzt den Strom, sonst wird die LED zu heiß.<br>9 V − 3,6 V = 5,4 V<br>5,4 V : 0,02 A = <b>270 Ω</b> für <b>20 mA</b></div>
<img class="chip" src="chip_c.png">
<div class="merk">Elektron fällt ins Loch → <span>Photon</span> → Licht.</div>
<p style="margin-top:1.6mm">Das Material bestimmt die Farbe, ein gelber Leuchtstoff macht aus Blau Weiß. LEDs sparen bis zu 90 % Strom und halten etwa 25 000 Stunden.</p></div></div>
<ul class="q">
<li>[1] Schülerlexikon Physik: Leuchtdiode – lernhelfer.de</li>
<li>[2] Deutsche Physikalische Gesellschaft: physik konkret Nr. 50 (LED) – dpg-physik.de</li>
<li>[3] Spektrum (07.10.2014): Nobelpreis für Physik 2014 für blaue LEDs – spektrum.de</li>
<li>[4] The Nobel Prize in Physics 2014 – nobelprize.org</li>
<li>[5] University of Illinois ECE (2022): Nick Holonyak Jr.; GE Press Release (2012)</li>
<li>[6] Mikrocontroller.net: Artikel „LED“ – Flussspannung, 20 mA, Vorwiderstand</li>
<li>[7] Studyflix: LED-Vorwiderstand berechnen – studyflix.de</li>
<li>[8] Verbraucherzentrale (2025): LED-Lampen – verbraucherzentrale.de</li>
<li>[9] EnBW Blog (2025): Energiesparende Beleuchtung – enbw.com</li>
<li>[10] Webseite programmiert mit Claude Code (Anthropic); three.js, GSAP · 3D-Modelle selbst erstellt</li>
</ul>
</body></html>'''
open('handout/handout.html', 'w').write(html)
