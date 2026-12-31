// Functions of Math that optimized code calls, or does, in place.
var out = [];
const odd = [0, -0, 0.5, -0.5, 0.49999999999999994, -0.49999999999999994, 1.5, 2.5, -1.5, -2.5, -0.7, 0.3, 1, -1, 2, 1e-320, -1e-320, 1e300, -1e300,
  4503599627370495.5, 4503599627370497, 9007199254740993, -4503599627370495.5, 2147483647.5, -2147483648.5, 3.4028235677973366e38, 1.401298464324817e-45, 7e-46, Infinity, -Infinity, NaN, Math.PI, 700, -745.2, 1e22];
const one = ["sin", "cos", "tan", "asin", "acos", "atan", "sinh", "cosh", "tanh", "asinh", "acosh", "atanh", "exp", "expm1", "log", "log1p", "log2", "log10", "cbrt", "round", "fround"];
const two = ["pow", "atan2"];
function show(x) { return Object.is(x, -0) ? "-0" : String(x); }
for (const f of one) {
  const run = new Function("a", "let r = []; for (let i = 0; i < a.length; i++) r.push(Math." + f + "(a[i])); return r;");
  let r; for (let k = 0; k < 400; k++) r = run(odd);
  print(f, r.map(show).join(" "));
}
for (const f of two) {
  const run = new Function("a", "y", "let s = []; for (let i = 0; i < a.length; i++) s.push(Math." + f + "(a[i], y)); return s;");
  const rev = new Function("a", "y", "let s = []; for (let i = 0; i < a.length; i++) s.push(Math." + f + "(y, a[i])); return s;");
  let r = [];
  for (let k = 0; k < 400; k++) for (const y of [2, 0.5, -1, 3, 0, NaN, Infinity]) { const u = run(odd, y), v = rev(odd, y); if (k == 399) r.push(u.map(show).join(" "), v.map(show).join(" ")); }
  print(f, r.join("\n"));
}
// Values that live over the calls, in many registers, and operands in each other's place.
function many(x, y) {
  let a = x + 1, b = x * 2, c = y - 3, d = x * y, e = x - y, f = y * y, g = a + b, h = c * d, k = e + f, l = 7, s = 0;
  for (let i = 0; i < 20; i++) {
    s += Math.pow(x, y) + Math.pow(y, x) + Math.atan2(a, b) + Math.atan2(b, a) + Math.sin(c) + x ** 3 + (y + i) ** 1.5;
    l += i; a += g; b -= h; c += k;
  }
  return [s, a, b, c, d, e, f, g, h, k, l].join();
}
let m; for (let i = 0; i < 2000; i++) m = many(1.25, 2.5); print(m);
// Operands that are no numbers.
let calls = 0; const o = { valueOf() { calls++; return 0.25; } };
function mixed(v) { return Math.sin(v) + Math.pow(v, 2) + v ** 3 + Math.round(v); }
let z = 0; for (let i = 0; i < 3000; i++) z += mixed(i % 3 == 0 && i > 1500 ? o : i % 7 == 0 && i > 2000 ? "0.5" : 0.75); print(z, calls);
try { mixed(Symbol()); } catch (e) { print(e.name); } try { mixed(1n); } catch (e) { print(e.name); }
// Replaced later.
function hyp(v) { return Math.tanh(v); } for (let i = 0; i < 3000; i++) hyp(i); const old = Math.tanh; Math.tanh = () => "mine"; print(hyp(1)); Math.tanh = old; print(hyp(1));
