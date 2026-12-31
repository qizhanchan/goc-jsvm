#!/bin/sh
# Builds bin/gocjs and runs it with the arguments. O=2 optimizes the build.
set -eu
cd "$(dirname "$0")/.."
. scripts/goc.sh
mkdir -p bin
python3 tools/gennames/gen.py
"$GOC" build ${O:+-O $O} -o bin/gocjs ./cmd/gocjs
exec bin/gocjs "$@"
