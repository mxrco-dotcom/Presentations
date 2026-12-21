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
tr = ''.join(f'<tr><td><i>{n}</i><b>{t}</b></td><td>{d}</td><td class="n">{z}<small>{s}</small></td></tr>' for n, t, d, z, s in rows)
st = [('Batterie', '9 V'), ('Vorwiderstand', '270 Ω'), ('Anode', 'langes Bein'), ('pn-Übergang', 'Elektron + Loch'), ('Licht', 'Photon, blau')]
flow = '<div class="fa">→</div>'.join(f'<div class="st"><b>{a}</b><small>{b}</small></div>' for a, b in st)
html = f'''<!DOCTYPE html><html lang="de"><head><meta charset="utf-8"><title>Handout – Funktionsweise von LED</title><style>
@font-face{{font-family:U;src:url(data:font/woff2;base64,{b64('fonts/Unbounded.woff2')});font-weight:200 900}}
@font-face{{font-family:S;src:url(data:font/woff2;base64,{b64('fonts/PlexSans.woff2')});font-weight:100 700}}
@font-face{{font-family:Mo;src:url(data:font/woff2;base64,{b64('fonts/MonoSemi.woff2')})}}
@page{{size:A4;margin:0}}*{{box-sizing:border-box;margin:0;padding:0}}
body{{width:210mm;height:297mm;padding:11mm 13mm 9mm;font:400 8.7pt/1.38 S,sans-serif;color:#111318;background:#F7F8F5;position:relative;overflow:hidden;
 background-image:radial-gradient(circle at 1px 1px,rgba(17,19,24,.09) .8px,transparent 1.1px);background-size:4mm 4mm}}
.top{{display:flex;justify-content:space-between;align-items:center;height:44mm}}
.kick{{font:7.2pt Mo;letter-spacing:.24em;text-transform:uppercase;display:flex;align-items:center;gap:2mm}}.kick:before{{content:'';width:2.4mm;height:2.4mm;border-radius:.5mm;background:#2433FF;box-shadow:0 0 2mm rgba(36,51,255,.7)}}
h1{{font:800 34pt/.98 U;letter-spacing:-.04em;margin-top:2.5mm}}h1 span{{color:#2433FF}}
.sub{{font:600 11pt/1.2 U;letter-spacing:-.02em;margin-top:2mm}}
.spec{{height:1.4mm;width:62mm;border-radius:1mm;margin-top:3mm;background:linear-gradient(90deg,#7B2CFF,#2433FF 20%,#00A6FF 36%,#19C37D 54%,#FFC21A 72%,#FF7A1A 85%,#E8212E)}}
.hero{{height:46mm;margin-right:4mm}}
h2{{font:700 11pt/1 U;letter-spacing:-.02em;margin:3.6mm 0 1.8mm;padding-bottom:1.5mm;border-bottom:1pt solid #111318;display:flex;gap:3mm;align-items:baseline}}h2 i{{font:8pt Mo;font-style:normal;color:#2433FF}}
table{{width:100%;border-collapse:collapse}}
th{{font:6.4pt Mo;letter-spacing:.16em;color:#555B65;text-align:left;padding:1mm 1.5mm;border-bottom:.6pt solid #c9cdd3;text-transform:uppercase}}
td{{padding:1.3mm 1.5mm;border-bottom:.6pt solid #e1e3e6;vertical-align:middle}}
td:first-child{{width:34mm;white-space:nowrap}}td:first-child i{{font:7pt Mo;font-style:normal;color:#2433FF;margin-right:2mm}}td:first-child b{{font:700 8.6pt U;letter-spacing:-.02em}}
td.n{{width:31mm;font:800 12pt/1.05 U;color:#2433FF;letter-spacing:-.03em}}td.n small{{display:block;font:400 6.8pt S;color:#555B65;letter-spacing:0;margin-top:.4mm}}
.two{{display:flex;gap:5mm;align-items:center}}
.flow{{display:flex;align-items:stretch;gap:1.2mm;flex:1}}
.st{{flex:1;background:#fff;border:.6pt solid #111318;border-radius:1.6mm;padding:1.6mm 1mm;text-align:center;line-height:1.2}}
.st b{{display:block;font:700 7.2pt U;letter-spacing:-.02em}}.st small{{color:#555B65;font:6.4pt Mo}}
.fa{{display:flex;align-items:center;color:#2433FF;font-weight:700}}
.chip{{height:30mm}}
.merk{{font:700 12pt/1.25 U;letter-spacing:-.02em;margin-top:1mm}}.merk span{{color:#2433FF}}
.q{{font-size:6.5pt;line-height:1.34;color:#444;columns:2;column-gap:6mm}}.q li{{list-style:none;padding-left:2.6mm;position:relative;break-inside:avoid}}.q li:before{{content:'';position:absolute;left:0;top:1.2mm;width:1.3mm;height:1.3mm;border-radius:.3mm;background:#2433FF}}
.bar{{position:absolute;left:0;right:0;bottom:0;height:2mm;background:linear-gradient(90deg,#7B2CFF,#2433FF 20%,#00A6FF 36%,#19C37D 54%,#FFC21A 72%,#FF7A1A 85%,#E8212E)}}
</style></head><body>
<div class="top"><div><div class="kick">Physik · Elektronik · Handout</div><h1>Funktionsweise<br>von <span>LED</span></h1><div class="sub">Wie aus Strom Licht wird</div><div class="spec"></div></div><img class="hero" src="hero_c.png"></div>
<h2><i>01</i> Die LED in acht Schritten</h2>
<table><tr><th>Thema</th><th>Das Wichtigste</th><th>Zahl</th></tr>{tr}</table>
<h2><i>02</i> Zusammenspiel: ein einfacher Stromkreis</h2>
<div class="two"><div style="flex:1"><div class="flow">{flow}</div>
<p style="margin-top:2mm">Der <b>Vorwiderstand</b> begrenzt den Strom, sonst wird die LED zu heiß. Rechnung: 9 V − 3,6 V = 5,4 V; 5,4 V : 0,02 A = <b>270 Ω</b> für <b>20 mA</b>.</p></div><img class="chip" src="chip_c.png"></div>
<h2><i>03</i> Fazit</h2>
<div class="merk">Elektron fällt ins Loch → <span>Photon</span> → Licht.</div>
<p>Das Material bestimmt die Farbe, ein gelber Leuchtstoff macht aus Blau Weiß. LEDs sparen bis zu 90 % Strom und halten etwa 25 000 Stunden.</p>
<h2><i>04</i> Quellen</h2>
<ul class="q">
<li>Schülerlexikon Physik: Leuchtdiode – lernhelfer.de</li>
<li>Deutsche Physikalische Gesellschaft: physik konkret Nr. 50 (LED) – dpg-physik.de</li>
<li>Spektrum (07.10.2014): Nobelpreis für Physik 2014 für blaue LEDs – spektrum.de</li>
<li>The Nobel Prize in Physics 2014 – nobelprize.org</li>
<li>University of Illinois ECE (2022): Nick Holonyak Jr.; GE Press Release (2012)</li>
<li>Mikrocontroller.net: Artikel „LED“ – Flussspannung, 20 mA, Vorwiderstand</li>
<li>Studyflix: LED-Vorwiderstand berechnen – studyflix.de</li>
<li>Verbraucherzentrale (2025): LED-Lampen – verbraucherzentrale.de</li>
<li>EnBW Blog (2025): Energiesparende Beleuchtung – enbw.com</li>
<li>Webseite programmiert mit Claude Code (Anthropic); three.js, GSAP · 3D-Modelle selbst erstellt</li>
</ul>
<div class="bar"></div>
</body></html>'''
open('handout/handout.html', 'w').write(html)
