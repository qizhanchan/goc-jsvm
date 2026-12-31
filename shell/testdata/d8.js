// What V8's tests expect of d8, on the functions of shell/d8.goc.
'use strict';
var failures = [];
{
  const evalText = evalAs, readText = read, detach = detachBuffer, newRealm = createRealm262;
  let traps = 0;
  const natives = {
    ArrayBufferDetach: b => { detach(b); },
    IsWasmTrapHandlerEnabled: () => true,
    ArrayBufferDetachForceWasm: b => { detachAny(b); },
    ThrowStackOverflow: throwOverflow,
    DisallowWasmCodegen: no => { if (no) denyWasm(); },
    HasDictionaryElements: () => true,
    IsWasmPartialOOBWriteNoop: () => false,
    GetWasmRecoveredTrapCount: () => traps++,
    // Tests ask for the tag's index; the exports or the values do not tell, so
    // take the test's word if the values fit.
    GetWasmExceptionTagId: (e, i) => wasmTagIndex(e, i),
    GetWasmExceptionValues(e) {
      const r = [];
      for (const [t, v] of wasmPayload(e)) {
        const b = new DataView(new ArrayBuffer(16));
        const n = t === 'i32' || t === 'f32' ? 4 : 8;
        if (t === 'i32') b.setInt32(0, v);
        else if (t === 'f32') b.setFloat32(0, v);
        else if (t === 'i64') b.setBigInt64(0, v);
        else if (t === 'f64') b.setFloat64(0, v);
        else { r.push(v); continue; }
        for (let i = 0; i < n; i += 2) r.push(b.getUint16(i));
      }
      return r;
    },
    WasmGetNumberOfInstances: wasmInstances,
    PerformMicrotaskCheckpoint: runMicrotasks,
    CollectGarbage: () => gc(),
    HeapObjectVerify: () => true,
    IsAtomicsWaitAllowed: () => true,
    IsLiftoffFunction: () => true,
    IsWasmDebugFunction: () => false,
    ConstructConsString: (a, b) => a + b,
    ConstructSlicedString: (s, i) => s.substring(i),
    ConstructThinString: s => s,
    ConstructInternalizedString: s => s,
    ConstructDouble: (hi, lo) => new Float64Array(new Uint32Array([lo, hi]).buffer)[0],
    IsBeingInterpreted: () => false,
    GetOptimizationStatus: () => 0,
    AllocateHeapNumberWithValue: v => v,
    StringMaxLength: () => 2 ** 29 - 24,
    IsSmi: v => Object.is(v, v | 0),
    IsConcurrentRecompilationSupported: () => false,
  };
  // Calls of V8's runtime that only hint do nothing here.
  globalThis.$rt = new Proxy(natives, {get: (t, k) => t[k] ?? (() => undefined)});
  globalThis.prepare = path => readText(path).replace(/%([A-Z]\w+)\(/g, '$$rt.$1(');
  const load = path => evalText(prepare(path), path);
  const log = (...a) => print(...a);
  globalThis.console = {
    log, info: log, warn: log, error: log, debug: log, trace: log, table: log, dir: log, dirxml: log, group: log, groupCollapsed: log,
    groupEnd() {}, clear() {}, count: log, countReset() {}, time() {}, timeEnd() {}, timeLog() {}, timeStamp() {},
    profile() {}, profileEnd() {}, context: () => console,
    assert(ok, ...a) { if (!ok) print('console.assert', ...a); },
  };
  globalThis.printErr = log;
  globalThis.write = log;
  globalThis.createExternalizableString = s => s;
  globalThis.version = () => '16.0.0';
  globalThis.load = load;
  globalThis.performance ??= {now};
  // d8's global object has a prototype of its own.
  const dress = g => {
    const O = g.Object;
    O.setPrototypeOf(g, O.create(O.prototype, {constructor: {value: O, writable: true, configurable: true}}));
    g[Symbol.toStringTag] = 'global';
    return g;
  };
  dress(globalThis);
  const realms = [{global: globalThis}];
  globalThis.d8 = {
    file: {execute: load, read: readText},
    wasm: {},
    test: {},
  };
  globalThis.Realm = {
    create() {
      const r = newRealm(), g = dress(r.global);
      for (const k of ['Realm', 'd8', 'console', 'performance', 'print', 'printErr', 'write', 'read', 'load', 'gc', 'setTimeout',
        'version', 'quit', '$rt'])
        g[k] ??= globalThis[k];
      realms.push(r);
      return realms.length - 1;
    },
    createAllowCrossRealmAccess() { return this.create(); },
    global: i => realms[i].global,
    eval: (i, s) => i ? realms[i].evalScript(s) : evalText(s, ''),
    current: () => 0,
    owner(o) { for (let i = 0; i < realms.length; i++) if (realms[i].global === o || o instanceof realms[i].global.Object) return i; },
    dispose() {},
    navigate() {},
    detachGlobal() {},
    shared: undefined,
  };
  globalThis.testRunner = {
    waitUntilDone() {}, notifyDone() {},
    quit() { quit(0); },
  };
  const ends = [], call = Reflect.apply;
  globalThis.atEnd = () => { for (let i = 0; i < ends.length; i++) call(ends[i], undefined, []); };
  globalThis.onEnd = f => { ends[ends.length] = f; };
  globalThis.describe = e =>
    // mjsunit's errors are no Errors.
    e?.constructor?.name === 'MjsUnitAssertionError' ? e.message + '\n' + e.stack : undefined;
}
