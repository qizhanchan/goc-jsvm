#!/bin/bash
# Everything that must pass but the conformance tests: documents, formatting,
# vet and unit tests.
set -eu
cd "$(dirname "$0")/.."
. scripts/goc.sh
python3 scripts/docs-check.py
before=$(cksum <vm/names_gen.goc)
python3 tools/gennames/gen.py
[ "$(cksum <vm/names_gen.goc)" = "$before" ] || { echo "vm/names_gen.goc was out of date: commit the new one" >&2; exit 1; }
test -z "$($GOC fmt -l ./... | tee /dev/stderr)"
$GOC vet ./...

$GOC test $(git ls-files '*_test.goc' | sed 's#/[^/]*$##; s#^#./#' | sort -u | grep -vx ./shell)

# The scripts of ./shell run in every mode, which takes longest: the program is
# built once and runs them in parts, side by side.
mkdir -p bin
$GOC test -run '^$' -o "$PWD/bin/shell.test" ./shell
parts=${PARTS:-$(getconf _NPROCESSORS_ONLN)}
pids=
for ((k = 0; k < parts; k++)); do
  (cd shell && TIERS=$k/$parts ../bin/shell.test) &
  pids="$pids $!"
done
bad=0
for p in $pids; do wait "$p" || bad=1; done
exit $bad
