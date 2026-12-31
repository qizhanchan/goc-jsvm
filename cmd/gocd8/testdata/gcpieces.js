// Large heaps are marked in pieces while the program goes on: what only wrappers, or structs,
// have of a store has to live, with what was stored there meanwhile. The module:
// (module
//   (type $f (func (param i32 i32) (result i32)))
//   (import "m" "j" (func $j (type $f)))
//   (import "m" "t" (tag $t (param i32)))
//   (type $s (struct (field (mut (ref null $f))) (field (mut exnref)) (field (mut externref))))
//   (elem declare func $g)
//   (func $g (type $f) (call $j (local.get 0) (local.get 1)))
//   (func (export "v") (type $f) (call $j (local.get 0) (local.get 1)))
//   (func (export "make") (param $k i32) (param $x externref) (result (ref $s))
//     (local $e exnref)
//     (block $h (result i32 exnref) (try_table (catch_ref $t $h) (throw $t (local.get $k))) (unreachable))
//     (local.set $e) (drop)
//     (struct.new $s (ref.func $g) (local.get $e) (local.get $x)))
//   (func (export "call") (param (ref $s)) (result i32) (call_ref $f (i32.const 1) (i32.const 2) (struct.get $s 0 (local.get 0))))
//   (func (export "code") (param (ref $s)) (result i32)
//     (block $h (result i32) (try_table (catch $t $h) (throw_ref (struct.get $s 1 (local.get 0)))) (unreachable)))
//   (func (export "ext") (param (ref $s)) (result externref) (struct.get $s 2 (local.get 0))))
const module = new WebAssembly.Module(Uint8Array.from('0061736d01000000012c0760027f7f017f5f0363000169016f0160016401017f60017f0060027f6f01640160016401016f6000027f69020e02016d016a0000016d017404000303070600000402020507200501760002046d616b6500030463616c6c000404636f64650005036578740006090501030001010a6c0608002000200110000b08002000200110000b2b020269027f02061f4001010000200008000b000b2103220421052003210220051ad20120022001fb00010b0e00410141022000fb02010014000b1400027f1f40010000002000fb0201010a0b000b0b08002000fb0201020b'.match(/../g), x => parseInt(x, 16)));
const t = new WebAssembly.Tag({parameters: ['i32']});
const make = i => {
  const x = new WebAssembly.Instance(module, {m: {t, j: a => a + i}}).exports;
  const o = {i, v: x.v, t: new WebAssembly.Table({element: 'externref', initial: 2}), s: x.make(i, {i})};
  o.t.set(0, {i});
  return o;
};
const readers = new WebAssembly.Instance(module, {m: {t, j: () => 0}}).exports;
const keep = [], big = [];
for (let i = 0; i < 200; i++) keep.push(make(i));
let bad = 0;
for (let r = 0; r < 40; r++) {
  for (let i = 0; i < 40000; i++) big[(r * 40000 + i) % 700000] = {a: i, b: [i]};
  for (let i = 0; i < 200; i++) {
    const o = keep[i];
    if (o.v(1, 2) !== 1 + i || o.t.get(0).i !== i || readers.call(o.s) !== 1 + i || readers.code(o.s) !== i || readers.ext(o.s).i !== i) bad++;
    o.t.set(0, {i});
    if (i % 50 == r % 50) keep[i] = make(i);
  }
}
print('bad', bad);
