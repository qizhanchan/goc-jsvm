// A prototype changes after a load has seen several classes, and the function is compiled
// before it sees them all again: what was found before must not count.
var src = `
class S { m() { return 1 } get g() { return 10 } } class A extends S { m() { return 2 } } class B extends A { m() { return 3 } get g() { return 30 } } class C extends S { m() { return 4 } }
S.prototype.v = 5; B.prototype.v = 6;
var l = [new S, new A, new B, new C];
function sum(l) { var s = 0; for (var i = 0; i < l.length; i++) { var o = l[i]; s += o.m() * 10000 + o.v * 100 + o.g } return s }
var r = 0; for (var i = 0; i < N; i++) r = sum(l);
delete B.prototype.m; delete B.prototype.v; delete B.prototype.g;
// As long in the same call, without the others to tell the cache.
var one = [l[0], l[1], l[3]], out = [r];
for (i = 0; i < K; i++) r = sum(one);
out.push(r, sum(l)); for (i = 0; i < 300; i++) r = sum(l); out.push(r);
return out.join()`;
var seen = {};
for (var n of [1, 5, 20, 300, 3000]) for (var k of [1, 30, 300, 1000, 3000, 9000]) {
  var x; try { x = new Function("N", "K", src)(n, k) } catch (e) { x = "" + e }
  seen[x] = (seen[x] || 0) + 1;
}
print(JSON.stringify(seen));
