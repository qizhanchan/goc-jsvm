// Methods of one prototype called on objects of several shapes, and characters that may not be there.
class P { constructor(k) { if (k & 1) { this.a = 1; this.b = 2; } else { this.b = 2; this.a = 1; } if (k & 2) this.c = 3; this.pos = 0; this.s = "ab,\u4e00\ud83d\ude00c"; }
  sum() { return this.a * 10 + this.b; } more(x) { return this.sum() + x; } twice(x) { let r = this.more(x); return r + this.more(x + 1); }
  scan() { let n = 0; while (this.pos < this.s.length) { const ch = this.s.charCodeAt(this.pos); if (ch === 44 || ch === 0x4e00) n += 100; else if (ch > 0xd7ff && ch < 0xdc00) n += this.s.codePointAt(this.pos++); else n += ch; this.pos++; } this.pos = 0; return n; }
  peek(i) { const ch = this.s.charCodeAt(i); return ch === 97 ? "a" : ch !== ch ? "none" : ch >= 98 ? "more" : "less"; }
  point(i) { const c = this.s.codePointAt(i); return c === undefined ? "none" : c === 97 ? "a" : c; }
}
const all = [0, 1, 2, 3].map(k => new P(k)); let t = 0;
for (let i = 0; i < 6000; i++) { const p = all[i & 3]; t += p.twice(i & 7) + p.scan(); } print(t);
let seen = {}; function note(x) { seen[x] = (seen[x] || 0) + 1; }
for (let i = 0; i < 6000; i++) { const p = all[i & 3]; note(p.peek(i % 3)); note(p.point(i % 2)); }
for (let i = 0; i < 6000; i++) { const p = all[i & 3]; note(p.peek(i % 9 - 1)); note(p.point(i % 9 - 1)); } print(JSON.stringify(seen));
// The method is replaced, hidden by an own one, removed.
function run(p) { return p.sum(); } let r = 0; for (let i = 0; i < 6000; i++) r += run(all[i & 3]); print(r);
const old = P.prototype.sum; P.prototype.sum = function () { return 1; }; print(all.map(run).join()); P.prototype.sum = old; print(all.map(run).join());
for (let i = 0; i < 3000; i++) r += run(all[i & 3]); all[2].sum = () => -1; print(all.map(run).join()); delete all[2].sum; print(all.map(run).join());
delete P.prototype.sum; try { run(all[1]); } catch (e) { print(e.name); } Object.prototype.sum = () => "far"; print(all.map(run).join()); delete Object.prototype.sum; P.prototype.sum = old; print(all.map(run).join());
// Ropes and slices.
function code(s, i) { return s.charCodeAt(i) + 1; } let u = 0; for (let i = 0; i < 5000; i++) { const a = "abcdefghijklmnop" + i, b = a.slice(2, 16) + "z"; u += code(a, i & 15) + code(b, i & 7) + code(a.slice(1), 3); } print(u, code("", 0), code("a", -1), code("a", 4294967296));
