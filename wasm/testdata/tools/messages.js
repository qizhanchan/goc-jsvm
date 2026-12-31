// d8 --wasm-allow-mixed-eh-for-testing messages.js -- mutants.txt : "message<TAB>module" per line.
const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const T = {}; [...A].forEach((c, i) => T[c] = i);
for (const l of read(arguments[0]).trim().split('\n')) {
  const s = l.replace(/=+$/, ''), b = new Uint8Array(s.length * 3 >> 2);
  for (let i = 0, p = 0, w = 0, n = 0; i < s.length; i++) { w = w << 6 | T[s[i]]; n += 6; if (n >= 8) { n -= 8; b[p++] = w >> n; w &= (1 << n) - 1; } }
  let r = 'ok';
  try { new WebAssembly.Module(b); } catch (e) { r = e.message.replace('WebAssembly.Module(): ', ''); }
  print(r.replace(/[\t\n]/g, ' ') + '\t' + l);
}
