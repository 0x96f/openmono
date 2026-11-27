#!/usr/bin/env bash
set -euo pipefail
case "$GITHUB_REF_NAME" in dev|production) ;; *) exit 1 ;; esac
release="$GITHUB_WORKSPACE/.github/release"
target="$release/targets/$GITHUB_REF_NAME"
cd "$RUNNER_TEMP/site/.cloudflare/output"
[[ -z $(find v0 ! -type f ! -type d -print -quit) ]]
[[ $EXPECTED =~ ^[a-f0-9]{64}$ && $(bash "$release/manifest.sh" .) == "$EXPECTED" ]]
# Assets only: the site has no Worker code.
worker=v0/workers/default
[[ -f $worker/assets/index.html ]]
[[ -z $(find v0 -type f ! -path v0/config.json ! -path "$worker/worker.config.json" ! -path "$worker/assets/*" -print -quit) ]]
for pair in 'root.json v0/config.json' "worker.json $worker/worker.config.json"; do
  read -r pinned built <<< "$pair"
  jq -e -s 'length == 2 and .[0] == .[1]' "$target/$pinned" "$built" >/dev/null
  cp "$target/$pinned" "$built"
done
cd "$release/cf"
npm ci --ignore-scripts --no-audit
