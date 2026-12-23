"""Facade records -> the 48 bytes the wall shader reads (twelve RGBA texels, see `FACADE` in src/city/facades.ts).

In: fachadas.jsonl, one record per photographed parcel (`ref`), as read off the Catastro's own facade photographs.
Run on its own (`facades.py <folder of murcia.bin>`) it dresses a city already built, in a second.
"""
import json, os, sys, zlib
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))

MAT = 'enfoscado ladrillo piedra hormigon cristal metal'.split()
WHERE = 'bajo forjados recercos pilastras antepechos esquinas'.split()
OPENING = 'alto normal ancho arco'.split()
RAIL = 'hierro barrotes obra cristal'.split()
BASE = 'comercio portal vivienda garaje soportal ciego'.split()
LETTER = 'VBMTFWGC'
SIZE = 48

def rgb(text, other):
    text = text or other; return [int(text[i:i + 2], 16) for i in (1, 3, 5)]

def pack(r, spacing):
    mat, wall = MAT.index(r['mat']), r['color']; other = r.get('color2')
    opening = OPENING.index(r.get('hueco', 'normal')); rail = RAIL.index(r.get('baranda', 'hierro'))
    where = sum(1 << WHERE.index(w) for w in r.get('donde2') or []) if other else 0
    typical = r['planta'][:8]; first = (r.get('primera') or typical)[:8]; last = (r.get('ultima') or typical)[:8]
    out = rgb(wall, None) + [mat]
    out += rgb(other, wall) + [where | (MAT.index(r['mat2']) << 6 & 192 if r.get('mat2') in MAT[:4] else 0)]
    out += rgb(r.get('marco'), '#5b4632' if opening in (0, 3) else '#8e8e8c') + [opening | min(2, int(r.get('cornisa') or 0)) << 2 | (16 if r.get('corrido') else 0)]
    out += rgb(r.get('persiana'), '#cfc8b8') + [rail]
    out += rgb(r.get('color_bajo'), other if where & 1 else wall) + [BASE.index(r.get('bajo', 'portal'))]
    out += rgb(r.get('color_baranda'), '#1c1f1f' if rail < 2 else wall if rail == 2 else '#9fb4b8') + [0]
    out += rgb(r.get('toldo'), '#000000') + [255 if r.get('toldo') else 0]
    out += rgb(r.get('rotulo'), '#000000') + [255 if r.get('rotulo') else 0]
    for row in (typical, first, last):
        codes = [LETTER.index(row[i % len(row)]) for i in range(8)]
        out += [codes[i] | codes[i + 1] << 4 for i in (0, 2, 4, 6)]
    out += [len(typical), len(first), len(last), max(12, min(255, round(spacing * 10)))]
    assert len(out) == SIZE, len(out)
    return bytes(out)

def spacing_of(r, length):
    """Metres from one opening to the next: the facade shared out, when the photograph shows all of it."""
    n = len(r['planta']); usual = {'alto': 2.7, 'arco': 2.9, 'ancho': 3.6}.get(r.get('hueco'), 3.1)
    if r['planta'] in ('W', 'G'): return 3.6
    return length / n if length and 1.7 <= length / n <= 4.8 else usual

def assign(path, bodies, fronts):
    """`bodies`: (ref, style, year, storeys) per building; `fronts`: ref -> length of its longest street front.
    Returns the packed records and, per building, which one it wears: its own, or that of its likest photographed kin."""
    seen = {}
    for line in open(path):
        r = json.loads(line)
        if r.get('ok'): seen[r['ref']] = r
    kin = {}
    for ref, st, y, f in bodies:
        if ref in seen and (ref not in kin or f > kin[ref][2]): kin[ref] = (st, y, f)
    refs = sorted(kin); index = {ref: i + 1 for i, ref in enumerate(refs)}
    records = [bytes(SIZE)] + [pack(seen[ref], spacing_of(seen[ref], fronts.get(ref, 0))) for ref in refs]
    # Glass, sheet metal and blank walls are one building's own: nobody without a photograph gets them.
    rare = np.array([1000 * (seen[r]['mat'] in ('cristal', 'metal') or set(seen[r]['planta']) <= {'G', 'C'}) for r in refs])
    st, year, high = (np.array([kin[r][k] for r in refs], float) for k in range(3)); known = {}; chosen = []
    for ref, a, y, f in bodies:
        if ref in index: chosen.append(index[ref]); continue
        if (a, y, f) not in known: known[a, y, f] = np.argsort(np.abs(year - y) / 8 + np.abs(high - f) / 1.5 + 60 * (st != a) + rare, kind='stable')[:14]
        near = known[a, y, f]; chosen.append(int(near[zlib.crc32(ref.encode()) % len(near)]) + 1)
    return records, chosen

def dress(folder):
    """Writes the records at the end of the packed city, and in each building's row the number of its own."""
    J = json.load(open(f'{folder}/murcia.json')); blob = bytearray(open(f'{folder}/murcia.bin', 'rb').read()); B = json.load(open(f'{folder}/bodies.json'))
    if 'facades' in J['sections']: del blob[J['sections']['facades'][0]:]
    records, chosen = assign(f'{HERE}/fachadas.jsonl', B['bodies'], B['fronts'])
    at, count = J['sections']['buildings']; assert count == len(chosen)
    for i, r in enumerate(chosen): blob[at + i * 8 + 2] = r & 255; blob[at + i * 8 + 7] = r >> 8
    while len(blob) % 4: blob.append(0)
    J['sections']['facades'] = [len(blob), len(records)]; blob.extend(b''.join(records))
    open(f'{folder}/murcia.bin', 'wb').write(blob); json.dump(J, open(f'{folder}/murcia.json', 'w'), ensure_ascii=False, separators=(',', ':'))
    own = {json.loads(l)['ref'] for l in open(f'{HERE}/fachadas.jsonl')}
    print('fachadas', len(records) - 1, 'edificios con la suya', len({b[0] for b in B['bodies']} & own), 'de', len({b[0] for b in B['bodies']}), 'bin', len(blob))

if __name__ == '__main__': dress(sys.argv[1])
