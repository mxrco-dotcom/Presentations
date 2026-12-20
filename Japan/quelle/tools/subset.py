# Subset Japanese OFL fonts to glyphs used in given files (+ Latin-1)
import sys, os, subprocess
files = sys.argv[1:]
chars = set(chr(c) for c in range(0x20, 0x7f)) | set(chr(c) for c in range(0xa0, 0x180))
chars |= set('‚„“”‘’–—…→←×·•€′″ōŌūŪ⁄')
for f in files:
    if os.path.exists(f):
        chars |= set(open(f, encoding='utf-8').read())
chars = ''.join(sorted(c for c in chars if ord(c) >= 0x20))
open('fonts_src/chars.txt', 'w').write(chars)
for src, dst in [('ZenOldMincho-Black', 'MinchoBlack'), ('ZenOldMincho-Bold', 'MinchoBold'),
                 ('ZenKakuGothicNew-Medium', 'GothicMedium'), ('ZenKakuGothicNew-Bold', 'GothicBold'),
                 ('ZenKakuGothicNew-Black', 'GothicBlack')]:
    subprocess.run(['pyftsubset', f'fonts_src/{src}.ttf', '--text-file=fonts_src/chars.txt', '--flavor=woff2',
                    '--layout-features=kern,liga,palt,vert,vrt2', f'--output-file=fonts/{dst}.woff2'], check=True)
print(len(chars), 'chars')
