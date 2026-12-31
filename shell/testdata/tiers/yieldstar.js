// yield* through the short ways of jSlowOpt: generators that end at once, other iterators, results that are odd.
var out = [];
function* quiet(o) { o.n++ }
function* one(o) { var x = yield o.n; return x }
function* two() { try { yield 1; yield 2 } finally { out.push("fin") } }
function* outer(k, o) { var r = 0; for (var i = 0; i < k; i++) { yield* quiet(o); r += (yield* one(o)) || 0 } return r }
var o = { n: 0 };
for (var rep = 0; rep < 300; rep++) { var g = outer(20, o), s = 0, st = g.next(); while (!st.done) { s += st.value; st = g.next(1) } out[0] = s + ":" + st.value + ":" + o.n }
// yield* of things that are no generators
var fake = { [Symbol.iterator]() { var i = 0; return { next(v) { return i < 3 ? { value: i++ + (v || 0), done: false } : { get done() { return true }, value: "end" } }, return(v) { out.push("ret"); return { done: true, value: v } } } } };
function* w(it) { var r = yield* it; return r }
for (var rep = 0; rep < 300; rep++) out[1] = [...w(fake)].join() + String(w([7, 8]).next().value) + [...w("ab")].join("");
var g2 = w(fake); g2.next(); out.push(JSON.stringify(g2.return(5)));
// throw and return through yield*
function* w2() { return yield* two() }
for (var rep = 0; rep < 300; rep++) { var g3 = w2(); g3.next(); var r3 = g3.return(9); }
out.push(JSON.stringify(r3), out.filter(x => x === "fin").length >= 300);
out = out.filter(x => x !== "fin");
var g4 = w2(); g4.next(); try { g4.throw(new Error("boom")) } catch (e) { out.push(e.message) }
// results that are no objects, next that is replaced
function* w3() { yield* { [Symbol.iterator]() { return { next() { return 5 } } } } }
try { w3().next() } catch (e) { out.push(e.constructor.name) }
var GP = Object.getPrototypeOf(quiet).prototype, oldNext = GP.next, calls = 0;
GP.next = function (v) { calls++; return oldNext.call(this, v) };
var g5 = outer(3, o); while (!g5.next(2).done); out.push(calls > 0);
GP.next = oldNext;
var IP = Object.getPrototypeOf(GP), oldIt = IP[Symbol.iterator];
IP[Symbol.iterator] = function () { out.push("iter"); return oldIt.call(this) };
var g6 = outer(1, o); while (!g6.next(2).done); IP[Symbol.iterator] = oldIt;
// for-of and spread over generators and other iterables after the changes
function* range(n) { for (var i = 0; i < n; i++) yield i }
var tot = 0; for (var rep = 0; rep < 300; rep++) { for (var x of range(10)) tot += x; tot += Math.max(...new Map([[1, 2], [3, 4]]).keys()); for (var [k, v] of new Map([[1, 2]])) tot += v; for (var c of new Set("abc")) tot += c.length }
out.push(tot);
print(out.join("\n"));
