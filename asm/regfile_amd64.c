// The words of a thread that stand for arm64 registers without one of their own
// on x86-64: see asm_amd64.goc. Other processors have no use for them.
#if defined(__x86_64__)
#include <stdint.h>

__attribute__((tls_model("initial-exec"), aligned(16), visibility("hidden")))
_Thread_local uint64_t gocjs_asm_words[100];

// The distance of the words from the thread pointer, the same in all threads.
int64_t gocjs_asm_regfile(void) {
  uintptr_t tp;
  __asm__("movq %%fs:0, %0" : "=r"(tp));
  return (int64_t)((uintptr_t)gocjs_asm_words - tp);
}

int32_t gocjs_asm_cpu(void) {
  __builtin_cpu_init();
  return __builtin_cpu_supports("avx2") && __builtin_cpu_supports("bmi") && __builtin_cpu_supports("bmi2") &&
         __builtin_cpu_supports("fma") && __builtin_cpu_supports("lzcnt") && __builtin_cpu_supports("popcnt");
}
#endif
