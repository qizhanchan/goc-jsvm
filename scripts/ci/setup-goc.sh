#!/bin/bash
# Installs LLVM 22 and goc on a GitHub runner and puts both on the PATH of the
# later steps. goc is the released one on Ubuntu 24.04 x86-64 and macOS arm64;
# there is none for Linux arm64, so it is built from source there, unless the
# workflow's cache has it in $RUNNER_TEMP/goc.
set -euo pipefail
version=0.1.5
commit=f94eaeee6cb45fa2db64cf34fd013142de8fc0d3
case "$(uname -s)-$(uname -m)" in
  Linux-x86_64) target=linux-amd64 sum=2fc72c8fb563b3dc94b43ae0c44feaf62c18d1493411165548279798aaa02e65 ;;
  Darwin-arm64) target=darwin-arm64 sum=7e93b6c5c0ad583b4198227fba65d82b32a3d142ba18e6569e1b0751be1b81fe ;;
  Linux-aarch64) target=source sum= ;;
  *) echo "no goc for $(uname -s) $(uname -m)" >&2; exit 1 ;;
esac
if [ "$(uname -s)" = Linux ]; then
  curl -fsSL --retry 5 https://apt.llvm.org/llvm-snapshot.gpg.key | sudo gpg --dearmor --yes -o /usr/share/keyrings/llvm.gpg
  echo "deb [signed-by=/usr/share/keyrings/llvm.gpg] http://apt.llvm.org/noble/ llvm-toolchain-noble-22 main" |
    sudo tee /etc/apt/sources.list.d/llvm.list >/dev/null
  sudo apt-get -o Acquire::Retries=5 update -q
  sudo apt-get -o Acquire::Retries=5 install -yq --no-install-recommends build-essential pkg-config xz-utils \
    zlib1g-dev libzstd-dev libxml2-dev clang-22 lld-22 llvm-22 llvm-22-dev libclang-22-dev libclang-rt-22-dev libc++-22-dev libc++abi-22-dev
  llvm=/usr/lib/llvm-22
else
  HOMEBREW_NO_AUTO_UPDATE=1 brew install -q llvm@22 pkgconf || brew install llvm@22 pkgconf
  llvm=$(brew --prefix llvm@22)
fi
dir=${RUNNER_TEMP:-/tmp}/goc
mkdir -p "$dir"
if [ -x "$dir/bin/goc" ]; then
  echo "goc is in the cache"
elif [ "$target" = source ]; then
  git -C "$dir" init -q
  git -C "$dir" fetch -q --depth 1 https://github.com/qizhanchan/goc "$commit"
  git -C "$dir" checkout -q --detach FETCH_HEAD
  (cd "$dir" && GOC_LLVM_DIR=$llvm PATH=$llvm/bin:$PATH scripts/build_goc.sh)
else
  curl -fsSL --retry 5 -o "$dir/goc.tar.gz" "https://github.com/qizhanchan/goc/releases/download/v$version/goc-v$version-$target.tar.gz"
  echo "$sum  $dir/goc.tar.gz" | shasum -a 256 -c -
  tar -xzf "$dir/goc.tar.gz" -C "$dir" --strip-components=1
fi
echo "GOC_LLVM_DIR=$llvm" >>"$GITHUB_ENV"
echo "$llvm/bin" >>"$GITHUB_PATH"
echo "$dir/bin" >>"$GITHUB_PATH"
GOC_LLVM_DIR=$llvm "$dir/bin/goc" version
