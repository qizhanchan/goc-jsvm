"""Segmentation: the break classes of characters for ICU's variant of UAX 29,
and the dictionaries for scripts without spaces."""
import os
from pack import varint, deflate

G = 'XX CR LF CN EX ZWJ RI PP SM L V T LV LVT Pict Cons ExLink ExNone'.split()
W = 'XX CR LF NL Extend ZWJ RI FO KA HL LE SQ DQ MB ML MN NU EX WSegSpace Hangul Han Hira Ideo'.split()
S = 'XX CR LF EX SE FO SP LO UP LE NU AT SC ST CL'.split()

def props(path):
    """Yields (first, last, properties) of every range."""
    base, block, brange = {}, {}, (1, 0)
    def read(f, into):
        d = dict(into)
        for x in f:
            if '=' in x:
                k, v = x.split('=', 1)
                d[k] = v
            elif x.startswith('-'):
                d.pop(x[1:], None)
            else:
                d[x] = True
        return d
    out = []
    for l in open(path, encoding='utf-8'):
        f = l.rstrip('\n').split(';')
        if f[0] not in ('defaults', 'block', 'cp', 'unassigned'):
            continue
        a = f[1].split('..')
        lo, hi = int(a[0], 16), int(a[-1], 16)
        if f[0] == 'defaults':
            base = read(f[2:], {})
            out.append((lo, hi, base))
        elif f[0] == 'block':
            block, brange = read(f[2:], base), (lo, hi)
            out.append((lo, hi, block))
        elif f[0] == 'unassigned':
            out.append((lo, hi, read(f[2:], base)))
        else:
            out.append((lo, hi, read(f[2:], block if brange[0] <= lo <= brange[1] else base)))
    return out

def classes(c, p):
    gcb, wb, sb = p.get('GCB', 'XX'), p.get('WB', 'XX'), p.get('SB', 'XX')
    pict, sc, incb = 'ExtPict' in p, p.get('sc', 'Zzzz'), p.get('InCB', 'None')
    sa = p.get('lb') == 'SA'
    g = gcb
    if gcb == 'EX':
        g = {'Linker': 'ExLink', 'Extend': 'EX'}.get(incb, 'ExNone')
    elif gcb == 'XX' and pict:
        g = 'Pict'
    elif gcb == 'XX' and incb == 'Consonant':
        g = 'Cons'
    w = wb
    if c in (0x2e, 0xff0e):
        w = 'MN'
    elif c in (0x3a, 0xfe55, 0xff1a):
        w = 'XX'
    hangul = 0xac00 <= c <= 0xd7a3
    if sc == 'Hani':
        w = 'Han'
    elif sc == 'Hira' and w != 'Extend':
        w = 'Hira'
    elif hangul:
        w = 'Hangul'
    elif wb == 'XX' and 'Ideo' in p:
        w = 'Ideo'
    elif sa and w != 'Extend' and gcb != 'CN':
        w = 'LE'
    cj = sc in ('Hani', 'Hira', 'Kana') or c in (0x30fc, 0xff70, 0xff9e, 0xff9f)
    return G.index(g), W.index(w) | pict << 5 | cj << 6 | sa << 7, S.index(sb)

def table(icu):
    pr = props(os.path.join(icu, 'unidata', 'ppucd.txt'))
    ids, t = {}, bytearray(0x110000)
    for lo, hi, p in pr:
        special = (0x2e, 0xff0e, 0x3a, 0xfe55, 0xff1a, 0x30fc, 0xff70, 0xff9e, 0xff9f)
        i = ids.setdefault(classes(lo, p) if lo not in special and not 0xac00 <= lo <= 0xd7a3 or lo == hi or 0xac00 <= lo <= 0xd7a3 else classes(1, p), len(ids))
        t[lo:hi + 1] = bytes([i]) * (hi + 1 - lo)
        if lo != hi:
            for c in special:
                if lo <= c <= hi:
                    t[c] = ids.setdefault(classes(c, p), len(ids))
            a, b = max(lo, 0xac00), min(hi, 0xd7a3)
            if a <= b:
                t[a:b + 1] = bytes([ids.setdefault(classes(a, p), len(ids))]) * (b + 1 - a)
    assert len(ids) < 256
    o = bytearray(varint(len(ids)))
    for x in ids:
        o += bytes(x)
    n, c = 0, 0
    r = bytearray()
    while c < 0x110000:
        e = c
        while e < 0x110000 and t[e] == t[c]:
            e += 1
        r += varint(e - c) + bytes([t[c]])
        n += 1
        c = e
    return bytes(o + varint(n) + r)

def dictionary(path):
    w = {}
    for l in open(path, encoding='utf-8-sig'):
        l = l.split('#')[0].strip()
        if l:
            f = l.split('\t')
            w[f[0].strip().encode('utf-16-be')] = int(f[1]) if len(f) > 1 else 0
    keys = sorted(w)
    sh, ln, hi, lo, val = bytearray(), bytearray(), bytearray(), bytearray(), bytearray()
    last = b''
    for k in keys:
        n = 0
        while n < min(len(k), len(last)) and k[n:n + 2] == last[n:n + 2]:
            n += 2
        sh.append(n // 2)
        ln.append((len(k) - n) // 2)
        hi += k[n::2]
        lo += k[n + 1::2]
        val.append(w[k])
        last = k
    v = any(val)
    return varint(len(keys)) + varint(len(hi)) + bytes([v]) + bytes(sh + ln + hi + lo + (val if v else b''))

def build(icu, out):
    parts = [table(icu)] + [dictionary(os.path.join(icu, 'brkitr', 'dictionaries', n + 'dict.txt')) for n in ('cj', 'thai', 'lao', 'khmer', 'burmese')]
    z = [deflate(p) for p in parts]
    o = bytearray()
    for p, c in zip(parts, z):
        o += varint(len(p)) + varint(len(c))
    for c in z:
        o += c
    open(os.path.join(out, 'seg.bin'), 'wb').write(o)
    print('seg   %8d bytes: %s' % (len(o), ' '.join(str(len(c)) for c in z)))

if __name__ == '__main__':
    import sys
    build(sys.argv[1], sys.argv[2])
