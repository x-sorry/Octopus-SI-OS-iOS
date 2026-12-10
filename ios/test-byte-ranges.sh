#!/usr/bin/env bash
set -euo pipefail
root="$(cd "$(dirname "$0")" && pwd)"
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
swiftc "$root/OctopusMobile/Sources/OctopusMobile/ByteRange.swift" "$root/test-byte-ranges.swift" -o "$tmp/test-byte-ranges"
"$tmp/test-byte-ranges"
