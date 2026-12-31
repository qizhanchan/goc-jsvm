// Conditions that only a branch needs: truth and strict equality of every kind of value, alone and mixed.
const big = 12345678901234567890n, o1 = {}, o2 = {}, arr = [], fn = function () { }, sy = Symbol("s");
const long = "abcdefgh".repeat(4), cut = (long + "tail").slice(0, 32), rope = "abcdefgh" + long.slice(8), wide = "\u4e00" + "x";
const vals = [undefined, null, true, false, 0, -0, 1, -1, 0.5, NaN, 1.5, 1e300, "", "a", "b", long, cut, rope, wide, "\u4e00x", 0n, 1n, big, BigInt("12345678901234567890"), o1, o2, arr, fn, sy, Symbol("s"),
  2147483648 - 2147483647, 3 / 2, /x/, new Proxy({}, {}), new Boolean(false)];
function make(body) { return new Function("a", "b", body); }
const tests = {
  truth: () => make("if (a) return 'y'; return 'n';"), not: () => make("if (!a) return 'y'; return 'n';"), and: () => make("return a && b ? 'y' : 'n';"), or: () => make("return a || b ? 'y' : 'n';"),
  loop: () => make("let n = 0; do { n++; if (n > 3) break; } while (a); return n;"), value: () => make("let t = !!a; return t;"),
  seq: () => make("if (a === b) return 'y'; return 'n';"), sne: () => make("if (a !== b) return 'y'; return 'n';"), seqv: () => make("let t = a === b; return t ? 'y' : 'n';"),
  one: () => make("if (a === 1) return 'y'; return 'n';"), both: () => make("if (a === b || a === 1.5) return 'y'; return 'n';"),
  phi: () => make("let r = 1, q = 2; if (a === b) { r = q; } else if (a) { q = r; } return r * 10 + q;"),
  live: () => make("let c = a, d = b, e = [a], r = 0; for (let i = 0; i < 3; i++) { if (c === d) r += 1; if (e[0]) r += 10; if (d !== c) r += 100; } return r;"),
};
for (const name in tests) {
  // Each pair seen from the start by a function of its own, then all by one.
  let own = "", all = "";
  const shared = tests[name]();
  for (const a of vals) { const f = tests[name](); let r; for (let i = 0; i < 300; i++) r = f(a, vals[i % 5 + 22]); own += f(a, a) + f(a, o1) + r; }
  for (let k = 0; k < 6; k++) { all = ""; for (const a of vals) for (const b of vals) all += shared(a, b); }
  print(name, own, all);
}
// Always objects for long, then something else.
function kind(t, u) { return t === u ? 1 : t !== o2 ? 2 : 3; }
let s = 0; for (let i = 0; i < 5000; i++) s += kind(i & 1 ? o1 : o2, i & 2 ? o1 : arr); print(s);
print(vals.map(v => kind(v, v) + "" + kind(o2, v) + kind(v, o2)).join());
for (let i = 0; i < 3000; i++) s += kind(vals[i % vals.length], vals[i % 7]); print(s);
