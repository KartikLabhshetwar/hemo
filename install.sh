#!/bin/sh
set -eu

base="${HEMO_DOWNLOAD:-https://github.com/KartikLabhshetwar/hemo/releases/latest/download}"
dir="${HEMO_INSTALL:-$HOME/.local/bin}"

fail() {
  echo "hemo install: $1" >&2
  exit 1
}

case "$(uname -s)" in
  Darwin) os=macos ;;
  Linux) os=linux ;;
  *) fail "no build for $(uname -s); on Windows use install.ps1" ;;
esac

case "$(uname -m)" in
  arm64 | aarch64) arch=arm64 ;;
  x86_64 | amd64) arch=x64 ;;
  *) fail "no build for $(uname -m)" ;;
esac

if [ "$os" = macos ] && [ "$(sysctl -n hw.optional.arm64 2>/dev/null || echo 0)" = 1 ]; then arch=arm64; fi

file="hemo-$os-$arch.tar.gz"
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT

curl -fsSL "$base/$file" -o "$work/$file" || fail "cannot download $base/$file"
curl -fsSL "$base/SHA256SUMS" -o "$work/SHA256SUMS" || fail "cannot download the checksums"

want="$(awk -v f="$file" '$2 == f { print $1 }' "$work/SHA256SUMS")"
if command -v sha256sum >/dev/null; then have="$(sha256sum "$work/$file")"; else have="$(shasum -a 256 "$work/$file")"; fi
[ -n "$want" ] && [ "${have%% *}" = "$want" ] || fail "the checksum of $file does not match"

tar xzf "$work/$file" -C "$work"
mkdir -p "$dir"
install -m 755 "$work/hemo" "$dir/hemo"

echo "installed hemo to $dir/hemo"
case ":$PATH:" in
  *":$dir:"*) ;;
  *) echo "add it to your PATH: export PATH=\"$dir:\$PATH\"" ;;
esac
