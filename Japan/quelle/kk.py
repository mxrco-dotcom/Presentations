import json, base64, re
from meta import META
d = json.load(open('notes.json'))
b64 = lambda p: base64.b64encode(open(p,'rb').read()).decode()
css = f"""
@font-face{{font-family:Min;src:url(data:font/woff2;base64,{b64('fonts/MinchoBlack.woff2')})}}
@font-face{{font-family:Got;font-weight:500;src:url(data:font/woff2;base64,{b64('fonts/GothicMedium.woff2')})}}
@font-face{{font-family:Got;font-weight:700;src:url(data:font/woff2;base64,{b64('fonts/GothicBold.woff2')})}}
@page{{size:A4;margin:0}}*{{box-sizing:border-box;margin:0;padding:0}}
body{{font-family:Got,sans-serif;color:#17171B}}
.pg{{width:210mm;height:297mm;display:grid;grid-template:1fr 1fr/1fr 1fr;page-break-after:always;position:relative}}
.pg:before,.pg:after{{content:'';position:absolute;border:0 dashed #9a968e}}
.pg:before{{left:105mm;top:0;bottom:0;border-left-width:.6pt}}.pg:after{{top:148.5mm;left:0;right:0;border-top-width:.6pt}}
.c{{padding:8mm 8.5mm 7mm;display:flex;flex-direction:column;overflow:hidden;position:relative}}
.hd{{min-height:19mm;display:flex;align-items:flex-start;gap:3mm;border-bottom:.8pt solid #17171B;padding-bottom:2mm;margin-bottom:3mm}}
.n{{font:34pt/0.9 Min,serif}}.t{{font:700 13pt/1.15 Got;margin-top:1mm;flex:1}}.t small{{display:block;font:500 7.5pt Got;color:#6b675f;letter-spacing:.14em;text-transform:uppercase;margin-top:1mm}}
.k{{font:20pt/1 Min,serif;writing-mode:vertical-rl;}}
.x{{font:500 13pt/1.36 Got;flex:1;hyphens:manual}}
.w{{font:500 8.4pt/1.35 Got;color:#4a4740;border-top:.6pt solid #cfcac0;padding-top:1.6mm;margin-top:2mm}}
"""
cards = ''
for i,(n,m) in enumerate(zip(d, META)):
    kan, rd, de, col = m
    num, title = n['head'].split(' ',1)
    if i % 4 == 0: cards += ('</div>' if i else '') + '<div class="pg">'
    cards += f'<div class="c"><div class="hd"><div class="n" style="color:{col}">{int(num):02d}</div><div class="t">{title}<small>Folie {num} von {len(d)}</small></div><div class="k" style="color:{col}">{kan}</div></div><div class="x">{re.sub(r"(\d) (\d)", "\\1\u00a0\\2", n["text"])}</div><div class="w">{n["w"]}</div></div>'
cards += '</div>'
open('out/karteikarten.html','w').write(f'<!doctype html><html lang="de"><head><meta charset="utf-8"><style>{css}</style></head><body>{cards}</body></html>')
