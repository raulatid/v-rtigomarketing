"""The outlines of the words over the buildings that open, from the site's own display face.

    python3 scripts/murcia-city/letters.py > src/city/venues/signLetters.ts

Needs fontTools and brotli. Again only if a word or the typeface changes.
"""
import glob
import json
import os

from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

WORDS = {'cases': 'Casos de éxito', 'services': 'Servicios', 'blog': 'Blog'}
WEIGHT = 600

here = os.path.dirname(os.path.abspath(__file__))
font = TTFont(glob.glob(os.path.join(here, '../../public/fonts/general-sans-variable-*.woff2'))[0])
font = instantiateVariableFont(font, {'wght': WEIGHT})
names, glyphs, cap = font.getBestCmap(), font.getGlyphSet(), font['OS/2'].sCapHeight
# Everything in hundredths of a capital's height.
scale = 100 / cap
out = {}
for char in sorted(set(''.join(WORDS.values()))):
    pen = DecomposingRecordingPen(glyphs)
    glyphs[names[ord(char)]].draw(TransformPen(pen, (scale, 0, 0, scale, 0, 0)))
    path = []
    for step, points in pen.value:
        if step == 'moveTo':
            path.append(['M', *points[0]])
        elif step == 'lineTo':
            path.append(['L', *points[0]])
        elif step == 'curveTo':
            path.append(['C', *points[0], *points[1], *points[2]])
        elif step == 'qCurveTo':
            # Between two controls there is a point that the format leaves out.
            controls, end = points[:-1], points[-1]
            for k, control in enumerate(controls):
                to = end if k == len(controls) - 1 else tuple((a + b) / 2 for a, b in zip(control, controls[k + 1]))
                path.append(['Q', *control, *to])
        else:
            path.append(['Z'])
    out[char] = [round(glyphs[names[ord(char)]].width * scale, 1), ' '.join(' '.join([step[0], *(f'{v:g}' for v in (round(x, 1) for x in step[1:]))]) for step in path)]

print('/** Written by scripts/murcia-city/letters.py: how far each letter pushes the next one and its outline, in hundredths of a capital. */')
print('export const WORDS = ' + json.dumps(WORDS, ensure_ascii=False).replace('"', "'") + ' as const')
print('export const LETTERS: Record<string, readonly [number, string]> = {')
for char, (width, path) in out.items():
    print(f"  '{char}': [{width:g}, '{path}'],")
print('}')
