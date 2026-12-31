#!/usr/bin/env python3
"""Writes intl/data/*.bin from the CLDR and Unicode data in ICU's source tree.

    python3 -I tools/genintl/gen.py [ICU data directory]"""
import re
import os, sys
here = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, here)
from bundles import Tree, join
from pack import Domain, enc, varint
import supp, coll, seg

ICU = sys.argv[1] if len(sys.argv) > 1 else '3rd_party/icu/source/data'
OUT = os.path.join(here, '..', '..', 'intl', 'data')

novariant = lambda k: '%' in k

UNITS = '''acre bit byte celsius centimeter day degree fahrenheit fluid-ounce foot gallon gigabit gigabyte gram
hectare hour inch kilobit kilobyte kilogram kilometer liter megabit megabyte meter microsecond mile
mile-scandinavian milliliter millimeter millisecond minute month nanosecond ounce percent petabyte pound
second stone terabit terabyte week yard year'''.split()

FIELDS = 'era year quarter month week weekday day dayperiod hour minute second zone'.split()

LATNLIKE = set()

def main_table(t, loc, num, cal2):
    o = {}
    # Numbers.
    ne = ('NumberElements',)
    for k in ('default', 'native', 'traditional', 'finance', 'minimumGroupingDigits'):
        v = t.get(loc, ne + (k,))
        if isinstance(v, str):
            o['n/' + k] = v
    for ns in num:
        p = 'n/' + ns
        for tab, short in (('symbols', 's'), ('patterns', 'p'), ('miscPatterns', 'm')):
            for k in t.keys(loc, ne + (ns, tab)):
                if '%' in k and not k.endswith('%alphaNextToNumber') and not k.endswith('%noCurrency'):
                    continue
                v = t.get(loc, ne + (ns, tab, k))
                if isinstance(v, str):
                    o['%s/%s/%s' % (p, short, k)] = v
        if ns == 'latn' or ns in PATNS:
            for w in ('patternsShort', 'patternsLong'):
                for k in t.keys(loc, ne + (ns, w)):
                    if k in ('decimalFormat', 'currencyFormat', 'currencyFormat%alphaNextToNumber'):
                        t.leaves(loc, ne + (ns, w, k), o, '%s/%s/%s' % (p, {'patternsShort': 'cs', 'patternsLong': 'cl'}[w], k))
    # Lists.
    t.leaves(loc, ('listPattern',), o, 'l')
    # Relative time and the names of fields.
    for f in FIELDS:
        for s in ('', '-short', '-narrow'):
            p = ('fields', f + s)
            v = t.get(loc, p + ('dn',))
            if isinstance(v, str):
                o['f/%s%s/dn' % (f, s)] = v
            if f in ('era', 'weekday', 'dayperiod', 'zone'):
                continue
            t.leaves(loc, p + ('relative',), o, 'f/%s%s/r' % (f, s))
            t.leaves(loc, p + ('relativeTime',), o, 'f/%s%s/t' % (f, s))
    v = t.get(loc, ('calendar', 'default'))
    if isinstance(v, str):
        o['c/default'] = v
    cal_table(t, loc, 'gregorian', o)
    return o

CALS = ['generic', 'iso8601', 'buddhist', 'chinese', 'coptic', 'dangi', 'ethiopic', 'ethiopic-amete-alem', 'hebrew', 'indian',
        'islamic', 'japanese', 'persian', 'roc']

def cal_table(t, loc, c, o):
    p = ('calendar', c)
    def keep(k):
        return '%' in k and k not in ('DateTimePatterns%atTime',)
    for k in t.keys(loc, p):
        if keep(k) or k in ('AmPmMarkers',) and False:
            continue
        v = t.get(loc, p + (k,))
        if k == 'availableFormats':
            order = []
            for x in t.order(loc, p + (k,)):
                if 'W' in x or 'w' in x or '%' in x:
                    continue
                y = t.get(loc, p + (k, x))
                if isinstance(y, str):
                    if x == 'Hv' and not loc.startswith('fr'):
                        # CLDR 48.0 put an h behind the hour, 48.1 took it back.
                        y = re.sub(r"\s?'h',?", '', y).strip()
                    o['c/%s/a/%s' % (c, x)] = y
                    order.append(x)
            o['c/%s/order' % c] = ' '.join(order)
            continue
        if k in ('DateTimeSkeletons',):
            continue
        if isinstance(v, dict):
            if k == 'cyclicNameSets':
                for s in ('years', 'zodiacs'):
                    t.leaves(loc, p + (k, s), o, 'c/%s/%s/%s' % (c, k, s), novariant)
                continue
            t.leaves(loc, p + (k,), o, 'c/%s/%s' % (c, k), novariant)
            if k == 'intervalFormats':
                # ICU has one place for a and B, and for h and H: the first wins.
                for x in v and t.keys(loc, p + (k,)):
                    q = 'c/%s/%s/%s/' % (c, k, x)
                    for two in ('aB', 'hH'):
                        if q + two[0] in o and q + two[1] in o:
                            f = [y for y in t.order(loc, p + (k, x)) if y in two][0]
                            o[q + two[0]] = o[q + two[1]] = o[q + f]
        elif v is not None:
            o['c/%s/%s' % (c, k)] = join(v)

def curr_table(t, loc):
    o = {}
    for k in t.keys(loc, ('Currencies',)):
        v = t.get(loc, ('Currencies', k))
        if isinstance(v, list):
            o['s/' + k] = v[0]
            o['n/' + k] = v[1]
    for k in t.keys(loc, ('Currencies%narrow',)):
        o['w/' + k] = t.get(loc, ('Currencies%narrow', k))
    for k in t.keys(loc, ('Currencies%formal',)):
        o['f/' + k] = t.get(loc, ('Currencies%formal', k))
    t.leaves(loc, ('CurrencyPlurals',), o, 'p')
    t.leaves(loc, ('CurrencyUnitPatterns',), o, 'u')
    t.leaves(loc, ('currencySpacing',), o, 'c')
    return o

def unit_table(t, loc):
    o = {}
    for tab, s in (('units', 'l'), ('unitsShort', 's'), ('unitsNarrow', 'n')):
        for ty in t.keys(loc, (tab,)):
            for u in t.keys(loc, (tab, ty)):
                if ty == 'compound':
                    if u == 'per':
                        v = t.get(loc, (tab, ty, u))
                        o['%s/per' % s] = join(v)
                    continue
                ok = u in UNITS or '-per-' in u and all(x in UNITS for x in u.split('-per-'))
                if not ok:
                    continue
                for k in t.keys(loc, (tab, ty, u)):
                    if k in ('zero', 'one', 'two', 'few', 'many', 'other', 'per'):
                        v = t.get(loc, (tab, ty, u, k))
                        if isinstance(v, str):
                            o['%s/%s/%s' % (s, u, k)] = v
    t.leaves(loc, ('durationUnits',), o, 'd')
    return o

def name_table(lang, region, loc):
    o = {}
    for tab, s in (('Languages', 'l'), ('Languages%short', 'ls'), ('Languages%long', 'll'), ('Scripts', 's'), ('Scripts%stand-alone', 'sa'), ('Scripts%short', 'ss'),
                   ('Variants', 'v'), ('Keys', 'k'), ('localeDisplayPattern', 'p'), ('codePatterns', 'cp')):
        for k in lang.keys(loc, (tab,)):
            v = lang.get(loc, (tab, k))
            if isinstance(v, str):
                o['%s/%s' % (s, k)] = v
    lang.leaves(loc, ('Types',), o, 't', novariant)
    for tab, s in (('Countries', 'r'), ('Countries%short', 'rs')):
        for k in region.keys(loc, (tab,)):
            v = region.get(loc, (tab, k))
            if isinstance(v, str):
                o['%s/%s' % (s, k)] = v
    return o

def zone_table(t, loc):
    o = {}
    t.leaves(loc, ('zoneStrings',), o, 'z')
    return o

def main():
    trees = {n: Tree(ICU, n) for n in ('locales', 'curr', 'unit', 'lang', 'region', 'zone')}
    lt = trees['locales']
    locs = sorted(lt.b)
    global PATNS
    num = set()
    PATNS = set()
    for l in locs:
        ne = lt.b[l].get('NumberElements', {})
        if isinstance(ne, dict):
            for k, v in ne.items():
                if isinstance(v, dict) and k != 'minimalPairs' and l != 'root':
                    num.add(k)
                    if 'patternsShort' in v or 'patternsLong' in v:
                        PATNS.add(k)
    doms = {n: Domain(n) for n in ('main', 'cal', 'curr', 'unit', 'name', 'zone')}
    def cal2(loc):
        o = {}
        for c in CALS:
            cal_table(lt, loc, c, o)
        return o
    full = {
        'main': lambda l: main_table(lt, l, sorted(num), False),
        'cal': cal2,
        'curr': lambda l: curr_table(trees['curr'], l),
        'unit': lambda l: unit_table(trees['unit'], l),
        'name': lambda l: name_table(trees['lang'], trees['region'], l),
        'zone': lambda l: zone_table(trees['zone'], l),
    }
    def depth(l):
        n = 0
        while l != 'root':
            l = lt.up(l)
            n += 1
        return n
    for d, f in full.items():
        got = {}
        for l in sorted(locs, key=depth):
            t = f(l)
            got[l] = t
            p = lt.up(l)
            while p and p not in got:
                p = lt.up(p)
            base = got[p] if p else {}
            if d == 'main':
                # What a numbering system has in common with latn is left out.
                for k in list(t):
                    if k.startswith('n/') and k.count('/') > 2 and k not in base:
                        if t.get('n/latn/' + k.split('/', 2)[2]) == t[k] and not k.startswith('n/latn/'):
                            del t[k]
            lost = [k for k in base if k not in t]
            assert not lost, (d, l, lost[:9])
            doms[d].tables[l] = {k: v for k, v in t.items() if base.get(k) != v}
        doms[d].bytes = doms[d].pack(lambda l: l.split('_')[0])
        report(doms[d])
    ct = Tree(ICU, 'coll')
    coll.build(ICU, OUT)
    seg.build(ICU, OUT)
    sup = Domain('supp')
    sup.tables['root'] = supp.build(ICU, coll_lists(ct))
    lik = Domain('likely')
    lik.tables['root'] = {k: sup.tables['root'].pop(k) for k in list(sup.tables['root']) if k.split('/')[0] in ('L', 'LA', 'RA')}
    for x in (sup, lik):
        x.bytes = x.pack(lambda l: l)
        report(x)
    # The directory: name, parent, and where the locale is in each file.
    names = sorted(set(locs) | set(lt.alias))
    at = {n: i for i, n in enumerate(names)}
    o = bytearray(varint(len(names)))
    order = ('main', 'cal', 'curr', 'unit', 'name', 'zone')
    for n in names:
        o += varint(len(n)) + n.encode()
        if n in lt.alias:
            o += varint(1) + varint(at[lt.alias[n]])
            continue
        p = lt.up(n)
        while p and p not in lt.b:
            p = lt.up(p)
        o += varint(0) + varint(at[p] + 1 if p else 0)
        for d in order:
            w = doms[d].where.get(n)
            o += varint(0) if w is None else varint(w[0] + 1) + varint(w[1])
    open(os.path.join(OUT, 'locales.bin'), 'wb').write(o)
    print('locales', len(o), len(names))

def report(d):
    open(os.path.join(OUT, d.name + '.bin'), 'wb').write(d.bytes)
    print('%-5s %8d bytes, %d keys, %d entries' % (d.name, len(d.bytes), d.nkeys, sum(len(x) for x in d.tables.values())))

def coll_lists(t):
    o = {}
    for l in sorted(t.b):
        ks = [k for k in t.keys(l, ('collations',)) if k != 'default' and not k.startswith('private-')]
        df = t.get(l, ('collations', 'default'))
        o[l] = ' '.join([df] + sorted(ks))
    return {l: v for l, v in o.items() if l == 'root' or o.get(t.up(l) if t.up(l) in o else 'root') != v}

if __name__ == '__main__':
    main()
