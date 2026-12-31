// Calls between JavaScript and wasm with every kind of value, and what they throw.
// The module:
// (module (import "m" "f" (func $f (param i32) (result i32)))
//  (func $add (export "add") (param i32 i32) (result i32) local.get 0 local.get 1 i32.add)
//  (func $t (export "t") (param i32) (result i32) local.get 0 i32.eqz if unreachable end local.get 0 call $f)
//  (func (export "big") (param i64) (result i64) local.get 0 i64.const 1 i64.add)
//  (func (export "mv") (param f64 f32) (result f32 f64) local.get 1 local.get 0)
//  (func (export "ext") (param externref) (result externref) local.get 0)
//  (func (export "so") call 6)
//  (func (export "so2") (param i32) (result i32) local.get 0 call $f)
//  (table (export "tab") 3 funcref) (memory (export "mem") 1 5) (global (export "g") (mut i64) (i64.const 5))
//  (tag $e (export "e") (param i32)) (func (export "thr") i32.const 9 throw $e)
//  (func (export "ctch") (param i32) (result i32) try (result i32) local.get 0 call $f catch $e catch_all i32.const -1 end)
//  (export "f" (func $f)))
function same(x, y, what) { if (!Object.is(x, y)) throw new Error(what + ': ' + String(x) + ' is not ' + String(y)); }
function throws(f, type, text) {
  try { f(); } catch (e) {
    if (!(e instanceof type) || !String(e.message).includes(text)) throw new Error('wrong error ' + e);
    return e;
  }
  throw new Error('nothing thrown: ' + text);
}
const module = new WebAssembly.Module(new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 1, 36, 7, 96, 1, 127, 1, 127, 96, 2, 127, 127, 1, 127, 96, 1, 126, 1, 126, 96, 2, 124, 125, 2, 125, 124, 96, 1, 111, 1, 111, 96, 0, 0, 96, 1, 127, 0, 2, 7, 1, 1, 109, 1, 102, 0, 0, 3, 10, 9, 1, 0, 2, 3, 4, 5, 0, 5, 0, 4, 4, 1, 112, 0, 3, 5, 4, 1, 1, 1, 5, 13, 3, 1, 0, 6, 6, 6, 1, 126, 1, 66, 5, 11, 7, 76, 14, 3, 97, 100, 100, 0, 1, 1, 116, 0, 2, 3, 98, 105, 103, 0, 3, 2, 109, 118, 0, 4, 3, 101, 120, 116, 0, 5, 2, 115, 111, 0, 6, 3, 115, 111, 50, 0, 7, 3, 116, 97, 98, 1, 0, 3, 109, 101, 109, 2, 0, 1, 103, 3, 0, 1, 101, 4, 0, 3, 116, 104, 114, 0, 8, 4, 99, 116, 99, 104, 0, 9, 1, 102, 0, 0, 10, 77, 9, 7, 0, 32, 0, 32, 1, 106, 11, 13, 0, 32, 0, 69, 4, 64, 0, 11, 32, 0, 16, 0, 11, 7, 0, 32, 0, 66, 1, 124, 11, 6, 0, 32, 1, 32, 0, 11, 4, 0, 32, 0, 11, 4, 0, 16, 6, 11, 6, 0, 32, 0, 16, 0, 11, 6, 0, 65, 9, 8, 0, 11, 14, 0, 6, 127, 32, 0, 16, 0, 7, 0, 25, 65, 127, 11, 11, 0, 48, 4, 110, 97, 109, 101, 1, 12, 3, 0, 1, 102, 1, 3, 97, 100, 100, 2, 1, 116, 2, 21, 10, 0, 0, 1, 0, 2, 0, 3, 0, 4, 0, 5, 0, 6, 0, 7, 0, 8, 0, 9, 0, 11, 4, 1, 0, 1, 101]));
const x = new WebAssembly.Instance(module, {m: {f(x) { if (x == 7) throw new TypeError('seven'); return x == 8 ? '12' : x * 2; }}}).exports;
for (let round = 0; round < 3000; round++) {
  same(x.add(round, 4), round + 4, 'add');
  same(x.add(2 ** 32 + 5, '6'), 11, 'add converts');
  same(x.add(), 0, 'add without arguments');
  same(x.t(5), 10, 'import');
  same(x.t(8), 12, 'import converts');
  same(x.big(-1n), 0n, 'i64');
  same(x.big(2n ** 63n - 1n), -(2n ** 63n), 'i64 wraps');
  same(x.big(2n ** 64n + 5n), 6n, 'i64 of two digits');
  same(x.mv(1.5, 0.1)[0], Math.fround(0.1), 'f32');
  same(x.mv('1.5', 0.1)[1], 1.5, 'f64');
  for (const v of [null, undefined, 0, -0, 1.5, NaN, 'q', x, 5n]) same(x.ext(v), v, 'externref');
  same(x.ctch(7), -1, 'catch_all');
  same(x.ctch(3), 6, 'nothing to catch');
}
throws(() => x.big(1), TypeError, 'Cannot convert 1 to a BigInt');
throws(() => x.t(0), WebAssembly.RuntimeError, 'unreachable');
throws(() => x.t(7), TypeError, 'seven');
throws(() => x.f(7), TypeError, 'seven');
throws(() => x.so(), RangeError, 'Maximum call stack size exceeded');
const e = throws(() => x.thr(), WebAssembly.Exception, '');
same(e.is(x.e), true, 'tag');
same(e.getArg(x.e, 0), 9, 'payload');
same(x.f.name, '0', 'name');
same(x.tab.get(0), null, 'table');
x.tab.set(0, x.add);
same(x.tab.get(0), x.add, 'identity');
const old = x.mem.buffer;
same(x.mem.grow(1), 1, 'grow');
same(old.byteLength, 0, 'detached');
same(x.mem.buffer.byteLength, 131072, 'grown');
print('ok');
