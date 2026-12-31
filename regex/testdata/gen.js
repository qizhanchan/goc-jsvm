// Records V8's results for hand-written and random patterns:
//   d8 regex/testdata/gen.js > regex/testdata/golden.txt
//   d8 regex/testdata/gen.js -- 20000 7 > /tmp/more.txt     (count, seed)
// Lines: pattern, flags, then either "!message" or subject, lastIndex and
// "null" or the indices "start,end;…", separated by tabs. Units outside
// printable ASCII are \uXXXX, a backslash is doubled. An empty pattern field repeats
// the pattern before.
const count = +(arguments[0] || 2500);
let seed = +(arguments[1] || 2);
function rnd(n) {
  seed = (Math.imul(seed, 1103515245) + 12345) >>> 0;
  return ((seed >>> 8) ^ (seed >>> 20)) % n;
}
const pick = a => a[rnd(a.length)];
function esc(s) {
  let o = "";
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    o += c === 92 ? "\\\\" : c < 32 || c > 126 ? "\\u" + c.toString(16).padStart(4, "0") : s[i];
  }
  return o;
}
function record(source, flags, subjects) {
  source = source || "(?:)";
  let re;
  try {
    re = new RegExp(source, flags + "d");
  } catch (e) {
    let m = e.message;
    const head = "Invalid regular expression: /";
    if (!m.startsWith(head)) throw new Error(m);
    const cut = "/" + [...flags + "d"].sort().join("") + ": ";
    m = m.slice(m.lastIndexOf(cut) + cut.length);
    print(esc(source) + "\t" + flags + "\t!" + m);
    return;
  }
  let head = esc(source) + "\t" + flags;
  for (let [s, at] of subjects) {
    re.lastIndex = at;
    const m = re.exec(s);
    let r = "null";
    if (m) r = m.indices.map(p => p ? p[0] + "," + p[1] : "-").join(";");
    if (m && m.indices.groups)
      r += "|" + Object.keys(m.indices.groups).map(k => esc(k) + "=" + (m.indices.groups[k] || "-")).join(";");
    if (!/[gy]/.test(flags)) at = 0;
    print(head + "\t" + esc(s) + "\t" + at + "\t" + r);
    head = "\t";
  }
}

const all = s => [[s, 0]];
const many = (...s) => s.map(x => [x, 0]);
const E = "\u{1F600}", FAM = "\u{1F468}\u200D\u{1F469}\u200D\u{1F467}", FLAG = "\u{1F1E8}\u{1F1ED}";
const hand = [
  // Basics.
  ["", "", many("", "abc")], ["abc", "", many("xxabcx", "ab")], ["a|ab", "", many("abc")],
  ["((a)|(ab))((c)|(bc))", "", many("abc")], ["a[a-z]{2,4}", "", many("abcdefghi")], ["a[a-z]{2,4}?", "", many("abcdefghi")],
  ["(aa|aabaac|ba|b|c)*", "", many("aabaac")], ["(z)((a+)?(b+)?(c))*", "", many("zaacbbbcac")],
  ["(a*)*", "", many("b", "aa")], ["(?=(a*))a*b\\1", "", many("baaabac")], ["(.*?)a(?!(a+)b\\2c)\\2(.*)", "", many("baaabaac")],
  ["(?:a*)?", "", many("")], ["(a*)?", "", many("", "b")], ["(?:(a)|b)*", "", many("ab", "aab")], ["(a?)*?b", "", many("aab")],
  ["(\\2a)(\\1)", "", many("aa")], ["\\1(a)", "", many("aa")], ["(a\\1)", "", many("aa")], ["(?:(a)\\1|b)+", "", many("aabaa")],
  ["^(?:(\\d+)x)?\\s+(\\d+)$", "", many("12x 34", "  34")], ["^a|b$", "m", many("c\na", "x\nb\nc")],
  ["^$", "gm", [["a\n\nb", 1]]], ["\\bfoo\\b", "", many("a foo.", "afoo foo")], ["\\B.\\B", "", many("abc")],
  ["(?:){3}", "", many("a")], ["(?:a?){3}b", "", many("aab", "aaab", "aaaab")], ["(?:a|){2,3}b", "", many("ab")],
  ["(?:a??){2,3}b", "", many("aaab")], ["(a??){2,3}b", "", many("aab")], ["x{0}y", "", many("xy")], ["(x){0}y\\1", "", many("xy")],
  ["(?=(a))*a\\1", "", many("aa")], ["(?=(a)){1}a\\1", "", many("aa")], ["(?=(a))?a\\1", "", many("aa")], ["(?!(a))b\\1", "", many("b")],
  ["a{,5}", "", many("a{,5}")], ["a{2", "", many("a{2")], ["{", "", many("{")], ["}", "", many("}")], ["]", "", many("]")],
  ["x{4294967296}", "", many("xxx")], ["x{0,4294967296}y", "", many("xxxy")], ["(?:ab){2147483648,}", "", many("abab")],
  ["[^]", "", many("\n")], ["[]", "", many("a")], ["[]*a", "", many("a")], ["[^]+", "", many("a\nb")],
  // Annex B.
  ["\\1", "", many("\x01")], ["\\8", "", many("8")], ["\\9a", "", many("9a")], ["\\07", "", many("\x07")], ["\\377", "", many("\xff")],
  ["\\400", "", many(" 0")], ["\\c", "", many("\\c")], ["\\ca", "", many("\x01")], ["[\\c]", "", many("\\", "c")], ["[\\c1]", "", many("\x11")],
  ["[\\c_]", "", many("\x1f")], ["\\c1", "", many("\\c1")], ["\\x1", "", many("x1")], ["\\u12", "", many("u12")], ["\\u{41}", "", many("u".repeat(41))],
  ["\\k", "", many("k")], ["\\k<a>", "", many("k<a>")], ["[\\d-x]", "", many("-", "x")], ["[a-\\d]", "", many("-")], ["[\\s-\\d]", "", many("-")],
  ["\\a\\_\\-", "", many("a_-")], ["(?=a)+a", "", many("a")], ["(?!a){2}b", "", many("b")], ["\\p{L}", "", many("p{L}")], ["\\P", "", many("P")],
  ["[\\b]", "", many("\b")], ["[\\B]", "", many("B")], ["\\0", "", many("\0")], ["\\00", "", many("\0")], ["[\\12]", "", many("\n")], ["[\\8]", "", many("8")],
  // Lookbehind.
  ["(?<=a)b", "", many("ab", "b")], ["(?<!a)b", "", many("ab", "cb")], ["(?<=(\\d+)(\\d+))$", "", many("1053")], ["(?<=\\1(.))$", "", many("aa")],
  ["(?<=(.)\\1)b", "", many("aab", "abb")], ["(?<=([abc])+)def", "", many("abcdef")], ["(?<=a|bc)d", "", many("bcd", "ad")], ["(?<=^ab)c", "", many("abc", "xabc")],
  ["(?<=a(.\\2)b(\\1)).{4}", "", many("aabcacbc")], ["(?<=(?=(a)b)a)b", "", many("ab")], ["(?<=\\ba+)b", "", many(" aab")], ["(?<=(?<!b)a{2})c", "", many("aac", "baac")],
  ["(?<=(ab|b|a)*)c", "", many("abac")], ["(?<=a*?)b", "", many("aab")], ["(?<=\\w{3})x", "", many("abx", "abcx")], ["(?<=x(y)?)z", "", many("xyz", "xz")],
  ["(?<=[^\\s\\S]|a)", "", many("ba")], ["(?<![^x])a", "", many("ba", "xa", "a")], ["(?<=\\k<a>(?<a>.))c", "", many("bbc")],
  // Names.
  ["(?<y>\\d{4})-(?<m>\\d\\d)", "", many("on 2026-12-24")], ["(?<a>.)\\k<a>", "", many("abb")], ["\\k<a>(?<a>.)", "", many("a")],
  ["(?<a>x)|(?<a>y)", "", many("y", "x")], ["(?:(?<a>x)|(?<a>y))\\k<a>", "", many("xyy", "xx", "xy")], ["(?:(?<a>x)|(?<a>y)\\k<a>)+", "", many("xyyx", "yyxyy")],
  ["(?<𝒜>.)", "", many("a")], ["(?<\\u{1d49c}>.)", "", many("a")], ["(?<\\ud835\\udc9c>.)", "", many("a")], ["(?<$>a)(?<_\\u200c>b)", "", many("ab")],
  ["(?<b>.)(?<a>.)", "", many("xy")], ["(?<a>(?<b>.)|(?<b>..))\\k<b>", "", many("aa")],
  // Case.
  ["\\u212a", "i", many("k", "K", "\u212a")], ["\\u212a", "iu", many("k", "K")], ["[^x]", "iu", many("X", "y")], ["\\w", "iu", many("\u017f", "\u212a")],
  ["\\W", "iu", many("\u017f", "s", "-")], ["[^\\W]", "iu", many("\u017f")], ["\\W", "i", many("\u017f")], ["\\b\\u017f", "iu", many("-\u017f")], ["\\u03c3", "i", many("\u03c2", "\u03a3")],
  ["\\u1e9e", "i", many("\xdf")], ["\\u1e9e", "iu", many("\xdf")], ["\\xdf", "i", many("\u1e9e")], ["\u{10400}", "iu", many("\u{10428}")], ["\u{10400}", "i", many("\u{10428}")],
  ["(\\u{10428})\\1", "iu", many("\u{10428}\u{10400}")], ["(s)\\1", "iu", many("s\u017f")], ["(s)\\1", "i", many("s\u017f", "sS")], ["[a-z]+", "i", many("12ABcd")], ["[^a-z]+", "i", many("ABcd12")],
  ["\\u0345", "i", many("\u0399", "\u1fbe")], ["\\u00b5", "i", many("\u03bc", "\u039c")], ["\\xe5", "i", many("\u212b", "\xc5")], ["\\xe5", "iu", many("\u212b")], ["\u01c5", "i", many("\u01c4", "\u01c6")],
  ["\\P{Lu}", "iu", many("A", "a", "1")], ["\\P{Lu}", "iv", many("A", "a", "1")], ["[^\\P{Lu}]", "iu", many("A", "a")], ["[^\\P{Lu}]", "iv", many("A", "a")], ["\\p{Lu}", "iu", many("a")], ["[\\p{Ll}]", "iv", many("A")],
  ["hello", "i", many("say HeLLo", "hell")], ["(?<=\\1(a))b", "i", many("AAb", "Aab")],
  // Modifiers.
  ["(?i:a)b", "", many("Ab", "AB")], ["(?-i:a)b", "i", many("aB", "AB")], ["(?s:.).", "", many("\na", "a\n")], ["(?m:^)a", "", many("\na")], ["(?m-i:^a)b", "i", many("\naB", "\nAB")],
  ["(?i-:a)", "", many("A")], ["(?i:(a))\\1", "", many("aa", "aA", "AA")], ["(a)(?i:\\1)", "", many("aA")], ["(?ims:^a.b$)", "", many("x\nA\nB\ny")], ["(?i:\\b)\\u017f", "u", many("\u017f")],
  // Unicode.
  [".", "u", many(E)], [".", "", many(E)], ["^.$", "u", many(E, "\ud83d")], ["\\ud83d", "u", many(E, "\ud83d")], ["\\udf06", "u", many("\ud834\udf06", "\udf06")], ["\\ud83d", "", many(E)],
  ["\\udf06", "gu", [["\ud834\udf06", 1]]], ["^|\\udf06", "gu", [["\ud834\udf06", 1]]], ["", "gu", [["\ud834\udf06", 1]]], ["\\ud83d\\ude00", "u", many(E)], ["\\u{1f600}", "u", many(E)], ["[\\ud83d\\ude00]", "u", many(E)],
  ["[^a]", "u", many(E)], [E + "{2}", "u", many(E + E)], [E + "{2}", "", many(E + "\ude00")], ["(?<=^.)a", "u", many(E + "a")], ["(?<!\\ud83d)\\ude00", "u", many(E, "\ude00")], ["(?<=\\ud83d)\\ude00", "", many(E)],
  ["\\p{Script=Greek}+", "u", many("abγδ")], ["\\p{L}\\p{Nd}", "u", many("é٣")], ["\\P{L}", "u", many("a1")], ["[\\p{Lu}\\d]+", "u", many("abAB12")], ["\\p{Emoji_Presentation}", "u", many(E)], ["\\p{Any}", "u", many("\n")], ["\\P{Any}", "u", many("a")],
  [".*" + E, "u", many("ab" + E + "c" + E + "d")], [".*?\\u{1f600}", "u", many("ab" + E)], ["[^b]*c", "u", many(E + E + "bc", E + "c")], ["[" + E + "a]{2}a", "u", many(E + "aa")], ["[" + E + "a]{1,2}?a", "u", many(E + "aa")],
  // Sets.
  ["[[a-z]--[aeiou]]+", "v", many("aebcd")], ["[[a-z]&&[^a-m]]+", "v", many("abnopz")], ["[\\p{L}--\\p{Script=Latin}]", "v", many("aγ")], ["[\\q{abc|d|ab|}x]", "v", many("abcd", "abd", "dd", "zz")],
  ["^\\p{RGI_Emoji}$", "v", many(E, FAM, FLAG, "1\ufe0f\u20e3", "a", "\u{1F44D}\u{1F3FD}")], ["\\p{RGI_Emoji}+", "v", many("a" + FAM + E + FLAG + "b")], ["^\\p{Emoji_Keycap_Sequence}", "v", many("1\ufe0f\u20e3", "1")],
  ["[\\p{RGI_Emoji}--\\q{" + E + "}]", "v", many(E + FAM)], ["[\\p{RGI_Emoji}&&\\p{RGI_Emoji_Flag_Sequence}]", "v", many(E + FLAG)], ["(?<=\\p{RGI_Emoji})a", "v", many(FAM + "a", "a")], ["[\\q{ab|c}--c]", "v", many("cab")],
  ["[\\q{KM|x}]", "iv", many("km", "\u212am", "X")], ["[^\\d]", "v", many("1a")], ["[]", "v", many("a")], ["[^]", "v", many("a")], ["[\\&\\-]", "v", many("-")], ["[a-z&&\\q{b|cd}]", "v", many("cdb")], ["[[a-c][x-z]]+", "v", many("mabz")],
  ["(?<=[\\q{ab|abc|b}])x", "v", many("abcx", "bx", "cx")], ["[\\p{ASCII}&&\\p{L}&&[a-f]]+", "v", many("xyzabc")], ["[\\q{}]", "v", many("a")], ["[\\q{a|b|c}]", "v", many("c")], ["[^\\q{a|b|c}]", "v", many("ax")],
  // Scanning.
  ["needle", "", many("hay hay hay needle", "needl needle", "nneedle")], ["n[aeiou]edle", "", many("hay hay hay needle")], ["\\s+$", "", many("a  b   ", "a      b")], ["\\d+x", "", many("111111 222x")], ["(\\d+)x", "g", [["111x222x", 4]]],
  ["foo|foobar|bar|baz|qux|quux", "", many("xx quux", "foobar", "baz")], ["(?:foo|bar|baz|qux)z", "", many("xx quxz", "foobarz")], ["中文", "", many("a中文", "中a文中文")], ["[一-龥]+", "", many("ab中文字")], ["\xe9", "", many("caf\xe9", "cafe")],
  // Errors.
  ...["(", ")", "(?", "(?a)", "a)", "[", "[a", "[z-a]", "*", "a**", "a{2,1}", "\\", "[\\", "(?<a", "(?<a>", "(?<>a)", "(?<1>a)", "(?<a>.)(?<a>.)", "(?<a>(?<a>.))", "(?<a>.)\\k<b>", "(?<a>.)\\k", "(?<a>.)\\k<", "(?<a>.)[\\k]",
    "(?<=a)*", "(?<!a){2}", "{1}", "a{1}{2}", "x{1,0}", "(?i", "(?i)", "(?-:a)", "(?ii:a)", "(?i-i:a)", "(?i-m-s:a)", "(?i=a)", "(?i<a>b)", "(?g:a)", "^*", "$+", "\\b?", "(?:(?<a>x)|y)(?<a>z)", "(?<\\u{110000}>a)", "(?<a\\>b)", "(?<a", "(?<\\ud835>a)", "?", "|*", "(|*)", "(?<𝒜.>a)", "a???"].map(p => [p, "", []]),
  ...["\\1", "\\01", "(a)\\2", "\\a", "\\-", "[\\a]", "{", "}", "]", "a{", "a{1", "a{,1}", "\\u", "\\u{", "\\u{110000}", "\\u{}", "\\x1", "\\c", "\\c1", "[\\c]", "(?=a)*", "(?!a)+", "\\p", "\\p{", "\\p{}", "\\p{Foo}", "\\p{L", "\\p{Script=Foo}", "\\p{Script}", "\\p{sc=Latin}+", "\\P{gc=}", "[\\p{Foo}]", "\\p{RGI_Emoji}", "[\\d-x]", "[a-\\d]", "\\k", "\\k<a>", "[b-a]", "\\8", "[\\1]", "[\\00]", "\\p{lu}", "\\p{ L}", "(?<a>.)\\k<a", "\\_", "\\ud83d{2}", "[\\-a]"].map(p => [p, "u", []]),
  ...["[a&&&b]", "[a--b&&c]", "[a&&b--c]", "[(]", "[a-z&&b-c]", "[&&a]", "[a&&]", "[a--]", "[--a]", "[a-]", "[-a]", "[a!!b]", "[^\\q{ab}]", "[^\\p{RGI_Emoji}]", "\\P{RGI_Emoji}", "[\\P{RGI_Emoji}]", "[^\\q{ab}--a]", "[^\\q{ab}&&a]", "[^[\\q{ab}]]", "[\\q{ab]", "[\\q]", "[\\qa]", "[a", "[[a]", "[\\d-a]", "[a-\\d]", "[z-a]", "[{]", "[/]", "[|]", "[\\!]", "[\\~]", "[\\a]", "[a&&b", "[a-", "[\\q{a", "\\q{a}", "[\\q{&&}]", "[a&&b&&&c]", "[^\\q{a|}]", "[\\", "[a--b-c]", "[_^^]", "[~~]", "[&]", "[a&b]"].map(p => [p, "v", many("a", "&", "ab")]),
];
for (const [p, f, s] of hand) record(p, f, s);

// ---- random patterns -------------------------------------------------------

const lits = ["a", "b", "c", "a", "b", "A", "B", "k", "1", " ", "_", "-", "x"];
const uni = ["\u017f", "\u212a", "\u00e9", "\u00c9", "\u03c3", "\u03c2", E, "\u{10400}", "\u{10428}", "\ud83d", "\ude00", "\u4e2d", "\u2028"];
let flags = "", names = 0, groups = 0, wideRun = false;
const uMode = () => flags.includes("u") || flags.includes("v");
function lit() {
  if (wideRun && rnd(3) === 0) return pick(uni);
  return pick(lits);
}
function classAtom() {
  switch (rnd(8)) {
    case 0: return pick(["a-c", "b-z", "A-C", "0-9", "x-z"]);
    case 1: return pick(["\\d", "\\w", "\\s", "\\W", "\\D", "\\S"]);
    case 2: if (uMode()) return pick(["\\p{L}", "\\p{Lu}", "\\P{Ll}", "\\p{Script=Greek}"]);
    default: { const c = lit(); return c === "-" ? "\\-" : c; }
  }
}
function cls(depth) {
  let s = rnd(3) === 0 ? "[^" : "[";
  if (flags.includes("v") && rnd(2)) {
    const op = pick(["--", "&&", ""]);
    const operand = () => rnd(3) === 0 && depth < 2 ? cls(depth + 1) : rnd(4) === 0 && s === "[" ? "\\q{" + lit().replace("-", "\\-") + "b|" + pick(["a", "", "cb"]) + "}" : "[" + classAtom() + classAtom() + "]";
    return s + operand() + op + operand() + (rnd(2) ? op + operand() : "") + "]";
  }
  for (let n = 1 + rnd(3); n > 0; n--) s += classAtom();
  return s + "]";
}
function quant() {
  const q = pick(["*", "+", "?", "{2}", "{1,2}", "{0,1}", "{2,}", "{0,3}", "{3,5}", "{1,}"]);
  return rnd(3) === 0 ? q + "?" : q;
}
function atom(d) {
  switch (rnd(d > 0 ? 16 : 7)) {
    case 0: case 1: case 2: return lit();
    case 3: return ".";
    case 4: return cls(0);
    case 5: return pick(["\\d", "\\w", "\\s", "\\W", "\\S"]);
    case 6: return lit() + lit() + pick(["", lit()]);
    case 7: case 8: groups++; return "(" + alt(d - 1) + ")";
    case 9: return "(?:" + alt(d - 1) + ")";
    case 10: groups++; return "(?<n" + names++ + ">" + alt(d - 1) + ")";
    case 11: return "(?=" + alt(d - 1) + ")";
    case 12: return "(?!" + alt(d - 1) + ")";
    case 13: return pick(["(?<=", "(?<!"]) + alt(d - 1) + ")";
    case 14: return pick(["(?i:", "(?s:", "(?m:", "(?-i:", "(?i-s:"]) + alt(d - 1) + ")";
    default: return groups > 0 ? "\\" + (1 + rnd(groups)) + "(?:)" : lit();
  }
}
function term(d) {
  switch (rnd(12)) {
    case 0: return pick(["^", "$", "\\b", "\\B"]);
    default: {
      const a = atom(d);
      if (rnd(3) !== 0) return a;
      if (/^\(\?(<?[=!])/.test(a)) return a;
      if (/\(\?:\)$/.test(a)) return "(?:" + a + ")" + quant();
      return a + quant();
    }
  }
}
function seq(d) {
  let s = "";
  for (let n = rnd(4) + (d > 1 ? 1 : 0); n > 0; n--) s += term(d);
  return s;
}
function alt(d) {
  let s = seq(d);
  for (let n = pick([0, 0, 0, 1, 1, 2, 4]); n > 0; n--) s += "|" + seq(d);
  return s;
}
function subject(calm) {
  let s = "";
  for (let n = rnd(14); n > 0; n--) s += rnd(8) === 0 ? "\n" : lit();
  // Long enough for the block-wise searches, if the pattern cannot explode.
  if (calm && rnd(6) === 0) s = pick(["z", "- ", "\xe8", "zb"]).repeat(rnd(100)) + s;
  return s;
}
for (let i = 0; i < count; i++) {
  flags = "";
  names = groups = 0;
  wideRun = rnd(3) === 0;
  for (const f of "gimsy") if (rnd(f === "i" ? 3 : 5) === 0) flags += f;
  flags += pick(["", "", "u", "v"]);
  const p = alt(pick([1, 2, 2, 3]));
  const subjects = [];
  for (let k = 0; k < 4; k++) {
    const s = subject(!/\)[*+?{]/.test(p));
    subjects.push([s, /[gy]/.test(flags) ? rnd(s.length + 1) : 0]);
  }
  // Mutate a few patterns for the error paths.
  let q = p;
  if (rnd(12) === 0) {
    const at = rnd(p.length + 1);
    q = p.slice(0, at) + pick(["(", ")", "[", "]", "{", "}", "*", "\\", "?", "|", "-", "&&", "{1", "(?", "(?<", "\\k", "\\u"]) + p.slice(at + rnd(2));
  }
  record(q, flags, subjects);
}
