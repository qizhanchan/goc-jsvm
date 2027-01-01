// The truth of a double that is computed, in a condition and as a value.
function kinds(x) {
  const y = x * 0.5;
  let r = y ? 1 : 0;
  const b = !!y, n = !y;
  if (y && b) r += 2;
  if (!(y || n)) r += 4;
  return r + (b ? 8 : 0) + (n ? 16 : 0);
}
const xs = [0, -0, NaN, 1, -1, Infinity, -Infinity, 5e-324, 1e-320, 0.1];
let out = [];
for (let round = 0; round < 3000; round++) {
  const r = xs.map(kinds);
  if (round % 1000 === 0) out.push(r.join(" "));
}
print(out.join("\n"));
