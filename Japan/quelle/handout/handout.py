import base64, sys
sys.path.insert(0, '.')
from meta import META
b64 = lambda p: base64.b64encode(open(p, 'rb').read()).decode()
A = lambda i: META[i][3]
rows = [
 (2, 'Inselstaat', 'Japan besteht nur aus Inseln. Die vier Hauptinseln: Hokkaido, Honshu, Shikoku, Kyushu.', 'eine Perlenkette', '14 125', 'Inseln (Zählung 2023)'),
 (3, 'Fuji', 'Höchster Berg Japans, ein Vulkan. Letzter Ausbruch 1707. Seit 2013 UNESCO-Welterbe. (Zugspitze: 2 962 m)', 'ein schlafender Riese', '3 776 m', 'hoch'),
 (4, 'Erdbeben', 'Vier Erdplatten treffen sich unter Japan. Japan hat 0,28 % der Landfläche, aber 18,5 % der starken Erdbeben.', 'vier Puzzleteile', '4', 'Erdplatten'),
 (5, 'Tokio', 'Hauptstadt, sehr modern. Höchstes Bauwerk: Tokyo Skytree (634 m).', 'ein Ameisenhaufen', '14 Mio.', 'Menschen, mehr als Bayern'),
 (6, 'Shinkansen', 'Hochgeschwindigkeitszug, „Bullet Train“. Erste Fahrt am 1. Oktober 1964 (210 km/h).', 'ein Pfeil', '320 km/h', 'heute höchstens'),
 (7, 'Schreine', 'Shinto und Buddhismus. Das rote Tor (Torii) trennt Alltag und heiligen Ort. Tempel haben oft eine Pagode.', 'eine Tür zwischen zwei Welten', '100 000', 'über so viele Schreine'),
 (8, 'Reis', 'Wichtigstes Lebensmittel (4,4 kg im Monat). Sushi = Reis mit rohem Fisch. Washoku seit 2013 UNESCO-Kulturerbe.', 'so schwer wie ein Schüler', '53 kg', 'pro Person im Jahr'),
]
tr = ''.join(f'<tr><td><span class="k" style="background:{A(i)}">{META[i][0]}</span><b>{t}</b></td><td>{d}</td><td class="c">{c}</td><td class="n" style="color:{A(i)}">{n}<small>{s}</small></td></tr>' for i, t, d, c, n, s in rows)
st = [('東京', 'Tokio', 'Stadt'), ('富士', 'Fuji', 'Natur'), ('地震', 'Warnsystem', 'Technik'), ('京都', 'Kyoto', 'Tradition'), ('米', 'Essen', 'Reis &amp; Sushi')]
flow = '<div class="fa">→</div>'.join(f'<div class="st"><i>{k}</i><b>{a}</b><small>{b}</small></div>' for k, a, b in st)
html = f'''<!DOCTYPE html><html lang="de"><head><meta charset="utf-8"><title>Handout – Japan</title><style>
@font-face{{font-family:Min;src:url(data:font/woff2;base64,{b64('fonts/MinchoBlack.woff2')});font-weight:900}}
@font-face{{font-family:Got;src:url(data:font/woff2;base64,{b64('fonts/GothicMedium.woff2')});font-weight:500}}
@font-face{{font-family:Got;src:url(data:font/woff2;base64,{b64('fonts/GothicBold.woff2')});font-weight:700}}
@page{{size:A4;margin:0}}*{{box-sizing:border-box;margin:0;padding:0}}
body{{width:210mm;height:297mm;padding:12mm 14mm 10mm;font:500 8.8pt/1.38 Got,sans-serif;color:#18181C;background:#FBF9F4;position:relative;overflow:hidden}}
.top{{display:flex;justify-content:space-between;align-items:center;height:46mm}}
.kick{{font:700 7.5pt Got;letter-spacing:.28em;color:#C2301C;text-transform:uppercase}}
h1{{font:900 46pt/1 Min,serif;margin-top:2mm;display:flex;align-items:baseline;gap:4mm}}h1 span{{color:#C2301C;font-size:30pt}}
.by{{color:#5A5650;margin-top:2.5mm}}
.hero{{height:50mm;margin-right:-6mm}}
h2{{font:900 13pt/1 Min,serif;margin:4mm 0 2mm;padding-bottom:1.6mm;border-bottom:1pt solid #18181C;display:flex;gap:3mm;align-items:baseline}}h2 i{{font-style:normal;color:#C2301C}}
table{{width:100%;border-collapse:collapse}}
th{{font:700 6.6pt Got;letter-spacing:.18em;color:#777;text-align:left;padding:1.2mm 1.5mm;border-bottom:.6pt solid #ccc;text-transform:uppercase}}
td{{padding:1.35mm 1.5mm;border-bottom:.6pt solid #e3ded4;vertical-align:middle}}
td:first-child{{width:36mm;white-space:nowrap}}td:first-child b{{font:900 10.5pt Min,serif;vertical-align:middle}}
.k{{display:inline-grid;place-items:center;min-width:8mm;height:8mm;padding:0 1mm;margin-right:2mm;color:#fff;font:900 8pt Min,serif;border-radius:1.2mm;vertical-align:middle}}
td.c{{width:28mm;font-style:italic;color:#5A5650}}
td.n{{width:30mm;font:900 13pt/1.05 Min,serif}}td.n small{{display:block;font:500 7pt Got;color:#5A5650}}
.flow{{display:flex;align-items:stretch;gap:1.4mm;margin-top:1mm}}
.st{{flex:1;background:#fff;border:.6pt solid #e0dacd;padding:1.6mm;text-align:center;line-height:1.2}}
.st i{{display:block;font:900 13pt Min,serif;font-style:normal;color:#1D4F7A}}.st b{{display:block;font:700 9pt Got}}.st small{{color:#5A5650;font-size:7.4pt}}
.fa{{display:flex;align-items:center;color:#1D4F7A;font-weight:700}}
.merk{{font:900 15pt/1.2 Min,serif;margin-top:1.5mm}}.merk span{{color:#C2301C}}
.q{{font-size:6.7pt;line-height:1.36;color:#555;columns:2;column-gap:6mm}}.q li{{list-style:none;padding-left:2.6mm;position:relative;break-inside:avoid}}.q li:before{{content:'';position:absolute;left:0;top:1.3mm;width:1.2mm;height:1.2mm;background:#C2301C;transform:rotate(45deg)}}
.bar{{position:absolute;left:0;right:0;bottom:0;height:2mm;background:linear-gradient(90deg,{','.join(A(i) for i in range(2,9))})}}
</style></head><body>
<div class="top"><div><div class="kick">Länderporträt · Handout</div><h1>Japan <span>日本</span></h1><div class="by">Präsentation von Marko</div></div><img class="hero" src="hero.png"></div>
<h2><i>01</i> Japan in sieben Themen</h2>
<table><tr><th>Thema</th><th>Das Wichtigste</th><th>Vergleich</th><th>Zahl</th></tr>{tr}</table>
<h2><i>02</i> Zusammenspiel: eine Reise von Tokio nach Kyoto</h2>
<div class="flow">{flow}</div>
<p style="margin-top:2mm">Mit dem Shinkansen dauert die Fahrt <b>ungefähr 135 Minuten</b> für etwa <b>450 km</b>. Messgeräte erkennen Erdbeben früh, dann macht der Zug eine Notbremsung.</p>
<h2><i>03</i> Fazit</h2>
<div class="merk">Japan ist wie ein Baum: <span>alte Wurzeln, neue Blätter.</span></div>
<p>Natur (Inseln, Vulkane, Erdbeben), Technik (Tokio, Shinkansen) und Tradition (Schreine, Reis) gehören zusammen.</p>
<h2><i>04</i> Quellen</h2>
<ul class="q">
<li>AccuWeather/CNN (06.03.2023): Japan just found 7,000 islands – accuweather.com</li>
<li>Japan Experience: Mount Fuji in numbers – japan-experience.com</li>
<li>Bayerische Zugspitzbahn: Die Zugspitze – zugspitze.de</li>
<li>nippon.com (07.10.2019): Nearly 20% of Large Earthquakes Happen in Japan</li>
<li>GO TOKYO: Tokio – Überblick – gotokyo.org</li>
<li>Bayerisches Landesamt für Statistik – statistik.bayern.de</li>
<li>TOKYO SKYTREE: About – tokyo-skytree.jp</li>
<li>nippon.com (01.10.2014): The Shinkansen Turns 50</li>
<li>Japan Experience: Shinto Shrines / Torii – japan-experience.com</li>
<li>nippon.com (11.06.2026): Reisverbrauch pro Kopf · UNESCO: Washoku (2013)</li>
<li>kyoto.travel · ekitan.com · JR East: Erdbeben-Frühwarnsystem (jreast.co.jp)</li>
<li>Webseite programmiert mit Claude Code (Anthropic); three.js, GSAP · 3D-Modell selbst erstellt</li>
</ul>
<div class="bar"></div>
</body></html>'''
open('handout/handout.html', 'w').write(html)
