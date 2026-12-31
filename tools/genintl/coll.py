"""Collation: the root table from FractionalUCA.txt and the tailorings of CLDR,
built here in the way of ICU's CollationBuilder.

Weights are our own. A primary weight has 32 bits: a lead byte for the group
(spaces, punctuation, …, one per script), so that scripts can be put in another
order with a table of 256 bytes, and room for tailoring below. A collation
element is primary << 32 | secondary << 16 | case << 14 | tertiary."""
import os, re, zlib
from pack import varint, deflate
from bundles import Tree

COMMON2, COMMON3 = 0x1000, 0x500
BEFORE = 0x100
GAP, HANGAP = 2048, 512

def zig(n):
    return varint(n * 2 if n >= 0 else -n * 2 - 1)

class Nfd:
    def __init__(self, path):
        self.d, self.ccc, self.nd, self.gc = {}, {}, set(), {}
        for l in open(path, encoding='utf-8'):
            f = l.split(';')
            c = int(f[0], 16)
            if f[3] != '0':
                self.ccc[c] = int(f[3])
            if f[2] == 'Nd' and f[6] == '0':
                self.nd.add(c)
            if f[5] and f[5][0] != '<':
                self.d[c] = [int(x, 16) for x in f[5].split()]

    def one(self, c, o):
        if 0xac00 <= c < 0xac00 + 11172:
            c -= 0xac00
            o += [0x1100 + c // 588, 0x1161 + c % 588 // 28]
            if c % 28:
                o.append(0x11a7 + c % 28)
        elif c in self.d:
            for x in self.d[c]:
                self.one(x, o)
        else:
            o.append(c)

    def __call__(self, s):
        o = []
        for c in s:
            self.one(c, o)
        i = 0
        while i < len(o):
            j = i
            while j < len(o) and o[j] in self.ccc:
                j += 1
            if j > i:
                o[i:j] = sorted(o[i:j], key=self.ccc.get)
            i = j + 1
        return tuple(o)

def scripts(path):
    """Code point -> script, of the characters we are asked for."""
    r = []
    for l in open(path, encoding='utf-8'):
        f = l.rstrip('\n').split(';')
        if f[0] in ('defaults', 'block', 'cp', 'unassigned'):
            m = [x[3:] for x in f[2:] if x.startswith('sc=')]
            a = f[1].split('..')
            lo, hi = int(a[0], 16), int(a[-1], 16)
            if m:
                r.append((lo, hi, m[0]))
            elif f[0] == 'unassigned':
                r.append((lo, hi, 'Zzzz'))
    def get(c):
        s = 'Zzzz'
        for lo, hi, x in r:
            if lo <= c <= hi:
                s = x
        return s
    return get

class Map:
    """(prefix, string) -> elements."""
    def __init__(self, base=None):
        self.m = {}        # first cp -> {(prefix, rest): ces}
        self.base = base

    def of(self, c):
        x = self.m.get(c)
        if x is None and self.base:
            x = self.base.m.get(c)
        return x

    def own(self, c):
        x = self.m.get(c)
        if x is None:
            x = self.m[c] = dict((self.base.m.get(c) if self.base else None) or {})
        return x

class Root(Map):
    def __init__(self, icu):
        super().__init__()
        u = os.path.join(icu, 'unidata')
        self.nfd = nfd = Nfd(os.path.join(u, 'UnicodeData.txt'))
        self.root = self
        ent = []
        bounds = []
        self.han = []
        def ce(s):
            r = []
            for x in re.findall(r'\[([^\]]*)\]', s):
                if x.startswith('U+'):
                    f = x.split(',')
                    r.append((('U', int(f[0][2:], 16)),) + ((int(f[1].strip().replace(' ', '').ljust(4, '0'), 16) if len(f) > 2 else 0x500), int(f[-1], 16) if len(f) > 1 else 5))
                    continue
                r.append(tuple(int((y.strip().replace(' ', '') or '0').ljust(8 if i == 0 else 4 if i == 1 else 0, '0') if y.strip() else '0', 16) for i, y in enumerate(x.split(','))))
            return r
        for l in open(os.path.join(u, 'FractionalUCA.txt'), encoding='utf-8'):
            if l.startswith('[Unified_Ideograph '):
                for x in l.strip(' ]\n').split()[1:]:
                    a = x.split('..')
                    self.han.append((int(a[0], 16), int(a[-1], 16)))
                continue
            if not re.match(r'[0-9A-F]{4,6}[ ;]', l):
                continue
            l = l.split('#')[0]
            k, v = l.split(';', 1)
            v = ce(v)
            if '|' in k:
                a, b = k.split('|')
                key = tuple(int(x, 16) for x in a.split()), tuple(int(x, 16) for x in b.split())
            else:
                key = (), tuple(int(x, 16) for x in k.split())
            if key[1][0] == 0xfdd1:
                bounds.append((v[0][0], key[1][1]))
                continue
            if key[1][0] in (0xfdd0, 0xfffe, 0xffff, 0xfffd):
                continue
            ent.append((key, v))
        sc = scripts(os.path.join(u, 'ppucd.txt'))
        # Groups: (first primary of the file, names).
        special = {0xa0: 'space', 0x201c: 'punct', 0x263a: 'symbol', 0x20ac: 'currency', 0x34: 'digit'}
        groups = {}
        for p, c in bounds:
            if c == 0xfdd0:
                continue
            groups.setdefault(p, []).append(special.get(c) or sc(c))
        self.groups = [(p, set(n)) for p, n in sorted(groups.items())]
        for p, n in self.groups:
            if n & {'Hira', 'Kana'}:
                n |= {'Hira', 'Kana', 'Hrkt'}
            if 'Hani' in n:
                n |= {'Hans', 'Hant'}
        starts = [p for p, n in self.groups]
        prims = sorted({c[0] for k, v in ent for c in v if c[0] and not isinstance(c[0], tuple)} | set(starts))
        # Leads.
        self.lead = {}
        self.leads = [0, 1]   # group of each lead
        num = {}
        gi = -1
        self.order = []  # all root primaries that are not implicit
        idx = 0
        self.leadgroup = {}
        n = 2
        for p in prims:
            while gi + 1 < len(starts) and p >= starts[gi + 1]:
                gi += 1
                names = self.groups[gi][1]
                if 'digit' in names:
                    self.numeric = n
                    self.leadgroup[n] = gi
                    n += 1
                self.leadgroup[n] = gi
                if 'Hani' in names:
                    self.hanfirst = n << 24
                    self.hanlead = n + 1
                    count = sum(b - a + 1 for a, b in self.han)
                    k = (count * HANGAP >> 24) + 1
                    for j in range(1, k + 1):
                        self.leadgroup[n + j] = gi
                    n += k
                if 'punct' in names:
                    self.vartop = n
                cur = n
                n += 1
                idx = 0
            assert idx * GAP < 1 << 24
            num[p] = cur << 24 | idx * GAP
            self.order.append(num[p])
            idx += 1
        self.unassigned = n
        n += 1
        self.trailing = n
        assert n < 250, n
        self.nleads = n + 1
        # Secondary weights.
        secs = sorted({c[1] for k, v in ent for c in v if c[1] not in (0, 0x500)})
        assert secs[0] > 0x500
        num2 = {0: 0, 0x500: COMMON2}
        for i, s in enumerate(secs):
            num2[s] = 0x2000 + i * 128
        assert 0x2000 + len(secs) * 128 < 0x10000
        self.rank = {}
        r = 0
        self.hanrank = []
        for a, b in self.han:
            self.hanrank.append((a, b, r))
            r += b - a + 1
        self.prev = {b: a for a, b in zip(self.order, self.order[1:])}
        self.elems = {}
        self.lost = 0
        for (pre, s), v in ent:
            if len(s) == 1 and s[0] in nfd.d:
                continue
            ces = []
            for c in v:
                if isinstance(c[0], tuple):
                    p = self.implicit(c[0][1])[0]
                else:
                    p = num[c[0]] if c[0] else 0
                t = c[2]
                ces.append((p, num2[c[1]], (t & 0x3f) << 8, t >> 6))
            pre, s = nfd(pre), nfd(s)
            self.m.setdefault(s[0], {})[pre, s[1:]] = ces
        for m in self.m.values():
            for ces in m.values():
                for c in ces:
                    self.elems.setdefault(c[0], set()).add(c[1:3])
        # The first primary of each group, for rules only.
        self.m[0xfdd1] = {((), (c,)): [(num[p], COMMON2, COMMON3, 0)] for p, c in bounds if c != 0xfdd0}
        # ICU's boundary of the tertiary elements.
        self.elems[0].add((0, 0x3d00))
        self.elems = {p: sorted(v) for p, v in self.elems.items()}

    def implicit(self, c):
        if 0xf900 <= c < 0xfb00 or 0x2f800 <= c < 0x2fa20:
            pass
        for a, b, r in self.hanrank:
            if a <= c <= b:
                return (self.hanlead << 24) + (r + c - a) * HANGAP, COMMON2, COMMON3, 0
        if c == 0xfffe:
            return 1 << 24, COMMON2, COMMON3, 0
        if c == 0xfffd:
            return self.trailing << 24, COMMON2, COMMON3, 0
        if c == 0xffff:
            return self.trailing << 24 | 1024, COMMON2, COMMON3, 0
        return self.unassigned << 24 | c << 3, COMMON2, COMMON3, 0

def fetch(m, s, pre=()):
    """The elements of a decomposed string."""
    ccc = m.root.nfd.ccc
    s = list(pre) + list(s)
    i = len(pre)
    out = []
    while i < len(s):
        c = s[i]
        x = m.of(c)
        if not x:
            out.append(m.root.implicit(c))
            i += 1
            continue
        best = None
        for p in sorted({p for p, r in x}, key=len, reverse=True):
            if not p or tuple(s[max(0, i - len(p)):i]) == p:
                best = p
                break
        rests = {r for p, r in x if p == best}
        # Contiguous.
        k = max((len(r) for r in rests if tuple(s[i + 1:i + 1 + len(r)]) == r), default=None)
        if k is None:
            out.append(m.root.implicit(c))
            i += 1
            continue
        r = tuple(s[i + 1:i + 1 + k])
        # And over marks in between.
        j = i + 1 + k
        last = 0
        drop = []
        while j < len(s) and s[j] in ccc:
            if ccc[s[j]] > last and r + (s[j],) in rests:
                r += (s[j],)
                drop.append(j)
            else:
                last = ccc[s[j]]
            j += 1
        out += x[best, r]
        for d in reversed(drop):
            del s[d]
        i += 1 + k
    return out

class Node:
    __slots__ = 'w st tail nxt prv b2 b3 ce'.split()
    def __init__(self, w, st, tail=False):
        self.w, self.st, self.tail = w, st, tail
        self.nxt = self.prv = None
        self.b2 = self.b3 = False

def strength(c):
    if isinstance(c[0], Node):
        return c[1]
    return 0 if c[0] else 1 if c[1] else 2 if c[2] else 15

POS = ['first tertiary ignorable', 'last tertiary ignorable', 'first secondary ignorable', 'last secondary ignorable',
    'first primary ignorable', 'last primary ignorable', 'first variable', 'last variable', 'first regular', 'last regular',
    'first implicit', 'last implicit', 'first trailing', 'last trailing']

class Builder(Map):
    """After ICU's CollationBuilder."""
    def __init__(self, root, rules_of):
        super().__init__(root)
        self.root = root
        self.rules_of = rules_of
        self.nodes = {}
        self.suppress = set()
        self.opt = {}
        self.reorder = None
        self.ces = []

    # Nodes.
    def primary(self, p):
        n = self.nodes.get(p)
        if not n:
            n = self.nodes[p] = Node(p, 0)
        return n

    def between(self, a, b, n):
        n.prv, n.nxt = a, b
        a.nxt = n
        if b:
            b.prv = n
        return n

    def common(self, n, st):
        if n.st >= st or not (n.b2 if st == 1 else n.b3):
            return n
        c = COMMON2 if st == 1 else COMMON3
        n = n.nxt
        while True:
            n = n.nxt
            if not (n.tail or n.st > st or n.w < c):
                return n

    def weak(self, n, w, st):
        c = COMMON2 if st == 1 else COMMON3
        if w == c:
            return self.common(n, st)
        if w and w < c and not (n.b2 if st == 1 else n.b3):
            m = Node(c, st)
            if st == 1:
                m.b3, n.b3 = n.b3, False
                n.b2 = True
            else:
                n.b3 = True
            nx = n.nxt
            r = self.between(n, nx, Node(w, st))
            self.between(r, nx, m)
            return r
        while n.nxt:
            x = n.nxt
            if x.st <= st:
                if x.st < st:
                    break
                if not x.tail:
                    if x.w == w:
                        return x
                    if x.w > w:
                        break
            n = x
        return self.between(n, n.nxt, Node(w, st))

    def rootnode(self, c, st):
        n = self.primary(c[0])
        if st >= 1:
            n = self.weak(n, c[1], 1)
            if st >= 2:
                n = self.weak(n, c[2], 2)
        return n

    def for_ces(self, st):
        while True:
            if not self.ces:
                self.ces = [(0, 0, 0, 0)]
                break
            if strength(self.ces[-1]) <= st:
                break
            self.ces.pop()
        c = self.ces[-1]
        if isinstance(c[0], Node):
            return c[0]
        assert c[0] >> 24 != self.root.unassigned
        return self.rootnode(c, st)

    def after(self, n, st):
        if st >= 1:
            n = self.common(n, 1)
            if st >= 2:
                n = self.common(n, 2)
        while n.nxt and n.nxt.st > st:
            n = n.nxt
        return self.between(n, n.nxt, Node(0, st, True))

    def before16(self, n, level):
        t = n.w if n.st == 2 else COMMON3
        while n.st > 1:
            n = n.prv
        if n.tail:
            return BEFORE
        s = n.w if n.st == 1 else COMMON2
        while n.st > 0:
            n = n.prv
        if n.tail:
            return BEFORE
        e = self.root.elems.get(n.w, [])
        if level == 1:
            x = [a for a, b in e if a < s]
        else:
            x = [b for a, b in e if a == s and b < t]
        r = max(x, default=0)
        return r or (0 if n.w == 0 and (level == 1 or s == 0) else BEFORE)

    def special(self, pos):
        r = self.root
        i = POS.index(pos)
        st, bound = 0, False
        el = r.elems[0]
        if i < 2:
            return 0, 0, 0, 0
        if i == 2:
            n = self.rootnode((0, 0, 0), 2)
            if n.nxt and n.nxt.tail and n.nxt.st == 2:
                return n.nxt, 2, 0
            return (0,) + min(x for x in el if x[0] == 0 and x[1]) + (0,)
        if i == 3:
            c = (0,) + max((x for x in el if x[0] == 0), default=(0, 0)) + (0,)
            st = 2
        elif i == 4:
            n = self.rootnode((0, 0, 0), 1)
            while n.nxt:
                n = n.nxt
                if n.st < 1:
                    break
                if n.st == 1:
                    if n.tail:
                        assert not n.b3
                        return n, 1, 0
                    break
            c = (0,) + min(x for x in el if x[0]) + (0,)
            st = 1
        elif i == 5:
            c = (0,) + max(el) + (0,)
            st = 1
        elif i == 6:
            c = (r.order[0], COMMON2, COMMON3, 0)
            bound = True
        elif i == 7:
            p = max(x for x in r.order if x >> 24 <= r.vartop)
            c = (p,) + max(r.elems[p]) + (0,)
        elif i == 8:
            c = (min(x for x in r.order if x >> 24 > r.vartop), COMMON2, COMMON3, 0)
            bound = True
        elif i == 9:
            c = (r.hanfirst, COMMON2, COMMON3, 0)
        else:
            assert i == 10, pos
            c = r.implicit(0x4e00)
        n = self.rootnode(c, st)
        if i & 1 == 0:
            if not (n.b2 or n.b3) and bound:
                if n.nxt:
                    n = n.nxt
                    c = (n, st, 0)
                else:
                    c = (r.order[r.order.index(c[0]) + 1], COMMON2, COMMON3, 0)
                    n = self.rootnode(c, 0)
            assert not (n.b2 or n.b3)
        else:
            while n.nxt and n.nxt.st >= st:
                n = n.nxt
            if n.tail:
                c = (n, st, 0)
        return c

    def reset(self, before, s):
        if isinstance(s, str):
            self.ces = [self.special(s)]
        else:
            self.ces = fetch(self, self.root.nfd(s))
        if before is None:
            return
        st = before
        n = self.for_ces(st)
        while n.st > st:
            n = n.prv
        if n.st == st and n.tail:
            n = n.prv
        elif st == 0:
            p = n.w
            if p in self.root.prev:
                p = self.root.prev[p]
            else:
                assert p >> 24 >= self.root.hanlead, hex(p)
                p -= HANGAP
            n = self.primary(p)
            while n.nxt:
                n = n.nxt
        else:
            n = self.common(n, 1)
            if st >= 2:
                n = self.common(n, 2)
            if n.st == st:
                assert n.w
                w = self.before16(n, st)
                prv = m = n.prv
                while True:
                    if m.st < st:
                        pw = COMMON2 if st == 1 else COMMON3
                        break
                    if m.st == st and not m.tail:
                        pw = m.w
                        break
                    m = m.prv
                n = prv if pw == w else self.between(prv, n, Node(w, st))
            else:
                n = self.weak(n, self.before16(n, st), st)
            st = strength(self.ces[-1])
        self.ces[-1] = (n, st, 0)

    def relation(self, st, pre, s, ext):
        nfd = self.root.nfd
        pre, s = nfd(pre), nfd(s)
        if st != 15:
            n = self.for_ces(st)
            c = self.ces[-1]
            n = self.after(n, st)
            self.ces[-1] = (n, min(st, strength(c)), 0)
        self.casebits(s)
        ces = list(self.ces)
        if ext:
            ces += fetch(self, nfd(ext))
        if s[0] == 0xfdd0:
            return  # marks for lists with letters as heads
        self.own(s[0])[pre, s[1:]] = ces

    def casebits(self, s):
        want = sum(strength(c) == 0 for c in self.ces)
        cases = []
        if want:
            last = 0
            for c in fetch(self.root, s):
                if not c[0]:
                    continue
                if len(cases) + 1 < want:
                    cases.append(c[3])
                elif len(cases) + 1 == want:
                    cases.append(c[3])
                    last = c[3]
                elif c[3] != last:
                    cases[-1] = 1
                    break
        cases += [0] * (want - len(cases))
        o = []
        for c in self.ces:
            k = strength(c)
            v = 0
            if k == 0:
                v = cases.pop(0)
            elif k == 2:
                v = 2
            o.append(c[:-1] + (v,))
        self.ces = o

    # Rules.
    def run(self, rules):
        i = 0
        n = len(rules)
        ws = ' \t\n\r\u200e\u200f\u2028\u2029\x0b\x0c\x85'
        def skip(i):
            while i < n and rules[i] in ws:
                i += 1
            return i
        def string(i, star=False):
            o = []
            while i < n:
                c = rules[i]
                if c == "'":
                    if rules[i + 1] == "'":
                        o.append(39)
                        i += 2
                        continue
                    i += 1
                    while True:
                        if rules[i] == "'":
                            if rules[i + 1:i + 2] == "'":
                                o.append(39)
                                i += 2
                                continue
                            i += 1
                            break
                        o.append(ord(rules[i]))
                        i += 1
                    continue
                if c == '\\':
                    o.append(ord(rules[i + 1]))
                    i += 2
                    continue
                if star and c == '-':
                    a = o[-1]
                    i = skip(i + 1)
                    if rules[i] == "'":
                        b = rules[i + 1]
                        i += 4 if b == "'" else 3
                    elif rules[i] == '\\':
                        b = rules[i + 1]
                        i += 2
                    else:
                        b = rules[i]
                        i += 1
                    o += range(a + 1, ord(b) + 1)
                    continue
                if c in ws:
                    j = skip(i)
                    if j < n and rules[j] not in '&<=/|[#':
                        assert False, rules[i - 9:j + 9]
                    return o, j
                if ord(c) < 0x80 and not c.isalnum() and c > ' ':
                    break
                o.append(ord(c))
                i += 1
            return o, skip(i)
        def bracket(i):
            j, d = i, 0
            while True:
                d += {'[': 1, ']': -1}.get(rules[j], 0)
                j += 1
                if d == 0:
                    return rules[i + 1:j - 1].strip(), j
        while True:
            i = skip(i)
            if i >= n:
                break
            c = rules[i]
            if c == '#':
                while i < n and rules[i] != '\n':
                    i += 1
                continue
            if c == '[':
                x, i = bracket(i)
                self.option(x)
                continue
            if c == '&':
                i = skip(i + 1)
                before = None
                s = None
                while rules[i] == '[':
                    x, i = bracket(i)
                    i = skip(i)
                    if x.startswith('before'):
                        before = int(x.split()[1]) - 1
                    else:
                        s = 'last trailing' if x == 'last' else x
                        break
                if s is None:
                    s, i = string(i)
                self.reset(before, s)
                continue
            assert c in '<=', (i, rules[max(0, i - 20):i + 20])
            if c == '=':
                st = 15
                i += 1
            else:
                st = -1
                while rules[i] == '<':
                    st += 1
                    i += 1
            star = rules[i] == '*'
            i = skip(i + star)
            s, i = string(i, star)
            if star:
                for x in s:
                    self.relation(st, (), (x,), ())
                continue
            pre, ext = (), ()
            if rules[i:i + 1] == '|':
                pre = s
                s, i = string(skip(i + 1))
            if rules[i:i + 1] == '/':
                ext, i = string(skip(i + 1))
            self.relation(st, pre, s, ext)

    def option(self, x):
        f = x.split()
        if f[0] == 'import':
            self.run(self.rules_of(f[1]))
        elif f[0] == 'reorder':
            self.reorder = f[1:]
        elif f[0] == 'suppressContractions':
            s = x.split('[', 1)[1].rstrip(']').replace(' ', '')
            s = re.sub('(.)-(.)', lambda m: ''.join(map(chr, range(ord(m[1]), ord(m[2]) + 1))), s)
            for c in s:
                m = self.own(ord(c))
                for k in [k for k in m if k[1]]:
                    del m[k]
        elif f[0] in ('alternate', 'caseFirst', 'backwards', 'strength', 'normalization', 'optimize'):
            self.opt[f[0]] = f[1]
        else:
            assert False, x

    def finish(self):
        for p, n in self.nodes.items():
            s = COMMON2 if p else 0
            t = COMMON3 if p else 0
            n.ce = p, s, t
            alloc = [None, None, None]
            m = n.nxt
            if p == self.root.hanfirst:
                hi = p + (1 << 24)
            elif p >> 24 >= self.root.hanlead and p >> 24 < self.root.unassigned:
                hi = p + HANGAP
            else:
                hi = p + GAP
            def take(m, st, lo, hi):
                if alloc[st] is None:
                    k = 0
                    q = m
                    while q:
                        if q.st < st or q.st == st and not q.tail:
                            break
                        k += q.st == st
                        q = q.nxt
                    step = min((hi - lo) // (k + 1), 1024)
                    assert step > 0, (st, hex(lo), hex(hi), k)
                    alloc[st] = [lo, step]
                a = alloc[st]
                a[0] += a[1]
                return a[0]
            while m:
                if m.st == 2:
                    if m.tail:
                        t = take(m, 2, t, (t | 255) + 1 if t else el3(self.root))
                    else:
                        t = m.w
                        alloc[2] = None
                elif m.st < 2:
                    if m.st == 1:
                        if m.tail:
                            lo = s or 0x1800
                            s = take(m, 1, lo, 0x1800 if lo == COMMON2 else 0x2000 if lo == 0x1800 else COMMON2 if lo < COMMON2 else lo + 128)
                        else:
                            s = m.w
                            alloc[1] = None
                    else:
                        assert m.tail
                        p = take(m, 0, p, hi)
                        s = COMMON2
                        alloc[1] = None
                    t = COMMON3 if s else 0
                    alloc[2] = None
                m.ce = p, s, t
                m = m.nxt
        for m in self.m.values():
            for k, ces in m.items():
                m[k] = [c[0].ce + (c[2],) if isinstance(c[0], Node) else c for c in ces]

    def leads(self):
        r = self.root
        want = []
        rest = 'others'
        codes = self.reorder
        if not codes or codes == ['others']:
            return None
        sp = ['space', 'punct', 'symbol', 'currency', 'digit']
        gs = [n for p, n in r.groups]
        used = []
        def add(c):
            for i, n in enumerate(gs):
                if c in n and i not in used:
                    used.append(i)
        for c in sp:
            if c not in codes:
                add(c)
        tail = []
        if 'others' in codes:
            k = codes.index('others')
            for c in codes[:k]:
                add(c)
            head = list(used)
            for c in codes[k + 1:]:
                add(c)
            tail = used[len(head):]
            used[:] = head + [i for i in range(len(gs)) if i not in used] + tail
        else:
            for c in codes:
                add(c)
            used += [i for i in range(len(gs)) if i not in used]
        t = list(range(256))
        n = 2
        for g in used:
            for l in sorted(l for l, x in r.leadgroup.items() if x == g):
                t[l] = n
                n += 1
        assert n == r.unassigned
        return None if t == list(range(256)) else bytes(t)

def el3(root):
    return min(x[1] for x in root.elems[0] if x[0] == 0 and x[1])

def encode(m, sts):
    """The mappings of a table: those of one element first, by weight."""
    one, many = [], []
    for c, x in m.items():
        if c == 0xfdd1:
            continue
        if len(x) == 1 and ((), ()) in x and len(x[(), ()]) == 1:
            one.append((x[(), ()][0], c))
        else:
            many.append((c, x))
    one.sort()
    many.sort(key=lambda e: e[0])
    def st(c):
        return varint(sts.setdefault(c[1] << 16 | c[3] << 14 | c[2], len(sts)))
    a, b, d = bytearray(), bytearray(), bytearray()
    lc = lp = 0
    for ce, c in one:
        a += zig(c - lc)
        b += varint(ce[0] - lp)
        d += st(ce)
        lc, lp = c, ce[0]
    o = varint(len(one)) + a + b + d
    e = bytearray(varint(len(many)))
    lc = lp = 0
    for c, x in many:
        e += varint(c - lc) + varint(len(x))
        lc = c
        for (pre, rest), ces in sorted(x.items(), key=lambda k: (-len(k[0][0]), -len(k[0][1]), k[0])):
            e += varint(len(pre)) + varint(len(rest)) + varint(len(ces))
            for y in pre + rest:
                e += varint(y)
            for ce in ces:
                e += zig(ce[0] - lp) + st(ce)
                lp = ce[0]
    return o + bytes(e)

def blob(head, m):
    sts = {}
    body = encode(m, sts)
    t = varint(len(sts)) + b''.join(varint(x) for x in sts)
    return head + t + body

BCP = {'phonebook': 'phonebk', 'traditional': 'trad', 'dictionary': 'dict', 'gb2312han': 'gb2312'}

def build(icu, out):
    t = Tree(icu, 'coll')
    root = Root(icu)
    def rules(l, k):
        r = t.get(l, ('collations', k, 'Sequence'))
        return r if isinstance(r, str) else ''.join(r)
    def rules_of(tag):
        l, _, k = tag.partition('-u-co-')
        k = {'phonebk': 'phonebook', 'trad': 'traditional', 'dict': 'dictionary', '': 'standard'}.get(k, k)
        return rules('root' if l == 'und' else l.replace('-', '_'), k)
    h = varint(root.numeric) + varint(root.vartop) + varint(root.hanlead) + varint(root.unassigned) + varint(root.trailing)
    h += varint(len(root.han)) + b''.join(varint(a) + varint(b - a) for a, b in root.han)
    zeros = [c for c in sorted(root.nfd.nd)]
    h += varint(len(zeros)) + b''.join(varint(b - a) for a, b in zip([0] + zeros, zeros))
    comp = sorted(root.nfd.d)
    h += varint(len(comp)) + b''.join(varint(b - a) for a, b in zip([0] + comp, comp))
    blobs = [blob(h, root.m)]
    where = {}
    seen = {}
    for l in sorted(t.b):
        for k in t.keys(l, ('collations',)):
            if k == 'default' or k.startswith('private-') or (l == 'root' and k == 'standard'):
                continue
            r = rules(l, k)
            if l != 'root' and r == (rules('root', k) if k in t.keys('root', ('collations',)) else None):
                continue
            if r not in seen:
                b = Builder(root, rules_of)
                b.run(r)
                b.finish()
                m = {c: x for c, x in b.m.items() if x != root.m.get(c)}
                flags = (b.opt.get('alternate') == 'shifted') | ('backwards' in b.opt) << 1 | \
                    {'upper': 4, 'lower': 8}.get(b.opt.get('caseFirst'), 0)
                ld = b.leads()
                x = blob(bytes([flags | (16 if ld else 0)]) + (ld or b''), m)
                if x in blobs:
                    seen[r] = blobs.index(x)
                else:
                    seen[r] = len(blobs)
                    blobs.append(x)
            where[l + '/' + BCP.get(k, k)] = seen[r]
        d = t.get(l, ('collations', 'default')) or 'standard'
        d = where.get(l + '/' + BCP.get(d, d), 0)
        if d:
            where[l + '/'] = d
    o = bytearray(varint(len(blobs)))
    z = [deflate(b) for b in blobs]
    for b, c in zip(blobs, z):
        o += varint(len(b)) + varint(len(c))
    o += varint(len(where))
    for k in sorted(where):
        o += varint(len(k)) + k.encode() + varint(where[k])
    for c in z:
        o += c
    open(os.path.join(out, 'coll.bin'), 'wb').write(o)
    print('coll  %8d bytes, %d tables, %d names, root %d' % (len(o), len(blobs), len(where), len(z[0])))
    return root

if __name__ == '__main__':
    import sys
    build(sys.argv[1], sys.argv[2])
