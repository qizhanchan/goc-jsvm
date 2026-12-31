// A regular expression literal that only built-in functions get to work with is not copied by the second tier
// (regexps in opt_escape.goc): identity, state and what script sees of it must stay those of a fresh object.
function scan(s, re) { return s.match(re) }
function lexish(str) { var n = 0, m; for (var i = 0; i < 50; i++) { if (m = scan(str, /^#(x*)/)) n += 1; else if (m = scan(str, /^([a-z]+)(\d)?/)) n += m[0].length + (m[2] === undefined ? 100 : 0); } return n }
var out = [];
for (var i = 0; i < 3000; i++) out[0] = lexish("abc def");
// receiver changes kind: deopt with the literal live
function t2(s) { return scan(s, /b+/) }
for (var i = 0; i < 3000; i++) t2("abbbc");
Number.prototype.match = String.prototype.match; out.push(String(t2(new String("xbbx"))), String(t2(12345)), String(t2("zz")));
// identity and state of what escapes
function mk() { return /a/ }
function t3() { var a = mk(), b = mk(); a.lastIndex = 3; return (a === b) + ":" + b.lastIndex + ":" + a.test("a") }
for (var i = 0; i < 3000; i++) out[4] = t3();
// used by test and also escaping
var keep = [];
function t4(s, k) { var r = /q(u)/; if (k) keep.push(r); return r.test(s) }
for (var i = 0; i < 3000; i++) t4("qu", false);
out.push(t4("qu", true), keep[0] instanceof RegExp, keep[0].source);
function t5(s) { return /x(y)/.exec(s) }
for (var i = 0; i < 3000; i++) t5("axy");
out.push(String(t5("axy")), String(t5("a")), String(t5({ toString() { return "xyxy" } })));
function t6(s) { return s.replace(/o/, "0") + s.search(/l+/) }
for (var i = 0; i < 3000; i++) t6("hello");
out.push(t6("hello"), t6("xyz"));
// script gets to see it: must be a copy, each time another
var seen = [];
function t7(s) { return scan(s, /k/) }
for (var i = 0; i < 3000; i++) t7("ok");
var oldExec = RegExp.prototype.exec;
RegExp.prototype.exec = function (s) { seen.push(this); this.mark = seen.length; return oldExec.call(this, s) };
out.push(String(t7("ok")), String(t7("ok")), seen.length, seen[0] !== seen[1], seen[0].mark, seen[1].mark, String(t5("xy")), /k/.test("k"), seen.length);
RegExp.prototype.exec = oldExec;
out.push(String(t7("ok")), seen.length, /k/.mark);
// Symbol.match replaced
var oldM = RegExp.prototype[Symbol.match];
RegExp.prototype[Symbol.match] = function (s) { seen.push(this); return "M" + s };
out.push(t7("ok"), seen[seen.length - 1] instanceof RegExp, seen[seen.length - 1] !== seen[seen.length - 2]);
RegExp.prototype[Symbol.match] = oldM;
// own match on the receiver
function t8(o) { return o.match(/zz/) }
for (var i = 0; i < 3000; i++) t8("azz");
var got; out.push(t8({ match(r) { got = r; r.own = 1; return 7 } }), got.own, String(t8("zz")), /zz/.own);
// toString of the argument takes exec away while test runs
function t9(x) { return /w/.test(x) }
for (var i = 0; i < 3000; i++) t9("w");
var leaked;
out.push(t9({ toString() { RegExp.prototype.exec = function (s) { leaked = this; this.bad = 1; return null }; return "w" } }));
RegExp.prototype.exec = oldExec;
out.push(t9("w"), leaked.bad, /w/.bad, t9("w"));
// exception inside: state with a literal
function t10(x) { try { return scan(x, /e/) } catch (e) { return "caught " + e } }
for (var i = 0; i < 3000; i++) t10("e");
var bad = new String("e"); bad.toString = function () { throw 5 }; out.push(String(t10(bad)), String(t10("e")), String(t10(null)).slice(0, 16));
// global ones are not shared
function t11(s) { var r = /a/g; r.test(s); return r.lastIndex }
for (var i = 0; i < 3000; i++) t11("aa");
out.push(t11("aaa"));
function t12(s, r) { r = r || /d(e)/; return s.match(r) }
for (var i = 0; i < 3000; i++) t12("de");
out.push(String(t12("de")), String(t12("de", /e/)));
// arguments object with a literal in it
function inner(s, re) { return arguments.length + ":" + arguments[1].source + ":" + re.test(s) }
function t13(s) { return inner(s, /g+/) }
for (var i = 0; i < 3000; i++) t13("gg");
out.push(t13("gg"));
print(out.join("\n"));
// f.arguments while the literal is not made
var out2 = [];
function inner2(s, re) { return s.match(re) }
function t14(s) { return inner2(s, /h(i)/) }
for (var i = 0; i < 3000; i++) t14("hi");
var sneaky = new String("hi"); var g1, g2;
sneaky.toString = function () { g1 = inner2.arguments[1]; g2 = inner2.arguments[1]; g1.lastIndex = 9; return "hi" };
out2.push(String(t14(sneaky)), g1 instanceof RegExp, g1.source, g1.lastIndex, String(t14("hi")), /h(i)/.lastIndex);
print(out2.join("\n"));
