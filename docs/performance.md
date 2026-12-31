# Performance

> **Language**: English | [中文](performance.zh.md)

goc-jsvm is measured against V8 with [JetStream 3](https://github.com/WebKit/JetStream/tree/JetStream3.0).

## Results

JetStream 3, scores relative to V8 (more is better, V8 = 1), as geometric means over 70 tests:

| | Score | First | Worst | Average |
|---|---|---|---|---|
| goc-jsvm | 0.66 | 0.77 | 0.60 | 0.64 |

Measured on 2026-12-26 on an Apple M5 with macOS, against `d8` 16.0 from Homebrew. Every test ran in a process of its own, five times, two processes at a time, and the best run counts. Other programs were running on the machine, and single tests vary by about ±10% between runs. *First*, *Worst* and *Average* are JetStream's own figures for the first, the slowest and the average iteration.

Not included: FlightPlanner (a function with more than 64k registers) and two dotnet tests, which do not run, and WSL, which is too slow.

The tests furthest behind V8:

| Test | Relative score |
|---|---|
| doxbee-async | 0.41 |
| typescript-lib | 0.47 |
| js-tokens | 0.48 |
| ML | 0.49 |
| Babylon, mobx-startup | 0.50 |
| acorn-wtb, threejs | 0.51 |

Garbage collection: the longest pause in a test that allocates heavily was 13 ms, with 12 to 39 ms in V8.

There are no such numbers for Linux. On x86-64, where JavaScript runs in the interpreter, expect it to be many times slower than V8.

## Where the difference comes from

Once everything is compiled, an iteration of most tests executes 1.7 to 2.9 times as many instructions as in V8, at a similar speed per instruction. No single part stands out. In the JavaScript tests about half of the time is spent in machine code and a quarter in built-in functions and the runtime, spread over many of them; the rest is parsing, collection, regular expressions and compilation.

What would help most, by expected effect:

1. Fewer instructions in the code of parsers and other large programs, which many tests have in common.
2. Inlining small async functions, to save the coroutine of each call.
3. Not scanning arrays that hold only numbers, and skipping the check for holes in arrays without any.
4. Parsing: there is no pre-parser that skips functions which are not called yet.
5. Cheaper result objects of regular expressions, and cheaper generators.

## Measuring

[CONTRIBUTING.md](../CONTRIBUTING.md#performance) describes the tools. What we have learned about using them:

- Compare builds only within one call of `score.py`. The load of the machine and its clock change scores by more than most optimizations do.
- Look at all tests, not just the total. The total can rise by 1% while one test loses a third.
- For small differences compare instruction counts; they hardly depend on load.
- When instructions are equal but cycles are not, look at memory with `counters.py`.
