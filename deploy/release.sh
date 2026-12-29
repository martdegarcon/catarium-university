#!/bin/sh
set -eu
export COPYFILE_DISABLE=1
output=${1:-release}
mkdir -p "$output"
snapshot=$(node deploy/snapshot.mjs)
archive=$(cd "$output" && pwd)/catarium-university.tar.gz
(cd "$snapshot/source" && tar -czf "$archive" .[!.]* *)
cd "$output"
if command -v sha256sum >/dev/null 2>&1; then
  sha256sum catarium-university.tar.gz > SHA256SUMS
else
  shasum -a 256 catarium-university.tar.gz > SHA256SUMS
fi
