// Cycles between the two heaps go away, and what one of them needs stays.
function same(x, y, what) { if (!Object.is(x, y)) throw new Error(what + ': ' + String(x) + ' is not ' + String(y)); }
function throws(f, type, text) {
  try { f(); } catch (e) {
    if (!(e instanceof type) || !String(e.message).includes(text)) throw new Error('wrong error ' + e);
    return e;
  }
  throw new Error('nothing thrown: ' + text);
}
const module = new WebAssembly.Module(new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 1, 45, 9, 96, 1, 127, 1, 127, 96, 2, 124, 124, 1, 124, 96, 0, 0, 96, 1, 111, 1, 111, 96, 2, 127, 127, 1, 127, 96, 1, 126, 1, 126, 96, 1, 127, 1, 124, 96, 1, 127, 0, 96, 2, 127, 111, 0, 2, 25, 4, 1, 109, 1, 102, 0, 0, 1, 109, 1, 103, 0, 1, 1, 109, 1, 118, 0, 2, 1, 109, 1, 120, 0, 3, 3, 10, 9, 4, 1, 2, 3, 5, 0, 6, 7, 8, 7, 51, 9, 3, 97, 100, 100, 0, 4, 4, 102, 97, 100, 100, 0, 5, 3, 110, 111, 112, 0, 6, 2, 105, 100, 0, 7, 3, 98, 105, 103, 0, 8, 2, 108, 105, 0, 9, 2, 108, 102, 0, 10, 2, 108, 118, 0, 11, 2, 108, 120, 0, 12, 10, 127, 9, 7, 0, 32, 0, 32, 1, 106, 11, 7, 0, 32, 0, 32, 1, 160, 11, 2, 0, 11, 4, 0, 32, 0, 11, 4, 0, 32, 0, 11, 24, 1, 1, 127, 3, 64, 32, 1, 16, 0, 33, 1, 32, 0, 65, 1, 107, 34, 0, 13, 0, 11, 32, 1, 11, 33, 1, 1, 124, 3, 64, 32, 1, 68, 0, 0, 0, 0, 0, 0, 224, 63, 16, 1, 33, 1, 32, 0, 65, 1, 107, 34, 0, 13, 0, 11, 32, 1, 11, 16, 0, 3, 64, 16, 2, 32, 0, 65, 1, 107, 34, 0, 13, 0, 11, 11, 20, 0, 3, 64, 32, 1, 16, 3, 33, 1, 32, 0, 65, 1, 107, 34, 0, 13, 0, 11, 11]));
const imports = {f: x => x, g: (a, b) => a + b, v() {}, x: x => x};
let weak = [];
const kept = new WebAssembly.Table({initial: 200, element: 'externref'});
const funcs = new WebAssembly.Table({initial: 200, element: 'anyfunc'});
(function () {
  for (let k = 0; k < 200; k++) {
    // instance -> import -> closure -> instance, and a table and a global with it.
    const table = new WebAssembly.Table({initial: 1, element: 'externref'});
    const cell = new WebAssembly.Global({value: 'externref', mutable: true}, table);
    const m = {...imports, v: () => i};
    const i = new WebAssembly.Instance(module, {m});
    i.cell = cell;
    table.set(0, i);
    if (k % 2) {
      weak.push(new WeakRef(i));
    } else {
      funcs.set(k, i.exports.add);
    }
    kept.set(k, {k});
  }
})();
setTimeout(() => {
  gc();
  gc();
  const left = weak.filter(w => w.deref()).length;
  if (left > 5) throw new Error(left + ' of 100 instances are left');
  for (let k = 0; k < 200; k++) {
    same(kept.get(k).k, k, 'externref in a table');
    if (k % 2 == 0) same(funcs.get(k)(k, 1), k + 1, 'function in a table');
  }
  print('ok');
}, 0);
