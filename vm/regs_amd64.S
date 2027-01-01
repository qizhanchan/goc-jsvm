#include "goc_asm.h"

// X22 to X28 and D8 to D15 of generated code are words of the thread, see
// asm/asm_amd64.goc: calls preserve them like registers.
#ifdef __linux__
.macro WORDS op
	movq gocjs_asm_words@gottpoff(%rip), %rax
	\op 176, 48
	\op 184, 56
	\op 192, 64
	\op 200, 72
	\op 208, 80
	\op 216, 88
	\op 224, 96
	\op 384, 104
	\op 400, 112
	\op 416, 120
	\op 432, 128
	\op 448, 136
	\op 464, 144
	\op 480, 152
	\op 496, 160
.endm
#else
.macro WORDS op
.endm
#endif

// func saveRegs(buf uintptr) uintptr
// Stores the callee-saved registers in buf[22] and returns sp.
.macro TOBUF from, to
	movq %fs:\from(%rax), %rcx
	movq %rcx, \to(%rdi)
.endm
GOC_FUNC(saveRegs)
	movq %rbx, (%rdi)
	movq %r12, 8(%rdi)
	movq %r13, 16(%rdi)
	movq %r14, 24(%rdi)
	movq %r15, 32(%rdi)
	movq %rbp, 40(%rdi)
	WORDS TOBUF
	movq %rsp, %rax
	ret
GOC_END(saveRegs)

// func wasmSwitch(save, to uintptr)
// Saves the callee-saved registers on the stack and its sp in *save, and goes on
// where the stack to was left.
.macro PUT from, to
	movq %fs:\from(%rax), %rcx
	movq %rcx, \to(%rsp)
.endm
.macro GET to, from
	movq \from(%rsp), %rcx
	movq %rcx, %fs:\to(%rax)
.endm
GOC_FUNC(wasmSwitch)
	subq $168, %rsp
	movq %rbx, (%rsp)
	movq %r12, 8(%rsp)
	movq %r13, 16(%rsp)
	movq %r14, 24(%rsp)
	movq %r15, 32(%rsp)
	movq %rbp, 40(%rsp)
	WORDS PUT
	movq %rsp, (%rdi)
	movq %rsi, %rsp
	WORDS GET
	movq (%rsp), %rbx
	movq 8(%rsp), %r12
	movq 16(%rsp), %r13
	movq 24(%rsp), %r14
	movq 32(%rsp), %r15
	movq 40(%rsp), %rbp
	addq $168, %rsp
	ret
GOC_END(wasmSwitch)

// func wasmStackStart() uintptr
// Returns where a new stack starts: it calls r12 with rbx, which never returns.
GOC_FUNC(wasmStackStart)
	leaq 1f(%rip), %rax
	ret
1:	movq %rbx, %rsi
	xorl %edi, %edi
	callq *%r12
	ud2
GOC_END(wasmStackStart)

// func ahead(far, near, third uintptr)
// See promise.goc and regs_arm64.S.
.macro PREFETCH_CELL r, skip
	movq \r, %rcx
	shrq $48, %rcx
	jnz \skip
	testq %r8, \r
	jz \skip
	prefetcht0 (\r)
.endm
GOC_FUNC(ahead)
	movabsq $0x7fffffff0000, %r8
	movq 8(%rdi), %r9
	movq 16(%rdi), %r10
	prefetcht0 (%r9)
	prefetcht0 64(%r9)
	PREFETCH_CELL %r10, 1f
1:	testq %rsi, %rsi
	jz 3f
	movq 8(%rsi), %r9
	movq 32(%r9), %r10
	movq 40(%r9), %r11
	PREFETCH_CELL %r10, 2f
	prefetcht0 64(%r10)
2:	PREFETCH_CELL %r11, 3f
3:	testq %rdx, %rdx
	jz 4f
	movq 8(%rdx), %r9
	movq 32(%r9), %r10
	movq %r10, %rcx
	shrq $48, %rcx
	jnz 4f
	testq %r8, %r10
	jz 4f
	movzwl %r10w, %ecx // a small cell at the end of its page is no function
	cmpl $0xffd8, %ecx
	ja 4f
	movq 24(%r10), %r9
	movq 32(%r10), %r11
	PREFETCH_CELL %r9, 4f
	PREFETCH_CELL %r11, 4f
4:	ret
GOC_END(ahead)
