# gen.py > vm/pow10_gen.goc: the powers of ten for shortDigits (vm/conv.goc).
KMIN, KMAX = -292, 324


def g(k):
    """10^k scaled into [2^127, 2^128) and rounded up."""
    if k >= 0:
        p = 10**k
        sh = 127 - (p.bit_length() - 1)
        return p << sh if sh >= 0 else -((-p) >> -sh)
    p = 10**-k
    return -((-(1 << (127 + p.bit_length()))) // p)


print('package vm\n')
print('// pow10Tab has, for each k from %d to %d, the 128 bits of 10^k from its first one' % (KMIN, KMAX))
print('// on, rounded up: the high half, then the low half. Made by tools/genpow10/gen.py.')
print('const pow10Min = %d\n' % KMIN)
print('var pow10Tab = [%d]uint64{' % (2 * (KMAX - KMIN + 1)))
for k in range(KMIN, KMAX + 1):
    v = g(k)
    assert 1 << 127 <= v < 1 << 128
    print('\t0x%016x, 0x%016x,' % (v >> 64, v & (1 << 64) - 1))
print('}')
