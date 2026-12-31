// Exceptions that leave the second tier's code of generators and async functions.
var cnt = {};
function note(k) { cnt[k] = (cnt[k] || 0) + 1; }
function boom(x) { if (x & 1) throw x; return x; }
function* two() { yield 1; yield 2; }
function* sum(n) { let s = 0; for (let i = 0; i < 3; i++) s += i; yield s; yield boom(n); }

// After an exception a generator is at its end, not running.
function end(name, it, steps) {
  for (let j = 0; j < steps; j++) it.next();
  try { it.throw(42); note(name + " went on"); } catch (e) { note(name + " " + e); }
  try { let r = it.next(); note(name + " then " + r.done + " " + r.value); } catch (e) { note(name + " then " + e); }
}
for (let i = 0; i < 2500; i++) {
  end("plain", two(), 1);
  end("return yield*", (function* () { return yield* two(); })(), i % 3);
}
function* outer() { yield* two(); }
function* fin() { try { yield* two(); } finally { note("finally"); } }
for (let i = 0; i < 2500; i++) { end("yield*", outer(), 1 + i % 2); end("finally", fin(), 1); }
for (let i = 0; i < 2500; i++) {
  let it = sum(i); it.next();
  try { it.next(); note("sum ok"); } catch (e) { note("sum threw"); }
  if (i & 1) { try { note("sum then " + it.next().done); } catch (e) { note("sum then " + e); } }
}

// An async function never throws at its caller: it returns a promise.
async function early(x) { let s = 0; for (let i = 0; i < 3; i++) s += i; return boom(x) + s; }
async function late(x) { await 0; let s = 0; for (let i = 0; i < 3; i++) s += i; return boom(x) + s; }
async function member(o) { return o.a.b; }
async function* agen(x) { yield 1; yield boom(x); }
function call(name, f, x) {
  let p;
  try { p = f(x); } catch (e) { note(name + " threw at the caller"); return; }
  p.then(() => note(name + " fulfilled"), e => note(name + " rejected " + (typeof e === "number" ? "number" : e.name)));
}
for (let i = 0; i < 4000; i++) { call("early", early, i); call("late", late, i); call("member", member, i & 1 ? {} : { a: { b: 1 } }); }
(async function () {
  for (let i = 0; i < 2500; i++) {
    let it = agen(i);
    try { for await (let x of it) note("agen value"); note("agen end"); } catch (e) { note("agen threw"); }
    note("agen then " + (await it.next()).done);
  }
  // Many at once, each settled once.
  let r = await Promise.allSettled(Array.from({ length: 2000 }, (_, i) => late(i)));
  note("settled " + r.filter(x => x.status === "rejected").length);
  print(JSON.stringify(cnt, null, 1));
})();
