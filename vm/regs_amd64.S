#include "goc_asm.h"
GOC_FUNC(saveRegs)
	movq %rbx, (%rdi)
	movq %rbp, 8(%rdi)
	movq %r12, 16(%rdi)
	movq %r13, 24(%rdi)
	movq %r14, 32(%rdi)
	movq %r15, 40(%rdi)
	movq %rsp, %rax
	ret
GOC_END(saveRegs)

// See b_wasm_jspi.goc: there are no other stacks on this machine yet.
GOC_FUNC(wasmSwitch)
	ud2
GOC_END(wasmSwitch)
GOC_FUNC(wasmStackStart)
	xorl %eax, %eax
	ret
GOC_END(wasmStackStart)

// func ahead(far, near, third uintptr)
// See promise.goc: only the first step here.
GOC_FUNC(ahead)
	movq 8(%rdi), %rax
	prefetcht0 (%rax)
	prefetcht0 64(%rax)
	ret
GOC_END(ahead)
