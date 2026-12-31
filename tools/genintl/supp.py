"""The supplemental data: everything that does not belong to one locale."""
import os, re
from icutxt import parse, Alias
from bundles import join

def bytes_trie(b):
    """Yields (key, value, final) of an ICU BytesTrie."""
    def value(pos, lead):
        lead >>= 1
        if lead < 0x51: return lead - 0x10, pos
        if lead < 0x6c: return (lead - 0x51) << 8 | b[pos], pos + 1
        if lead < 0x7e: return (lead - 0x6c) << 16 | b[pos] << 8 | b[pos + 1], pos + 2
        if lead == 0x7e: return b[pos] << 16 | b[pos + 1] << 8 | b[pos + 2], pos + 3
        return int.from_bytes(b[pos:pos + 4], 'big'), pos + 4
    def jump(pos):
        d = b[pos]
        pos += 1
        if d < 0xc0: pass
        elif d < 0xf0: d, pos = (d - 0xc0) << 8 | b[pos], pos + 1
        elif d < 0xfe: d, pos = (d - 0xf0) << 16 | b[pos] << 8 | b[pos + 1], pos + 2
        elif d == 0xfe: d, pos = int.from_bytes(b[pos:pos + 3], 'big'), pos + 3
        else: d, pos = int.from_bytes(b[pos:pos + 4], 'big'), pos + 4
        return pos + d, pos
    def branch(pos, n, key):
        while n > 5:
            pos += 1
            to, pos = jump(pos)
            yield from branch(to, n >> 1, key)
            n -= n >> 1
        while n > 1:
            k = key + bytes([b[pos]])
            lead = b[pos + 1]
            v, p = value(pos + 2, lead)
            if lead & 1:
                yield k, v, True
            else:
                yield from node(p + v, k)
            pos = p
            n -= 1
        yield from node(pos + 1, key + bytes([b[pos]]))
    def node(pos, key):
        while True:
            lead = b[pos]
            pos += 1
            if lead < 0x10:
                if lead == 0:
                    lead = b[pos]
                    pos += 1
                yield from branch(pos, lead + 1, key)
                return
            if lead < 0x20:
                n = lead - 0x10 + 1
                key += b[pos:pos + n]
                pos += n
                continue
            v, pos = value(pos, lead)
            yield key, v, bool(lead & 1)
            if lead & 1:
                return
    yield from node(0, b'')

def scripts(icu):
    h = open(os.path.join(icu, '..', 'common', 'unicode', 'uscript.h'), encoding='utf-8').read()
    o = {}
    for m in re.finditer(r'USCRIPT_\w+\s*=\s*(\d+),\s*/\*\s*(\w{4})', h):
        o[int(m.group(1))] = m.group(2)
    return o

def likely(icu, o):
    t = parse(os.path.join(icu, 'misc', 'langInfo.txt'))['likely']
    names = scripts(icu)
    def lang(e):
        if e == 0: return ''
        if e == 1: return 'skip'
        e = (e & 0xffffff) % 27 ** 3
        s = chr(96 + e % 27) + chr(96 + e // 27 % 27)
        return s if e // 729 == 0 else s + chr(96 + e // 729)
    def region(e):
        if e < 2: return ''
        e = (e & 0xffffff) // 27 ** 3 % 729
        if e < 27: return t['m49'][e]
        return chr(64 + e % 27) + chr(64 + e // 27)
    lsrs = [(lang(e), '' if e < 2 else names[e >> 24 & 255], region(e)) for e in t['lsrnum']]
    for k, v, final in bytes_trie(t['trie']):
        parts = []
        cur = ''
        for c in k:
            if c == ord('*'):
                parts.append('')
            elif c & 0x80:
                parts.append(cur + chr(c & 0x7f))
                cur = ''
            else:
                cur += chr(c)
        assert not cur, k
        for i in range(1, len(parts)):
            o.setdefault('L/' + '/'.join(parts[:i]), '0')
        o['L/' + '/'.join(parts)] = '1' if v == 1 and not final else ','.join(lsrs[v])
    a = t['languageAliases']
    for i in range(0, len(a), 2):
        o['LA/' + a[i]] = a[i + 1]
    a = t['regionAliases']
    for i in range(0, len(a), 2):
        o['RA/' + a[i]] = a[i + 1]

def build(icu, colls):
    o = {}
    likely(icu, o)
    m = parse(os.path.join(icu, 'misc', 'metadata.txt'))['alias']
    for t, s in (('language', 'l'), ('script', 's'), ('territory', 't'), ('subdivision', 'u'), ('variant', 'v')):
        for k, v in m[t].items():
            o['a%s/%s' % (s, k.lower().replace('-', '_'))] = v['replacement']
    kt = parse(os.path.join(icu, 'misc', 'keyTypeData.txt'))
    for k, bcp in kt['keyMap'].items():
        b = bcp or k
        tm = kt['typeMap'].get(k)
        for old, new in tm.items() if isinstance(tm, dict) else ():
            if new and old != new:
                o['kt/%s/%s' % (b, old.lower())] = new
        ta = kt['typeAlias'].get(k)
        for old, new in ta.items() if isinstance(ta, dict) else ():
            o['kt/%s/%s' % (b, old.lower())] = tm.get(new, '') or new
    for k, v in kt['bcpTypeAlias'].items():
        if not isinstance(v, Alias):
            for old, new in v.items():
                o['kt/%s/%s' % (k, old)] = new
    tz = parse(os.path.join(icu, 'misc', 'timezoneTypes.txt'))
    for old, new in tz['bcpTypeAlias']['tz'].items():
        o['kt/tz/' + old] = new
    # Names of zones that are types themselves.
    for old, new in [(k, k) for k in tz['typeMap']['timezone']] + list(tz['typeAlias']['timezone'].items()):
        if re.fullmatch(r'\w{3,8}', old):
            v = tz['typeMap']['timezone'][new.replace('/', ':')]
            if v and v != old.lower():
                o['kt/tz/' + old.lower()] = v
    # Plurals.
    p = parse(os.path.join(icu, 'misc', 'plurals.txt'))
    for tab, s in (('locales', 'pc'), ('locales_ordinals', 'po')):
        for l, st in p[tab].items():
            if st == '':
                continue
            r = p['rules'][st]
            o['%s/%s' % (s, l)] = ';'.join('%s:%s' % (k, re.sub(r'@.*', '', v).strip()) for k, v in r.items() if k != 'other')
    p = parse(os.path.join(icu, 'misc', 'pluralRanges.txt'))
    for l, st in p['locales'].items():
        o['pr/' + l] = ';'.join(','.join(x) for x in p['rules'][st])
    # Weeks, clocks, calendars.
    s = parse(os.path.join(icu, 'misc', 'supplementalData.txt'))
    for r, v in s['weekData'].items():
        o['w/' + r] = ','.join(map(str, v[:5]))
    for r, v in s['timeData'].items():
        a = v['allowed']
        if isinstance(a, str): a = [a]
        o['h/' + r] = ' '.join([v['preferred']] + a)
    for r, v in s['calendarPreferenceData'].items():
        o['cp/' + r] = ' '.join([v] if isinstance(v, str) else v)
    for i, v in s['calendarData']['japanese']['eras'].items():
        if 'start' in v:
            o['je/%03d' % int(i)] = ','.join(map(str, v['start']))
    d = parse(os.path.join(icu, 'misc', 'dayPeriods.txt'))
    for l, st in d['locales'].items():
        r = d['rules'][st]
        o['dp/' + l] = ';'.join('%s %s %s' % (k, v.get('from', v.get('at')), v.get('before', '')) for k, v in r.items())
    # Numbers.
    n = parse(os.path.join(icu, 'misc', 'numberingSystems.txt'))['numberingSystems']
    for k, v in n.items():
        if v['algorithmic'] == 0:
            o['ns/' + k] = v['desc']
    c = parse(os.path.join(icu, 'curr', 'supplementalData.txt'))
    for k, v in c['CurrencyMeta'].items():
        o['cd/' + k] = ','.join(map(str, v))
    # Time zones.
    z = parse(os.path.join(icu, 'misc', 'zoneinfo64.txt'))
    alias = {k.replace(':', '/'): v for k, v in tz['typeAlias']['timezone'].items()}
    iana = {k.replace(':', '/'): v for k, v in tz['ianaMap']['timezone'].items()}
    o['zn'] = '\x1f'.join(z['Names'])
    o['zr'] = '\x1f'.join(z['Regions'])
    for k, v in alias.items():
        o['za/' + k] = v
    for k, v in iana.items():
        o['zi/' + k] = v
    zones = z['Zones']
    for i, nm in enumerate(z['Names']):
        t = nm
        if isinstance(zones[i], int):
            t = z['Names'][zones[i]]
        if t != nm:
            o['zl/' + nm] = t
    m = parse(os.path.join(icu, 'misc', 'metaZones.txt'))
    def minutes(s):
        import datetime
        a = datetime.datetime.strptime(s, '%Y-%m-%d %H:%M') - datetime.datetime(1970, 1, 1)
        return int(a.total_seconds() // 60)
    for k, v in m['metazoneInfo'].items():
        a = []
        for x in v:
            if isinstance(x, str): x = [x]
            if len(x) == 1:
                a.append(x[0] + ',0,')
            else:
                a.append('%s,%d,%s' % (x[0], minutes(x[1]), '' if x[2].startswith('9999') else minutes(x[2])))
        o['mz/' + k.replace(':', '/')] = ';'.join(a)
    for k, v in m['mapTimezones'].items():
        for r, x in v.items():
            o['mm/%s/%s' % (k, r)] = x
    for r, x in m['primaryZones'].items():
        o['zp/' + r] = x
    for l, v in colls.items():
        o['co/' + l] = v
    cur = sorted(k.upper() for k in kt['typeMap']['currency'])
    o['currencies'] = ' '.join(cur)
    return o
