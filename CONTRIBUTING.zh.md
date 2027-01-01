# 参与开发

> **语言**：[English](CONTRIBUTING.md) | 中文

欢迎提 issue 和 pull request，中英文都可以。较大的改动请先开 issue。改引擎之前先读[总体设计](docs/design.zh.md)，改机器码之前先读 [JIT](docs/jit.zh.md)。

## 构建与测试

需要 goc 0.1.7 以上（见 [README](README.zh.md#构建)）和 Python 3。脚本使用 `PATH` 里的 `goc`，没有时用 `../goc/bin/goc`；用 `GOC` 指定别的。

```bash
scripts/check.sh                     # 文档、格式、vet 和全部单元测试
scripts/js.sh file.js                # 构建 bin/gocjs 并运行一个文件
goc test ./shell                     # 单个包
scripts/get-test262.sh               # 把一致性测试取到 3rd_party/test262
scripts/test262.sh -check            # 全部跑一遍，与已知失败名单比较
scripts/test262.sh built-ins/Map     # 只跑一部分
scripts/linux.sh                     # 用 podman 在 Linux 上跑单元测试，需要 ../goc 是 goc 的 git 仓库
```

`vm/names_gen.goc` 列出引擎用到的属性名。用了新的名字之后运行 `python3 tools/gennames/gen.py`；文件过期时 `check.sh` 会失败。

改动之后要跑什么：

| 改了什么 | 跑什么 |
|---|---|
| 任何东西 | `scripts/check.sh` |
| 内建函数、解析器 | 加上 test262 的相关目录 |
| 分配、回收、缓存 | 再用 `GOCJS_STRESS=1` 和 `3` 各跑一遍，都带 `GOCJS_VERIFY=1` |
| 标记、清扫 | 在上一条的基础上加 `GOCJS_MARK=wait` 和 `GOCJS_SWEEP=wait` |
| JIT、调用、协程 | 加上 `GOCJS_JIT=opt scripts/test262.sh -check`，再用 `bg` 跑一遍 |
| `asm`、代码生成器 | 以上各项在 arm64 与 x86-64 上各跑一遍 |

`shell/testdata/tiers` 里的脚本在每一级的输出必须相同，`goc test ./shell` 会用所有模式跑它们。修 JIT 的错误时，在这里加一个脚本。

## 环境变量

用于命令行程序和测试：

| 变量 | 作用 |
|---|---|
| `GOCJS_JIT` | `0` 只用解释器；`base` 不用第二级；`eager` 第一次调用就用第一级；`opt` 很早进第二级，在脚本线程上编译；`bg` 同样早，在帮手线程上编译 |
| `GOCJS_STRESS=n` | 空闲链表每补充 n 次就回收一次 |
| `GOCJS_VERIFY=1` | 每次回收后检查堆 |
| `GOCJS_MARK`、`GOCJS_SWEEP` | `0` 不用帮手线程；`wait` 总是用并等它们。`GOCJS_MARK=n` 指定帮手个数 |
| `GOCJS_GCTRACE=1` | 报告每次回收 |
| `GOCJS_OPT` | `1` 报告编译与去优化；`2` 再打印图；`4` 让每次去优化指到出错的那条指令 |
| `GOCJS_OPT_FROM`、`GOCJS_OPT_TO`、`GOCJS_OPT_ONLY` | 只让部分函数进第二级，用来找出错的那个 |
| `GOCJS_PERFMAP` | `1` 列出机器码的地址；`2` 细到每条指令 |
| `GOCJS_REGEX_JIT` | `always` 或 `off` |
| `GOCJS_WASM` | `interp`、`baseline` 或 `opt` |
| `TEST262`、`JETSTREAM` | 这两套测试的位置，默认在 `3rd_party/` 下 |

## 代码的规则

垃圾回收：

- 局部变量和参数里的 `Value` 与单元地址是根，可以跨分配使用。
- goc 容器（`Vec[Value]`、`map`、`Box`）不会被扫描。要跨分配存活的值用 `vm.Roots()` 或堆单元存放。编译器留着的单元（如类字段的字面量）也一样：要放进 `consts`。
- 往单元里存引用，要用带写屏障的函数（`setSlot`、`setElem` 等）。只有刚分配、之后没有再分配过的单元可以直接写。
- 新增一种单元，要在 `trace` 里加分支；拥有堆外内存的还要在 `finalize` 里加。`marker.run` 直接处理的种类，布局写在两处，要一起改。
- 遍历堆之前先调 `finishSweep`。

异常：

- 返回 `Value` 的操作抛异常时返回 `Exc`，其他操作多返回一个 `ok bool`。调用者立即返回，不再运行脚本。
- panic 表示引擎自己有错误。

不安全的代码：

- 指向堆的裸指针只出现在 `vm/mem.goc`、`vm/heap*.goc` 和各种单元的访问函数里。

## 性能

工具在 `tools/bench`，需要 Python；做采样的需要 macOS。与 V8 比较需要 `PATH` 里有 `d8`。先取测试集，并构建运行它的程序：

```bash
git clone --depth 1 -b JetStream3.0 https://github.com/WebKit/JetStream 3rd_party/JetStream
goc build -O 2 -o bin/gocd8 ./cmd/gocd8
python3 tools/bench/score.py -n 3 -j 2 v8 bin/gocd8
```

| 工具 | 看什么 |
|---|---|
| `score.py` | 各版本的 JetStream 分数，相对第一个 |
| `mk.py`、`steady.sh`、`perit.py` | 把一项测试做成单个脚本；全部编译完成后每轮的时间或指令数 |
| `opcost.py` | 单个操作的指令数，用例在 `tools/bench/ops` |
| `prof.py`、`incl.py`、`entry.py`、`callers.py` | 时间花在哪：按函数、按阶段、按进入运行时的入口、按调用者 |
| `jitprof.py`、`opmix.py`、`hot.py` | 优化代码内部的时间花在哪 |
| `counters.py` | 处理器在等什么，需要 Xcode |

用法写在每个文件的开头。先读[测量的经验](docs/performance.zh.md#测量)。以提速为目的的改动，请附上全部测试的数据，并与之前的版本同场测量。

## 生成的文件

| 文件 | 生成工具 | 来源 |
|---|---|---|
| `intl/data/*.bin` | `tools/genintl/gen.py` | ICU 的 `source/data` |
| `unicodex/*_tables.goc` | `tools/genunicode/gen.py` | ICU 的 `source/data/unidata` |
| `intl/lunar_gen.goc` | `tools/gentemporal/gen.py` | ICU4X |
| `crmath/tables.goc` | `tools/gencrmath/gen.py` | 计算得到 |
| `vm/pow10_gen.goc` | `tools/genpow10/gen.py` | 计算得到 |
| `asm/testdata/arm64.txt` | `asm/gen_table.sh` | LLVM 的汇编器 |
| `asm/testdata/semantics.txt` | 在 arm64 上执行 `GOCJS_ASM_RECORD=1 goc test ./asm` | 处理器的实际结果；x86-64 必须相同 |
| `regex/testdata/golden.txt`、`unicodex/testdata/v8.txt` | `regex/testdata/gen.js`、`tools/genunicode/golden.js` | V8，用 `d8` |

## Pull request

每个只做一件事，在提交说明里写清为什么需要这个改动。修 bug 要带一个修复前会失败的测试。文档两种语言都要改：英文是默认的 `X.md`，中文是 `X.zh.md`。提交贡献即表示同意按 [MIT 许可](LICENSE)发布。
