// Memory faults in compiled code become traps. The handler looks up the pc in
// a table that is read without locks; other faults go to whoever handled them
// before.
#if defined(__linux__) && !defined(_GNU_SOURCE)
#define _GNU_SOURCE
#endif
#include <signal.h>
#include <stdatomic.h>
#include <stdint.h>
#if defined(__APPLE__)
#include <sys/ucontext.h>
#else
#include <ucontext.h>
#endif

#define MAX_RANGES 16384
#define MEM_FAULT (UINT64_C(1) << 63)  // memFault in code.goc

#if defined(__linux__) && defined(__x86_64__)
// X17 is one of them: see asm/regfile_amd64.c.
extern __attribute__((tls_model("initial-exec"), visibility("hidden"))) _Thread_local uint64_t gocjs_asm_words[100];
#endif

static struct {
  _Atomic uintptr_t lo, hi;
} ranges[MAX_RANGES];
static _Atomic uint32_t used;
static _Atomic uintptr_t fault_stub;
static struct sigaction old_segv, old_bus;

int32_t gocjs_wasm_add_range(uintptr_t lo, uintptr_t hi) {
  for (uint32_t i = 0; i < MAX_RANGES; i++) {
    uintptr_t none = 0;
    if (atomic_load(&ranges[i].lo) != 0) continue;
    if (!atomic_compare_exchange_strong(&ranges[i].lo, &none, lo)) continue;
    atomic_store(&ranges[i].hi, hi);
    uint32_t n = atomic_load(&used);
    while (n < i + 1 && !atomic_compare_exchange_weak(&used, &n, i + 1)) {}
    return 1;
  }
  return 0;
}

void gocjs_wasm_remove_range(uintptr_t lo) {
  uint32_t n = atomic_load(&used);
  for (uint32_t i = 0; i < n; i++) {
    if (atomic_load(&ranges[i].lo) == lo) {
      atomic_store(&ranges[i].hi, 0);
      atomic_store(&ranges[i].lo, 0);
      return;
    }
  }
}

static int in_code(uintptr_t pc) {
  uint32_t n = atomic_load(&used);
  for (uint32_t i = 0; i < n; i++) {
    uintptr_t hi = atomic_load(&ranges[i].hi);
    if (pc < hi && pc >= atomic_load(&ranges[i].lo)) return 1;
  }
  return 0;
}

static void on_fault(int sig, siginfo_t* info, void* ctx) {
  ucontext_t* uc = ctx;
#if defined(__APPLE__) && defined(__aarch64__)
  uintptr_t pc = uc->uc_mcontext->__ss.__pc;
  if (in_code(pc)) {
    uc->uc_mcontext->__ss.__x[17] = pc | MEM_FAULT;
    uc->uc_mcontext->__ss.__pc = atomic_load(&fault_stub);
    return;
  }
#elif defined(__linux__) && defined(__aarch64__)
  uintptr_t pc = uc->uc_mcontext.pc;
  if (in_code(pc)) {
    uc->uc_mcontext.regs[17] = pc | MEM_FAULT;
    uc->uc_mcontext.pc = atomic_load(&fault_stub);
    return;
  }
#elif defined(__linux__) && defined(__x86_64__)
  uintptr_t pc = uc->uc_mcontext.gregs[REG_RIP];
  if (in_code(pc)) {
    gocjs_asm_words[17] = pc | MEM_FAULT;
    uc->uc_mcontext.gregs[REG_RIP] = atomic_load(&fault_stub);
    return;
  }
#else
  (void)uc;
  (void)in_code;
#endif
  struct sigaction* o = sig == SIGBUS ? &old_bus : &old_segv;
  if (o->sa_flags & SA_SIGINFO) {
    o->sa_sigaction(sig, info, ctx);
  } else if (o->sa_handler == SIG_DFL || o->sa_handler == SIG_IGN) {
    sigaction(sig, o, 0);  // the access is repeated and ends the process
  } else {
    o->sa_handler(sig);
  }
}

int32_t gocjs_wasm_install(uintptr_t stub) {
#if defined(__aarch64__) && (defined(__APPLE__) || defined(__linux__)) || defined(__linux__) && defined(__x86_64__)
  atomic_store(&fault_stub, stub);
  struct sigaction sa = {0};
  sa.sa_sigaction = on_fault;
  sigemptyset(&sa.sa_mask);
  sa.sa_flags = SA_SIGINFO | SA_ONSTACK;
  return sigaction(SIGSEGV, &sa, &old_segv) == 0 && sigaction(SIGBUS, &sa, &old_bus) == 0;
#else
  (void)stub;
  return 0;
#endif
}
