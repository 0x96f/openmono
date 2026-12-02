#!/usr/bin/env sh
# Builds OpenMono with no ligatures and the tall-slashed zero of OpenMono Kinky (build_custom.py). OpenMono is the
# default base; --base nerd builds from OpenMono Nerd. Arguments go to build_custom.py; see
# `script/build-custom.sh --help`.
#
# uv runs it where uv is installed; anywhere else, a virtual environment in script/.venv does.
set -eu
script="$(cd "$(dirname "$0")" && pwd)"
spec='fonttools[woff]==4.69.1'
brotli='brotli==1.2.1'
if command -v uvx >/dev/null 2>&1; then
  exec uvx --from "$spec" --with "$brotli" python "$script/build_custom.py" "$@"
fi
# The venv is kept between runs, with a stamp of the versions it holds; it is made again when they are not the ones
# pinned here, so a build uses the same fontTools and Brotli as a uvx one.
venv="$script/.venv"
stamp="$venv/.spec"
want="$spec $brotli"
if [ ! -x "$venv/bin/python" ] || [ "$(cat "$stamp" 2>/dev/null)" != "$want" ]; then
  python3 -m venv --clear "$venv"
  "$venv/bin/pip" install --quiet --disable-pip-version-check "$spec" "$brotli"
  printf '%s\n' "$want" >"$stamp"
fi
exec "$venv/bin/python" "$script/build_custom.py" "$@"
