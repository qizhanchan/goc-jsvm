// Records what V8 computes for every simple instruction on edge values.
//   d8 testdata/tools/gen_ops.js -- ops_gen.goc > testdata/ops.txt
// Output: the values of each type, the module, then per function
//   name operands result memory hash
const ops = [];
for (const l of read(arguments[0]).split('\n')) {
  const m = l.match(/^\t\{0x([0-9a-f]+), 0x([0-9a-f]+), "(.*)"\}/);
  if (m) ops.push([parseInt(m[1], 16), parseInt(m[2], 16), m[3]]);
}
const f32 = [0, 0x80000000, 0x3f800000, 0xbf800000, 0x3f000000, 0xbf000000, 0x3fc00000, 0x40200000, 0x7f800000, 0xff800000, 0x7fc00000,
  0x7fa00000, 0xffc00001, 1, 0x80000001, 0x7fffff, 0x7f7fffff, 0xff7fffff, 0x4f000000, 0xcf000000, 0x4f800000, 0x5f000000, 0x5f800000,
  0xdf000000, 0x4b000001, 0x4effffff, 0xbf7fffff, 0x3effffff, 0xcf000001, 0x42c80000];
const i32 = [0, 1, 2, -1, -2, 0x7fffffff, 0x80000000, 0x80000001, 31, 32, 33, 0xff, 0x80, 0x7f, 0x8000, 0xffff, 0x7fff, 0x12345678, 0xfedcba98, 65536].map(x => x >>> 0);
const fb = new Float64Array(1), fw = new Uint32Array(fb.buffer);
const d = x => { fb[0] = x; return [fw[0], fw[1]]; };
const f64 = [0, -0, 1, -1, 0.5, -0.5, 1.5, 2.5, Infinity, -Infinity, 5e-324, -5e-324, 1.7976931348623157e308, -1.7976931348623157e308, 2147483647, 2147483647.5,
  2147483648, -2147483648, -2147483648.9, -2147483649, 4294967295, 4294967295.5, 4294967296, 9223372036854775807, -9223372036854775808, 18446744073709549568,
  18446744073709551615, -0.9999999999999999, 0.49999999999999994, 4503599627370497.5, 16777217, 1e-46, 3.4028235677973366e38].map(d)
  .concat([[0, 0x7ff80000], [1, 0x7ff00000], [5, 0xfff80000]]);
const i64 = i32.map(x => [x, 0]).concat([[0xffffffff, 0xffffffff], [0xffffffff, 0x7fffffff], [0, 0x80000000], [1, 0x80000000], [0xfffffffe, 0xffffffff],
  [0, 1], [63, 0], [64, 0], [0x89abcdef, 0x1234567], [0x80000000, 0xffffffff], [0xffffff80, 0xffffffff], [0x1000001, 0x20000], [0xffffffff, 0x3fffff]]);
const v128 = [[0, 0, 0, 0], [0xffffffff, 0xffffffff, 0xffffffff, 0xffffffff], [0x03020100, 0x07060504, 0x0b0a0908, 0x0f0e0d0c],
  [0x80808080, 0x7f7f7f7f, 0x80007fff, 0x7fff8000], [0x80000000, 0x7fffffff, 0, 0x80000000], [0x3f800000, 0xbf800000, 0x7fc00000, 0x7f800000],
  [0xff800000, 0x80000000, 0x4f000000, 0xcf000000], [0x4f800000, 1, 0x3f000000, 0x40200000], [0, 0x7ff80000, 0, 0x3ff80000],
  [0, 0xfff00000, 0xffc00000, 0x41dfffff], [0, 0x41f00000, 0, 0xc1e00000], [0x12345678, 0x9abcdef0, 0x0fedcba9, 0x87654321],
  [0x1f1e1d1c, 0x100f1011, 0xff010203, 0x7f80817e], [1, 0, 0, 0x80000000], [0x00010002, 0xfffffffe, 0x80018001, 0x7ffe0001]];
const vals = [, i32.map(x => [x]), i64, f32.map(x => [x]), f64, v128];

const u = n => { const r = []; do { r.push(n & 127 | (n > 127 ? 128 : 0)); n >>>= 7; } while (n); return r; };
const code = c => c < 0x100 ? [c] : c < 0x200 ? [0xfc, ...u(c - 0x100)] : c < 0x400 ? [0xfd, ...u(c - 0x200)] : [0xfe, ...u(c - 0x400)];
const load = [, [0x28, 2, 0], [0x29, 3, 0], [0x2a, 2, 0], [0x2b, 3, 0], [0xfd, 0, 4, 0]];
const store = [, [0x36, 2, 0], [0x37, 3, 0], [0x38, 2, 0], [0x39, 3, 0], [0xfd, 11, 4, 0]];
const i32c = n => [0x41, ...(n < 64 ? [n] : [n & 127 | 128, n >> 7])];
const size = name => {  // log2 of the access of a memory instruction
  let m;
  if (/^v128\.(load|store)$/.test(name)) return 4;
  if (m = name.match(/^v128\.(load|store)(8|16|32|64)(_lane|_splat|_zero)$/)) return Math.log2(m[2] / 8);
  if (/^v128\.load/.test(name)) return 3;
  if (m = name.match(/\.(?:atomic\.)?(?:load|store|rmw)(8|16|32)/)) return Math.log2(m[1] / 8);
  if (name == 'memory.atomic.notify') return 2;
  return /64\./.test(name) ? 3 : 2;
};
const lanes = name => 128 / +name.match(/^[if](\d+)x/)[1];
const fns = [];
for (let [c, sig, name] of ops) {
  if (c >= 0x500 || /wait|fence|pause|memory\.(size|grow|init|copy|fill)|table|elem|data/.test(name)) continue;
  const mem = /(^|\.)(load|store)|atomic/.test(name);
  if (name == 'i8x16.shuffle') sig = 0x555;
  if (sig == 0xffff) {
    if (/(extract|replace)_lane/.test(name)) {
      const t = { i8x16: 1, i16x8: 1, i32x4: 1, i64x2: 2, f32x4: 3, f64x2: 4 }[name.split('.')[0]];
      sig = /extract/.test(name) ? 0x50 | t : 0x55 | t << 8;
    } else if (/_lane$/.test(name)) sig = /load/.test(name) ? 0x515 : 0x510;
    else if (/^v128\.load/.test(name)) sig = 0x15;
    else if (name == 'v128.store') sig = 0x510;
    else continue;
  }
  const args = [];
  for (let s = sig >> 4; s; s >>= 4) args.push(s & 15);
  let imms = [[]], tags = [''];
  if (/_lane/.test(name) && !/select/.test(name)) {
    const n = mem ? 16 >> size(name) : lanes(name);
    imms = [[0], [n - 1]]; tags = ['#0', '#' + (n - 1)];
  }
  if (name == 'i8x16.shuffle') {
    imms = [[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15], [16, 0, 17, 1, 18, 2, 19, 3, 20, 4, 21, 5, 22, 6, 23, 7],
      [31, 0, 7, 7, 12, 16, 30, 3, 9, 28, 1, 15, 22, 5, 5, 19], [4, 5, 6, 7, 4, 5, 6, 7, 4, 5, 6, 7, 4, 5, 6, 7], [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18]];
    tags = imms.map((_, i) => '#' + i);
  }
  imms.forEach((imm, k) => {
    const r = sig & 15, body = [];
    if (r) body.push(...i32c(48));
    args.forEach((t, i) => {
      if (mem && i == 0) body.push(...i32c(1024));
      else body.push(...i32c(16 * i), ...load[t]);
    });
    body.push(...code(c));
    if (mem) body.push(size(name), 16);
    body.push(...imm);
    if (r) body.push(...store[r]);
    body.push(0x0b);
    fns.push({ name: name + tags[k], args, r, mem, body });
  });
}
const sec = (id, b) => [id, ...u(b.length), ...b];
const str = s => [...u(s.length), ...[...s].map(c => c.charCodeAt(0))];
const bytes = new Uint8Array([0, 0x61, 0x73, 0x6d, 1, 0, 0, 0,
  ...sec(1, [1, 0x60, 0, 0]), ...sec(3, [...u(fns.length), ...fns.map(_ => 0)]), ...sec(5, [1, 0, 1]),
  ...sec(7, [...u(fns.length + 1), ...str('memory'), 2, 0, ...fns.flatMap((f, i) => [...str(f.name), 0, ...u(i)])]),
  ...sec(10, [...u(fns.length), ...fns.flatMap(f => [...u(f.body.length + 1), 0, ...f.body])])]);
const ex = new WebAssembly.Instance(new WebAssembly.Module(bytes)).exports;
const w = new Uint32Array(ex.memory.buffer);
for (let t = 1; t < 6; t++) print('values ' + t + ' ' + vals[t].map(v => v.join(',')).join(' '));
let hex = '';
for (const b of bytes) hex += b.toString(16).padStart(2, '0');
print('module ' + hex);
const canon = (r, name) => {
  const one = i => { if ((w[i] & 0x7fffffff) >>> 0 > 0x7f800000) w[i] = 0x7fc00000; };
  const two = i => { const h = (w[i + 1] & 0x7fffffff) >>> 0; if (h > 0x7ff00000 || h == 0x7ff00000 && w[i]) { w[i] = 0; w[i + 1] = 0x7ff80000; } };
  if (r == 3) one(12);
  if (r == 4) two(12);
  if (r == 5 && name.startsWith('f32x4')) for (let i = 12; i < 16; i++) one(i);
  if (r == 5 && name.startsWith('f64x2')) { two(12); two(14); }
};
for (const f of fns) {
  let h = 0x811c9dc5 | 0;
  const mix = x => { h = Math.imul(h ^ x, 0x01000193); h ^= h >>> 15; };
  const lists = f.args.map((t, i) => f.mem && i == 0 ? [[0]] : vals[t]);
  const go = i => {
    if (i < lists.length) {
      for (const v of lists[i]) { v.forEach((x, j) => w[4 * i + j] = x); go(i + 1); }
      return;
    }
    for (let j = 12; j < 16; j++) w[j] = 0;
    if (f.mem) for (let j = 0; j < 16; j++) w[256 + j] = Math.imul(j + 1, 0x9e3779b1);
    let ok = 1;
    try { ex[f.name](); } catch (e) { ok = 0; }
    mix(ok);
    canon(f.r, f.name);
    for (let j = 12; j < 16; j++) mix(w[j]);
    if (f.mem) for (let j = 0; j < 16; j++) mix(w[256 + j]);
  };
  go(0);
  print(['op', f.name, f.args.join('') || '-', f.r, f.mem ? 1 : 0, (h >>> 0).toString(16)].join(' '));
}
