# Design

> **Language**: English | [中文](design.zh.md)

goc-jsvm aims at speed and memory use close to V8's, in an engine that can be embedded on its own. This document describes the engine as a whole; [jit.md](jit.md) goes into the machine code. Comments in the source refer to the section numbers here.

## 1. Layers

```
embedding interface (vm/embed*.goc)     cmd/gocjs   cmd/gocd8   cmd/test262
        └──────────────┬───────────────────────┘
                       vm
   values / heap / objects / bytecode compiler / interpreter / built-ins / JIT
        ┌──────┬───────┼────────┬────────┬────────┐
     syntax  regex   wasm     intl   temporal   crmath
        └──────┴── unicodex     asm
```

| Package | What it does | Uses |
|---|---|---|
| `syntax` | Lexer, parser, syntax tree, scope analysis | `unicodex` |
| `unicodex` | Unicode property tables, case folding, normalization | |
| `regex` | Regular expressions: parser, compiler, backtracking interpreter, machine code; a match that backtracks a lot goes on with a memo and takes polynomial time (`memo.goc`), unless the pattern has a back reference | `unicodex`, `asm` |
| `asm` | Assembler for arm64 and x86-64 with one interface, arm64 disassembler, executable memory | |
| `wasm` | WebAssembly: decoding, validation, interpreter, baseline and optimizing compilers | `asm` |
| `intl` | Data and algorithms of Intl | |
| `temporal` | Calendars and date arithmetic of Temporal | `intl` |
| `crmath` | Correctly rounded elementary functions | |
| `vm` | The engine itself | all of the above |
| `shell` | What the command line programs share: modules from files, `print`, test262's `$262` | `vm` |

## 2. Values

`type Value uint64`, NaN-boxed:

| High bits | Meaning |
|---|---|
| `0x0000` | Pointer: the address of a heap cell, 48 bits. `0` is Empty (holes, the temporal dead zone) |
| `0x0002` … `0xFFFC` | Double: the IEEE bits plus `2^49` |
| `0xFFFE` | int32 in the low 32 bits |
| small integers below 16 | undefined, null, true, false, the exception marker |

- NaN-boxing rather than compressed 32-bit pointers: doubles need no memory, and loads and stores in machine code are as simple as can be. The price is 8 bytes per slot, so the heap is larger than V8's; small object headers (8 bytes) win some of that back.
- Results that fit an int32 are normalized to one, except `-0`. Equal numbers may still have two encodings, so comparisons look at the tags first.

## 3. Heap and garbage collection

**A generational mark-sweep collector that never moves objects and scans the native stack conservatively**, like JavaScriptCore's.

- The heap consists of aligned 64 KiB pages, each with cells of one size. Cells above 8 KiB are allocated separately. Masking an address gives the page header, and from it the index of the cell.
- Every cell starts with 8 bytes: `shape:u32 | kind:u8 | flags:u8 | gc:u8 | aux:u8`.
- **Roots** are the JS stack (exactly, up to its top), the native stack and registers (conservatively: a word that looks like a cell's address counts as a reference), fixed roots in the VM, `Roots` lists and persistent handles.
- Local variables of built-in functions are therefore roots by themselves: no handles, and no stack maps for the JIT. The one rule is that **`Vec[Value]` and other goc containers are not scanned**. What has to survive an allocation in one belongs in `Roots`.
- **Generations** use sticky mark bits: a minor collection keeps the marks of old objects and starts from the roots and the remembered set; survivors become old in place. The write barrier puts an old object into that set when a reference is stored in it (one load and one compare of the `gc` byte).
- **Full collections mark incrementally**, a stretch after every 2 MB allocated, with a short final pause. While marking, the generational barrier also records marked cells that are written to, so that they are scanned again. Marking never runs at the same time as the script: that would make every access to the heap cope with another thread.
- When a minor collection frees little compared with what was allocated since the last one, the next ones are skipped and tried again later (`heap.dense`).
- **Host objects** that share a root, such as the wrappers of one DOM tree, live and die together. The embedder names the root of each object, and the marking loop handles the groups directly.

Why no copying nursery: allocation would be a little faster, but all goc code would need handles, one forgotten handle would be a memory error, and the JIT would need exact stack maps. Most of the engine is built-in functions, so that is a bad trade.

### Marking with several threads

`vm/heap_mark.goc`. While the script's thread is stopped, up to three helpers trace with it.

- `marker.run` only reads the heap itself (its base, the table of shapes, colors); each thread has its own `marker` and stack. Common kinds of cells are traced there. Kinds with tables of the VM behind them go back to the script's thread.
- A thread without work raises `mkHungry`. Others see it and put the bottom half of their stack, where the largest subtrees are, into a shared pool.
- Two threads may mark one cell at the same time. Both trace it and its bytes count twice, which only affects budgets.
- The script's thread marks the first 256 KB alone, so most minor collections never pay for waking helpers. If it spends much of its time waiting for helpers that do not get a CPU, it stops asking for them for a while.

### Sweeping on another thread

`vm/heap_sweep.goc`. A thread of the heap clears dead cells and links the free lists while the script goes on.

- A compare-and-swap on `pgState` decides who sweeps a page. The allocator takes a finished page by linking its list and never touches the cells.
- The sweeper writes only dead cells and the headers of pages it holds, **never a live cell**: the script may be writing to it.
- Cells that need finalizing are only counted; the script's thread does the work.
- `finishSweep` waits for the thread. Every collection begins with it, and so must everything that walks the heap.
- A page without any marked cell (`pgLive` is 0) and without anything to finalize (`pgFinal` is 0) is freed as a whole. **Whatever colors a cell has to set `pgLive`**; `GOCJS_VERIFY=1` checks this.

### Stale words on the stack

Conservative scanning has a trap: optimized code keeps variables in registers, so slots of its frame may never be written, and a dead object left there by an earlier call keeps alive everything it reaches. Two measures prevent this. The words above `sp+64` that were ever written are cleared before every scan of the roots (`clearStack`), and a function clears its frame the first time it is entered after a collection (`clearFrame`).

To find such a leak, mark the roots group by group in a full collection, compare `h.live`, and then narrow it down word by word.

## 4. Objects and inline caches

```
Object:  header (8) | slots (8) | elems (8) | inline slots × n
```

- A **shape** holds the prototype, the order of the keys, and the slot and attributes of each key. Adding the same keys in the same order leads to the same shape through a tree of transitions. Shapes have 32-bit numbers, and inline caches and machine code compare only those. An object with too many keys, or with deleted ones, gets a dictionary: a mutable shape of its own.
- The number of inline slots is learned for each place that constructs objects. Other properties go to the array at `slots`.
- **Elements**, properties with integer keys, are in a dense array at `elems` with Empty for holes. Sparse arrays, or elements with special attributes, switch to a dictionary. An array can have fewer elements than its length: fast paths must check both.
- **Strings** are flat with one or two bytes per character, or ropes, or slices. A string used as a property key is first interned as an atom, so comparing keys means comparing pointers.
- Objects with special behavior (Proxy, typed arrays, arguments, String objects, module namespaces, interceptors of the host) are told apart by `kind`. Fast paths for ordinary objects look at a single flag.
- **`State.epoch`** answers whether a method on a prototype has been replaced: it changes when a prototype gains or loses a property or one of its functions is replaced. It does *not* change when a value that is not a function is assigned to an existing property, so compare the slot then. Every built-in prototype must be flagged as one (`realm.goc`).

## 5. Compilation and bytecode

- The parser makes a flat tree: nodes are in one array and refer to each other by index. Buffers are reused by the next parse.
- Scope analysis decides which variables live in registers and which in an environment on the heap; only captured ones do. The bindings of a loop are copied per iteration only if they are captured.
- Functions are **compiled lazily**: the first call generates bytecode from the script's syntax tree, or parses the function again if the tree has been dropped (`trees.goc`).
- The bytecode is **register based**, 8 bytes per instruction, `op:u16 a:u16 b:u16 c:u16`, with further operands in the next instruction's place. Property accesses, globals, calls and arithmetic have a feedback slot, an inline cache or a record of types, that the interpreter and the first tier write and the optimizer reads.
- Indirect `eval` and `new Function` have a compilation cache keyed by text, place and realm (`evalcache.goc`).
- There is no bytecode cache on disk: a 3 MB script compiles in about 31 ms, which does not justify validating untrusted bytecode.

## 6. Execution and calling convention

- **The JS stack** is memory of its own and holds `callee | this | arguments … | registers`. The first registers are the parameters, in the place of the arguments. **Frames** (`vm/frame.goc`, 96 bytes) are in a separate array: function, code, next instruction, environment, `new.target` and so on. The interpreter and all machine code use the same frames, so execution can switch between them at any bytecode boundary.

- A call from JS to JS in the interpreter uses no native stack. Suspending a generator or async function copies its registers to the heap, and resuming copies them back.
- Built-in functions are `func(vm VM, args Args) Value`.
- **Exceptions**: an operation returns the special value `Exc`, and the exception is in `vm.exc`. There is no native unwinding.
- **Interrupts**: loops and function entries test one flag, for timeouts, limits and `Terminate`.

## 7. Machine code

On arm64 and x86-64 there are two tiers above the interpreter. Other processors use the interpreter.

| Tier | How | When |
|---|---|---|
| 0, interpreter | A `switch` loop in goc; also the reference the other tiers are tested against | Always |
| 1, baseline | Each bytecode by itself; registers stay on the JS stack; inline caches and fast paths for int32 and double are machine code, the rest calls goc functions | Counting calls and loops |
| 2, optimizing | SSA from bytecode and feedback: speculation on types, inlining, unboxing, escape analysis, common subexpressions, loop invariants, linear-scan register allocation. A failed guard writes the state back to the JS stack and continues in tier 1 | Higher counts |

- Memory is never writable and executable at once: `MAP_JIT` with per-thread protection on macOS, and two mappings of the same memory on Linux.
- Machine code keeps the chain of frame pointers, so goc's crash traces and sampling profilers can walk through it.
- There is no LLVM at run time: it is over a hundred megabytes and takes milliseconds per function.
- Cells that machine code refers to are kept in `CodeData.kept`.

Regular expressions and WebAssembly have compilers of their own. WebAssembly starts in a baseline compiler and moves hot functions to an optimizing one on helper threads.

The details are in [jit.md](jit.md).

## 8. Embedding interface

`vm/api.goc` has what a small program needs; the [README](../README.md#embedding) shows an example. `vm/embed*.goc` is for hosts such as a browser. A host implements two interfaces: `Host` (modules, unhandled rejections, permission for eval) and `Embedder` (host functions, the ownership of objects, structured clone).

- **Lifetime of values**: values obtained between `OpenScope` and `CloseScope` are protected by `Hold`; `Escape` keeps one for an outer scope, and `NewGlobal` keeps one until it is freed.
- **Host classes**: `DefineClass` once; constructors and prototypes are made when a context first uses them. Instances store a `HostRef`. Interceptors for named and indexed properties go through `exotic.goc`, while ordinary properties still use inline caches.
- **Contexts**: a realm with a number. `CloseContext` moves the contents of the global object to a new cell and leaves the old one to the successor (`Replaces`), so a WindowProxy keeps its identity. Access to the global of another origin throws.
- **Wrappers** are found by `HostRef` and world. A full collection asks `Embedder.Roots` once for all of them; the dead ones are reported by `Finalized`.
- **Exceptions**: after an operation returns `Exc`, call `Fail` to make the exception a pending state. A host function returns `HostThrew` to hand it back to the script. After `Terminate` every operation fails until `ClearTerminate`.
- **Structured clone** reads and writes version 15 of V8's format.

A VM belongs to the thread that made it. Only `Terminate` may be called from another one.

## 9. Debugger

`vm/debug*.goc`. Without a debugger it costs nothing: hot paths have no checks for it.

- **While it is on, only the interpreter runs.** `DebugOn` clears all entries of machine code; functions running in it move to the interpreter at the next loop header or return.
- **Stopping** replaces the opcode of an instruction with `opBreak`. Code that needs the original must use `realOp`.
- **Places to stop** are statements, calls, returns and suspensions. The compiler records only statements and scopes; the rest comes from compiling the script again when needed. Stepping follows V8's rules.
- **Evaluating in a frame** copies the variables in registers to a temporary environment and writes them back afterwards.
- **Async stack traces** hang on reactions and host tasks. **Heap snapshots** and profiles use V8's formats.

Not supported: `restartFrame`, `setScriptSource`, hashes of scripts, top-level await and redeclaration in REPL mode.

## 10. Safety

goc's checks cover neither generated machine code nor access to the heap through `unsafe`. What stands in for them: `unsafe` is confined to a few accessor functions, collections can be forced at every opportunity and the heap verified afterwards, and all tiers must print the same for the same scripts. That is testing, not a guarantee. **Run untrusted code only in a sandboxed process.**
