#!/usr/bin/env bash
set -euo pipefail
cd "$RUNNER_TEMP/site"
"$GITHUB_WORKSPACE/.github/release/cf/node_modules/.bin/cf" deploy --prebuilt --mode "$GITHUB_REF_NAME"
