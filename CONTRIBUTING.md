# Contributing

> **Language**: English | [中文](CONTRIBUTING.zh.md)

Issues and pull requests are welcome, in English or Chinese. For a larger change, please open an issue first. Read the [design](docs/design.md) before changing the engine, and [the JIT](docs/jit.md) before changing machine code.

## Building and testing

You need goc 0.1.7 or later (see the [README](README.md#building)) and Python 3. The scripts run the `goc` on your `PATH`, or `../goc/bin/goc`; set `GOC` to use another.

```bash
scripts/check.sh                     # documents, formatting, vet and all unit tests
scripts/js.sh file.js                # build bin/gocjs and run a file
goc test ./shell                     # one package
scripts/get-test262.sh               # fetch the conformance tests into 3rd_party/test262
scripts/test262.sh -check            # run them all and compare with the known failures
scripts/test262.sh built-ins/Map     # some of them
scripts/linux.sh                     # unit tests on Linux, with podman; needs a git checkout of goc in ../goc
```

`vm/names_gen.goc` lists the property names the engine uses. After using a new one, run `python3 tools/gennames/gen.py`; `check.sh` fails if the file is out of date.

What to run after a change:

| Changed | Run |
|---|---|
| Anything | `scripts/check.sh` |
| Built-in functions, the parser | also test262 for the directories concerned |
| Allocation, collection, caches | also with `GOCJS_STRESS=1` and `3`, each with `GOCJS_VERIFY=1` |
| Marking, sweeping | also `GOCJS_MARK=wait` and `GOCJS_SWEEP=wait` with the above |
| The JIT, calls, coroutines | also `GOCJS_JIT=opt scripts/test262.sh -check` and the same with `bg` |
| `asm`, code generators | the above on arm64 and on x86-64 |

`shell/testdata/tiers` has scripts that must print the same in every tier; `goc test ./shell` runs them in all modes. A bug in the JIT gets a script there.

## Environment variables

For the command line programs and tests:

| Variable | Effect |
|---|---|
| `GOCJS_JIT` | `0` interpreter only; `base` no tier 2; `eager` tier 1 from the first call; `opt` tier 2 early, on the script's thread; `bg` tier 2 early, on the helper thread |
| `GOCJS_STRESS=n` | Collect at every n-th refill of a free list |
| `GOCJS_VERIFY=1` | Check the heap after every collection |
| `GOCJS_MARK`, `GOCJS_SWEEP` | `0` no helper threads; `wait` always use them and wait. `GOCJS_MARK=n`: so many helpers |
| `GOCJS_GCTRACE=1` | Report collections |
| `GOCJS_OPT` | `1` report compilations and deopts; `2` also print graphs; `4` attribute each deopt to the exact instruction |
| `GOCJS_OPT_FROM`, `GOCJS_OPT_TO`, `GOCJS_OPT_ONLY` | Compile only some functions in tier 2, to find the one that goes wrong |
| `GOCJS_PERFMAP` | `1` list the addresses of machine code; `2` by instruction |
| `GOCJS_REGEX_JIT` | `always` or `off` |
| `GOCJS_WASM` | `interp`, `baseline` or `opt` |
| `TEST262`, `JETSTREAM` | Where these suites are, by default in `3rd_party/` |

## Rules of the code

Garbage collection:

- `Value`s and cell addresses in local variables and parameters are roots and may be used across allocations.
- goc containers (`Vec[Value]`, `map`, `Box`) are not scanned. Use `vm.Roots()` or a heap cell for what has to survive an allocation. That includes cells the compiler keeps, such as literals of class fields: put them into `consts`.
- Store references into cells through the functions with a write barrier (`setSlot`, `setElem`, …). Only a cell that was just allocated, with no allocation since, may be written directly.
- A new kind of cell needs a branch in `trace`, and in `finalize` if it owns memory outside the heap. Kinds handled in `marker.run` are laid out in two places: change both.
- Call `finishSweep` before walking the heap.

Exceptions:

- An operation that returns a `Value` returns `Exc` if it threw; others have an extra `ok bool`. The caller returns at once and runs no more script.
- A panic means an error in the engine.

Unsafe code:

- Raw pointers into the heap stay in `vm/mem.goc`, `vm/heap*.goc` and the accessors of each kind of cell.

## Performance

The tools are in `tools/bench` and need Python; those that sample need macOS. Comparisons with V8 need `d8` on the `PATH`. Get the suite and build the shell that runs it:

```bash
git clone --depth 1 -b JetStream3.0 https://github.com/WebKit/JetStream 3rd_party/JetStream
goc build -O 2 -o bin/gocd8 ./cmd/gocd8
python3 tools/bench/score.py -n 3 -j 2 v8 bin/gocd8
```

| Tool | What it shows |
|---|---|
| `score.py` | JetStream scores of builds relative to the first one |
| `mk.py`, `steady.sh`, `perit.py` | One test as a single script; its time, or its instructions, per iteration once everything is compiled |
| `opcost.py` | Instructions of single operations, listed in `tools/bench/ops` |
| `prof.py`, `incl.py`, `entry.py`, `callers.py` | Where time goes: by function, by phase, by entry into the runtime, by caller |
| `jitprof.py`, `opmix.py`, `hot.py` | Where time goes inside optimized code |
| `counters.py` | What the processor waits for; needs Xcode |

The first lines of each file say how to call it. Read [the advice on measuring](docs/performance.md#measuring) first. A change that is meant to make things faster should come with numbers for all tests, measured together with the previous build.

## Generated files

| Files | Made by | From |
|---|---|---|
| `intl/data/*.bin` | `tools/genintl/gen.py` | ICU's `source/data` |
| `unicodex/*_tables.goc` | `tools/genunicode/gen.py` | ICU's `source/data/unidata` |
| `intl/lunar_gen.goc` | `tools/gentemporal/gen.py` | ICU4X |
| `crmath/tables.goc` | `tools/gencrmath/gen.py` | computed |
| `vm/pow10_gen.goc` | `tools/genpow10/gen.py` | computed |
| `asm/testdata/arm64.txt` | `asm/gen_table.sh` | LLVM's assembler |
| `asm/testdata/semantics.txt` | `GOCJS_ASM_RECORD=1 goc test ./asm` on arm64 | what the processor does; x86-64 must do the same |
| `regex/testdata/golden.txt`, `unicodex/testdata/v8.txt` | `regex/testdata/gen.js`, `tools/genunicode/golden.js` | V8, with `d8` |

## Pull requests

Keep each to one subject, and say in the commit message why the change is needed. Fix a bug with a test that fails without the fix. Change both languages of a document; English is the default (`X.md`), Chinese is `X.zh.md`. By contributing you agree that your work is under the [MIT license](LICENSE).
