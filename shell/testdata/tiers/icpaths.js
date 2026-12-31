// Property accesses that the stubs do themselves: setters, numbers as receivers, the first property outside of an
// object, lengths of arrays; and == of ints and of objects.
const out = globalThis.print || console.log;
class P { constructor() { this._v = 0; this.n = 0; } get v() { return this._v; } set v(x) { if (x === 13) throw new RangeError("no " + x); this._v = x; this.n++; return 99; } }
class Q extends P { }
function store(o, x) { return o.v = x; }
let s = 0, caught = 0;
const old = new P();
for (let i = 0; i < 3000; i++) {
	const o = i % 3 ? new P() : i % 2 ? new Q() : old;
	try { s += store(o, i % 700); } catch (e) { caught++; s += e.message.length; }
	s += o.v + o.n;
	store(old, { i });
	s += old.v.i;
}
out(s, caught);
Object.defineProperty(P.prototype, "v", { set(x) { this._v = x * 2; }, get() { return this._v; }, configurable: true });
s = 0;
for (let i = 0; i < 500; i++) { const o = new P(); store(o, i); s += o.v; }
out(s);
function strict(o) { "use strict"; o.v = 1; }
Object.defineProperty(P.prototype, "v", { get() { return 5; }, set: undefined, configurable: true });
for (let i = 0; i < 300; i++) { try { strict(new P()); s++; } catch (e) { if (i == 299) out(e.message); } }
out(s);
// Numbers.
function flag(x) { return x.isMatrix; }
function call(x) { return x.twice(); }
function kind(x) { return x.kind; }
s = 0;
const vals = [1, 1.5, -0, NaN, { isMatrix: 7 }, "s", true, 1e300, Symbol.iterator, 5n];
for (let i = 0; i < 3000; i++) { const r = flag(vals[i % vals.length]); s += r === undefined ? 1 : r; }
out(s);
Number.prototype.isMatrix = 3;
for (let i = 0; i < 3000; i++) { const r = flag(vals[i % vals.length]); s += r === undefined ? 1 : r; }
out(s);
delete Number.prototype.isMatrix;
out(flag(3), flag(2.5));
Number.prototype.twice = function () { "use strict"; return this * 2; };
Object.defineProperty(Number.prototype, "kind", { get() { "use strict"; return typeof this; }, configurable: true });
s = 0;
for (let i = 0; i < 2000; i++) s += call(i & 1 ? i : i + 0.25);
out(s, kind(4), kind(4.5));
Object.defineProperty(Number.prototype, "kind", { get() { return typeof this; }, configurable: true });
for (let i = 0; i < 500; i++) kind(i);
out(kind(4), kind(4.5));
for (const x of [null, undefined]) try { flag(x); } catch (e) { out(e.message); }
// Constructors whose objects get more properties later on.
function Node(t) { this.type = t; this.start = 0; }
function finish(n, i) { n.end = i; n.loc = { i }; n.range = [i]; if (i % 5 == 0) { n.body = i; n.id = "x" + i; if (i % 10 == 0) n.params = [n.body]; } return n; }
const nodes = [];
for (let i = 0; i < 3000; i++) nodes.push(finish(new Node("t" + i % 4), i));
s = 0;
for (const n of nodes) s += n.end + n.loc.i + n.range[0] + (n.body || 0) + (n.params ? n.params[0] : 0) + n.type.length;
out(s, Object.keys(nodes[0]).join(), Object.keys(nodes[7]).join(), JSON.stringify(nodes[20]));
class M extends Array { constructor(n) { super(n); this.rows = n; this.cols = 2; } }
s = 0;
for (let i = 0; i < 2000; i++) { const m = new M(3); m[0] = i; s += m.rows + m.cols + m.length + m[0]; }
out(s);
// Lengths.
function cut(a, n) { a.length = n; return a.length; }
s = 0;
for (let i = 0; i < 2000; i++) { const a = [1, 2, 3, i]; s += cut(a, i % 6) + a.length + (a[2] || 0) + (3 in a ? 1 : 0); }
out(s);
const fz = Object.freeze([1, 2, 3]), sl = Object.seal([1, 2, 3]);
out(cut(fz, 0), cut(sl, 1), sl.join());
for (const bad of [-1, 1.5, "x", 2 ** 32]) try { cut([1], bad); } catch (e) { out(e.name, e.message); }
out(cut([1, 2, 3], "2"), cut([1, 2], { valueOf: () => 1 }));
(function () { "use strict"; try { fz.length = 1; } catch (e) { out(e.message); } })();
// Equality.
function eq(a, b) { return a == b; }
function ne(a, b) { return a != b ? 1 : 0; }
const f = (0, eval)("(" + eq + ")"), g = (0, eval)("(" + eq + ")"), h = (0, eval)("(" + ne + ")");
s = 0;
const objs = [{}, [], () => 1, new P()];
for (let i = 0; i < 3000; i++) { s += f(i % 7, i % 3) ? 1 : 0; s += g(objs[i % 4], objs[i % 3]) ? 1 : 0; s += h(objs[i % 4], objs[i & 1]); }
out(s, f(1.5, 1.5), f("1", 1), f(null, undefined), f(NaN, NaN), f(-0, 0), g(null, undefined), g([1], 1), g({}, null), g({ toString: () => "a" }, "a"), h([2], "2"), h(null, 0));
