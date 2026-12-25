#!/usr/bin/env python3
"""Packs a form that was sculpted elsewhere for `src/city/venues/formPack.ts`: `*.bin.gz` with its points, and `*.webp` with what is finer than them.

  python3 -I scripts/murcia-forms/pack.py pack <form.npz> <out.bin.gz> <name of piece>...
      form.npz has V (points), F (faces), N (a normal for each point) and piece (which of the names each face is); and, if it has them, uv (three for
      each face, 0..1) and lit (four bytes for each point, that the page gets as they are).
  python3 -I scripts/murcia-forms/pack.py picture <left.npy> <right.npy> <out.webp> <quality>
      two pictures of 0..1, as tall as each other, side by side.

It says the bytes of each file, which is the stamp they are asked for with. What sculpts them is not in the project: `docs/decisiones/murcia/`.
"""
import gzip, json, os, struct, sys
import numpy as np

STEPS = 16383  # of each measure of a point and of a picture: a millimetre in sixteen metres


def octa(n):
    """A direction in two numbers of a byte."""
    n = n / np.maximum(np.abs(n).sum(1, keepdims=True), 1e-9)
    x, y = n[:, 0].copy(), n[:, 1].copy()
    back = n[:, 2] < 0
    x[back], y[back] = (1 - np.abs(n[back, 1])) * np.where(n[back, 0] < 0, -1, 1), (1 - np.abs(n[back, 0])) * np.where(n[back, 1] < 0, -1, 1)
    return np.rint((np.stack([x, y], 1) * 0.5 + 0.5) * 255).astype(int)


def unocta(q):
    """What the page will make of them."""
    x, y = (q / 255 * 2 - 1).T
    z = 1 - np.abs(x) - np.abs(y)
    a, b = np.where(z < 0, (1 - np.abs(y)) * np.where(x < 0, -1, 1), x), np.where(z < 0, (1 - np.abs(x)) * np.where(y < 0, -1, 1), y)
    n = np.stack([a, b, z], 1)
    return n / np.linalg.norm(n, axis=1, keepdims=True)


def corners(F, uv):
    """One point for each different corner: which point it is of the mesh, where on the picture, and the faces with them."""
    at = np.rint(np.clip(uv.reshape(-1, 2), 0, 1) * STEPS).astype("i8")
    key = (F.reshape(-1).astype("i8") * (STEPS + 1) + at[:, 0]) * (STEPS + 1) + at[:, 1]
    _, first, back = np.unique(key, return_index=True, return_inverse=True)
    return F.reshape(-1)[first], at[first], back.reshape(-1, 3)


def in_line(T, many):
    """The faces one beside another, and the points as they are first asked for: so each number is close to the one before."""
    near, own = {}, [[] for _ in range(many)]
    for f, face in enumerate(T.tolist()):
        for v in face:
            own[v].append(f)
    done, order, T_ = np.zeros(len(T), bool), [], T.tolist()
    for start in range(len(T)):
        if done[start]:
            continue
        line, done[start] = [start], True
        while line:
            f = line.pop()
            order.append(f)
            for v in T_[f]:
                for g in own[v]:
                    if not done[g]:
                        done[g] = True
                        line.append(g)
    faces, new, count, out = T[order], np.full(many, -1), 0, []
    for face in faces.tolist():
        # Turned so that what is new comes last.
        k = max(range(3), key=lambda i: (new[face[i]] < 0 and new[face[(i + 1) % 3]] >= 0, 0))
        out.append([face[k], face[(k + 1) % 3], face[(k + 2) % 3]])
        for v in out[-1]:
            if new[v] < 0:
                new[v] = count
                count += 1
    return np.argsort(new), new[np.array(out)]


def delta(a, wide):
    full = 0x100 if wide == 1 else 0x10000
    d = np.diff(a, prepend=0) % full
    return (d & 255).astype("u1").tobytes() + ((d >> 8).astype("u1").tobytes() if wide == 2 else b"")


def pack(form, out, names):
    d = np.load(form)
    V, F, N, uv, lit, piece = d["V"].astype(float), d["F"], d["N"], d["uv"] if "uv" in d else None, d["lit"] if "lit" in d else None, d["piece"]
    body, pieces = bytearray(), []
    for k, name in enumerate(names):
        which = piece == k
        point, at, T = corners(F[which], uv[which] if uv is not None else np.zeros((which.sum(), 3, 2)))
        line, T = in_line(T, len(point))
        point, at = point[line], at[line]
        P, low = V[point], V[point].min(0)
        step = max((P.max(0) - low).max() / STEPS, 1e-9)
        q, n, columns = np.rint((P - low) / step).astype(int), octa(N[point]), []

        def column(name_, a, wide, **more):
            columns.append({"name": name_, "parts": a.shape[1], "wide": wide, **more, "from": len(body)})
            for i in range(a.shape[1]):
                body.extend(delta(a[:, i], wide))

        column("position", q, 2, low=[round(float(v), 5) for v in low], span=[round(step * 65535, 6)] * 3)
        if uv is not None:
            column("uv", at, 2, low=[0, 0], span=[round(65535 / STEPS, 7)] * 2)
        column("normal", n, 1)
        if lit is not None:
            column("lit", lit[point].astype(int), 1, raw=True)
        top, back = -1, []
        for v in T.reshape(-1).tolist():
            back.append(top + 1 - v)
            top = max(top, v)
        back = np.array(back)
        assert back.min() >= 0 and len(point) < 1 << 24
        pieces.append({"name": name, "points": len(point), "corners": T.size, "index": len(body), "columns": columns})
        for shift in (0, 8, 16)[: 3 if len(point) > 65535 else 2]:
            body.extend((back >> shift & 255).astype("u1").tobytes())
        print(name, len(point), "points", len(T), "faces")
    head = json.dumps({"pieces": pieces}, separators=(",", ":")).encode()
    with open(out, "wb") as f:
        f.write(gzip.compress(struct.pack("<I", len(head)) + head + bytes(body), 9, mtime=0))
    print(out, os.path.getsize(out))


def picture(left, right, out, quality):
    from PIL import Image

    both = np.concatenate([np.load(left), np.load(right)], 1)
    Image.fromarray(np.rint(np.clip(both, 0, 1) * 255).astype("u1")).convert("RGB").save(out, quality=int(quality), method=6)
    print(out, os.path.getsize(out))


if __name__ == "__main__":
    what, *rest = sys.argv[1:]
    pack(rest[0], rest[1], rest[2:]) if what == "pack" else picture(*rest)
