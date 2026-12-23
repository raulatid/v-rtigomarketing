"""What the city is made of -> public/city/surfaces.webp, a sheet of 4 x 6 cells of 512 px.

Colours go over their mean (128 is one), reliefs as normal x, y and roughness, the rest in grey. `loadSurfaces` packs
them into the layers the shaders read. Six are photographs from ambientCG (CC0), 1K JPG zips in SRC; the others are
drawn here, at the size of what is seen from the air: stains, patches and courses of several metres, not only grain.

Usage: python textures.py SRC public/city/surfaces.webp
"""
import io, sys, zipfile
import numpy as np
from PIL import Image
S = 512
rng = np.random.default_rng(30)
Y, X = np.mgrid[0:S, 0:S] / S

# --- Fields that tile ---------------------------------------------------------------------------------------------
def cloud(cells):
    '''Value noise.'''
    out = np.zeros((S, S))
    for k, c in enumerate(cells):
        g = rng.random((c, c)); g = np.pad(g, ((0, 1), (0, 1)), mode='wrap'); t = np.arange(S) * c / S; i = t.astype(int); f = t - i; f = f * f * (3 - 2 * f)
        a = g[i][:, i] * (1 - f)[None] + g[i][:, i + 1] * f[None]; b = g[i + 1][:, i] * (1 - f)[None] + g[i + 1][:, i + 1] * f[None]
        out += (a * (1 - f)[:, None] + b * f[:, None]) / 2 ** k
    return out / sum(1 / 2 ** k for k in range(len(cells)))
def even(h):
    '''Every value as frequent as any other: a threshold at t leaves 1 - t of the surface over it.'''
    order = np.empty(S * S); order[np.argsort(h, axis=None, kind='stable')] = np.arange(S * S); return order.reshape(S, S) / (S * S - 1)
def natural(fall, low=1.0, high=256.0, stretch=(1.0, 1.0)):
    '''Noise whose every size weighs what it weighs in nature: `fall` is how fast the small dies out, `low` how many of the biggest fit, `stretch` over one draws it out along that axis.'''
    fy, fx = np.fft.fftfreq(S, 1 / S)[:, None] * stretch[1], np.fft.rfftfreq(S, 1 / S)[None] * stretch[0]
    r = np.hypot(fx, fy); r[0, 0] = 1
    power = r ** -fall / (1 + (low / r) ** 6) * np.exp(-(r / high) ** 2); power[0, 0] = 0
    return even(np.fft.irfft2(np.fft.rfft2(rng.normal(size=(S, S))) * power, (S, S)))
def bend(h, by, fall=2.2, low=2):
    '''The same, pulled this way and that: nothing outdoors ends in a clean curve.'''
    j = (np.arange(S)[:, None] + (natural(fall, low) - .5) * by).astype(int) % S; i = (np.arange(S)[None] + (natural(fall, low) - .5) * by).astype(int) % S
    return h[j, i]
def step(a, b, h): t = np.clip((h - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def soft(h): return sum(np.roll(h, (i, j), (0, 1)) for i in (-1, 0, 1) for j in (-1, 0, 1)) / 9
def near(d): return np.minimum(d % 1, 1 - d % 1)
def slope(h, strength):
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * strength; dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * strength
    return np.clip(128 - dx * 127, 0, 255).astype('uint8'), np.clip(128 + dy * 127, 0, 255).astype('uint8')
def pillow(f, edge): return np.clip(np.minimum(f, 1 - f) / edge, 0, 1)
def over(c):
    '''Over its own mean, 128 being one.'''
    m = c.mean((0, 1)); return np.clip(c / m * 128, 0, 255)
def grey(h): return np.clip(np.asarray(h) * 255, 0, 255)
def lay(h, x, y, w, tall, value, rim=0, dark=.6):
    '''A rectangle put on a sheet that tiles, with its rim.'''
    dx, dy = np.abs((X * S - x + S / 2) % S - S / 2) - w / 2, np.abs((Y * S - y + S / 2) % S - S / 2) - tall / 2; d = np.maximum(dx, dy)
    h = np.where(d < 0, h * value, h); return np.where(np.abs(d) < rim, h * dark, h) if rim else h

# --- The ground ---------------------------------------------------------------------------------------------------
def pavement(name):
    if name == 'baldosa':  # the pavement tile of every Spanish street: 30 cm, nine pads
        n = 8; tx, ty = X * n, Y * n; tone = rng.normal(1, .055, (n, n))[ty.astype(int), tx.astype(int)]
        joint = np.minimum(pillow(tx % 1, .035), pillow(ty % 1, .035)); pad = np.minimum(pillow(tx * 3 % 1, .13), pillow(ty * 3 % 1, .13))
        h = joint * (.45 + .55 * pad); c = (.42 + .58 * h) * tone
        base = np.array([150, 138, 124])
    else:  # the slabs of the old town: courses of half a metre
        rows = 6; ty = Y * rows; r = ty.astype(int); tx = X * 3 + (r % 2) * .5 + rng.random(rows)[r] * .22; k = np.floor(tx).astype(int) % 3
        tone = rng.normal(1, .085, (rows, 3))[r, k]; warm = rng.normal(0, .035, (rows, 3))[r, k]
        h = np.minimum(pillow(tx % 1, .012), pillow(ty % 1, .024)); c = (.36 + .64 * h) * tone
        c = c[..., None] * np.stack([1 + warm, np.ones_like(warm), 1 - warm], -1); base = np.array([158, 143, 128])
    grain = 1 + .16 * (cloud([64, 128, 256]) - .5) + .26 * (cloud([4, 9, 17]) - .5) + rng.normal(0, .028, (S, S))
    c = (c if c.ndim == 3 else c[..., None]) * grain[..., None] * base
    a, b = slope(h + .05 * cloud([32, 90, 200]), 1.5)
    return over(c), np.dstack([a, b, np.clip(150 - 60 * h + 50 * cloud([6, 13]), 0, 255).astype('uint8')])
def roadway():
    '''Twenty-two metres of a road dug up and mended for forty years.'''
    h = .92 + .16 * natural(1.8, 2) + .10 * (natural(1.0, 12, 120) - .5)
    for _ in range(2):  # trenches from one pavement to the other, or along
        at, wide, tone = rng.integers(S), rng.uniform(11, 17), rng.choice([.72, .80]); d = np.abs((Y * S - at + 3 * (natural(2, 3) - .5) + S / 2) % S - S / 2) - wide / 2
        h = np.where(d < 0, h * tone, h); h = np.where(np.abs(d) < 1.0, h * .62, h)
    for _ in range(9): h = lay(h, *rng.integers(S, size=2), rng.uniform(26, 130), rng.uniform(30, 90), rng.choice([.70, .78, .84, 1.14, 1.22]), 1.1, .64)
    # The cracks that somebody ran after with a ladle of tar.
    for low, wide in ((2, .006), (5, .009)):
        crack = np.abs(bend(natural(2.4, low), 26) - .5); h = np.where((crack < wide) & (natural(2, 2) > .55), h * .52, h)
    h *= 1 - .30 * step(.86, .97, natural(1.6, 5)) + .10 * step(.80, .97, natural(1.8, 3))
    return over(h[..., None])[..., 0]
def drift():
    '''Snow that has lain some hours: over the threshold it holds, under it what it fell on shows. Twenty metres.'''
    h = natural(1.75, 3, 200); h = .72 * h + .18 * natural(1.2, 14, 230) + .10 * bend(natural(1.4, 6, 200, (1, 2.2)), 18)
    return even(h)

# --- The roofs ------------------------------------------------------------------------------------------------------
def tiles():
    '''Murcia's curved tile: 32 rows of 22 cm, 20 courses of 36. Nothing in it is of one colour. -> colour, height'''
    rows, courses = 32, 20
    u = X * rows; r = u.astype(int); lead = rng.random(rows)[r] * .55 + (natural(2, 3) - .5) * .10
    v = Y * courses + lead; k = np.floor(v).astype(int) % courses; down = v % 1
    lean = rng.normal(0, .035, (courses, rows))[k, r]; x = np.clip(u % 1 + lean, 0, 1)
    wide = .27 + .055 * down  # each one opens towards its lower end, over the narrow neck of the next
    crown = np.sqrt(np.clip(1 - ((x - .5) / wide) ** 2, 0, 1)); hollow = 1 - np.clip(np.minimum(x, 1 - x) / .22, 0, 1)
    height = np.where(crown > 0, .42 + .58 * crown, .06 + .16 * (1 - hollow)) - .12 * (1 - down) * (crown > 0)
    clay = np.array([[212, 184, 138], [198, 158, 108], [186, 128, 84], [170, 104, 68], [146, 84, 58], [204, 142, 96], [156, 136, 112]], float)
    old = clay[rng.choice(7, (courses, rows), p=[.20, .24, .20, .13, .06, .10, .07])[k, r]] * rng.normal(1, .07, (courses, rows))[k, r][..., None]
    # Mended: whole patches of tile that came later, all of a batch.
    later = (natural(2.6, 2)[(np.arange(courses) * S // courses)[:, None], (np.arange(rows) * S // rows)[None]] > .84)[k, r]
    c = np.where(later[..., None], np.array([188, 108, 70]) * rng.normal(1, .035, (courses, rows))[k, r][..., None], old)
    under = np.array([118, 84, 60]) * (.75 + .5 * natural(1.2, 8))[..., None]
    c = np.where((crown > 0)[..., None], c, under)
    lichen = step(.60, .92, .6 * natural(1.8, 3) + .4 * natural(1.0, 30)); c = c * (1 - .62 * lichen[..., None]) + np.array([58, 54, 46]) * .62 * lichen[..., None]
    light = np.where(crown > 0, .50 + .55 * crown, .34 + .16 * (1 - hollow)) * (1 - .55 * step(.10, .0, down) * (crown > 0)) * (1 + .22 * step(.86, .97, down) * (crown > 0))
    return over(c * light[..., None] * (1 + .10 * (natural(.8, 20) - .5))[..., None]), np.clip(height, 0, 1)
def terrace():
    '''A roof one walks on: small red tile under coats of red paint, worn pink where water stands and feet pass. 12.8 m.'''
    n, m = 92, 46; ty = Y * n; r = ty.astype(int); tx = X * m + (r % 2) * .5; k = np.floor(tx).astype(int) % m
    h = 1 + rng.normal(0, .045, (n, m))[r, k]; h *= 1 - .16 * np.maximum(1 - pillow(tx % 1, .05), 1 - pillow(ty % 1, .10))
    worn = step(.50, .62, bend(.75 * natural(1.9, 3) + .25 * natural(1.0, 20), 12)); h = h * (1 - worn) + (1.24 + .20 * (natural(1.2, 12) - .5)) * worn
    pond = natural(2.6, 2); h *= 1 - .24 * step(.022, .004, np.abs(pond - .74)) - .15 * step(.74, .86, pond)
    joint = np.minimum(near(X * 3), near(Y * 3)); h = np.where(joint < .0065, h * .48, h); h *= 1 + .16 * step(.02, .010, joint) * (joint > .0065)
    for _ in range(5): h = lay(h, *rng.integers(S, size=2), rng.uniform(20, 100), rng.uniform(16, 60), rng.choice([.76, .82, 1.16]))
    for _ in range(3): h = lay(h, *rng.integers(S, size=2), rng.uniform(120, 260), rng.uniform(7, 11), .74)
    return over((h * (1 + .22 * (natural(1.1, 6) - .5)))[..., None])[..., 0]
def felt():
    '''Bitumen in rolls a metre wide, silvered once: laps, end joints, wrinkles and the patches over the leaks.'''
    rolls = 12; r = (Y * rolls).astype(int); f = Y * rolls % 1; h = 1 + rng.normal(0, .10, rolls)[r]
    end = (X + rng.random(rolls)[r]) % 1; h *= 1 + rng.normal(0, .05, rolls)[r] * (end > .55)
    worn = step(.46, .74, .7 * bend(natural(1.7, 3), 14) + .3 * natural(.9, 24)); h *= 1.10 - .42 * worn
    lap = (f - .012 * (natural(1.6, 8) - .5) * 2) % 1; h = np.where((lap < .05) | (np.minimum(end, 1 - end) < .0045) | (np.abs(end - .55) < .0045), h * .50, h); h *= 1 + .20 * step(.12, .05, lap) * (lap >= .05)
    h *= 1 + .16 * (natural(1.4, 10, 90, (.35, 2.4)) - .5)
    for _ in range(8): h = lay(h, *rng.integers(S, size=2), rng.uniform(18, 60), rng.uniform(16, 42), rng.choice([.58, .70, 1.28]), 1.4, .6)
    pond = natural(2.4, 3); h *= 1 - .20 * step(.03, .006, np.abs(pond - .80))
    return over(h[..., None])[..., 0]
def gravel():
    '''Pebbles over the sheet, thin where the wind takes them, and a path of loose slabs to the machines.'''
    h = 1 + .55 * (natural(.35, 60, 240) - .5) + .28 * (natural(1.7, 3) - .5)
    bare = step(.80, .88, bend(natural(1.8, 4), 16)); h = h * (1 - bare) + (.60 + .1 * natural(1, 9)) * bare
    for i in range(15):
        if rng.random() < .86: h = lay(h, (i + .5) * S / 15 + rng.normal(0, 1.5), S * .30 + rng.normal(0, 2.2), 21, 21, rng.uniform(1.2, 1.42), 1.3, .6)
    return over(h[..., None])[..., 0]

# --- The walls ----------------------------------------------------------------------------------------------------
def weather():
    '''What thirty winters do to a wall, fourteen metres of it: runs of soot from above, damp, coats of paint that do not match, render that fell.'''
    h = 1 + .20 * (natural(2.2, 2) - .5) + .10 * (natural(1.3, 10) - .5)
    for _ in range(7): h = lay(h, *rng.integers(S, size=2), rng.uniform(40, 170), rng.uniform(30, 150), rng.choice([.93, .95, 1.05, 1.08]))
    # Runs: born at a point, widening and fading as they fall.
    x, y = np.arange(S), np.arange(S); runs = np.zeros((S, S)); ragged = natural(1.3, 6, 160, (.4, 4))
    for _ in range(170):
        at, top, long, wide, strong = rng.integers(S), rng.integers(S), rng.uniform(18, 190), rng.uniform(.8, 4.5), rng.uniform(.06, .30)
        d = np.abs((x - at + S / 2) % S - S / 2)[None] / (wide * (1 + .8 * ((y - top) % S)[:, None] / long)); t = ((y - top) % S)[:, None] / long
        runs = np.maximum(runs, strong * np.exp(-d ** 2) * np.maximum(1 - t, 0) ** 1.2 * np.minimum(1, t * 26))
    h *= 1 - runs * (.45 + 1.1 * ragged)
    h *= 1 + .16 * (natural(1.3, 8, 200, (.4, 5)) - .5)
    fell = step(.965, .975, bend(natural(1.7, 5), 20)); h *= 1 - .16 * fell
    return np.clip(h * .5 / h.mean(), 0, 1)
def ashlar():
    '''The cathedral's stone: courses of 47 cm from the quarries of the Fuensanta way, gold and grey, bitten at the joints. 7.5 m. -> colour, height'''
    rows, n = 16, 8; v = Y * rows; r = v.astype(int); widths = rng.uniform(.72, 1.28, (rows, n)); edge = np.concatenate([np.zeros((rows, 1)), np.cumsum(widths, 1)], 1); edge /= edge[:, -1:]
    x = (X + rng.random(rows)[r]) % 1; k = (x[..., None] >= edge[r][..., 1:]).sum(-1).clip(0, n - 1); a, b = edge[r, k], edge[r, k + 1]
    rough = 1.5 * (natural(1.2, 20) - .5); du, dv = np.minimum(x - a, b - x) * S + rough, np.minimum(v % 1, 1 - v % 1) * S / rows + rough
    joint = step(2.6, .9, np.minimum(du, dv)); arris = step(6.5, 2.0, np.minimum(du, dv))
    tone, warm = rng.normal(1, .08, (rows, n))[r, k], rng.normal(0, .028, (rows, n))[r, k]; new = (rng.random((rows, n)) < .05)[r, k]
    c = np.array([204, 180, 140])[None, None] * (tone * np.where(new, 1.16, 1))[..., None] * np.stack([1 + warm, np.ones_like(warm), 1 - 1.3 * warm], -1)
    bed = 1 + .16 * (natural(1.5, 6, 200, (2.5, .6)) - .5) + .14 * (natural(1.8, 2) - .5); pits = step(.965, .99, natural(.7, 40, 200))
    crust = step(.72, .95, .65 * natural(1.8, 3, 256, (.6, 1.8)) + .35 * natural(1.0, 20)) * np.where(new, .2, 1)
    c = c * (bed * (1 - .30 * pits) * (1 - .16 * arris) * (1 - .42 * joint))[..., None]; c = c * (1 - .40 * crust[..., None]) + np.array([92, 84, 72]) * .40 * crust[..., None]
    return over(c), np.clip(.8 - .6 * joint - .22 * arris + .25 * (natural(1.3, 8) - .5) - .3 * pits, 0, 1)

# --- The sheet ----------------------------------------------------------------------------------------------------
def main(SRC, OUT):
    def photograph(name):
        z = zipfile.ZipFile(f'{SRC}/{name}.zip')
        def read(end): return Image.open(io.BytesIO(z.read(next(f for f in z.namelist() if f.endswith(end + '.jpg'))))).convert('RGB').resize((S, S), Image.LANCZOS)
        n, r = np.asarray(read('_NormalGL')), np.asarray(read('_Roughness'))[..., 0]
        return over(np.asarray(read('_Color')).astype(float)), np.dstack([n[..., 0], n[..., 1], r])
    cells = [None] * 24
    for i, name in enumerate(['Asphalt015', 'baldosa', None, 'Grass004', 'Plaster001', 'Snow006', 'Bricks059', 'losa']):
        if name: cells[i], cells[8 + i] = pavement(name) if name in ('baldosa', 'losa') else photograph(name)
    cells[2], clay = tiles(); cells[10], stone = ashlar()
    lain = drift(); dx, dy = (np.roll(lain, -2, 1) - np.roll(lain, 2, 1)), (np.roll(lain, -2, 0) - np.roll(lain, 2, 0))
    cells[16:] = [grey(clay), grey(lain), grey(soft(.5 + 1.1 * (.86 * dx - .51 * dy))), grey(weather()), terrace(), felt(), gravel(), roadway()]
    sheet = Image.new('RGB', (S * 4, S * 6))
    for i, cell in enumerate(cells): sheet.paste(Image.fromarray(np.asarray(cell).astype('uint8')).convert('RGB'), ((i % 4) * S, (i // 4) * S))
    sheet.save(OUT, quality=63, method=6)
    # And the one of the phones: each cell by itself, or its neighbours would show along its edges.
    small = Image.new('RGB', (S * 2, S * 3))
    for i in range(24):
        x, y = (i % 4) * S, (i // 4) * S
        small.paste(sheet.crop((x, y, x + S, y + S)).resize((S // 2, S // 2), Image.LANCZOS), (x // 2, y // 2))
    small.save(OUT.replace('.webp', '-small.webp'), quality=70, method=6)
    return sheet

if __name__ == '__main__': main(sys.argv[1], sys.argv[2])
