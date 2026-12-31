"""Generates the tables of package unicodex.

    python3 tools/genunicode/gen.py [unidata directory]

Input: ppucd.txt, UnicodeData.txt, SpecialCasing.txt, CaseFolding.txt and the
emoji sequence files of ICU's source/data/unidata.
"""
import os
import sys
from ucd import *
from emit import *

root = sys.argv[1] if len(sys.argv) > 1 else DEFAULT
dest = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "unicodex")
u = UCD(root)


def open_out(name):
    f = open(os.path.join(dest, name), "w")
    f.write(HEADER)
    return f


def lines(name):
    for line in open(os.path.join(root, name), encoding="utf-8"):
        line = line.split("#")[0].strip()
        if line:
            yield [x.strip() for x in line.split(";")]


def cps(s):
    return [int(x, 16) for x in s.split()]


def utf16(cs):
    out = []
    for c in cs:
        if c >= 0x10000:
            c -= 0x10000
            out += [0xd800 + (c >> 10), 0xdc00 + (c & 0x3ff)]
        else:
            out.append(c)
    return out


# ---- identifiers -----------------------------------------------------------

out = open_out("id_tables.goc")
bitmap(out, "idStart", "code points with ID_Start", lambda c: u.has(c, "IDS"))
bitmap(out, "idContinue", "code points with ID_Continue", lambda c: u.has(c, "IDC"))
bitmap(out, "cased", "code points with Cased", lambda c: u.has(c, "Cased"))
bitmap(out, "caseIgnorable", "code points with Case_Ignorable", lambda c: u.has(c, "CI"))
out.close()

# ---- properties ------------------------------------------------------------

BINARY = """ASCII_Hex_Digit Alphabetic Bidi_Control Bidi_Mirrored Case_Ignorable Cased
Changes_When_Casefolded Changes_When_Casemapped Changes_When_Lowercased
Changes_When_NFKC_Casefolded Changes_When_Titlecased Changes_When_Uppercased Dash
Default_Ignorable_Code_Point Deprecated Diacritic Emoji Emoji_Component Emoji_Modifier
Emoji_Modifier_Base Emoji_Presentation Extended_Pictographic Extender Grapheme_Base
Grapheme_Extend Hex_Digit IDS_Binary_Operator IDS_Trinary_Operator ID_Continue ID_Start
Ideographic Join_Control Logical_Order_Exception Lowercase Math Noncharacter_Code_Point
Pattern_Syntax Pattern_White_Space Quotation_Mark Radical Regional_Indicator
Sentence_Terminal Soft_Dotted Terminal_Punctuation Unified_Ideograph Uppercase
Variation_Selector White_Space XID_Continue XID_Start""".split()

data = bytearray()
offsets = []          # property id -> offset in data
names = {"binary": [], "category": [], "script": []}


def add(rs):
    offsets.append(len(data))
    data.extend(ranges_blob(rs))
    return len(offsets) - 1


def name_all(table, id, ns):
    for n in dict.fromkeys(ns):
        names[table].append((n, id))


name_all("binary", add([(0, N - 1)]), ["Any"])
name_all("binary", add([(0, 127)]), ["ASCII"])
gc = [u.get(c, "gc") for c in range(N)]
name_all("binary", add(ranges(lambda c: gc[c] != "Cn")), ["Assigned"])
for long in BINARY:
    ns = u.propnames[long]
    short = ns[0]
    if long == "White_Space":
        name_all("binary", add(ranges(lambda c: u.has(c, short))), ["White_Space", "WSpace", "space"])
        continue
    if long.startswith("Emoji") or long == "Extended_Pictographic":
        assert any(u.has(c, short) for c in range(N)), long
    name_all("binary", add(ranges(lambda c: u.has(c, short))), [n for n in ns if n in (short, long)])

groups = {"LC": ("Lu", "Ll", "Lt")}
for ns in u.values["gc"]:
    s = ns[0]
    want = groups.get(s) or tuple(v[0] for v in u.values["gc"] if v[0] != "LC" and v[0].startswith(s))
    name_all("category", add(ranges(lambda c: gc[c] in want)), ns)

script = [u.get(c, "sc") for c in range(N)]
scx = []
for c in range(N):
    x = u.get(c, "scx")
    scx.append((script[c],) if x == "<script>" else tuple(x.split()))
used = set(script)
for ns in u.values["sc"]:
    if ns[0] not in used:
        continue
    a = add(ranges(lambda c: script[c] == ns[0]))
    b = add(ranges(lambda c: ns[0] in scx[c]))  # Script_Extensions is always id+1
    assert b == a + 1
    name_all("script", a, ns)

# Properties of strings: single code points as ranges, then sequences.
KINDS = ["Basic_Emoji", "Emoji_Keycap_Sequence", "RGI_Emoji_Modifier_Sequence",
         "RGI_Emoji_Flag_Sequence", "RGI_Emoji_Tag_Sequence", "RGI_Emoji_ZWJ_Sequence"]
seqs = {k: [] for k in KINDS}
for f in ("emoji-sequences.txt", "emoji-zwj-sequences.txt"):
    for r in lines(f):
        if ".." in r[0]:
            lo, hi = r[0].split("..")
            for c in range(int(lo, 16), int(hi, 16) + 1):
                seqs[r[1]].append((c,))
        else:
            seqs[r[1]].append(tuple(cps(r[0])))
stringdata = bytearray()
stringoffsets = []
stringnames = []


def add_strings(name, ss):
    ss = sorted(set(ss))
    single = set(s[0] for s in ss if len(s) == 1)
    multi = [s for s in ss if len(s) > 1]
    stringnames.append((name, len(stringoffsets)))
    stringoffsets.append(len(stringdata))
    b = ranges_blob(ranges(lambda c: c in single))
    varint(b, len(multi))
    prev = ()
    for s in multi:
        k = 0
        while k < len(s) and k < len(prev) and s[k] == prev[k]:
            k += 1
        b.append(k << 4 | (len(s) - k))
        last = prev[k] if k < len(prev) else 0
        for c in s[k:]:
            d = c - last
            varint(b, d << 1 if d >= 0 else -d << 1 | 1)
            last = c
        prev = s
    stringdata.extend(b)


for k in KINDS:
    add_strings(k, seqs[k])
add_strings("RGI_Emoji", [s for k in KINDS for s in seqs[k]])

out = open_out("prop_tables.goc")
out.write("// UnicodeVersion is the version of the Unicode Character Database.\n")
out.write("const UnicodeVersion = \"%s\"\n\n" % u.version)
blob(out, "propData", data, "propData has the range list of every property: varints count, then (gap, length-1) pairs.")
ints(out, "propOffsets", "uint32", offsets, "propOffsets maps a property to its list in propData.")
blob(out, "stringData", stringdata,
     "stringData has the properties of strings: a range list, a sequence count, then for each\n"
     "// sequence a byte shared<<4|added and zigzag varint differences of the added code points.")
ints(out, "stringOffsets", "uint32", stringoffsets, "stringOffsets maps a property of strings to its data.")
names["string"] = stringnames
for k in ("binary", "category", "script", "string"):
    ns = sorted(names[k])
    assert len(set(n for n, _ in ns)) == len(ns), k
    out.write("// %sNames is sorted by name.\nvar %sNames = []const propName{\n" % (k, k))
    for n, i in ns:
        out.write("\t{\"%s\", %d},\n" % (n, i))
    out.write("}\n\n")
out.close()
print("prop data", len(data), "strings", len(stringdata), "props", len(offsets))

# ---- case mapping ----------------------------------------------------------

simple_upper = list(range(N))
simple_lower = list(range(N))
decomp = {}
compat = {}
ccc = [0] * N
for r in (l.rstrip("\n").split(";") for l in open(os.path.join(root, "UnicodeData.txt"))):
    c = int(r[0], 16)
    ccc[c] = int(r[3])
    if r[12]:
        simple_upper[c] = int(r[12], 16)
    if r[13]:
        simple_lower[c] = int(r[13], 16)
    if r[5]:
        if r[5][0] == "<":
            compat[c] = cps(r[5].split(">")[1])
        else:
            decomp[c] = cps(r[5])
full_upper, full_lower = {}, {}
for r in lines("SpecialCasing.txt"):
    if len(r) > 5 or (len(r) == 5 and r[4]):
        continue  # conditional
    c = int(r[0], 16)
    if len(cps(r[1])) > 1:
        full_lower[c] = cps(r[1])
    if len(cps(r[3])) > 1:
        full_upper[c] = cps(r[3])
fold = list(range(N))
for r in lines("CaseFolding.txt"):
    if r[1] in "CS":
        fold[int(r[0], 16)] = int(r[2], 16)
# Legacy Canonicalize (22.2.2.7.3 without u or v), on code units.
legacy = list(range(N))
for c in range(0x10000):
    if c in full_upper:
        continue
    cu = simple_upper[c]
    if cu > 0xffff or (c >= 128 and cu < 128):
        continue
    legacy[c] = cu

out = open_out("case_tables.goc")


def deltas(name, table, special, doc):
    ds = [0]
    idx = {0: 0}
    vals = []
    for c in range(N):
        d = 255 if c in special else None
        if d is None:
            x = table[c] - c
            if x not in idx:
                idx[x] = len(ds)
                ds.append(x)
            d = idx[x]
        vals.append(d)
    assert len(ds) < 255
    i, b = twostage(vals, 32)
    print(name, "deltas", len(ds), "index", len(i), "blocks", len(b))
    assert max(i) < 256
    ints(out, name + "Index", "uint8", i, "%sIndex maps c>>5 to a block of %sBlocks." % (name, name))
    ints(out, name + "Blocks", "uint8", b, "%sBlocks has 32 indexes into %sDeltas per block. %s" % (name, name, doc))
    ints(out, name + "Deltas", "int32", ds, "%sDeltas has the differences between a code point and its mapping." % name)


deltas("upper", simple_upper, full_upper, "255 marks an entry of upperSpecial.")
deltas("lower", simple_lower, full_lower, "255 marks an entry of lowerSpecial.")
deltas("fold", fold, (), "Simple case folding.")
deltas("legacy", legacy, (), "Canonicalize without u or v.")
assert list(full_lower) == [0x130]


def special(name, m):
    out.write("// %s has the full mappings that are longer than one code point, sorted.\n" % name)
    out.write("var %s = []const specialCase{\n" % name)
    for c in sorted(m):
        v = m[c]
        assert c < 0x10000 and max(v) < 0x10000 and len(v) <= 3
        out.write("\t{0x%x, %d, [3]uint16{%s}},\n" % (c, len(v), ", ".join("0x%x" % x for x in v + [0] * (3 - len(v)))))
    out.write("}\n\n")


special("upperSpecial", full_upper)


def equivalents(name, table, doc):
    classes = {}
    for c in range(N):
        if table[c] != c:
            classes.setdefault(table[c], set()).update((c, table[c]))
    pairs = {}
    for k in classes.values():
        for a in k:
            for b in k:
                if a != b:
                    pairs.setdefault(b - a, []).append(a)
    runs = []
    for d, cs in pairs.items():
        cs.sort()
        i = 0
        while i < len(cs):
            best = 1
            step = 1
            for s in (1, 2):
                j = i
                while j + 1 < len(cs) and cs[j + 1] == cs[j] + s:
                    j += 1
                if j - i + 1 > best:
                    best, step = j - i + 1, s
            runs.append((cs[i], cs[i + best - 1], d, step))
            i += best
    runs.sort()
    global maxrun
    maxrun = max([maxrun] + [r[1] - r[0] for r in runs])
    print(name, "runs", len(runs), "classes", len(classes))
    out.write("// %s is sorted by lo. %s\nvar %s = []const caseRun{\n" % (name, doc, name))
    for r in runs:
        out.write("\t{0x%x, 0x%x, %d, %d},\n" % r)
    out.write("}\n\n")


maxrun = 0
equivalents("foldRuns", fold, "For every code point of a run, c+delta has the same simple case folding.")
equivalents("legacyRuns", legacy, "For every code unit of a run, c+delta has the same legacy canonical form.")
out.write("// maxRun is the largest hi-lo of the runs.\nconst maxRun = %d\n" % maxrun)
out.close()

# ---- normalization ---------------------------------------------------------


def full(c, k):
    d = decomp.get(c)
    if d is None and k:
        d = compat.get(c)
    if d is None:
        return [c]
    return [x for e in d for x in full(e, k)]


def reorder(cs):
    cs = list(cs)
    for i in range(1, len(cs)):
        j = i
        while j > 0 and ccc[cs[j]] and ccc[cs[j - 1]] > ccc[cs[j]]:
            cs[j], cs[j - 1] = cs[j - 1], cs[j]
            j -= 1
    return cs


pool = [0]
where = {}
vals = [0] * N
for c in range(N):
    if c not in decomp and c not in compat:
        continue
    can = utf16(reorder(full(c, False))) if c in decomp else []
    com = utf16(reorder(full(c, True)))
    if com == can:
        com = []
    key = (tuple(can), tuple(com))
    if key not in where:
        where[key] = len(pool)
        assert len(can) < 32 and len(com) < 32
        pool.append(len(can) | len(com) << 8)
        pool.extend(can)
        pool.extend(com)
    vals[c] = where[key]
assert len(pool) < 0x10000
out = open_out("norm_tables.goc")
i, b = twostage(vals, 32)
print("decomp pool", len(pool), "index", len(i), "blocks", len(b))
ints(out, "decompIndex", "uint16", i, "decompIndex maps c>>5 to a block of decompBlocks.")
ints(out, "decompBlocks", "uint16", b, "decompBlocks has 32 offsets into decompPool per block; 0 is no decomposition.")
ints(out, "decompPool", "uint16", pool,
     "decompPool has, at an offset, canonical length | compatibility length<<8 and the UTF-16\n"
     "// units of both full decompositions. A zero compatibility length means the canonical one.", "0x%x")
i, b = twostage(ccc, 32)
assert max(i) < 256
ints(out, "cccIndex", "uint8", i, "cccIndex maps c>>5 to a block of cccBlocks.")
ints(out, "cccBlocks", "uint8", b, "cccBlocks has 32 canonical combining classes per block.")
comp = {}
second = set()
for c, d in decomp.items():
    if len(d) == 2 and not u.has(c, "Comp_Ex"):
        comp[(d[0], d[1])] = c
        second.add(d[1])
keys = sorted(comp)
ints(out, "compKeys", "uint64", [a << 32 | b for a, b in keys], "compKeys has first<<32|second of the primary composites, sorted.", "0x%x")
ints(out, "compVals", "uint32", [comp[k] for k in keys], "compVals has the composite of each key.", "0x%x")

# Quick check: bit 0 NFC not Yes, bit 1 NFKC not Yes, bit 2 NFD No, bit 3 NFKD No.
qc = []
for c in range(N):
    v = 0
    for bit, k in enumerate(("NFC_QC", "NFKC_QC", "NFD_QC", "NFKD_QC")):
        if u.get(c, k) != "Y":
            v |= 1 << bit
    qc.append(v)
    if not 0xac00 <= c <= 0xd7a3:
        assert (v >> 2 & 1) == (c in decomp), hex(c)
        assert (v >> 3 & 1) == (c in decomp or c in compat), hex(c)
i, b = twostage(qc, 32)
assert max(i) < 256
ints(out, "qcIndex", "uint8", i, "qcIndex maps c>>5 to a block of qcBlocks.")
ints(out, "qcBlocks", "uint8", b, "qcBlocks has 32 quick-check masks per block: bit 1<<form set when the answer is not Yes.")
out.close()
