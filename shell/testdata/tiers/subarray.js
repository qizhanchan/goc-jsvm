// Classes derived from Array, and constructors that return something.
function show(a) { return a.constructor.name + ":" + Object.prototype.toString.call(a) + Array.isArray(a) + a.length + "[" + Array.from(a, (x, i) => i in a ? String(x) : "hole").join() + "]" + Object.keys(a).filter(k => isNaN(k)); }
class A extends Array { }
class B extends A { constructor(n) { super(n); this.tag = "b"; } get twice() { return this.length * 2; } }
class C extends Array { constructor(...a) { super(...a); } }
class M extends A { constructor(r, c) { if (arguments.length === 1) return new Array(r); super(r); for (let i = 0; i < r; i++) this[i] = new Array(c).fill(i); this.rows = r; return this; } }
class N extends Array { constructor(n) { super(n); return n & 1 ? { odd: n } : undefined; } }
const kinds = [n => new A(n), n => new B(n), n => new C(n), n => new M(n, 2), n => new M(n), n => new N(n), n => new A(), n => new C(1, 2, n), n => new B("x" + n), n => new A(n + 0.5 > 1e9 ? 1 : 2.0)];
for (const k of kinds) { let last = ""; for (let i = 0; i < 1500; i++) { const a = k(i % 5); if (i % 500 == 499) last += show(a) + (a.twice || ""); } print(last); }
for (const bad of [-1, 1.5, 2 ** 32, NaN]) { try { new B(bad); print("made"); } catch (e) { print(e.name); } }
print(new A(2 ** 21).length, new A(5).map(x => x) instanceof A, new B(3).concat([1]).constructor.name);
// new.target that is not the class itself.
function make(T, n) { return Reflect.construct(B, [n], T); } class D extends B { } for (let i = 0; i < 1500; i++) make(i % 3 ? B : D, 2); print(show(make(D, 2)), show(make(function F() { }, 2)));
// The superclass changes.
class P1 { constructor() { this.p = 1; } } class P2 { constructor() { this.p = 2; } } class Q extends P1 { constructor() { super(); this.q = this.p; } } let q = 0;
for (let i = 0; i < 1500; i++) q += new Q().q; Object.setPrototypeOf(Q, P2); for (let i = 0; i < 1500; i++) q += new Q().q; Object.setPrototypeOf(Q, Array); print(q, show(new Q()));
class S extends Array { constructor(n) { super(n); } } for (let i = 0; i < 1500; i++) new S(1); Object.defineProperty(S, "extra", { value: 1 }); print(show(new S(2)));
// Ordinary constructors with values.
function R(x) { this.a = 1; return x; } function T(x) { this.a = 2; if (x) return { b: x }; } function U() { this.a = 3; return this; }
let r = 0; const vals = [{ a: 5 }, 7, null, undefined, "s", [9]];
for (let i = 0; i < 3000; i++) { r += new T(i & 1).a || 0; r += new U().a; r += new R(vals[0]).a; } print(r);
for (let i = 0; i < 3000; i++) r += new R(vals[i % 6]).a || 0; print(r, vals.map(v => JSON.stringify(new R(v))).join());
class V extends U { constructor(x) { super(); return x; } } let v = 0; for (let i = 0; i < 3000; i++) v += new V(i < 2000 ? undefined : { a: 10 }).a; print(v); try { for (let i = 0; i < 100; i++) new V(1); } catch (e) { print(e.name); }
class W extends U { constructor(x) { if (x) super(); } } for (let i = 0; i < 1500; i++) new W(1); try { new W(0); } catch (e) { print(e.name); }
