"""The aerial photograph on the roofs: PNOA, © Instituto Geográfico Nacional (CC BY 4.0).

Usage: python aerial.py SRC public/city murcia.bin
Leaves SRC/orto/o.png (6144 px, 0.5 m each: `build_city.py` reads the roofs off it) and, once the city is packed in
public/city, the two sizes the page loads. Run it again after `build_city.py`. Same frame as the city: 3072 m a side, x east, first row north.

Only the roofs show it, so only they are kept. The noon sun is taken off it and the city's own shade put on: the foot of
every parapet and of every wall that stands higher than the roof beside it. A shadow drawn here costs nothing in the page.
"""
import concurrent.futures as cf, gzip, io, json, os, sys, urllib.request
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
SRC, OUT, CITY = (*sys.argv[1:3], sys.argv[3] if len(sys.argv) > 3 else '')
X0, Y0, SIDE, TILES, PIXELS = 662716, 4204160, 3072, 6, 1024
STEP = SIDE // TILES
WEST, NORTH = 1634, 1499  # the city's origin, from the corner of the photograph

def tile(at):
    i, j = at
    bbox = f'{X0 + i * STEP},{Y0 + j * STEP},{X0 + (i + 1) * STEP},{Y0 + (j + 1) * STEP}'
    url = ('https://www.ign.es/wms-inspire/pnoa-ma?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=OI.OrthoimageCoverage&STYLES='
           f'&CRS=EPSG:25830&BBOX={bbox}&WIDTH={PIXELS}&HEIGHT={PIXELS}&FORMAT=image/jpeg')
    for attempt in range(4):
        try:
            request = urllib.request.Request(url, headers={'User-Agent': 'city-model-build/1.0'})
            return at, Image.open(io.BytesIO(urllib.request.urlopen(request, timeout=60).read())).convert('RGB')
        except Exception as error: failed = error
    raise failed

photo = os.path.join(SRC, 'orto', 'o.png')
if not os.path.exists(photo):
    os.makedirs(os.path.dirname(photo), exist_ok=True)
    whole = Image.new('RGB', (PIXELS * TILES, PIXELS * TILES))
    with cf.ThreadPoolExecutor(4) as pool:
        for (i, j), part in pool.map(tile, [(i, j) for i in range(TILES) for j in range(TILES)]): whole.paste(part, (i * PIXELS, (TILES - 1 - j) * PIXELS))
    whole.save(photo)
if not os.path.exists(CITY): sys.exit('photograph ready; the page waits for the packed city')

# --- The roofs, a metre to the pixel: how high, and which have a parapet round them ----------------------------------
city, blob = json.load(gzip.open(f'{OUT}/murcia.json.gz')), open(CITY, 'rb').read()
high, flat, kept = Image.new('F', (SIDE, SIDE)), Image.new('L', (SIDE, SIDE)), Image.new('L', (SIDE, SIDE))
corner = np.dtype([('x', '<i2'), ('z', '<i2'), ('b', '<u2'), ('floors', 'u1'), ('lift', 'u1')])
faces = []
for t in city['tiles']:
    v = np.frombuffer(blob, corner, t[5], t[4]); f = np.frombuffer(blob, '<u2', t[7], t[6]).reshape(-1, 3)
    y = np.where(v['floors'] < 2, 4.2 * v['floors'], 4.2 + (v['floors'].astype(float) - 1) * 3.05) + v['lift'] / 10
    at = np.stack([v['x'] / 10 + WEST, v['z'] / 10 + NORTH], 1)
    faces += [(float(y[k].mean()), tuple(map(tuple, at[k])), not v['lift'][k[0]]) for k in f]
paint, level, mask = ImageDraw.Draw(high), ImageDraw.Draw(flat), ImageDraw.Draw(kept)
for y, at, walked in sorted(faces, key=lambda f: f[0]):
    paint.polygon(at, fill=y); level.polygon(at, fill=255 if walked else 0); mask.polygon(at, fill=255)
own = Image.new('L', (SIDE, SIDE)); draw = ImageDraw.Draw(own)
for rings in city['plans'].values():
    for ring in rings:
        at = [(x + WEST, z + NORTH) for x, z in ring]; draw.polygon(at, fill=255); mask.polygon(at, fill=255)
high, flat, own = np.asarray(high), np.asarray(flat) > 0, np.asarray(own) > 0

# How much of the sky the neighbours take, within six metres.
taken, shares = np.zeros_like(high), 0.0
for far, share in ((1, 1.0), (2.5, .8), (6, .6)):
    for k in range(12):
        dx, dz = round(np.cos(k * np.pi / 6) * far), round(np.sin(k * np.pi / 6) * far)
        taken += share * np.clip((np.roll(high, (dz, dx), (0, 1)) - high) / (far * 1.6 + .6), 0, 1); shares += share
edge = np.maximum.reduce([np.abs(np.roll(high, by, ax) - high) for ax in (0, 1) for by in (1, -1)]) > .6
rail = np.asarray(Image.fromarray(((edge & flat) * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(.8))) / 255.0
shade = np.where(own, 1, 1 - .85 * taken / shares - .30 * rail * flat)

# --- The photograph without its sun ----------------------------------------------------------------------------------
whole = Image.open(photo).convert('RGB').resize((SIDE, SIDE), Image.LANCZOS)
grey = whole.convert('L'); around = np.asarray(grey.filter(ImageFilter.GaussianBlur(7))).astype('float32')
colour = np.asarray(whole).astype('float32'); light = np.asarray(grey).astype('float32')[..., None]
# In the shade there is little colour left, and all of it is the sky's.
tone = np.clip(light / 70, .12, 1); colour = light + (colour - light) * 1.05 * tone
ratio = np.clip(light, 12, 255) / np.clip(around, 20, 255)[..., None]
even = colour * 128 * ratio ** .55 / np.clip(light, 12, 255)
even = np.asarray(Image.fromarray(np.clip(even, 0, 255).astype('uint8')).filter(ImageFilter.UnsharpMask(1.2, 45, 2))).astype('float32')
roofs = np.asarray(kept.filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(1)))[..., None] / 255.0
# Where there is garden, for the snow to run over its edge: half as opaque, and blurred over a metre and a half.
beds = Image.new('L', (SIDE * 2, SIDE * 2)); draw = ImageDraw.Draw(beds)
land = np.dtype([('x', '<i2'), ('z', '<i2'), ('kind', 'u1'), ('_', 'u1')])
for t in city['tiles']:
    v = np.frombuffer(blob, land, t[9], t[8]); f = np.frombuffer(blob, '<u2', t[11], t[10]).reshape(-1, 3)
    at = np.stack([(v['x'] / 10 + WEST) * 2, (v['z'] / 10 + NORTH) * 2], 1)
    for k in f[v['kind'][f[:, 0]] == 3]: draw.polygon(tuple(map(tuple, at[k])), fill=255)
beds = beds.filter(ImageFilter.GaussianBlur(2.4)).resize((SIDE, SIDE), Image.BOX).point(lambda v: 255 - v // 2)
done = Image.fromarray(np.clip(even * np.clip(shade, .30, 1)[..., None] * roofs + np.array([118, 108, 98]) * (1 - roofs), 0, 255).astype('uint8'))
done.putalpha(beds)
for size, quality in ((3072, 70), (1536, 66)): done.resize((size, size), Image.LANCZOS).save(f'{OUT}/aerial-{size}.webp', quality=quality, alpha_quality=70, method=6)
