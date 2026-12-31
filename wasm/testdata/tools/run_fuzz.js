// Runs modules made by gen_fuzz.sh in V8 and prints what they did.
//   d8 run_fuzz.js -- [-v] file.wasm...     name hash, or with -v every event
let verbose = false, h = 0;
const fb = new Float64Array(1), fw = new Uint32Array(fb.buffer);
const mix = x => { h = Math.imul(h ^ x, 0x01000193); h ^= h >>> 15; };
const ev = (tag, ...ws) => { mix(tag); ws.forEach(mix); if (verbose) print(tag + ' ' + ws.map(x => (x >>> 0).toString(16)).join(' ')); };
const num = x => { if (x !== x) return [0, 0x7ff80000]; fb[0] = x; return [fw[0], fw[1]]; };
const big = x => { x = BigInt.asUintN(64, x); return [Number(x & 0xffffffffn), Number(x >> 32n)]; };
const value = x => {
  switch (typeof x) {
    case 'number': return num(x);
    case 'bigint': return big(x);
    case 'undefined': return [];
    case 'function': return [0xf, 0];
  }
  if (x === null) return [0, 0];
  if (Array.isArray(x)) return x.flatMap(value);
  return [0xe, 0];
};
// log-v128 needs wasm: V8 does not let a v128 through to JS.
const wrap = new Uint8Array([0, 0x61, 0x73, 0x6d, 1, 0, 0, 0, 1, 0xc, 2, 0x60, 4, 0x7f, 0x7f, 0x7f, 0x7f, 0, 0x60, 1, 0x7b, 0, 2, 7, 1, 1, 0x61, 1, 0x62, 0, 0,
  3, 2, 1, 1, 7, 5, 1, 1, 0x66, 0, 1, 0xa, 0x1a, 1, 0x18, 0, 0x20, 0, 0xfd, 0x1b, 0, 0x20, 0, 0xfd, 0x1b, 1, 0x20, 0, 0xfd, 0x1b, 2, 0x20, 0, 0xfd, 0x1b, 3, 0x10, 0, 0x0b]);
const zero = { i32: 0, i64: 0n, f32: 0, f64: 0 };
// The types of functions and globals, from the bytes.
function types(b) {
  let p = 8;
  const u = () => { let r = 0, s = 0, x; do { x = b[p++]; r |= (x & 127) << s; s += 7; } while (x & 128); return r >>> 0; };
  const heap = () => { if (b[p] >= 0x69 && b[p] <= 0x74) return b[p++]; u(); return 0x70; };
  const val = () => {
    const c = b[p++];
    if (c >= 0x7b) return { 0x7f: 'i32', 0x7e: 'i64', 0x7d: 'f32', 0x7c: 'f64', 0x7b: 'v128' }[c];
    const h = c == 0x63 || c == 0x64 ? heap() : c;
    return (c == 0x64 ? '(ref ' : 'ref') + (h == 0x69 || h == 0x74 ? 'exn' : 'x');
  };
  const list = () => Array.from({ length: u() }, val);
  const limits = () => { const f = u(); u(); if (f & 1) u(); };
  const sigs = [], funcs = [], globals = [];
  while (p < b.length) {
    const id = b[p++], end = u() + p;
    if (id == 1) for (let n = u(); n--;) {
      if (b[p] == 0x4e) { p++; n += u(); continue; }
      if (b[p] == 0x50 || b[p] == 0x4f) { p++; for (let k = u(); k--;) u(); }
      p++;
      sigs.push({ parameters: list(), results: list() });
    }
    if (id == 2) for (let n = u(); n--;) {
      let l = u(); p += l; l = u(); p += l;
      const k = b[p++];
      if (k == 0) funcs.push(sigs[u()]);
      if (k == 1) { val(); limits(); }
      if (k == 2) limits();
      if (k == 3) { globals.push(val()); p++; }
      if (k == 4) { p++; u(); }
    }
    if (id == 3) for (let n = u(); n--;) funcs.push(sigs[u()]);
    if (id == 6) for (let n = u(); n--;) {
      globals.push(val()); p++;
      for (let op; (op = b[p++]) != 0x0b;) {
        if (op == 0x43) p += 4; else if (op == 0x44) p += 8; else if (op == 0xfd) { u(); p += 16; } else if (op == 0xd0) heap(); else if (op == 0x23 || op == 0x41 || op == 0x42 || op == 0xd2) u();
      }
    }
    if (id == 7) {
      const r = {};
      for (let n = u(); n--;) {
        const l = u(), name = String.fromCharCode(...b.slice(p, p + l)); p += l;
        const k = b[p++], i = u();
        r[name] = k == 0 ? funcs[i] : k == 3 ? globals[i] : null;
      }
      return r;
    }
    p = end;
  }
  return {};
}
let overflow;
function run(file) {
  h = 0x811c9dc5 | 0;
  overflow = false;
  let depth = 0, calls = 0, funcs = [];
  const wasmtag = new WebAssembly.Tag({ parameters: ['i32'] });
  const call = (f, t) => {
    if (depth >= 3 || ++calls > 300) return;
    depth++;
    try { ev(7, ...value(f(...t.parameters.map(p => p in zero ? zero[p] : null)))); } finally { depth--; }
  };
  const caught = f => {
    try { f(); return 0; } catch (e) {
      if (e instanceof RangeError) overflow = true;
      return 1;
    }
  };
  const ok = t => !t.parameters.concat(t.results).some(p => /v128|exn/.test(p)) && !t.parameters.some(p => /^\(?ref (?!null)/.test(p));
  const support = {
    'throw': x => { if (x == 0) throw 5; throw new WebAssembly.Exception(wasmtag, [x]); },
    'log-i32': x => ev(1, ...num(x)), 'log-i64': x => ev(2, ...big(x)), 'log-f32': x => ev(3, ...num(x)), 'log-f64': x => ev(4, ...num(x)),
    'log-v128': new WebAssembly.Instance(new WebAssembly.Module(wrap), { a: { b: (...x) => ev(5, ...x) } }).exports.f,
    'call-export': i => { if (funcs.length) { const f = funcs[(i >>> 0) % funcs.length]; call(f[1], f[2]); } },
    'call-export-catch': i => caught(() => support['call-export'](i)),
    'call-ref': f => { const e = funcs.find(e => e[1] === f); if (e) call(f, e[2]); },
    'call-ref-catch': f => caught(() => support['call-ref'](f)),
    'table-get': i => null, 'table-set': (i, f) => {}, 'sleep': (ms, id) => id,
    wasmtag, jstag: WebAssembly.JSTag,
  };
  const attempt = f => {
    try { f(); } catch (e) {
      if (e instanceof RangeError) overflow = true;
      if (e instanceof WebAssembly.RuntimeError) { let s = 0; for (const c of e.message) s = s * 31 + c.charCodeAt(0) | 0; ev(8, s); }
      else { if (verbose) print('! ' + e); ev(9); }
    }
  };
  let inst;
  const bytes = new Uint8Array(read(file, 'binary')), ty = types(bytes), m = new WebAssembly.Module(bytes);
  attempt(() => {
    const im = new Proxy({}, { get: (_, mod) => mod == 'fuzzing-support' ? support : new Proxy({}, { get: (_, n) => 7 }) });
    inst = new WebAssembly.Instance(m, im);
  });
  if (inst) {
    const names = WebAssembly.Module.exports(m);
    funcs = names.filter(e => e.kind == 'function').map(e => [e.name, inst.exports[e.name], ty[e.name]]).filter(f => ok(f[2]));
    for (const [n, f, t] of funcs) { mix(6); if (verbose) print('call ' + n); attempt(() => call(f, t)); }
    for (const e of names) {
      if (e.kind != 'global') continue;
      const g = inst.exports[e.name];
      if (!/v128|exn/.test(ty[e.name])) { if (verbose) print('global ' + e.name); ev(10, ...value(g.value)); }
    }
  }
  return overflow ? 'overflow' : (h >>> 0).toString(16);
}
for (const f of arguments) {
  if (f == '-v') { verbose = true; continue; }
  let r;
  try { r = run(f); } catch (e) { r = 'error ' + e; }
  print(f.split('/').pop() + ' ' + r);
}
