// d8 bench.js -- kernels.wasm : ms per repeat of every export, as cmd/wasmbench.
const ex = new WebAssembly.Instance(new WebAssembly.Module(read(arguments[0], 'binary'))).exports;
for (const [name, f] of Object.entries(ex)) {
  if (typeof f != 'function') continue;
  let best = Infinity, sum = 0;
  for (let i = 0; i < 5; i++) { const t = performance.now(); sum = f(3) >>> 0; best = Math.min(best, (performance.now() - t) / 3); }
  print(name.padEnd(16) + best.toFixed(2).padStart(9) + ' ms  ' + sum.toString(16));
}
