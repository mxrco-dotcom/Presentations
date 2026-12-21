import json, base64, re
d = json.load(open('notes.json'))
b64 = lambda p: base64.b64encode(open(p, 'rb').read()).decode()
css = f"""
@font-face{{font-family:G;src:url(data:font/woff2;base64,{b64('fonts/SpaceGrotesk.woff2')});font-weight:300 700}}
@font-face{{font-family:Mo;src:url(data:font/woff2;base64,{b64('fonts/SpaceMonoR.woff2')})}}
@font-face{{font-family:Mo;src:url(data:font/woff2;base64,{b64('fonts/SpaceMonoB.woff2')});font-weight:700}}
@page{{size:A4;margin:0}}*{{box-sizing:border-box;margin:0;padding:0}}
body{{font-family:G,sans-serif;color:#10131A}}
.pg{{width:210mm;height:297mm;display:grid;grid-template:1fr 1fr/1fr 1fr;page-break-after:always;position:relative;padding:4mm;gap:4mm}}
.c{{border:.9pt solid #10131A;border-radius:5mm;padding:6.5mm 7mm 5.5mm;display:flex;flex-direction:column;overflow:hidden;position:relative}}
.hd{{display:flex;align-items:center;gap:2.6mm;margin-bottom:3.4mm}}
.d{{width:3.4mm;height:3.4mm;border-radius:50%;flex:none}}
.t{{font:600 14.5pt/1.1 G;letter-spacing:-.02em;flex:1}}
.k{{font:700 8pt Mo;letter-spacing:.06em;color:#10131A;background:#EEF0F4;border-radius:10mm;padding:1.1mm 2.6mm}}
.x{{font:400 12.6pt/1.4 G;flex:1}}
.w{{font:400 7.8pt/1.35 Mo;color:#5C6476;margin-top:2mm}}
"""
COL = ['#5B7BFF', '#5B7BFF', '#FF4A4A', '#FFB547', '#3FD3FF', '#5B7BFF', '#8E7BFF', '#3BE08F', '#FFD36B', '#9DFF6A', '#5B7BFF', '#5B7BFF', '#5B7BFF', '#5B7BFF']
cards = ''
for i, n in enumerate(d):
    num, title = n['head'].split(' ', 1)
    if i % 4 == 0: cards += ('</div>' if i else '') + '<div class="pg">'
    txt = re.sub(r'(\d) (\d)', '\\1\u00a0\\2', n['text'])
    cards += f'<div class="c"><div class="hd"><div class="d" style="background:{COL[i]}"></div><div class="t">{title}</div><div class="k">{int(num):02d} / {len(d)}</div></div><div class="x">{txt}</div><div class="w">{n["w"]}</div></div>'
cards += '</div>'
open('out/karteikarten.html', 'w').write(f'<!doctype html><html lang="de"><head><meta charset="utf-8"><style>{css}</style></head><body>{cards}</body></html>')
