#!/bin/sh
# Fetches the conformance tests, at the commit known-failures.txt belongs to,
# into 3rd_party/test262 (git ignores it).
set -eu
commit=3af36bec45bd4f72d4b57366653578e1e4dafef7
cd "$(dirname "$0")/.."
dir=3rd_party/test262
[ -d "$dir/.git" ] || git init -q "$dir"
[ "$(git -C "$dir" rev-parse -q --verify HEAD || true)" = "$commit" ] && exit 0
for try in 1 2 3; do
  git -C "$dir" fetch -q --depth 1 https://github.com/tc39/test262 "$commit" && break
  [ "$try" != 3 ] || exit 1
done
git -C "$dir" checkout -q --detach FETCH_HEAD
