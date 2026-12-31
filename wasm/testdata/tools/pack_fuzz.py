#!/usr/bin/env python3
"""pack_fuzz.py dir count > ../fuzz.txt: the first modules of a directory with what v8.txt says of them."""
import base64, sys
d, n = sys.argv[1], int(sys.argv[2])
rows = [l.split() for l in open(d + '/v8.txt')]
rows = sorted((r for r in rows if len(r) == 2 and r[1] != 'overflow'), key=lambda r: int(r[0][:-5]))
for name, h in rows[:n]:
    print(name, h, base64.b64encode(open(d + '/' + name, 'rb').read()).decode())
