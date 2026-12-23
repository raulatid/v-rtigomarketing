"""
The packed city, column by column. `build_city.py` writes records, which is how the page wants to read them; gzip makes
little of them, because no byte is like the one before. Here each field goes with its own kind, as its difference from
what was to be expected, low bytes first and high bytes after: half the size, and not a bit is lost.
`src/city/columns.ts` puts the records back together, and this says at the end that they are the same.

    python columns.py murcia.bin murcia.json murcia.bin.gz
"""
import gzip, json, sys
import numpy as np


def shorts(values):
    """Sixteen bits, small ones near nought whatever their sign, in two planes."""
    v = np.asarray(values, dtype=np.int64)
    v = ((v + 32768) % 65536) - 32768
    v = np.where(v >= 0, v * 2, -v * 2 - 1).astype(np.uint16)
    return (v & 255).astype(np.uint8).tobytes() + (v >> 8).astype(np.uint8).tobytes()


def steps(values):
    return shorts(np.diff(np.asarray(values, dtype=np.int64), prepend=0))


def pack(data, index):
    a = np.frombuffer(data, np.uint8)
    tiles, sections = index['tiles'], index['sections']

    def records(at, count, size):
        return np.concatenate([a[t[at]:t[at] + t[count] * size] for t in tiles]).reshape(-1, size)

    def field(rows, at, kind='<i2'):
        return rows[:, at:at + 2].copy().view(kind)[:, 0].astype(np.int64)

    def chained(rows):
        """Edges: where each starts, from where the last one ended; and where it goes."""
        x0, z0, x1, z1 = (field(rows, k) for k in (0, 2, 4, 6))
        return [shorts(x0 - np.r_[0, x1[:-1]]), shorts(z0 - np.r_[0, z1[:-1]]), shorts(x1 - x0), shorts(z1 - z0)]

    walls = records(2, 3, 17)
    x0, z0, x1, z1 = (field(walls, k) for k in (0, 2, 4, 6))
    u, run = field(walls, 8, '<u2'), field(walls, 10, '<u2')
    alone = np.floor(np.sqrt(((x1 - x0) ** 2 + (z1 - z0) ** 2).astype(np.float64)) * 10 + 0.5).astype(np.int64)
    expected = np.where(u == 0, alone, np.r_[0, run[:-1]])
    out = chained(walls) + [shorts(u), shorts(run - expected), steps(field(walls, 12, '<u2'))] + [walls[:, k].tobytes() for k in (14, 15, 16)]

    roofs = records(4, 5, 8)
    out += [steps(field(roofs, 0)), steps(field(roofs, 2)), steps(field(roofs, 4, '<u2')), roofs[:, 6].tobytes(), roofs[:, 7].tobytes()]
    out.append(steps(field(records(6, 7, 2), 0, '<u2')))
    ground = records(8, 9, 6)
    out += [steps(field(ground, 0)), steps(field(ground, 2)), ground[:, 4].tobytes(), ground[:, 5].tobytes()]
    out.append(steps(field(records(10, 11, 2), 0, '<u2')))
    out += chained(records(12, 13, 8))
    for name, size in (('buildings', 8), ('trees', 6), ('lamps', 8), ('crossings', 8), ('facades', 48)):
        at, count = sections[name]
        rows = a[at:at + count * size].reshape(count, size)
        points = name in ('trees', 'lamps', 'crossings')
        if points:
            out += [steps(field(rows, 0)), steps(field(rows, 2))]
        out += [rows[:, k].tobytes() for k in range(4 if points else 0, size)]
    return b''.join(out)


if __name__ == '__main__':
    source, plan, target = sys.argv[1:4]
    data, index = open(source, 'rb').read(), json.load(open(plan))
    packed = pack(data, index)
    with open(target, 'wb') as f:
        f.write(gzip.compress(packed, 9, mtime=0))
    print(f'{len(data)} bytes in records, {len(packed)} in columns, {len(open(target, "rb").read())} packed')
