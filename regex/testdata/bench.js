// The benchmarks of bench_test.goc in V8:
//   d8 --regexp-interpret-all regex/testdata/bench.js      (or without the flag)
// Prints milliseconds per pass over the text and the number of matches.
let seed = 42;
function rnd(n) {
  seed = (Math.imul(seed, 1103515245) + 12345) >>> 0;
  return (seed >>> 16) % n;
}
const words = ("the of and to in is that Sherlock Holmes said Watson with his was running looking for your from have it be on not " +
  "http://example.com/path/to?x=1&y=2#frag john.doe@example.org 192.168.10.254 2026-12-24 \"a \\\"quoted\\\" string\" function return const " +
  "value === undefined; (x) => { foo[bar] += 0x1f; } // comment").split(" ");
let text = "";
for (let i = 0; i < 40000; i++) text += words[rnd(words.length)] + (rnd(12) === 0 ? "\n" : rnd(20) === 0 ? "    " : " ");
const wide = text.slice(0, 100000).replace(/o/g, "中").replace(/the/g, "文字é");
let h = 0;
for (let i = 0; i < text.length; i++) h = (Math.imul(h, 31) + text.charCodeAt(i)) >>> 0;
print("text " + text.length + " " + h);
const list = [
  ["literal", /Holmes/g], ["rare literal", /Moriarty/g], ["single char", /;/g], ["words", /\b\w+\b/g], ["word+suffix", /[a-z]+ing/g],
  ["email", /[\w.+-]+@[\w-]+\.[\w.-]+/g], ["uri", /[\w]+:\/\/[^\/\s?#]+[^\s?#]+(?:\?[^\s#]*)?(?:#[^\s]*)?/g],
  ["ip", /(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)/g],
  ["names", /Sherlock|Holmes|Watson|John/g], ["keywords", /\b(?:function|return|const|let|var|if|else|for|while)\b/g], ["ignore case", /sherlock/gi],
  ["string", /"(?:[^"\\]|\\.)*"/g], ["date", /(\d{4})-(\d\d)-(\d\d)/g], ["trim", /^\s+|\s+$/g], ["trailing space", /[ \t]+$/gm],
  ["lazy", /\(.*?\)/g], ["greedy line", /.*comment/g], ["lookahead", /\w+(?= Holmes)/g], ["lookbehind", /(?<=Sherlock )\w+/g],
  ["tokens", /\s+|\/\/[^\n]*|[A-Za-z_$][\w$]*|0x[0-9a-f]+|\d+(?:\.\d+)?|"(?:[^"\\]|\\.)*"|===|=>|\+=|[-+*\/=;:,.<>(){}\[\]&?#@]|[^\s]/g],
  ["captures", /(\w+)\s(\w+)/g], ["backreference", /\b(\w+) \1\b/g], ["unicode props", /\p{Lu}\p{L}+/gu], ["nested", /(?:(?:\w+[ .;]){2})+/g],
];
function bench(name, re, s) {
  let n = 0;
  const pass = () => { n = 0; re.lastIndex = 0; while (re.test(s)) n++; };
  pass();
  let best = 1e9;
  for (let i = 0; i < 7; i++) {
    const t = performance.now();
    pass();
    best = Math.min(best, performance.now() - t);
  }
  print(name + "\t" + best.toFixed(3) + "\t" + n);
}
for (const [name, re] of list) bench(name, re, text);
for (const [name, re] of [["wide words", /[a-z]+ing/g], ["wide han", /[一-龥]+/g], ["wide literal", /文字é/g], ["wide tokens", list[19][1]], ["wide props", /\p{L}+/gu]]) bench(name, re, wide);
bench("catastrophic", /(?:x+x+)+y/g, "x".repeat(20));
