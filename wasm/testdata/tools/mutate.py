#!/usr/bin/env python3
"""mutate.py seed count file.wasm... > mutants.txt: one damaged module per
line, in base64. messages.js adds what V8 says of each."""
import base64, random, sys
r = random.Random(int(sys.argv[1]))
files = [open(f, 'rb').read() for f in sys.argv[3:]]
files = [f for f in files if 8 < len(f) < 3000]
ops = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 0xa, 0xb, 0xc, 0xd, 0xe, 0xf, 0x10, 0x11, 0x12, 0x13, 0x14, 0x18, 0x19, 0x1a, 0x1b, 0x1c, 0x1f, 0x20, 0x21, 0x22, 0x23, 0x24, 0x25, 0x26,
       0x28, 0x37, 0x3f, 0x40, 0x41, 0x42, 0x43, 0x44, 0x45, 0x6a, 0x7c, 0x7f, 0x7e, 0x7d, 0x7b, 0x70, 0x6f, 0x69, 0x80, 0xff, 0xd0, 0xd1, 0xd2, 0xd4, 0xfc, 0xfd, 0xfe]
for _ in range(int(sys.argv[2])):
    b = bytearray(r.choice(files))
    for _ in range(r.choice([1, 1, 1, 2, 3])):
        i = r.randrange(4, len(b))
        k = r.random()
        if k < 0.6:
            b[i] = r.choice(ops) if r.random() < 0.7 else r.randrange(256)
        elif k < 0.75:
            b[i] = (b[i] + r.choice([1, -1])) & 255
        elif k < 0.85:
            del b[i]
        elif k < 0.95:
            b.insert(i, r.choice(ops))
        else:
            del b[i:]
        if len(b) < 9:
            break
    print(base64.b64encode(b).decode())
