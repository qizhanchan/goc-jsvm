// Getters that are defined again, on objects of every kind; code that relies on prototypes sees it.
const out = globalThis.print || console.log;
const mk = (k) => ({ get() { return k; }, configurable: true, enumerable: true });
function read(o) { return o.foo; }
function own(o) { return o.map; }
const protos = { Symbol: [Symbol.prototype, Symbol("a")], BigInt: [BigInt.prototype, 5n], String: [String.prototype, "s"], Number: [Number.prototype, 7], Boolean: [Boolean.prototype, true], Array: [Array.prototype, [1]], Function: [Function.prototype, read] };
for (const n in protos) {
	const [p, v] = protos[n];
	const f = (0, eval)("(" + read + ")");
	let s = 0;
	for (let r = 0; r < 6; r++) {
		Object.defineProperty(p, "foo", mk(r));
		for (let i = 0; i < 300; i++) s += f(v);
	}
	delete p.foo;
	out(n, s, f(v));
}
// Objects with a getter of their own, in between calls of methods.
class A { constructor() { this.n = 1; } get() { return this.n; } }
class B extends A { constructor() { super(); this.m = 2; } both() { return this.get() + this.m; } }
let s = 0;
const holders = [];
for (let r = 0; r < 300; r++) {
	const h = { a: 1 };
	Object.defineProperty(h, "map", mk(r));
	s += own(h);
	Object.defineProperty(h, "map", mk(-r));
	s += 2 * own(h);
	holders.push(h);
	const b = new B();
	for (let i = 0; i < 20; i++) s += b.both();
}
out(s, holders.reduce((x, h) => x + own(h), 0));
// Such an object becomes a prototype; after that its getters are seen through others.
const top = { x: 0 };
Object.defineProperty(top, "map", mk(1));
Object.defineProperty(top, "map", mk(2));
const under = Object.create(top);
s = 0;
for (let r = 0; r < 8; r++) {
	for (let i = 0; i < 300; i++) s += own(under);
	Object.defineProperty(top, "map", mk(r * 10));
}
out(s, own(under));
const e = new Error("x");
for (let r = 0; r < 5; r++) { Object.defineProperty(e, "map", mk(r)); out(own(e)); }
const under2 = Object.create(e);
for (let r = 0; r < 5; r++) { Object.defineProperty(e, "map", mk(r)); out(own(under2)); }
// The same shape with and without a method toJSON.
const t = (f) => { const o = { a: 1 }; o.toJSON = f; return o; };
out(JSON.stringify([t(undefined), t(() => 5), t(undefined), t(() => 6)]));
const g = (f) => Object.defineProperty({ a: 1 }, "toJSON", { get: f, configurable: true });
out(JSON.stringify([g(() => undefined), g(() => () => 5), g(() => undefined)]));
// Species, by way of the constructor.
const sp = Object.getOwnPropertyDescriptor(Array, Symbol.species);
const len = () => { let n = 0; for (let i = 0; i < 300; i++) n += [1, 2].map((x) => x) instanceof Array ? 1 : 0; return n; };
out(len());
Object.defineProperty(Array, Symbol.species, { get: () => Object, configurable: true });
out(len());
Object.defineProperty(Array, Symbol.species, { get: () => Array, configurable: true });
out(len());
Object.defineProperty(Array, Symbol.species, sp);
// A global that is a getter.
function glob() { return gfoo; }
for (let r = 0; r < 4; r++) { Object.defineProperty(globalThis, "gfoo", mk(r)); let n = 0; for (let i = 0; i < 300; i++) n += glob(); out(n); }
