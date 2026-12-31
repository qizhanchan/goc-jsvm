#include "goc_asm.h"
// func saveRegs(buf uintptr) uintptr
// Stores the callee-saved registers in buf[20] and returns sp.
GOC_FUNC(saveRegs)
	stp x19, x20, [x0]
	stp x21, x22, [x0, #16]
	stp x23, x24, [x0, #32]
	stp x25, x26, [x0, #48]
	stp x27, x28, [x0, #64]
	stp d8, d9, [x0, #80]
	stp d10, d11, [x0, #96]
	stp d12, d13, [x0, #112]
	stp d14, d15, [x0, #128]
	mov x0, sp
	ret
GOC_END(saveRegs)

// func wasmSwitch(save, to uintptr)
// Saves the callee-saved registers on the stack and its sp in *save, and goes on
// where the stack to was left.
GOC_FUNC(wasmSwitch)
	sub sp, sp, #160
	stp x19, x20, [sp]
	stp x21, x22, [sp, #16]
	stp x23, x24, [sp, #32]
	stp x25, x26, [sp, #48]
	stp x27, x28, [sp, #64]
	stp d8, d9, [sp, #80]
	stp d10, d11, [sp, #96]
	stp d12, d13, [sp, #112]
	stp d14, d15, [sp, #128]
	stp x29, x30, [sp, #144]
	mov x9, sp
	str x9, [x0]
	mov sp, x1
	ldp x19, x20, [sp]
	ldp x21, x22, [sp, #16]
	ldp x23, x24, [sp, #32]
	ldp x25, x26, [sp, #48]
	ldp x27, x28, [sp, #64]
	ldp d8, d9, [sp, #80]
	ldp d10, d11, [sp, #96]
	ldp d12, d13, [sp, #112]
	ldp d14, d15, [sp, #128]
	ldp x29, x30, [sp, #144]
	add sp, sp, #160
	ret
GOC_END(wasmSwitch)

// func wasmStackStart() uintptr
// Returns where a new stack starts: it calls x20 with x19, which never returns.
GOC_FUNC(wasmStackStart)
	adr x0, 1f
	ret
1:	mov x1, x19
	mov x0, xzr
	blr x20
	brk #1
GOC_END(wasmStackStart)

// func ahead(far, near, third uintptr)
// See promise.goc. Prefetching something that is no address costs a walk of the
// page tables every time, so what may be another value is looked at first.
.macro PREFETCH_CELL r, skip
	lsr x15, \r, #48
	cbnz x15, \skip
	tst \r, x14
	b.eq \skip
	prfm pldl1keep, [\r]
.endm
GOC_FUNC(ahead)
	mov x14, #0x7fffffff0000
	ldp x9, x10, [x0, #8]
	prfm pldl1keep, [x9]
	prfm pldl1keep, [x9, #64]
	PREFETCH_CELL x10, 1f
1:	cbz x1, 3f
	ldr x9, [x1, #8]
	ldp x10, x11, [x9, #32]
	PREFETCH_CELL x10, 2f
	prfm pldl1keep, [x10, #64]
2:	PREFETCH_CELL x11, 3f
3:	cbz x2, 4f
	ldr x9, [x2, #8]
	ldr x10, [x9, #32]
	lsr x15, x10, #48
	cbnz x15, 4f
	tst x10, x14
	b.eq 4f
	and x15, x10, #0xffff // a small cell at the end of its page is no function
	mov x13, #0xffd8
	cmp x15, x13
	b.hi 4f
	ldp x11, x12, [x10, #24]
	PREFETCH_CELL x11, 4f
	PREFETCH_CELL x12, 4f
4:	ret
GOC_END(ahead)
