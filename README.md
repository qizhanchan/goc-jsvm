# goc-jsvm

> **Language**: English | [中文](README.zh.md)

[![CI](https://github.com/qizhanchan/goc-jsvm/actions/workflows/ci.yml/badge.svg)](https://github.com/qizhanchan/goc-jsvm/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

A JavaScript engine written from scratch in [goc](https://github.com/qizhanchan/goc), a systems language with Go's syntax and no garbage collector. It can be embedded in goc programs and uses no third-party C or C++ library.

- **Modern JavaScript**: 99.7% of the [test262](https://github.com/tc39/test262) tests pass, including modules, async generators, Intl and Temporal.
- **Just-in-time compiler** for arm64 and x86-64: a baseline and an optimizing tier, with inlining, escape analysis and deoptimization.
- **Garbage collector** of its own: generational, with incremental and parallel marking and sweeping on another thread.
- **WebAssembly** with SIMD, threads, GC, exception handling and tail calls, and two compilers of its own.
- **For hosts such as a browser**: classes of host objects, contexts, structured clone, a debugger, heap snapshots and profiles.

On JetStream 3 it reaches about [0.66 of V8's score](docs/performance.md) on an Apple M5, and 0.59 on an older x86-64 machine with Linux.

> **Status: experimental.** The embedding interface may change. The engine has had no security audit: run untrusted code only in a sandboxed process.

## Platforms

| | JavaScript | WebAssembly and regular expressions |
|---|---|---|
| macOS arm64, Linux arm64, Linux x86-64 | interpreter and JIT | interpreter and machine code |

On x86-64 machine code needs a processor with AVX2, BMI2 and FMA (Intel since Haswell, AMD since Zen). On others everything runs in the interpreters.

## Building

Needs [goc](https://github.com/qizhanchan/goc) 0.1.7 or later. On macOS 15 or later with Apple silicon:

```bash
brew install qizhanchan/tap/goc
```

For Linux x86-64, take the archive from goc's [releases page](https://github.com/qizhanchan/goc/releases); it needs LLVM 22. On Linux arm64, build goc from source. Then:

```bash
git clone https://github.com/qizhanchan/goc-jsvm && cd goc-jsvm
mkdir -p bin
goc build -O 2 -o bin/gocjs ./cmd/gocjs
bin/gocjs -e 'print([3, 1, 2].toSorted())'
```

On Linux, time zones need the system's tz database; on Ubuntu 24.04 the old names, such as `Africa/Asmera`, are in the package `tzdata-legacy`.

`gocjs` runs files; those that end in `.mjs` are modules. It is a small shell for trying out the engine, with `print` but without Node's modules or a console.

## Embedding

`goc get github.com/qizhanchan/goc-jsvm` adds the engine to a goc module. This program gives scripts a function and runs one:

```go
package main

import (
	"fmt"

	"github.com/qizhanchan/goc-jsvm/vm"
)

// add is a function for scripts.
func add(m vm.VM, args vm.Args) vm.Value {
	if !args.At(0).IsNumber() || !args.At(1).IsNumber() {
		return m.ThrowTypeError("add: two numbers, please")
	}
	return vm.Number(args.At(0).Float() + args.At(1).Float())
}

func main() {
	m := vm.New(vm.Options{MaxHeap: 256 << 20})
	_ = m.NewRealm()
	m.SetGlobalFunc("add", 2, add)

	r := m.Run(vm.Source{Text: Vec[byte]("[1, 2, 3].map(x => add(x, 0.5)).join(' ')"), URL: "hello.js"})
	if r == vm.Exc {
		fmt.Println("Uncaught " + m.Describe(m.TakeException()))
	} else {
		fmt.Println(m.Describe(r)) // 1.5 2.5 3.5
	}
	m.RunJobs() // promises and async functions
	m.Close()
}
```

- A VM belongs to the thread that made it. `Terminate` may be called from any thread and stops a running script.
- Values in local variables are safe from the garbage collector. Values in a `Vec`, a `map` or a `Box` are **not**: protect them with `Keep` and `Drop`.
- `SetHost` lets scripts import modules; `shell/shell.goc` is an example that loads files.

The interface for larger hosts is described in the [design](docs/design.md#8-embedding-interface).

## Conformance

test262 at commit [`3af36be`](https://github.com/tc39/test262/tree/3af36bec45bd4f72d4b57366653578e1e4dafef7), all directories, 52,776 tests: 114 fail, in every tier the same ones, and 27 are skipped because they are about decorators or need `document.all`. Of the failures 64 are about ShadowRealm and most others about tail calls. The list is in [`cmd/test262/known-failures.txt`](cmd/test262/known-failures.txt), and CI fails if another test does. On Ubuntu one more fails, about links between time zones, because its tz database is built with separate histories for them.

Not supported:

- ShadowRealm, tail calls in JavaScript, decorators
- Functions with more than 64k registers
- WebAssembly type reflection
- A JIT for processors other than arm64 and x86-64; there, WebAssembly has no JavaScript Promise Integration (`WebAssembly.Suspending`) either

## Documentation

- [Design](docs/design.md): values, heap, objects, bytecode, embedding interface, debugger
- [The JIT](docs/jit.md): the tiers, what the optimizer does, what was tried and dropped
- [Performance](docs/performance.md): results against V8 and where the difference comes from
- [Contributing](CONTRIBUTING.md): building, testing, rules of the code

## License

MIT, see [LICENSE](LICENSE). Data and code from other projects are listed in [NOTICE](NOTICE).
