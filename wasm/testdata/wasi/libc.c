#include <ctype.h>
#include <math.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <time.h>
static int cmp(const void *a, const void *b) { return strcmp(*(char **)a, *(char **)b); }
static int icmp(const void *a, const void *b) { double x = *(double *)a, y = *(double *)b; return (x > y) - (x < y); }
struct big { int a[20]; double d; int64_t l; };
static struct big mk(int i) { struct big b; for (int k = 0; k < 20; k++) b.a[k] = i * k; b.d = i / 7.0; b.l = (int64_t)i << 33; return b; }
int main(int argc, char **argv) {
  printf("args %d %s\n", argc - 1, argc > 1 ? argv[1] : "-");
  char *w[1000];
  srand(7);
  for (int i = 0; i < 1000; i++) { char t[32]; snprintf(t, sizeof t, "w%05d-%x", rand() % 100000, i); w[i] = strdup(t); }
  qsort(w, 1000, sizeof *w, cmp);
  for (int i = 0; i < 1000; i += 97) printf("%s ", w[i]);
  puts("");
  double *d = malloc(5000 * sizeof *d), s = 0;
  for (int i = 0; i < 5000; i++) d[i] = sin(i) * exp(cos(i * 0.5)) + pow(i, 0.33);
  qsort(d, 5000, sizeof *d, icmp);
  for (int i = 0; i < 5000; i++) s += d[i] * (i & 1 ? 1 : -1);
  printf("%.17g %.10e %g %a\n", s, d[0], d[4999], d[2500]);
  printf("%lld %llu %d %u %hhd %x %o\n", (long long)INT64_MIN, (unsigned long long)UINT64_MAX, INT32_MIN, UINT32_MAX, (signed char)200, 0xdeadbeef, 0777);
  printf("[%10s|%-10s|%05d|%+.3f|%*d]\n", "ab", "cd", 42, 3.14159, 7, 99);
  struct big b = mk(3);
  int64_t t = b.l; for (int k = 0; k < 20; k++) t += b.a[k];
  printf("%lld %.6f\n", (long long)t, b.d);
  double v; int n; char name[20];
  printf("%d ", sscanf("12.5 -77 hello", "%lf %d %19s", &v, &n, name));
  printf("%g %d %s\n", v, n, name);
  printf("%ld %g %llu\n", strtol("-0x1fz", 0, 16), strtod("1e-310", 0), strtoull("18446744073709551615", 0, 10));
  void *p[2000]; unsigned h = 2166136261u;
  for (int r = 0; r < 20; r++) {
    for (int i = 0; i < 2000; i++) { size_t z = rand() % 3000; p[i] = malloc(z); memset(p[i], i, z); if (z) h = (h ^ ((unsigned char *)p[i])[z - 1]) * 16777619; }
    for (int i = 0; i < 2000; i++) free(p[(i * 7) % 2000]);
  }
  printf("%u\n", h);
  char *m = malloc(40 << 20); memset(m, 'x', 40 << 20); m[(40 << 20) - 1] = 0;
  printf("%zu %d\n", strlen(m), memcmp(m, m + 1, 1000));
  time_t tt = 86400 * 365; struct tm *g = gmtime(&tt); char buf[64]; strftime(buf, 64, "%Y-%m-%d %A", g); puts(buf);
  return 7;
}
