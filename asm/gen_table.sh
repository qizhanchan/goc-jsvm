#!/bin/sh
# Records testdata/arm64.txt: the texts of cases_arm64_test.goc, assembled and
# disassembled again by LLVM. Run it after changing the cases.
#
#   GOC=path/to/goc LLVM_MC=path/to/llvm-mc asm/gen_table.sh
set -e
cd "$(dirname "$0")/.."
. scripts/goc.sh
goc=$GOC
mc=${LLVM_MC:-llvm-mc}
tmp=$(mktemp -d "${TMPDIR:-/tmp}/asm-table.XXXXXX")
trap 'rm -rf "$tmp"' EXIT
flags="-triple=aarch64 -mattr=+v8.5a,+fullfp16,+dotprod,+jsconv"

GOCJS_ASM_TEXT="$tmp/text" "$goc" test -run 'TestTable$' ./asm
[ -s "$tmp/text" ] || { echo "gen_table.sh: no texts were written" >&2; exit 1; }
# shellcheck disable=SC2086
"$mc" $flags -show-encoding "$tmp/text" >"$tmp/enc" 2>"$tmp/err" || { head -40 "$tmp/err" >&2; exit 1; }
# "[0x20,0x00,0x02,0x8b]" is a little-endian word.
sed -n 's/.*encoding: \[\(.*\)\].*/\1/p' "$tmp/enc" >"$tmp/bytes"
awk -F, '{ gsub("0x", ""); print $4 $3 $2 $1 }' "$tmp/bytes" >"$tmp/words"
# shellcheck disable=SC2086
"$mc" $flags -disassemble "$tmp/bytes" |
  sed -e '/^[[:space:]]*\.text/d' -e 's/[[:space:]]*\/\/.*//' -e 's/^[[:space:]]*//' -e 's/	/ /g' >"$tmp/dis"
n=$(wc -l <"$tmp/text")
for f in words dis; do
  [ "$(wc -l <"$tmp/$f")" -eq "$n" ] || { echo "gen_table.sh: $f does not match the texts" >&2; exit 1; }
done
mkdir -p asm/testdata
paste "$tmp/words" "$tmp/text" "$tmp/dis" |
  awk -F'\t' '{ if ($2 == $3) print $1 "\t" $2; else print }' >asm/testdata/arm64.txt
echo "$n cases"
