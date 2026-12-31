"""Reads ICU's ppucd.txt into per-property tables."""
import os

DEFAULT = "3rd_party/icu/source/data/unidata"
N = 0x110000


class UCD:
    def __init__(self, root):
        self.root = root
        self.version = ""
        self.binary = {}    # short name -> long name
        self.propnames = {} # any name -> list of all names
        self.values = {}    # property -> list of name lists
        self.props = [None] * N  # shared dicts: explicit properties of a code point
        self._read()

    def _read(self):
        defaults = {}
        block = {}
        blo = bhi = -1
        for line in open(os.path.join(self.root, "ppucd.txt"), encoding="utf-8"):
            line = line.rstrip("\n")
            if not line or line[0] == "#":
                continue
            f = line.split(";")
            kind = f[0]
            if kind == "ucd":
                self.version = f[1]
            elif kind == "property":
                names = [n for n in f[2:] if n]
                for n in names:
                    self.propnames[n] = names
                if f[1] == "Binary":
                    self.binary[names[0]] = names[-1]
            elif kind == "value":
                self.values.setdefault(f[1], []).append([n for n in f[2:] if n and n != "n/a"])
            elif kind in ("defaults", "block", "cp", "unassigned"):
                lo, _, hi = f[1].partition("..")
                lo = int(lo, 16)
                hi = int(hi, 16) if hi else lo
                if kind == "defaults":
                    d = {}
                elif kind == "block":
                    d = dict(defaults)
                    blo, bhi = lo, hi
                elif kind == "cp":
                    d = dict(block if blo <= lo <= bhi else defaults)
                else:  # unassigned: block's blk only, the rest are defaults
                    d = dict(defaults)
                for p in f[2:]:
                    if "=" in p:
                        k, v = p.split("=", 1)
                        d[k] = v
                    elif p.startswith("-"):
                        d.pop(p[1:], None)
                    else:
                        d[p] = True
                if kind == "defaults":
                    defaults = d
                elif kind == "block":
                    block = d
                for c in range(lo, hi + 1):
                    self.props[c] = d

    def get(self, c, k):
        return self.props[c].get(k)

    def has(self, c, k):
        return self.props[c].get(k) is True


def ranges(pred):
    """Inversion pairs [lo, hi] of the code points where pred holds."""
    out = []
    lo = -1
    for c in range(N):
        if pred(c):
            if lo < 0:
                lo = c
        elif lo >= 0:
            out.append((lo, c - 1))
            lo = -1
    if lo >= 0:
        out.append((lo, N - 1))
    return out
