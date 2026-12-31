// Records hashes of V8's Unicode behaviour for unicodex's tests:
//   d8 tools/genunicode/golden.js > unicodex/testdata/v8.txt
// Needs a d8 whose ICU has the same Unicode version as the tables.
function fnv() {
  let h = 0x811c9dc5;
  return {
    add(u) { h = Math.imul(h ^ (u & 0xff), 0x01000193); h = Math.imul(h ^ (u >> 8), 0x01000193); },
    str(s) { for (let i = 0; i < s.length; i++) this.add(s.charCodeAt(i)); this.add(0); },
    get() { return (h >>> 0).toString(16); },
  };
}
function all(name, f) {
  const h = fnv();
  for (let c = 0; c < 0x110000; c++) h.str(f(String.fromCodePoint(c)));
  print(name + " " + h.get());
}
all("upper", s => s.toUpperCase());
all("lower", s => s.toLowerCase());
for (const f of ["NFC", "NFKC", "NFD", "NFKD"]) {
  all(f, s => s.normalize(f));
  all(f + "+", s => ("a\u0327\u0315" + s + "\u0301\u0323\u11a8\u3099").normalize(f));
}
const table = read("unicodex/prop_tables.goc");
let kind = "";
for (const line of table.split("\n")) {
  let m = /^var (\w+)Names/.exec(line);
  if (m) kind = m[1];
  m = /^\t\{"(\w+)", \d+\}/.exec(line);
  if (!m) continue;
  for (const p of { script: ["sc=", "scx="], category: ["gc=", ""], binary: [""], string: [""] }[kind]) {
    const re = new RegExp("^\\p{" + p + m[1] + "}$", "v");
    const h = fnv();
    for (let c = 0; c < 0x110000; c++) if (re.test(String.fromCodePoint(c))) { h.add(c & 0xffff); h.add(c >> 16); }
    print(p + m[1] + " " + h.get());
  }
}
