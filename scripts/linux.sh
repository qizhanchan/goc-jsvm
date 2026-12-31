#!/bin/sh
# Runs a command in the working tree on Linux, in a podman container.
#
#   scripts/linux.sh                      goc test ./...
#   scripts/linux.sh goc test -v ./asm    any command; goc is in PATH
#   scripts/linux.sh bash                 a shell
#
# The first run, and the next one after the goc tree changed, builds goc there
# from its bootstrap/ (about 3 minutes); the result and goc's build cache stay
# in the podman volume goc-jsvm-linux, so other runs start at once. The trees
# here are only read: the command works on a copy, uncommitted files included,
# which is gone afterwards.
#
#   GOC_DIR=path     the goc tree (default: ../goc)
#   ENV="A=1 B=2"    environment for the command
#   MOUNT=/a:/b      a directory the command may read, and where it is there
#   REBUILD=1        build goc again
#   ARCH=amd64       another processor, emulated: slow; its volume is goc-jsvm-linux-amd64
#
# podman volume rm goc-jsvm-linux frees the space.
set -e
here=$(cd "$(dirname "$0")/.." && pwd -P)
goc=$(cd "${GOC_DIR:-$here/../goc}" && pwd -P)
volume=goc-jsvm-linux
command -v podman >/dev/null 2>&1 || { echo "linux.sh: needs podman" >&2; exit 1; }

if ! podman info >/dev/null 2>&1; then
  echo "linux.sh: starting the podman machine" >&2
  podman machine start >/dev/null 2>&1 || true
  podman info >/dev/null 2>&1 || { echo "linux.sh: podman does not start" >&2; exit 1; }
fi

case "${ARCH:-$(uname -m)}" in arm64 | aarch64) arch=arm64 ;; *) arch=amd64 ;; esac
[ -z "${ARCH:-}" ] || volume=goc-jsvm-linux-$arch
image=localhost/goc-linux:$arch
podman image exists "$image" || podman build --platform "linux/$arch" -t "$image" "$goc/scripts/linux" >&2

tmp=$(mktemp -d "${TMPDIR:-/tmp}/goc-jsvm-linux.XXXXXX")
trap 'rm -rf "$tmp"' EXIT
trap 'exit 130' INT TERM HUP

noxattr=
[ "$(uname -s)" != Darwin ] || noxattr=--no-xattrs

# pack DIR OUT [PATHS...]: the files git knows or would add.
pack() {
  dir=$1 out=$2
  shift 2
  (cd "$dir" && git ls-files -co --exclude-standard -- "$@" | LC_ALL=C sort |
    while IFS= read -r f; do [ ! -e "$f" ] && [ ! -L "$f" ] || printf '%s\n' "$f"; done >"$out.files"
    COPYFILE_DISABLE=1 tar $noxattr -cf "$out" -T "$out.files")
}

# What goc is built from and runs with; docs, tests and examples do not count.
parts="bootstrap bridge compiler runtime std scripts tools"
key=$(cd "$goc" && for p in $parts; do [ ! -e "$p" ] || git ls-files -co --exclude-standard -- "$p"; done | LC_ALL=C sort |
  while IFS= read -r f; do [ ! -f "$f" ] || printf '%s\0' "$f"; done | xargs -0 shasum | shasum | cut -c1-16)

mkdir "$tmp/in"
if [ "${REBUILD:-0}" = 1 ] || ! podman run --platform "linux/$arch" --rm -v "$volume:/work" "$image" test -f "/work/goc-$key/.ok"; then
  # shellcheck disable=SC2086
  pack "$goc" "$tmp/in/goc.tar" $parts
  # One build at a time; a second script waits and then finds it done.
  cat >"$tmp/in/build.sh" <<'EOS'
set -e
exec 9>/work/lock
flock 9
[ "$REBUILD" = 1 ] || [ ! -f "/work/goc-$KEY/.ok" ] || exit 0
rm -rf /work/goc-* /work/cache
mkdir "/work/goc-$KEY"
cd "/work/goc-$KEY"
tar -xf /in/goc.tar
echo "linux.sh: building goc ($KEY)" >&2
t0=$(date +%s)
{
  scripts/build_cabi.sh &&
    scripts/build_seed.sh &&
    GOC_SKIP_CABI=1 GOC_SEED="$PWD/bin/goc-seed" GOC_OUT=bin/goc-stage1 scripts/build_goc.sh &&
    GOC_SKIP_CABI=1 GOC_SEED="$PWD/bin/goc-stage1" scripts/build_goc.sh
} >/tmp/build.log 2>&1 || { tail -40 /tmp/build.log >&2; echo "linux.sh: goc does not build" >&2; exit 1; }
touch .ok
echo "linux.sh: goc built in $(($(date +%s) - t0)) s" >&2
EOS
  podman run --platform "linux/$arch" --rm --init -v "$volume:/work" -v "$tmp/in:/in:ro" -e KEY="$key" -e REBUILD="${REBUILD:-0}" "$image" sh /in/build.sh
fi

rm -f "$tmp/in"/*
pack "$here" "$tmp/in/src.tar"
opts="--rm --init"
if [ -t 0 ] && [ -t 1 ]; then opts="$opts -it"; fi
for v in ${ENV:-}; do opts="$opts -e $v"; done
[ -z "${MOUNT:-}" ] || opts="$opts -v $MOUNT:ro"
[ $# -gt 0 ] || set -- goc test ./...
# Not the volume: a tree for this run only. goc.mod names no path to goc.
# shellcheck disable=SC2086
podman run --platform "linux/$arch" $opts -v "$volume:/work" -v "$tmp/in:/in:ro" -e KEY="$key" "$image" sh -c '
  export GOC_ROOT=/work/goc-$KEY GOCCACHE=/work/cache PATH=/work/goc-$KEY/bin:$PATH
  mkdir -p "$GOCCACHE" /tmp/goc-jsvm && chmod 700 "$GOCCACHE" && cd /tmp/goc-jsvm && tar -xf /in/src.tar && exec "$@"' sh "$@"
