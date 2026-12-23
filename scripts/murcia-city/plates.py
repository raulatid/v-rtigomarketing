"""The loading plates, in one go. With `npm run dev` running: python3 scripts/murcia-city/plates.py

It waits for the page it names, which paints the city's first frame lit and unlit in the browser, and packs what
comes from it into public/city. Per shape: poster (every light on), dusk (the town without power) and dusk-map
(above, when each point lights; below, how far it is). Whenever something seen from the air changes, again.
"""
import io
import math
import os
from http.server import BaseHTTPRequestHandler, HTTPServer

from PIL import Image, ImageFilter

# Size, tail of the file's name, and how far down its horizon is.
SHAPES = {'wide': ((2304, 960), '', 0.21), 'tall': ((1180, 1576), '-narrow', 0.30)}
QUALITY = {'lit': 58, 'dark': 50, 'map': 70}
NAMES = {'lit': 'poster', 'dark': 'dusk', 'map': 'dusk-map'}

# What the night leaves of each colour, in linear light: over the town, and along the horizon, where the day goes last.
# The page undoes it (`night` in src/home/loading/shaders.ts): the two are one function.
NIGHT, LAST, BAND = (0.17, 0.30, 0.54), (0.62, 0.95, 1.30), 0.12


def linear(v):
    return v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4


def encoded(v):
    return v * 12.92 if v <= 0.0031308 else 1.055 * v ** (1 / 2.4) - 0.055


def nightfall(image, horizon):
    out = image.copy()
    for y in range(image.height):
        last = math.exp(-(((y + 0.5) / image.height - horizon) / BAND) ** 2)
        keeps = [n + (l - n) * last for n, l in zip(NIGHT, LAST)]
        table = [round(255 * encoded(linear(v / 255) * k)) for k in keeps for v in range(256)]
        out.paste(image.crop((0, y, image.width, y + 1)).point(table), (0, y))
    return out


def pack(shape, plate, sent):
    size, tail, horizon = SHAPES[shape]
    image = Image.open(io.BytesIO(sent)).convert('RGB')
    if plate != 'map':
        image = image.resize(size, Image.LANCZOS)
    if plate == 'dark':
        image = nightfall(image, horizon)
    if plate == 'map':
        # Soft edges in the distances: what stands out bends the picture behind it instead of tearing it.
        half = image.height // 2
        image.paste(image.crop((0, half, image.width, image.height)).filter(ImageFilter.GaussianBlur(4)), (0, half))
    out = os.path.join(CITY, f'{NAMES[plate]}{tail}.webp')
    image.save(out, quality=QUALITY[plate], method=6)
    print(f'{os.path.basename(out)}: {image.size[0]}x{image.size[1]}, {os.path.getsize(out)} bytes', flush=True)


CITY = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../public/city')
waiting = {f'{plate}-{shape}.png' for plate in NAMES for shape in SHAPES}


class Desk(BaseHTTPRequestHandler):
    def reply(self):
        self.send_response(204)
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Headers', '*')
        self.end_headers()

    do_OPTIONS = reply

    def do_POST(self):
        name, sent = self.path[1:], self.rfile.read(int(self.headers['Content-Length']))
        if name in waiting:
            plate, shape = name[:-4].split('-')
            pack(shape, plate, sent)
            waiting.discard(name)
        self.reply()

    def log_message(self, *_):
        pass


print('Open http://localhost:5190/scripts/murcia-city/plates.htm (or the port of your dev server)', flush=True)
desk = HTTPServer(('127.0.0.1', 5198), Desk)
while waiting:
    desk.handle_request()
