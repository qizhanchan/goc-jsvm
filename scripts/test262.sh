#!/bin/sh
# Builds and runs the conformance tests of scripts/get-test262.sh, or those at
# $TEST262:
#
#   scripts/test262.sh [-v] [-j n] [paths…]   by default language built-ins annexB
#   scripts/test262.sh -check [-j n]          all of them; fails if one fails that
#                                             is not in cmd/test262/known-failures*.txt
set -eu
cd "$(dirname "$0")/.."
. scripts/goc.sh
[ -d "${TEST262:-3rd_party/test262}/test" ] || { echo "test262.sh: no tests; run scripts/get-test262.sh" >&2; exit 1; }
mkdir -p bin
"$GOC" build -O 2 -o bin/test262 ./cmd/test262
[ "${1:-}" = -check ] || exec bin/test262 "$@"
shift
list=cmd/test262/known-failures
tmp=$(mktemp -d "${TMPDIR:-/tmp}/test262.XXXXXX")
trap 'rm -rf "$tmp"' EXIT
known=$tmp/known
# Ubuntu's time zones have histories of their own where the tests expect links.
if [ "$(uname -s)" = Linux ]; then
  LC_ALL=C sort "$list.txt" "$list-linux.txt" >"$known"
else
  cp "$list.txt" "$known"
fi
bin/test262 "$@" -failures "$tmp/failures" language built-ins annexB intl402 staging >"$tmp/out" || [ -f "$tmp/failures" ]
tail -1 "$tmp/out"
sed 's/: .*//' "$tmp/failures" | LC_ALL=C sort >"$tmp/now"
LC_ALL=C comm -13 "$known" "$tmp/now" >"$tmp/new"
LC_ALL=C comm -23 "$known" "$tmp/now" >"$tmp/fixed"
if [ -s "$tmp/fixed" ]; then
  echo "These pass now; take them out of $list*.txt:"
  cat "$tmp/fixed"
fi
[ -s "$tmp/new" ] || exit 0
# Again, two at a time: on a busy machine some run out of time.
if ! bin/test262 -j 2 -failures "$tmp/again" -list "$tmp/new" >/dev/null; then
  echo "New failures:"
  cat "$tmp/again"
  exit 1
fi
