#!/bin/sh
# Render the README images with headless Chrome.
# Run from the repository root: sh images/src/render.sh
set -eu

chrome="${CHROME:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}"
port="${PORT:-47613}"
base="http://127.0.0.1:$port/images/src"

python3 -m http.server "$port" --bind 127.0.0.1 >/dev/null 2>&1 &
server=$!
profile=$(mktemp -d)
trap 'kill "$server"; rm -rf "$profile"' EXIT
sleep 1

# shot <page> <view> <theme> <output>
# Headless Chrome sometimes does not exit after it writes its output. Stop it after a minute.
run() {
  "$chrome" --headless=new --disable-gpu "$@" &
  pid=$!
  # The guard must not hold the caller's output pipe open.
  (sleep 60; kill "$pid" 2>/dev/null) >/dev/null 2>&1 &
  guard=$!
  status=0
  wait "$pid" || status=$?
  kill "$guard" 2>/dev/null || true
  return "$status"
}

shot() {
  # ONLY=nerd-poster renders the images whose names start with that text.
  case "$4" in "${ONLY:-}"*) ;; *) return 0 ;; esac
  # The page writes its content height to <body data-h> when the fonts are ready.
  height=$(run --window-size=1280,2000 \
    --virtual-time-budget=6000 --user-data-dir="$profile/h-$4" \
    --dump-dom "$base/$1?view=$2" 2>/dev/null |
    sed -n 's/.*data-h="\([0-9]*\)".*/\1/p' | head -1)
  test -n "$height" || { echo "No height for $4" >&2; exit 1; }
  run --hide-scrollbars \
    --force-device-scale-factor=2 --window-size="1280,$height" \
    --virtual-time-budget=6000 --user-data-dir="$profile/$4" \
    --screenshot="images/$4.png" "$base/$1?view=$2&theme=$3" >/dev/null 2>&1 ||
    echo "Chrome failed for $4" >&2
  test -s "images/$4.png" || { echo "No image for $4" >&2; exit 1; }
}

# OpenMono
for view in cover weights widths ligatures alternates footer; do
  for theme in dark light; do shot render.html "$view" "$theme" "$view-$theme"; done
done

# OpenMono Nerd
for view in poster icons opencode; do
  for theme in dark light; do shot nerd.html "$view" "$theme" "nerd-$view-$theme"; done
done

# OpenMono Kinky
for view in poster letters code; do
  for theme in dark light; do shot kinky.html "$view" "$theme" "kinky-$view-$theme"; done
done
