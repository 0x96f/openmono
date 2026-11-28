#!/usr/bin/env sh
# Cuts the site's web fonts (fonts.py). uv runs it where uv is installed; anywhere else, such as the deploy's
# build job, a virtual environment in site/.venv does. Both use the same fontTools and the same Brotli, so a cut is
# the same bytes everywhere and the hashes in the fonts' addresses (fonts.py) change only with the fonts.
set -eu
cd "$(dirname "$0")/.."
spec='fonttools[woff]==4.69.1'
brotli='brotli==1.2.1'
if command -v uvx >/dev/null 2>&1; then
  exec uvx --from "$spec" --with "$brotli" python script/fonts.py
fi
python3 -m venv --clear .venv
.venv/bin/pip install --quiet --disable-pip-version-check "$spec" "$brotli"
exec .venv/bin/python script/fonts.py
