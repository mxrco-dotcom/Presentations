# Subset OFL fonts to Latin + glyphs used in the given files
import sys, os, subprocess
chars = set(chr(c) for c in range(0x20, 0x7f)) | set(chr(c) for c in range(0xa0, 0x180))
chars |= set('‚„“”‘’–—…→←↑↓×·•€′″⁄Ω≈µ−±°∅Ø⌀ΔλÅ')
for f in sys.argv[1:]:
    if os.path.exists(f): chars |= set(open(f, encoding='utf-8').read())
chars = ''.join(sorted(c for c in chars if ord(c) >= 0x20))
open('fonts_src/chars.txt', 'w').write(chars)
for src, dst in [('Unbounded', 'Unbounded'), ('PlexSans', 'PlexSans'), ('IBMPlexMono-Medium', 'MonoMedium'), ('IBMPlexMono-SemiBold', 'MonoSemi')]:
    subprocess.run(['pyftsubset', f'fonts_src/{src}.ttf', '--text-file=fonts_src/chars.txt', '--flavor=woff2',
                    '--layout-features=kern,liga,tnum,case', f'--output-file=fonts/{dst}.woff2'], check=True)
print(len(chars), 'chars')
