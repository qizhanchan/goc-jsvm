// A heap with something of every shape the marker knows: trees, long arrays,
// chains, closures, maps, weak tables, ropes, accessors, buffers. It is changed
// between collections; the sums tell whether anything was lost.
const out = globalThis.print || console.log;
function tree(d) { return d ? { l: tree(d - 1), r: tree(d - 1), v: [d, { d }], f: () => d } : null; }
function sum(t) { return t ? t.v[0] + t.v[1].d + t.f() + sum(t.l) + sum(t.r) : 0; }
const wm = new WeakMap(), ws = new WeakSet(), refs = [];
const maps = new Map(), sets = new Set(), long = [], kept = [];
for (let i = 0; i < 70000; i++) long.push(i % 7 ? i : { i });
let chain = null;
for (let i = 0; i < 20000; i++) chain = { next: chain, i };
class Box { #v; constructor(v) { this.#v = v; } get v() { return this.#v; } }
for (let r = 0; r < 24; r++) {
	const t = tree(8);
	kept.push(t);
	if (kept.length > 5) kept.shift();
	wm.set(t, { a: tree(4), next: { key: t.l } });
	wm.set(t.l, new Box(tree(3)));
	ws.add(t.r);
	refs.push(new WeakRef(t));
	maps.set("k" + r, t.l);
	maps.set(t.r, "x".repeat(20) + r);
	sets.add({ r });
	if (r % 3 == 0) maps.delete("k" + (r >> 1));
	for (let i = 0; i < 700; i++) long[(i * 997 + r) % long.length] = { i: r, s: "a" + i + r, b: i % 100 ? 0 : new Uint8Array(100).fill(r) };
	const o = {};
	Object.defineProperty(o, "x", { get: () => t.v[0] + r });
	kept[0].acc = o;
	long.length -= 500;
}
let x = 0;
for (const t of kept) x += sum(t) + sum(wm.get(t).a) + sum(wm.get(wm.get(t).next.key).v) + (ws.has(t.r) ? 1 : 0) + (t.acc ? t.acc.x : 0);
out(x);
x = 0;
for (const [k, v] of maps) x += typeof k === "string" ? sum(v) : sum(k) + v.length;
out(x, maps.size);
x = 0;
for (const s of sets) x += s.r;
out(x, sets.size);
x = 0;
for (const e of long) x += typeof e === "number" ? e : e.i + (e.s ? e.s.length + (e.b ? e.b[99] : 0) : 0);
out(x, long.length);
x = 0;
for (let c = chain; c; c = c.next) x += c.i;
out(x);
out(refs.slice(-3).every((r) => r.deref() === undefined || r.deref().v[0] === 8));
