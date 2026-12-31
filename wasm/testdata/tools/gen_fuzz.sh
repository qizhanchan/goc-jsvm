#!/bin/sh
# Makes random modules with binaryen's fuzzer: gen_fuzz.sh dir first count
set -e
dir=${1:?} i=$2 end=$(($2 + $3))
base="--enable-mutable-globals --enable-sign-ext --enable-nontrapping-float-to-int --enable-bulk-memory --enable-bulk-memory-opt"
while [ "$i" -lt "$end" ]; do
  more="--enable-multivalue --enable-simd --enable-reference-types --enable-exception-handling --enable-tail-call --enable-extended-const"
  case $((i % 4)) in
  0) more= ;;
  1) more="--enable-multivalue --enable-simd" ;;
  2) more="$more --enable-threads" ;;
  esac
  python3 -c "import random,sys; r=random.Random($i); sys.stdout.buffer.write(r.randbytes(r.choice([300,1000,2500,6000])))" >"$dir/in"
  # shellcheck disable=SC2086
  wasm-opt "$dir/in" -ttf --denan $base $more -o "$dir/$i.wasm" 2>/dev/null || echo "gen_fuzz.sh: $i failed" >&2
  i=$((i + 1))
done
