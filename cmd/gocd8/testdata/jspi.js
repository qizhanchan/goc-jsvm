// Promise integration: many suspended calls at once, and stacks that nobody resumes.
// The module:
// (module (import "m" "s" (func $s (param externref i32) (result externref)))
//  (func (export "f") (param $x externref) (param $n i32) (result externref) (local $y externref)
//   local.get $x local.set $y
//   loop $l local.get $y local.get $n call $s local.set $x local.get $n i32.const 1 i32.sub local.tee $n br_if $l end local.get $y))
function same(x, y, what) { if (!Object.is(x, y)) throw new Error(what + ': ' + String(x) + ' is not ' + String(y)); }
function throws(f, type, text) {
  try { f(); } catch (e) {
    if (!(e instanceof type) || !String(e.message).includes(text)) throw new Error('wrong error ' + e);
    return e;
  }
  throw new Error('nothing thrown: ' + text);
}
const module = new WebAssembly.Module(new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 1, 7, 1, 96, 2, 111, 127, 1, 111, 2, 7, 1, 1, 109, 1, 115, 0, 0, 3, 2, 1, 0, 7, 5, 1, 1, 102, 0, 1, 10, 32, 1, 30, 1, 1, 111, 32, 0, 33, 2, 3, 64, 32, 2, 32, 1, 16, 0, 33, 0, 32, 1, 65, 1, 107, 34, 1, 13, 0, 11, 32, 2, 11]));
const instance = s => new WebAssembly.Instance(module, {m: {s}}).exports;
const junk = [];
async function wait(x, n) {
  for (let k = 0; k < 50; k++) junk[k] = {k, s: 'a' + k + n};
  await null;
  if (x.v !== x.w.t) throw new Error('lost ' + x.v);
  return {n};
}
const f = WebAssembly.promising(instance(new WebAssembly.Suspending(wait)).f);
const calls = [];
for (let k = 0; k < 100; k++) {
  const o = {v: 'v' + k};
  o.w = {t: 'v' + k};
  calls.push(f(o, 20));
}
Promise.all(calls).then(r => {
  same(r.every((o, k) => o.v == 'v' + k), true, 'results');
  print('resumed');
});
const g = WebAssembly.promising(instance(new WebAssembly.Suspending(() => new Promise(() => {}))).f);
for (let k = 0; k < 3000; k++) g({big: new Array(100).fill(k)}, 1);
WebAssembly.promising(instance(new WebAssembly.Suspending(() => Promise.reject(new Error('no')))).f)({}, 1).catch(e => print(e.message));
throws(() => instance(new WebAssembly.Suspending(() => 1)).f({}, 1), WebAssembly.SuspendError, 'without WebAssembly.promising');
