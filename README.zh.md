# goc-jsvm

> **语言**：[English](README.md) | 中文

[![CI](https://github.com/qizhanchan/goc-jsvm/actions/workflows/ci.yml/badge.svg)](https://github.com/qizhanchan/goc-jsvm/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

用 [goc](https://github.com/qizhanchan/goc) 从零写的 JavaScript 引擎。goc 是一种 Go 语法、没有垃圾回收的系统编程语言。引擎可以嵌入 goc 程序，不依赖第三方 C/C++ 库。

- **现代 JavaScript**：通过 [test262](https://github.com/tc39/test262) 99.7% 的测试，包括模块、异步生成器、Intl 和 Temporal。
- **即时编译**（arm64 与 x86-64）：基线与优化两级，有内联、逃逸分析和去优化。
- **自己的垃圾回收**：分代，增量、多线程标记，在另一个线程上清扫。
- **WebAssembly**：支持 SIMD、线程、GC、异常处理和尾调用，有自己的两级编译器。
- **面向浏览器一类的宿主**：宿主对象的类、上下文、结构化克隆、调试器、堆快照与性能采样。

在 Apple M5 上，JetStream 3 的分数约为 [V8 的 0.66 倍](docs/performance.zh.md)；在一台较旧的 Linux x86-64 机器上是 0.59 倍。

> **状态：实验性。** 嵌入接口可能会变。引擎没有做过安全审计：不可信的代码只应在有沙箱的进程里运行。

## 平台

| | JavaScript | WebAssembly 与正则 |
|---|---|---|
| macOS arm64、Linux arm64、Linux x86-64 | 解释器与 JIT | 解释器与机器码 |

x86-64 上的机器码要求处理器有 AVX2、BMI2 和 FMA（Intel 从 Haswell 起，AMD 从 Zen 起）。没有的话全部由解释器执行。

## 构建

需要 [goc](https://github.com/qizhanchan/goc) 0.1.6 以上。在 macOS 15 以上、Apple 芯片的机器上：

```bash
brew install qizhanchan/tap/goc
```

Linux x86-64 从 goc 的[发布页](https://github.com/qizhanchan/goc/releases)下载，另外需要 LLVM 22。Linux arm64 要从源码构建 goc。然后：

```bash
git clone https://github.com/qizhanchan/goc-jsvm && cd goc-jsvm
mkdir -p bin
goc build -O 2 -o bin/gocjs ./cmd/gocjs
bin/gocjs -e 'print([3, 1, 2].toSorted())'
```

在 Linux 上，时区依赖系统的 tz 数据库；Ubuntu 24.04 把 `Africa/Asmera` 这类旧名字放在 `tzdata-legacy` 包里。

`gocjs` 运行文件，`.mjs` 结尾的当作模块。它是试用引擎的小工具，有 `print`，没有 Node 的模块，也没有 console。

## 嵌入

`goc get github.com/qizhanchan/goc-jsvm` 把引擎加入一个 goc 模块。下面的程序给脚本提供一个函数，再运行一段脚本：

```go
package main

import (
	"fmt"

	"github.com/qizhanchan/goc-jsvm/vm"
)

// add 是给脚本用的函数。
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
	m.RunJobs() // promise 与 async 函数
	m.Close()
}
```

- VM 属于创建它的线程。`Terminate` 可以在任何线程上调用，用来停止正在运行的脚本。
- 局部变量里的值不会被回收。`Vec`、`map`、`Box` 里的值**会**：用 `Keep` 和 `Drop` 保护它们。
- `SetHost` 让脚本能导入模块，`shell/shell.goc` 是从文件加载的例子。

面向大型宿主的接口见[总体设计](docs/design.zh.md#8-嵌入接口)。

## 一致性

test262 的提交 [`3af36be`](https://github.com/tc39/test262/tree/3af36bec45bd4f72d4b57366653578e1e4dafef7)，全部目录共 52,776 项：失败 114 项，各级失败的是同一批；跳过 27 项，它们测的是装饰器或需要 `document.all`。失败的有 64 项是 ShadowRealm，其余大多是尾调用。名单在 [`cmd/test262/known-failures.txt`](cmd/test262/known-failures.txt)，出现名单之外的失败时 CI 不通过。在 Ubuntu 上还会多失败一项，测的是时区之间的链接：它的 tz 数据库为这些时区保留了各自的历史。

不支持：

- ShadowRealm、JavaScript 的尾调用、装饰器
- 超过 64k 个寄存器的函数
- WebAssembly 的类型反射
- arm64 与 x86-64 以外处理器的 JIT；在这些处理器上，WebAssembly 也没有 JavaScript Promise Integration（`WebAssembly.Suspending`）

## 文档

- [总体设计](docs/design.zh.md)：值、堆、对象、字节码、嵌入接口、调试器
- [JIT](docs/jit.zh.md)：各级编译、优化器做了什么、试过而放弃的
- [性能](docs/performance.zh.md)：与 V8 的对比，差距在哪里
- [参与开发](CONTRIBUTING.zh.md)：构建、测试、代码的规则

## 许可

MIT，见 [LICENSE](LICENSE)。来自其他项目的数据与代码列在 [NOTICE](NOTICE)。
