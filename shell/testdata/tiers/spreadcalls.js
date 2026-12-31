// Calls with several spread arguments: none is lost, whatever stands around them.
const rec = (...x) => x.join(), four = (a, b, c, d) => a + "|" + b + "|" + c + "|" + d;
const o = { k: 7, m(...x) { return this.k + ":" + x.length + ":" + x.join(); } };
const E = [], A = [1, 2], B = [3, 4], G = function* () { yield 5; yield 6; };
const T = [
  () => four(...A, ...B), () => rec(...A, ...B), () => rec(...E, ...B), () => rec(...A, ...E), () => rec(...A, ...B, ...A),
  () => rec(0, ...A, ...B), () => rec(...A, 9, ...B), () => rec(...A, ...B, 9), () => rec(...A, ...G()), () => rec(...G(), ...A),
  () => o.m(...A, ...B), () => new Array(...A, ...B).join(), () => [...A, ...B].join(), () => rec(...rec(...A, ...B), ..."xy"),
  (n) => { const m = n & 1 ? [n, 1] : [2, n], q = n & 2 ? [n, 3] : [4, n]; return four(...m, ...q); },
  (n) => { const m = [n, 1], q = [n, 2]; return rec(...m, ...q); },
  (n) => { try { return rec(...A, ...(n % 1000 ? B : null)); } catch (e) { return e.name; } },
];
let h = 0;
for (const f of T) {
  const first = [];
  for (let n = 0; n < 4; n++) first.push(f(n));
  print(first.join(" "));
  for (let n = 0; n < 6000; n++) for (const c of String(f(n))) h = (h * 31 + c.charCodeAt(0)) | 0;
}
print(h);
