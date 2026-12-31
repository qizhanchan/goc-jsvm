"""The container of intl/data: tables of (key, value) strings, compressed in
chunks. See intl/data.goc for the reader."""
import zlib

def varint(n):
    o = bytearray()
    while n >= 0x80:
        o.append(n & 0x7f | 0x80)
        n >>= 7
    o.append(n)
    return bytes(o)

def deflate(b):
    c = zlib.compressobj(9, zlib.DEFLATED, -15, 9)
    return c.compress(b) + c.flush()

def enc(s):
    return s.encode('utf-8', 'surrogatepass')

def table(entries):
    """entries: sorted [(id, bytes)]. count, then (id delta, length)…, then the
    bytes."""
    o = bytearray(varint(len(entries)))
    last = 0
    for i, v in entries:
        o += varint(i - last) + varint(len(v))
        last = i
    for _, v in entries:
        o += v
    return bytes(o)

def keylist(keys):
    """Sorted keys, front coded: count, then (shared prefix, rest length,
    rest)."""
    o = bytearray(varint(len(keys)))
    last = b''
    for k in keys:
        k = enc(k)
        n = 0
        while n < min(len(k), len(last), 255) and k[n] == last[n]:
            n += 1
        o += varint(n) + varint(len(k) - n) + k[n:]
        last = k
    return bytes(o)

class Domain:
    """One file: tables of many locales over one list of keys.

    File: varint length of the compressed key list, the list; varint number of
    chunks, their compressed lengths; the chunks. A chunk holds the tables of a
    family of locales; the directory (which locale is where) is in the domain
    index of locales.bin."""

    def __init__(self, name):
        self.name = name
        self.tables = {}  # locale -> {key: str}

    def pack(self, family):
        keys = sorted({k for t in self.tables.values() for k in t}, key=enc)
        ids = {k: i for i, k in enumerate(keys)}
        chunks = {}
        for loc in sorted(self.tables):
            t = self.tables[loc]
            if t:
                chunks.setdefault(family(loc), []).append((loc, table(sorted((ids[k], enc(v)) for k, v in t.items()))))
        where = {}
        blobs = []
        for f in sorted(chunks):
            raw = bytearray()
            for loc, b in chunks[f]:
                where[loc] = (len(blobs), len(raw))
                raw += b
            blobs.append((len(raw), deflate(bytes(raw))))
        kl = keylist(keys)
        ck = deflate(kl)
        o = bytearray(varint(len(kl)) + varint(len(ck)) + ck + varint(len(blobs)))
        for n, b in blobs:
            o += varint(n) + varint(len(b))
        for _, b in blobs:
            o += b
        self.where = where
        self.nkeys = len(keys)
        return bytes(o)
