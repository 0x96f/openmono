#!/usr/bin/env bash
set -euo pipefail
cd "$1"
find v0 -type f -print0 | LC_ALL=C sort -z | xargs -0 -r sha256sum -- | sha256sum | cut -d' ' -f1
