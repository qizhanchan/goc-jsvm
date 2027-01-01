# The JIT

> **Language**: English | [中文](jit.zh.md)

How JavaScript becomes machine code. [design.md](design.md) describes the parts around it: values, heap, shapes, frames and bytecode. Names in parentheses are files of `vm/` or functions in them.

## Tiers

- **Tier 1** (`jit.goc`, `jit_more.goc`) translates each bytecode by itself. Registers stay on the JS stack and frames are the interpreter's, so either side can take over at any instruction. Common paths are shared stubs: calls (`callStub`), reading and writing properties (`getStub`, `setStub`), elements, `for…of`.
- **Tier 2** (`opt*.goc`) compiles functions, and single loops of them, that are hot. Code for a loop is entered in the middle of a running function.

A tier 2 compilation has these steps:

| Step | File | Thread |
|---|---|---|
| Build an SSA graph from bytecode and feedback, inlining as it goes | `opt_bc.goc`, `opt_build.goc`, `opt_lib.goc` | Script |
| Escape analysis, value numbering, loop invariants, narrowing of numbers | `opt_escape.goc`, `opt_pass.goc`, `opt_trunc.goc` | Helper |
| Register allocation: a linear scan | `opt_ra.goc` | Helper |
| Machine code | `opt_gen.goc`, `opt_frames.goc` | Helper |
| Install the code | `opt_bg.goc` | Script |

Building the graph reads inline caches that the script changes, so it stays on the script's thread. The rest works on a snapshot. Cells and shapes the job refers to are kept alive while it runs.

After about 40,000 nodes of compiled code (`optFree`), later functions have to be hotter before they are compiled. Large programs have many functions that are merely warm, and compiling all of them does not pay. The limit counts nodes, not time, so behavior is reproducible.

## Guards and deoptimization

Speculation is protected by guards. Each guard has a state (`ofs`): what the interpreter's registers hold, for the function and all functions it is inlined into. A failing guard writes that state to the JS stack and continues in tier 1. A guard may only come before the side effects of its instruction.

What happens after a deopt (`noteDeopt`, `learn`):

- Some failures teach the inline caches something new: another shape, another callee. The function is compiled again soon.
- For others the tier 1 code would learn nothing, for example `this` not being an object. `learn` then marks the instruction itself (`pfOther`), and the next compilation uses the general node there.
- When a loop's code fails its checks on entry, only that loop's code is dropped.
- A place that keeps failing after recompilation gets the general node as well, so that one bad place does not keep a function in tier 1.

## Calls and inlining

- A call site that has seen one function inlines it, up to five levels deep; functions of 20 bytecodes or fewer, up to ten. That includes constructors of derived classes, `super(…)`, rest parameters, getters, `f.call` and `f.apply(this, arguments)`.
- `forEach`, `map`, `filter`, small `sort` and others are first replaced by versions written in JavaScript (`opt_lib.goc`), so that their callbacks can be inlined.
- **Polymorphic calls** branch on the method. In a branch that belongs to a single shape, `this` is known to have it (`hinted`). If all targets are inlined, the last branch is a guard rather than a general call, which would keep checks from moving out of loops.
- **Constant callees** (`constFunc`): a function in a variable or global is assumed to stay the same, behind a guard.
- **Frames of inlined functions** (`opt_frames.goc`) are written only where a real call needs them, and only the parts that have changed since.
- Array subclasses are constructed in place, and constructors that return an object can be inlined.

## Objects that are never made

Escape analysis (`opt_escape.goc`) removes objects, small arrays, `arguments` and regular expression literals that never leave the code: reads yield what was stored. States of guards may still refer to them; on the way out `cg.remake` creates them with their current contents. If the assumption fails, the function is compiled again without it.

It covers objects filled within one basic block. Objects that go through a phi or to a function that is not inlined are still allocated.

## Numbers

- int32 operations check for overflow unless the result is truncated anyway. For `(a*b + c) | 0` the intermediate results may exceed int32; when the ranges show that a double would lose nothing, wrapping integer instructions are used (`opt_trunc.goc`).
- A value used both as a double and truncated gets a separate int32 chain for the truncated use.
- `%` on doubles is one division and one fused multiply-subtract when the quotient is below 2^53, and exact.
- `Math` functions are leaf calls on doubles. They must give V8's results bit for bit, hence `crmath`.
- BigInt operations go straight to `bigArith`. Remainders by 2^(64m) minus one word, as in ed25519 and secp256k1, use folding instead of long division.

## Properties, arrays and switches

- Several shapes that hold a property at the same offset share one check and one load (`oCkShapes`). Alias analysis works by groups of shapes, so writing one kind of object does not invalidate what is known about others.
- The order of guards matters: the array is checked before the index, because a guard only leaves a loop together with the guards before it.
- Loop headers have phis only for registers the loop writes, so a callback passed into a loop is still a known function there.
- A place that sees both ordinary and typed arrays branches by kind instead of using the general stub (`oElemMix`, `oMixSet`). DataView accesses are inlined.
- `switch` on int32 literals becomes a jump table. Labels that are constants of the script become a binary search over their bits (`opSwitchVals`). Strings are compared one by one, with a check of the length first.

## Generators and async functions

`jit_gen.goc`, `jit_await.goc`. Ordinary steps never enter the runtime.

- **Resuming** (`genStub`, `awaitInStub`) copies the registers back to the JS stack, makes a frame and jumps to the code of that resume point. Tier 2 has code for each of them (`Code.res`).
- **Suspending** (`yieldStub`, `awaitStub`) copies the registers to the coroutine and drops the frame.
- `yield*` to another generator lets the innermost one take the step directly; the outer ones wake only when it ends or throws.
- `await` of a plain value or of a settled promise creates neither a promise nor a reaction, only a job (`jbAwait`). A run of such jobs is handled without returning to the job loop.

Promises avoid objects nobody can see (`promise.goc`), while the order of jobs and all visible calls stay as specified:

- A promise made by `then` is its own reaction record if it is the only one. A promise that one coroutine waits for points to it directly.
- `Promise.all` over built-in promises keeps an index per element instead of functions.
- The job queue is a ring. With more than 1024 jobs waiting, the promise, handler and code of upcoming jobs are prefetched, since they left the cache long ago.

## Regular expressions

- Each literal has one object among the function's constants; executing the literal copies it. `/a/.test(x)` and other uses in which nobody can see the object use the one in the constants (`reLiteral`, `reOwn`).
- `test`, `exec`, `match`, `replace`, `search` and `split` on an unmodified regular expression skip the protocol of `Symbol.match` and the like. Whether the prototypes are unmodified is checked once per epoch.
- Compiled patterns are cached in two generations; a full cache drops only the older one.

## Maps, sets and iteration

- `Map.get`, `Map.has` and `Set.has` look into the hash table in place (`cg.hashLook`).
- `for…of` over arrays needs no iterator. Over maps, sets and generators it uses small stubs (`jit_coll.goc`); the `[key, value]` array of a map disappears when it is destructured at once.
- The method that an object of some shape has for `Symbol.iterator`, `Symbol.asyncIterator` or `next` is remembered by shape and epoch (`methodMemo`).

## Built-in functions

Common cases have direct paths: strings (`split`, `localeCompare`, `charCodeAt`, `toLowerCase`), numbers to strings (Schubfach), `JSON.stringify`, `Object.keys` and `Object.assign` on plain data objects, `sort` on up to 12 elements. Small caches such as `methodMemo` and `numStrs` are cleared by every collection.

## x86-64

There is one code generator. It is written in terms of arm64: 31 registers, three operands, conditions as arm64 has them. On arm64 a method of `asm.Asm` emits one instruction. On x86-64 it emits what does the same, and the tests of `asm` run random instructions and compare the results with those recorded on arm64 (`testdata/semantics.txt`).

- **Registers.** Fourteen of the general registers, among them the frame and stack pointers, are registers of the processor. The rest are words of thread-local memory, which only short sequences should use. `asm.Real` says which are which. The allocators of tier 2 and WebAssembly give values only or first the real ones, and the fixed registers of each generator are chosen per processor (`vm/optregs_*.goc`, `wasm/regs_*.goc`, `regex/regs_*.goc`).
- **Forwarding.** The assembler remembers which such word a scratch register still holds, so a value that was just written is not loaded again. In tier 2 it does the same for the slots of the native frame (`TrackSlots`), and a scratch register that is memory can stand for the slot of an operand or a result, which saves the copy (`Lend`, `LendTo`).
- **Flags.** The assembler knows which operation set the flags and picks the condition accordingly. Using flags that an instruction in between has destroyed is a panic when the code is generated, not a wrong branch.
- **Calls.** The return address moves from the stack to the word of the link register on entry and back before returning. Hence the generators say where code is entered (`BindEntry`, `EntryGo`) and left (`TailCode`, `TailReg`).
- **Kept registers.** No register that is real survives a call, so tier 2 spills values that live across calls.

What is a single instruction on one side only has a method of its own, for example `CmpMem`, `CmpMemI`, `LdrElem`, `MulOv`, `FcvtzsAny`, `CopyPairs`, `VShuffle` and `VDot16`. Use these in new code where they fit.

## Tried and dropped

These looked promising and measured worse. Try them again only with a new idea.

| Idea | Result |
|---|---|
| Runs of free cells with bump allocation, as in JavaScriptCore | On fragmented heaps runs are a few cells long: up to twice the time in an allocation-heavy test |
| Leaving more inline slots in objects that grow after construction | One kind of object splits into families of shapes; deopts double, `babylon-wtb` executes 37% more instructions |
| Treating objects such as modules as constants under the global epoch | Too many deopts; even without any checks the gain is at most 9%, mostly 0–4% |
| On x86-64, one or two registers that survive calls, or one more for values, in place of scratch registers | Most tests get slower, delta-blue by up to 10%: the scratch registers are in every check, and functions that call a lot save and restore for little |
| Lower thresholds for tier 2 | The JetStream score falls by 4–12% |
