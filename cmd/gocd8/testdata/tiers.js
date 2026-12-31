// Hot code: callees that were not expected, loops that are entered in the middle, exceptions.
// The module:
// (module
//   (type $f (func (param i32 f64) (result f64)))
//   (import "m" "js" (func $js (param i32 f64) (result f64)))
//   (tag $t (param i32 f64))
//   (table $tab (export "tab") 8 funcref)
//   (elem (i32.const 0) $a $b $c $thrower $js $trap)
//   (memory (export "mem") 1 3)
//   (func $a (type $f) (f64.add (local.get 1) (f64.convert_i32_s (local.get 0))))
//   (func $b (type $f) (f64.sub (local.get 1) (f64.const 0.5)))
//   (func $c (type $f) (drop (memory.grow (i32.const 0))) (f64.mul (local.get 1) (f64.const 0.5)))
//   (func $thrower (type $f) (throw $t (local.get 0) (local.get 1)))
//   (func $trap (type $f) (i32.load (i32.const -1)) (drop) (f64.const 0))
//   ;; Many values are alive around the call.
//   (func (export "many") (param $which i32) (param $n i32) (result f64)
//     (local $i i32) (local $x f64) (local $p i32) (local $q i64) (local $r f32) (local $v v128) (local $w v128) (local $s i32) (local $u i64)
//     (local.set $p (i32.const 3)) (local.set $q (i64.const 5)) (local.set $r (f32.const 1.5))
//     (local.set $v (v128.const i32x4 1 2 3 4))
//     (loop $l
//       (local.set $x (call_indirect (type $f) (local.get $i) (local.get $x) (local.get $which)))
//       (local.set $p (i32.add (i32.mul (local.get $p) (i32.const 31)) (local.get $i)))
//       (local.set $q (i64.xor (i64.rotl (local.get $q) (i64.const 7)) (i64.extend_i32_u (local.get $p))))
//       (local.set $r (f32.add (f32.mul (local.get $r) (f32.const 0.5)) (f32.const 1)))
//       (local.set $w (i32x4.add (local.get $w) (local.get $v)))
//       (local.set $v (v128.xor (local.get $v) (i32x4.splat (local.get $p))))
//       (local.set $s (i32.add (local.get $s) (i32.load (i32.and (local.get $p) (i32.const 0xfffc)))))
//       (local.set $u (i64.add (local.get $u) (local.get $q)))
//       (br_if $l (i32.lt_u (local.tee $i (i32.add (local.get $i) (i32.const 1))) (local.get $n))))
//     (f64.add (local.get $x) (f64.add (f64.convert_i32_s (i32.add (local.get $s) (i32.add (local.get $p) (i32x4.extract_lane 3 (local.get $w)))))
//       (f64.add (f64.promote_f32 (local.get $r)) (f64.convert_i64_s (i64.shr_s (i64.add (local.get $q) (local.get $u)) (i64.const 20)))))))
//   ;; One long loop, below blocks, an if and an operand.
//   (func (export "long") (param $n i32) (param $d f64) (result f64)
//     (local $i i32) (local $x f64) (local $q i64) (local $v v128)
//     (f64.const 0.25)
//     (block $o (result f64)
//       (if (result f64) (local.get $n)
//         (then
//           (i64.const 11)
//           (loop $l (param i64) (result i64)
//             (i64.const 3) (i64.add)
//             (local.set $x (f64.add (local.get $x) (local.get $d)))
//             (local.set $q (i64.add (local.get $q) (i64.extend_i32_u (local.get $i))))
//             (local.set $v (i32x4.add (local.get $v) (i32x4.splat (local.get $i))))
//             (br_if $l (i32.lt_u (local.tee $i (i32.add (local.get $i) (i32.const 1))) (local.get $n))))
//           (f64.convert_i64_s) (f64.add (local.get $x)) (f64.add (f64.convert_i64_s (local.get $q)))
//           (f64.add (f64.convert_i32_s (i32x4.extract_lane 1 (local.get $v)))))
//         (else (f64.const 7))))
//     (f64.add))
//   ;; Exceptions caught in the loop, by tag and by any.
//   (func (export "catch") (param $n i32) (result f64)
//     (local $i i32) (local $x f64) (local $k i32)
//     (loop $l
//       (try
//         (do
//           (local.set $k (i32.add (local.get $k) (i32.const 1)))
//           (local.set $x (call_indirect (type $f) (local.get $i) (local.get $x) (i32.and (local.get $i) (i32.const 3))))
//           (local.set $k (i32.add (local.get $k) (i32.const 2))))
//         (catch $t (local.set $x (f64.add (f64.const 1))) (local.set $k (i32.add (local.get $k))))
//         (catch_all (local.set $x (f64.const -1))))
//       (br_if $l (i32.lt_u (local.tee $i (i32.add (local.get $i) (i32.const 1))) (local.get $n))))
//     (f64.add (local.get $x) (f64.convert_i32_s (local.get $k)))))
function same(x, y, what) { if (!Object.is(x, y)) throw new Error(what + ': ' + String(x) + ' is not ' + String(y)); }
function throws(f, type, text) {
  try { f(); } catch (e) {
    if (!(e instanceof type) || !String(e.message).includes(text)) throw new Error('wrong error ' + e);
    return e;
  }
  throw new Error('nothing thrown: ' + text);
}
const module = new WebAssembly.Module(new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 1, 28, 5, 96, 2, 127, 124, 1, 124, 96, 2, 127, 124, 0, 96, 2, 127, 127, 1, 124, 96, 1, 126, 1, 126, 96, 1, 127, 1, 124, 2, 8, 1, 1, 109, 2, 106, 115, 0, 0, 3, 9, 8, 0, 0, 0, 0, 0, 2, 0, 4, 4, 4, 1, 112, 0, 8, 5, 4, 1, 1, 1, 3, 13, 3, 1, 0, 1, 7, 35, 5, 3, 116, 97, 98, 1, 0, 3, 109, 101, 109, 2, 0, 4, 109, 97, 110, 121, 0, 6, 4, 108, 111, 110, 103, 0, 7, 5, 99, 97, 116, 99, 104, 0, 8, 9, 12, 1, 0, 65, 0, 11, 6, 1, 2, 3, 4, 0, 5, 10, 196, 3, 8, 8, 0, 32, 1, 32, 0, 183, 160, 11, 14, 0, 32, 1, 68, 0, 0, 0, 0, 0, 0, 224, 63, 161, 11, 19, 0, 65, 0, 64, 0, 26, 32, 1, 68, 0, 0, 0, 0, 0, 0, 224, 63, 162, 11, 8, 0, 32, 0, 32, 1, 8, 0, 11, 17, 0, 65, 127, 40, 2, 0, 26, 68, 0, 0, 0, 0, 0, 0, 0, 0, 11, 186, 1, 8, 1, 127, 1, 124, 1, 127, 1, 126, 1, 125, 2, 123, 1, 127, 1, 126, 65, 3, 33, 4, 66, 5, 33, 5, 67, 0, 0, 192, 63, 33, 6, 253, 12, 1, 0, 0, 0, 2, 0, 0, 0, 3, 0, 0, 0, 4, 0, 0, 0, 33, 7, 3, 64, 32, 2, 32, 3, 32, 0, 17, 0, 0, 33, 3, 32, 4, 65, 31, 108, 32, 2, 106, 33, 4, 32, 5, 66, 7, 137, 32, 4, 173, 133, 33, 5, 32, 6, 67, 0, 0, 0, 63, 148, 67, 0, 0, 128, 63, 146, 33, 6, 32, 8, 32, 7, 253, 174, 1, 33, 8, 32, 7, 32, 4, 253, 17, 253, 81, 33, 7, 32, 9, 32, 4, 65, 252, 255, 3, 113, 40, 2, 0, 106, 33, 9, 32, 10, 32, 5, 124, 33, 10, 32, 2, 65, 1, 106, 34, 2, 32, 1, 73, 13, 0, 11, 32, 3, 32, 9, 32, 4, 32, 8, 253, 27, 3, 106, 106, 183, 32, 6, 187, 32, 5, 32, 10, 124, 66, 20, 135, 185, 160, 160, 160, 11, 99, 4, 1, 127, 1, 124, 1, 126, 1, 123, 68, 0, 0, 0, 0, 0, 0, 208, 63, 2, 124, 32, 0, 4, 124, 66, 11, 3, 3, 66, 3, 124, 32, 3, 32, 1, 160, 33, 3, 32, 4, 32, 2, 173, 124, 33, 4, 32, 5, 32, 2, 253, 17, 253, 174, 1, 33, 5, 32, 2, 65, 1, 106, 34, 2, 32, 0, 73, 13, 0, 11, 185, 32, 3, 160, 32, 4, 185, 160, 32, 5, 253, 27, 1, 183, 160, 5, 68, 0, 0, 0, 0, 0, 0, 28, 64, 11, 11, 160, 11, 91, 3, 1, 127, 1, 124, 1, 127, 3, 64, 6, 64, 32, 3, 65, 1, 106, 33, 3, 32, 1, 32, 2, 32, 1, 65, 3, 113, 17, 0, 0, 33, 2, 32, 3, 65, 2, 106, 33, 3, 7, 0, 68, 0, 0, 0, 0, 0, 0, 240, 63, 160, 33, 2, 32, 3, 106, 33, 3, 25, 68, 0, 0, 0, 0, 0, 0, 240, 191, 33, 2, 11, 32, 1, 65, 1, 106, 34, 1, 32, 0, 73, 13, 0, 11, 32, 2, 32, 3, 183, 160, 11]));
const imports = {m: {js: (k, x) => x + k % 3}};
const x = new WebAssembly.Instance(module, imports).exports;
const out = [];
// The first callee for long, and then others, so that code made for one of them meets the rest.
for (const which of [0, 0, 0, 1, 0, 1, 2, 4, 1, 0]) for (const n of [1, 7, 60000, 200]) out.push(x.many(which, n));
const y = new WebAssembly.Instance(module, imports).exports; // the same code, but other functions
for (const which of [1, 0, 2]) out.push(y.many(which, 30000));
x.tab.set(6, y.tab.get(0));
out.push(x.many(6, 30000), x.many(0, 30000));
throws(() => x.many(5, 9), WebAssembly.RuntimeError, 'memory access out of bounds');
throws(() => x.many(7, 9), WebAssembly.RuntimeError, 'null function');
throws(() => x.many(9, 9), WebAssembly.RuntimeError, 'table index is out of bounds');
for (const n of [0, 1, 5, 10000000, 3000000]) out.push(x.long(n, 0.5));
for (const n of [1, 4, 5, 40000, 40001, 3]) out.push(x.catch(n));
let h = 0;
for (const c of out.join()) h = (h * 31 + c.charCodeAt(0)) | 0;
print(out.length, h);
