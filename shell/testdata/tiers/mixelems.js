// One place that sees plain arrays and typed ones, and sums of uint32 that are cut to 32 bits.
const out = globalThis.print || console.log;
const show = (x) => Object.is(x, -0) ? "-0" : String(x);
function sum(a, n) { let s = 0; for (let i = 0; i < n; i++) s = s + a[i] | 0; return s; }
function first(a, i) { return a[i]; }
function add(a, i, x) { return a[i] + x; }
function put(a, i, x) { a[i] = x | 0; return a[i]; }
function rot(b, n) {
	let h = 1;
	for (let c = 0; c < n; c++) {
		let d = b[c & 15], e = b[c + 1 & 15];
		d = b[c & 15] = (d >>> 7 ^ d >>> 18 ^ d >>> 3 ^ d << 25) + (e >>> 17 ^ e << 15) + b[c & 15] + b[c + 9 & 15] | 0;
		h = h + d + (h >>> 6 ^ h << 26) | 0;
	}
	return h >>> 0;
}
function chain(a, i) { const x = a[i], y = a[i + 1]; const s = x + y; const lo = s | 0; return [s, lo, s >>> 0, x - y, (x - y) | 0, x * 3 | 0, x >>> 1, (x >>> 0) + 1, (x >>> 1) + (y >>> 31) | 0]; }
const words = [0x80000000, 0xffffffff, 1, 2, 0x7fffffff, 0xdeadbeef, 5, 6, 7, 8, 9, 10, 11, 12, 13, 0xfffffffe];
const ints = words.map((x) => x | 0);
const kinds = [Int8Array, Uint8Array, Int16Array, Uint16Array, Int32Array, Uint32Array, Float32Array, Float64Array, Uint8ClampedArray];
for (const T of kinds) {
	// Functions of their own for each type: the second one that is seen would spoil the first.
	const fs = [sum, first, add, put, rot, chain].map((f) => (0, eval)("(" + f + ")"));
	const [sumT, firstT, addT, putT, rotT, chainT] = fs;
	let r = 0;
	for (let k = 0; k < 400; k++) {
		const t = new T(ints), p = ints.slice();
		r = r + sumT(t, 16) + sumT(p, 16) | 0;
		r = r + firstT(t, k & 15) + firstT(p, k & 15) | 0;
		r = r + addT(t, k & 15, 1) + addT(p, k & 15, 1) | 0;
		r = r + putT(t, k & 15, k * 77777777) + putT(p, k & 15, k * 77777777) | 0;
		r = r + rotT(t, 64) + rotT(p, 64) | 0;
		r = r + chainT(t, k % 15).reduce((a, b) => a + b) + chainT(p, k % 15).reduce((a, b) => a + b) | 0;
	}
	out(T.name, r, chainT(new T(ints), 0).join(), chainT(ints, 0).join());
	// Now what the guesses were not made for.
	const odd = [-0, 0.5, 2 ** 40 - 5, 2 ** 47, -(2 ** 47), 2 ** 53, NaN, Infinity, "7", null, undefined, , {}, -(2 ** 31), 2 ** 32];
	const fresh = () => (0, eval)("(" + first + ")");
	for (let i = 0; i < odd.length + 2; i++) {
		const f = fresh();
		for (let k = 0; k < 300; k++) f(k & 1 ? ints : new T(ints), k & 15);
		out(i, show(f(odd, i)), show(f(new T(ints), 99)), show(f(new T(ints), -1)), show(f(ints, -1)), show(f("abc", 1)));
	}
	out(chainT([2 ** 40 + 3, -5], 0).join(), chainT([-0, -0], 0).map(show).join(), chainT([0.5, 0.75], 0).join());
	const fz = Object.freeze(ints.slice());
	out(putT(fz, 1, 5), putT(new T(4), 9, 1), putT([1, , 3], 1, 7), putT([1], 3, 8));
}
