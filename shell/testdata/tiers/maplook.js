// get and has of Map and Set in place (hashLook), and toLowerCase without a frame (jLower): every kind of key.
var out = [];
var big = 2n ** 70n, sym = Symbol("s"), o1 = {}, o2 = [];
var keys = [0, -0, 1, -1, 2147483647, -2147483648, 1.5, NaN, Infinity, 4294967296, "a", "b", "value", "va" + "lue".slice(0), "", undefined, null, true, false, sym, o1, o2, big, 2n ** 70n, 10n, "10", 10];
var m = new Map(), s = new Set();
for (var i = 0; i < keys.length; i++) { m.set(keys[i], i); s.add(keys[i]) }
for (var i = 0; i < 300; i++) { m.set(i * 7, "n" + i); m.set("k" + i, i); if (i % 3 == 0) s.add("k" + i) }
m.delete(14); m.delete("k5"); s.delete("k9");
function get(m, k) { return m.get(k) }
function has(m, k) { return m.has(k) }
function shas(s, k) { return s.has(k) }
var probes = keys.concat([14, 21, 2100, 2093, 7.0, 3.5, "k5", "k6", "k" + 299, "k300", {}, [], Symbol("s"), 0n, 2n ** 70n + 1n, "val" + "ue", String.fromCharCode(97), -0.0, 0 / 0]);
for (var r = 0; r < 400; r++) {
  var acc = [];
  for (var i = 0; i < probes.length; i++) acc.push(String(get(m, probes[i])) + has(m, probes[i]) + shas(s, probes[i]));
  if (r == 0 || r == 399) out.push(acc.join(" "));
}
// not a Map: subclass, wrong receiver, changed prototype method
class M2 extends Map { }
var m2 = new M2([[1, 2], ["x", 3]]);
for (var i = 0; i < 2000; i++) out[2] = get(m2, 1) + get(m2, "x") + String(get(m2, 5));
try { get({ get: Map.prototype.get }, 1) } catch (e) { out.push(e.constructor.name) }
out.push(get({ get(k) { return k + 1 } }, 1));
var wm = new WeakMap([[o1, 5]]); out.push(get(wm, o1), has(wm, o2));
function lower(s) { return s.toLowerCase() }
for (var i = 0; i < 2000; i++) out[7] = lower("AbC") + lower("abc") + lower("ÀÉ") + lower("") + lower("İ").length;
out.push(lower({ toLowerCase() { return 9 } }));
try { String.prototype.toLowerCase.call(null) } catch (e) { out.push(e.constructor.name) }
function lower2(x) { return String.prototype.toLowerCase.call(x) }
for (var i = 0; i < 2000; i++) lower2("Q");
out.push(lower2(12), lower2({ toString() { return "ZZ" } }));
Number.prototype.toLowerCase = String.prototype.toLowerCase;
out.push(lower(77), lower(new String("XY")));
print(out.join("\n"));
