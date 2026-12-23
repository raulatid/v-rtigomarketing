"""The trees nobody has mapped: the crowns of the aerial photograph, one by one.

Green, out of every roof, and as wide as the largest circle that fits in what is left of the green: `crowns`
answers x, z, radius and how dark each one is, which tells an evergreen from a plane.
"""
import numpy as np
from PIL import Image, ImageDraw

SCALE = 2  # pixels to the metre
FAR = 15  # as many pixels as the widest crown has of radius

def smooth(a, n=1):
    for _ in range(n):
        a = (a[:-2] + 2 * a[1:-1] + a[2:]) / 4; a = np.pad(a, ((1, 1), (0, 0)), 'edge')
        a = (a[:, :-2] + 2 * a[:, 1:-1] + a[:, 2:]) / 4; a = np.pad(a, ((0, 0), (1, 1)), 'edge')
    return a

def shrink(m, square):
    out = m.copy(); out[1:] &= m[:-1]; out[:-1] &= m[1:]; out[:, 1:] &= m[:, :-1]; out[:, :-1] &= m[:, 1:]
    if square: out[1:, 1:] &= m[:-1, :-1]; out[:-1, :-1] &= m[1:, 1:]; out[1:, :-1] &= m[:-1, 1:]; out[:-1, 1:] &= m[1:, :-1]
    return out

def relief(light, n):
    """How much the light varies within `n` pixels around."""
    def mean(a):
        c = np.cumsum(np.cumsum(np.pad(a.astype(np.float64), ((n + 1, n), (n + 1, n)), 'edge'), 0), 1); w = 2 * n + 1
        return (c[w:, w:] - c[:-w, w:] - c[w:, :-w] + c[:-w, :-w]) / w ** 2
    return np.sqrt(np.maximum(mean(light * light) - mean(light) ** 2, 0))

def crowns(photo, roofs, origin):
    """`roofs`: polygons where nothing grows, as lists of (x, z). `origin`: x and z of the photograph's first pixel."""
    rgb = photo.astype(np.float32); total = rgb.sum(2) + 1
    green = smooth((2 * rgb[..., 1] - rgb[..., 0] - rgb[..., 2]) / total, 2)
    light = smooth(total / 3, 2)
    built = Image.new('1', (photo.shape[1], photo.shape[0])); pen = ImageDraw.Draw(built)
    for ring, hole in roofs: pen.polygon([((x - origin[0]) * SCALE, (z - origin[1]) * SCALE) for x, z in ring], fill=0 if hole else 1)
    # A lawn is as green and may be as dark, but it is flat: 97 of every 100 known trees pass this, and no football pitch.
    flat = relief(total / 3, 5) < 4.5
    grain = smooth(np.abs(total / 3 - light), 3)
    leaf = (green > 0.055) & (light < 100) & ((grain > 2.2) | (light < 66)) & ~flat & ~np.asarray(built)
    reach = np.zeros(leaf.shape, np.uint8); m = leaf
    for i in range(FAR):
        reach += m; m = shrink(m, i % 2)
    height = reach + smooth(leaf.astype(np.float32), 4) * 0.9
    peak = height.copy()
    for dy in (-1, 0, 1):
        for dx in (-1, 0, 1): peak = np.maximum(peak, np.roll(height, (dy, dx), (0, 1)))
    js, is_ = np.nonzero((height >= peak) & (reach >= 3))
    order = np.argsort(-height[js, is_]); js, is_ = js[order], is_[order]
    taken, out = {}, []
    for j, i in zip(js, is_):
        r = min(reach[j, i] * 0.53 + 0.15, 7.75); x, z = i / SCALE + origin[0], j / SCALE + origin[1]
        cx, cz = int(x // 8), int(z // 8)
        if any((x - a) ** 2 + (z - b) ** 2 < ((r + c) * 0.74) ** 2 for u in (-1, 0, 1) for v in (-1, 0, 1) for a, b, c in taken.get((cx + u, cz + v), ())): continue
        taken.setdefault((cx, cz), []).append((x, z, r)); out.append((x, z, r, float(light[j, i])))
    return out
