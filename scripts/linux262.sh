#!/bin/sh
# test262 on Linux: scripts/linux262.sh [directories…], by default all that is
# not intl402; ENV="GOCJS_JIT=opt" and so on as for linux.sh.
here=$(cd "$(dirname "$0")/.." && pwd -P)
data=${TEST262:-$here/3rd_party/test262}
[ $# -gt 0 ] || set -- language annexB built-ins
# The podman machine sees only some of the disk, the temporary files among it.
copy=${TMPDIR:-/tmp}/goc-jsvm-test262
[ -d "$copy/test" ] || { mkdir -p "$copy" && cp -R "$data/." "$copy/"; }
MOUNT="$copy:/test262" ENV="TEST262=/test262 ${ENV:-}" exec "$here/scripts/linux.sh" sh -c '
  goc build -O 2 -o /tmp/t262 ./cmd/test262 && /tmp/t262 -failures /tmp/f.txt "$@"; cut -d"|" -f1 /tmp/f.txt | head -300' sh "$@"
