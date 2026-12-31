// Kernels for cmd/wasmbench. Each export takes a repeat count and returns a
// checksum.
//   clang --target=wasm32 -O2 -msimd128 -nostdlib -Wl,--no-entry -Wl,-z,stack-size=65536 -o kernels.wasm kernels.c
typedef unsigned int u32;
typedef unsigned char u8;
typedef unsigned long long u64;
#include <wasm_simd128.h>
#define X(n) __attribute__((export_name(#n))) u32 n(u32 rep)
static u32 rnd = 1;
static u32 next(void) { rnd ^= rnd << 13; rnd ^= rnd >> 17; return rnd ^= rnd << 5; }

__attribute__((noinline)) static u32 fibr(u32 n) { return n < 2 ? n : fibr(n - 1) + fibr(n - 2); }
X(fib) { u32 s = 0; while (rep--) s += fibr(32); return s; }

static u8 flags[1 << 20];
X(sieve) {
  u32 c = 0;
  while (rep--) {
    c = 0;
    for (u32 i = 0; i < sizeof flags; i++) flags[i] = 1;
    for (u32 i = 2; i < sizeof flags; i++)
      if (flags[i]) { c++; for (u32 j = i * 2; j < sizeof flags; j += i) flags[j] = 0; }
  }
  return c;
}

static double A[160][160], B[160][160], C[160][160];
X(matmul) {
  for (int i = 0; i < 160; i++) for (int j = 0; j < 160; j++) { A[i][j] = i + j * 0.5; B[i][j] = i * 0.25 - j; }
  while (rep--)
    for (int i = 0; i < 160; i++) for (int j = 0; j < 160; j++) {
      double s = 0;
      for (int k = 0; k < 160; k++) s += A[i][k] * B[k][j];
      C[i][j] = s;
    }
  double t = 0;
  for (int i = 0; i < 160; i++) t += C[i][i];
  return (u32)(long long)t;
}

X(mandel) {
  u32 n = 0;
  while (rep--)
    for (int y = 0; y < 200; y++) for (int x = 0; x < 200; x++) {
      double cr = x / 100.0 - 1.5, ci = y / 100.0 - 1, zr = 0, zi = 0;
      int k = 0;
      while (k < 200 && zr * zr + zi * zi < 4) { double t = zr * zr - zi * zi + cr; zi = 2 * zr * zi + ci; zr = t; k++; }
      n += k;
    }
  return n;
}

static u32 K[64], msg[16];
static u32 ror(u32 x, int n) { return x >> n | x << (32 - n); }
X(sha256) {
  u32 h[8] = {1, 2, 3, 4, 5, 6, 7, 8};
  for (int i = 0; i < 64; i++) K[i] = next();
  while (rep--)
    for (int b = 0; b < 4096; b++) {
      u32 w[64], s[8];
      for (int i = 0; i < 16; i++) w[i] = msg[i] ^ h[i & 7];
      for (int i = 16; i < 64; i++)
        w[i] = w[i - 16] + (ror(w[i - 15], 7) ^ ror(w[i - 15], 18) ^ w[i - 15] >> 3) + w[i - 7] + (ror(w[i - 2], 17) ^ ror(w[i - 2], 19) ^ w[i - 2] >> 10);
      for (int i = 0; i < 8; i++) s[i] = h[i];
      for (int i = 0; i < 64; i++) {
        u32 t1 = s[7] + (ror(s[4], 6) ^ ror(s[4], 11) ^ ror(s[4], 25)) + ((s[4] & s[5]) ^ (~s[4] & s[6])) + K[i] + w[i];
        u32 t2 = (ror(s[0], 2) ^ ror(s[0], 13) ^ ror(s[0], 22)) + ((s[0] & s[1]) ^ (s[0] & s[2]) ^ (s[1] & s[2]));
        s[7] = s[6]; s[6] = s[5]; s[5] = s[4]; s[4] = s[3] + t1; s[3] = s[2]; s[2] = s[1]; s[1] = s[0]; s[0] = t1 + t2;
      }
      for (int i = 0; i < 8; i++) h[i] += s[i];
    }
  return h[0] ^ h[7];
}

static u32 arr[1 << 16];
static int less(u32 a, u32 b) { return a < b; }
static int more(u32 a, u32 b) { return a > b; }
static int (*volatile cmp[2])(u32, u32) = {less, more};
static void sort(u32 *a, int n, int (*f)(u32, u32)) {
  while (n > 12) {
    u32 p = a[n / 2]; int i = 0, j = n - 1;
    for (;;) { while (f(a[i], p)) i++; while (f(p, a[j])) j--; if (i >= j) break; u32 t = a[i]; a[i++] = a[j]; a[j--] = t; }
    sort(a, i, f); a += i; n -= i;
  }
  for (int i = 1; i < n; i++) { u32 x = a[i]; int j = i; while (j && f(x, a[j - 1])) { a[j] = a[j - 1]; j--; } a[j] = x; }
}
X(qsort_indirect) {
  while (rep--) { for (u32 i = 0; i < 1 << 16; i++) arr[i] = next(); sort(arr, 1 << 16, cmp[rep & 1]); }
  return arr[100];
}

static u8 img[512 * 512 + 32], out[512 * 512 + 32];
X(simd_blur) {
  for (u32 i = 0; i < sizeof img; i++) img[i] = next();
  while (rep--) {
    for (int i = 512; i < 511 * 512; i += 16) {
      v128_t a = wasm_u8x16_avgr(wasm_v128_load(img + i - 1), wasm_v128_load(img + i + 1));
      v128_t b = wasm_u8x16_avgr(wasm_v128_load(img + i - 512), wasm_v128_load(img + i + 512));
      wasm_v128_store(out + i, wasm_u8x16_avgr(a, b));
    }
    img[rep & 0xffff] ^= out[1000];
  }
  u32 s = 0;
  for (u32 i = 0; i < sizeof out; i++) s = s * 31 + out[i];
  return s;
}

struct node { struct node *l, *r; u32 key; };
static struct node pool[1 << 16];
X(tree) {
  u32 s = 0;
  while (rep--) {
    u32 n = 0; struct node *root = 0;
    for (u32 i = 0; i < 1 << 15; i++) {
      u32 k = next(); struct node **p = &root;
      while (*p) p = k < (*p)->key ? &(*p)->l : &(*p)->r;
      *p = &pool[n++]; (*p)->l = (*p)->r = 0; (*p)->key = k;
    }
    for (struct node *p = root; p; p = p->l) s += p->key;
  }
  return s;
}
