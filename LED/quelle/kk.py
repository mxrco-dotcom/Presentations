import json, base64, re
d = json.load(open('notes.json'))
b64 = lambda p: base64.b64encode(open(p, 'rb').read()).decode()
css = f"""
@font-face{{font-family:U;src:url(data:font/woff2;base64,{b64('fonts/Unbounded.woff2')});font-weight:200 900}}
@font-face{{font-family:S;src:url(data:font/woff2;base64,{b64('fonts/PlexSans.woff2')});font-weight:100 700;font-stretch:85% 100%}}
@font-face{{font-family:Mo;src:url(data:font/woff2;base64,{b64('fonts/MonoMedium.woff2')})}}
@page{{size:A4;margin:0}}*{{box-sizing:border-box;margin:0;padding:0}}
body{{font-family:S,sans-serif;color:#111318}}
.pg{{width:210mm;height:297mm;display:grid;grid-template:1fr 1fr/1fr 1fr;page-break-after:always;position:relative}}
.pg:before,.pg:after{{content:'';position:absolute;border:0 dashed #9aa0a8}}
.pg:before{{left:105mm;top:0;bottom:0;border-left-width:.6pt}}.pg:after{{top:148.5mm;left:0;right:0;border-top-width:.6pt}}
.c{{padding:8mm 8.5mm 7mm;display:flex;flex-direction:column;overflow:hidden;position:relative}}
.sp{{height:1.3mm;border-radius:1mm;background:linear-gradient(90deg,#7B2CFF,#2433FF 22%,#00A6FF 38%,#19C37D 55%,#FFC21A 72%,#FF7A1A 84%,#E8212E);margin-bottom:3.2mm}}
.hd{{display:flex;align-items:flex-end;gap:3mm;border-bottom:.8pt solid #111318;padding-bottom:2.2mm;margin-bottom:3mm}}
.n{{font:800 30pt/0.82 U;color:#2433FF;letter-spacing:-.03em}}.t{{font:600 13pt/1.12 S;flex:1}}
.t small{{display:block;font:7.2pt Mo;color:#5b616b;letter-spacing:.12em;text-transform:uppercase;margin-bottom:1.2mm}}
.x{{font:400 13pt/1.37 S;flex:1}}
.w{{font:400 8.4pt/1.35 S;color:#3d434c;border-top:.6pt solid #cfd3d8;padding-top:1.6mm;margin-top:2mm}}
"""
cards = ''
for i, n in enumerate(d):
    num, title = n['head'].split(' ', 1)
    if i % 4 == 0: cards += ('</div>' if i else '') + '<div class="pg">'
    txt = re.sub(r'(\d) (\d)', '\\1\u00a0\\2', n['text'])
    cards += f'<div class="c"><div class="sp"></div><div class="hd"><div class="n">{int(num):02d}</div><div class="t"><small>Folie {num} von {len(d)}</small>{title}</div></div><div class="x">{txt}</div><div class="w">{n["w"]}</div></div>'
cards += '</div>'
open('out/karteikarten.html', 'w').write(f'<!doctype html><html lang="de"><head><meta charset="utf-8"><style>{css}</style></head><body>{cards}</body></html>')
