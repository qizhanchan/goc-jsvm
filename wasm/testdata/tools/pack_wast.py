#!/usr/bin/env python3
"""Turns the output of wast2json into one text file per script, which
spec_test.goc runs without any tool.

  wast2json --enable-all x.wast -o dir/x.json; pack_wast.py dir outdir
"""
import base64, glob, json, os, sys

src, dst = sys.argv[1:3]

def val(v):
    t = v['type']
    x = v.get('value')
    if t == 'v128':
        return 'v%s:%s' % (v['lane_type'], ','.join(x))
    if x is None:
        x = 'any'
    return '%s:%s' % (t, x)

def hexs(s):
    return '=' + s.encode('utf-8', 'surrogateescape').hex()

for f in sorted(glob.glob(src + '/*.json')):
    out = []
    data = lambda c: base64.b64encode(open(os.path.join(src, c['filename']), 'rb').read()).decode() or '-'
    for c in json.load(open(f))['commands']:
        k = c['type']
        line = c['line']
        if k == 'module':
            out.append('%d module %s %s' % (line, c.get('name', '-'), data(c)))
        elif k == 'register':
            out.append('%d register %s %s' % (line, hexs(c['as']), c.get('name', '-')))
        elif k in ('assert_invalid', 'assert_malformed', 'assert_unlinkable', 'assert_uninstantiable'):
            if c.get('module_type') == 'text':
                continue
            out.append('%d %s %s %s' % (line, k[7:], data(c), c['text']))
        elif 'action' in c:
            a = c['action']
            args = ' '.join(val(v) for v in a.get('args', []))
            if k == 'assert_return':
                tail = ' '.join(val(v) for v in c['expected'])
            else:
                tail = c.get('text', '')
            kind = {'action': 'action', 'assert_return': 'return', 'assert_trap': 'trap', 'assert_exhaustion': 'exhaustion', 'assert_exception': 'exception'}[k]
            out.append('%d %s %s %s %s | %s | %s' % (line, kind, a['type'], a.get('module', '-'), hexs(a['field']), args, tail))
        else:
            sys.exit('%s: %s' % (f, k))
    open(os.path.join(dst, os.path.basename(f)[:-5] + '.txt'), 'w').write('\n'.join(out) + '\n')
