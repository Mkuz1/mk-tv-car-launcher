#!/usr/bin/env python3
"""The map's font squares (car/assets/map/font) lack Arabic's standalone letter shapes (U+FE8D ...), which the
right-to-left plugin asks for: "شارع" lost its last two letters. They are the plain letters: copied from there."""
import glob, os, sys, unicodedata

def varint(b, i):
    n = s = 0
    while True:
        c = b[i]; i += 1; n |= (c & 127) << s; s += 7
        if c < 128: return n, i
def enc(n):
    o = bytearray()
    while n > 127: o.append(n & 127 | 128); n >>= 7
    o.append(n); return bytes(o)
def fields(b):
    i = 0
    while i < len(b):
        k, i = varint(b, i)
        if k & 7 == 0: v, j = varint(b, i)
        elif k & 7 == 2: n, i = varint(b, i); j = i + n; v = b[i:j]
        else: raise ValueError(k)
        yield k, v; i = j
def pack(fs): return b"".join(enc(k) + (enc(v) if k & 7 == 0 else enc(len(v)) + v) for k, v in fs)
def load(p):
    stack = [v for k, v in fields(open(p, "rb").read()) if k >> 3 == 1][0]
    head, glyphs = [], {}
    for k, v in fields(stack):
        if k >> 3 == 3: glyphs[dict(fields(v))[8]] = v
        else: head.append((k, v))
    return head, glyphs

d = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../car/assets/map/font")
for face in ("Regular", "Bold"):
    base = {}
    for p in glob.glob(f"{d}/{face}/*.pbf"): base.update(load(p)[1])
    for p in glob.glob(f"{d}/{face}/6*.pbf"):
        a, b = map(int, os.path.basename(p)[:-4].split("-")); head, g = load(p); new = 0; gone = []
        for c in range(a, b + 1):
            t = unicodedata.decomposition(chr(c)).split()
            if not t or len(t) != 2 or t[0] not in ("<isolated>", "<final>", "<initial>", "<medial>") or c in g: continue
            src = int(t[1], 16)
            if t[0] == "<isolated>" and src in base:
                g[c] = pack([(k, c if k == 8 else v) for k, v in fields(base[src])]); new += 1
            else: gone.append(chr(c))
        open(p, "wb").write(pack([(10, pack(head + [(26, g[c]) for c in sorted(g)]))]))
        print(face, os.path.basename(p), "added", new, "still missing", len(gone), "".join(gone)[:80])
