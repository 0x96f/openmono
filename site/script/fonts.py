"""Cuts the OpenMono site's web fonts from fonts/*/ttf into site/public/fonts.

Each style gets a small `latin` file that every page loads, and a `rest` file the browser fetches only for a
character outside it. OpenMono Nerd also gets an `icons` file with only the icons the pages draw: the icon
characters in src/**/*.tsx, written as characters, \\u{...} escapes or HTML entities.

Every address of a cut file carries a short hash of the file's bytes (`?v=...`), so a browser never shows an older
cut under a newer page: in each family's fonts.css, in src/app.css (the two sample faces, rewritten in place) and in
src/lib/font-versions.json, which the document reads for its preload and its stylesheet links (src/lib/fonts.ts).
A cut is the same bytes every time, so the hashes change only when a font or this script does.

Run from site/ with `bun run fonts` (script/fonts.sh), which runs this file with fontTools and Brotli.
"""

import hashlib
import html
import json
import re
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont

SITE = Path(__file__).resolve().parent.parent
ROOT = SITE.parent
OUT = SITE / "public"

# The OpenCode logo, in every style of every family since 1.001. It is in a private-use plane, with Nerd's icons, but
# it is a character of the families' own: every page draws it, so it is in each style's `latin` file.
LOGO = 0x10C0DE

LATIN = [
    (0x0000, 0x017F),
    (0x0192, 0x0192),
    (0x0218, 0x021B),
    (0x02BB, 0x02BC),
    (0x02C6, 0x02DD),
    (0x0300, 0x0304),
    (0x0306, 0x0308),
    (0x030A, 0x030C),
    (0x0327, 0x0328),
    (0x2000, 0x206F),
    (0x20AC, 0x20AC),
    (0x2122, 0x2122),
    (0x2190, 0x2199),
    (0x21B5, 0x21B5),
    (0x2212, 0x2212),
    (0x221E, 0x221E),
    (0x2248, 0x2248),
    (0x2260, 0x2265),
    (0x2303, 0x2318),
    (0x232B, 0x232B),
    (0x238B, 0x238B),
    (0x23CE, 0x23CE),
    (0x2500, 0x259F),
    (0x25A0, 0x25CF),
    (0x26A0, 0x26A0),
    (0x2713, 0x2717),
    # The prompt sign of the In use screens: the first screen draws it, so it must not fetch `rest`.
    (0x276F, 0x276F),
    (LOGO, LOGO),
]
# The Cyrillic letters of the Russian and Ukrainian pages, and the numero sign: in each style of OpenMono, a small
# `cyrillic` file of their own, out of `rest`. Those pages preload Regular's and Medium's (the Download button), and
# their sections in other styles fetch a few kilobytes for their text, not a `rest` file with every other script.
CYRILLIC = [(0x0400, 0x045F), (0x0490, 0x0491), (0x2116, 0x2116)]

# The private-use areas, without the logo: Nerd's icons.
ICONS = [(0xE000, 0xF8FF), (0xF0000, LOGO - 1), (LOGO + 1, 0x10FFFF)]

FAMILIES = {
    "OpenMono": {"name": "OpenMono", "dir": "OpenMono"},
    "OpenMonoKinky": {"name": "OpenMono Kinky", "dir": "OpenMonoKinky"},
    "OpenMonoNerd": {"name": "OpenMono Nerd", "dir": "OpenMonoNerd"},
}
WEIGHTS = [
    ("Thin", 100),
    ("ExtraLight", 200),
    ("Light", 300),
    ("", 400),
    ("Medium", 500),
    ("SemiBold", 600),
    ("Bold", 700),
    ("ExtraBold", 800),
    ("Black", 900),
]
WIDTHS = [
    ("", "100%"),
    ("SemiCondensed", "87.5%"),
    ("Condensed", "75%"),
    ("ExtraCondensed", "62.5%"),
    ("UltraCondensed", "50%"),
]


def main():
    for family in FAMILIES:
        for old in (OUT / "fonts" / family).glob("*"):
            old.unlink()
    icons = page_icons()
    jobs = [job for family in FAMILIES for job in family_jobs(family, icons)]
    with ProcessPoolExecutor() as pool:
        list(pool.map(cut, jobs))
    for job in jobs:
        job["hash"] = short_hash(Path(job["out"]).read_bytes())
    versions = {address(job["out"]): job["hash"] for job in jobs}
    for family in FAMILIES:
        css = write_css(family, [job for job in jobs if job["family"] == family])
        versions[address(css)] = short_hash(css.read_bytes())
    write_versions(versions)
    total = sum(path.stat().st_size for path in (OUT / "fonts").rglob("*.woff2"))
    print(f"{len(jobs)} font files, {total / 1e6:.1f} MB, in {OUT.relative_to(ROOT)}")


def family_jobs(family, icons):
    styles = (
        [("Regular", 400, "100%", "normal"), ("Bold", 700, "100%", "normal"), ("Italic", 400, "100%", "italic"), ("BoldItalic", 700, "100%", "italic")]
        if family == "OpenMonoNerd"
        else [
            (style_name(width, weight, italic), value, stretch, "italic" if italic else "normal")
            for width, stretch in WIDTHS
            for weight, value in WEIGHTS
            for italic in (False, True)
        ]
    )
    ttf = ROOT / "fonts" / FAMILIES[family]["dir"] / "ttf"
    parts = (
        [("latin", LATIN)]
        + ([("cyrillic", CYRILLIC)] if family == "OpenMono" else [])
        + [("rest", None)]
        + ([("icons", icons)] if family == "OpenMonoNerd" else [])
    )
    return [
        {
            "family": family,
            "source": str(ttf / f"{family}-{style}.ttf"),
            "out": str(OUT / "fonts" / family / f"{family}-{style}-{part}.woff2"),
            "part": part,
            "ranges": ranges,
            "weight": weight,
            "stretch": stretch,
            "style": slope,
        }
        for style, weight, stretch, slope in styles
        for part, ranges in parts
    ]


def style_name(width, weight, italic):
    name = width + weight + ("Italic" if italic else "")
    return name or "Regular"


def page_icons():
    text = "".join(page.read_text() for page in (SITE / "src").rglob("*.tsx"))
    text = html.unescape(re.sub(r"\\u\{([0-9a-fA-F]+)\}", lambda m: chr(int(m.group(1), 16)), text))
    return [(ord(char), ord(char)) for char in sorted(set(text)) if inside(ord(char), ICONS)]


def inside(code, ranges):
    return any(start <= code <= end for start, end in ranges)


def cut(job):
    # The source's own timestamps, so the same font gives the same bytes, and the same hash, on every run.
    font = TTFont(job["source"], recalcTimestamp=False)
    cmap = font.getBestCmap()
    codes = [
        code
        for code in cmap
        if (
            inside(code, job["ranges"])
            if job["part"] != "rest"
            else not inside(code, LATIN) and not inside(code, ICONS) and not inside(code, outside_rest(job["family"]))
        )
    ]
    options = subset.Options()
    options.flavor = "woff2"
    options.layout_features = ["*"]
    options.name_IDs = ["*"]
    options.name_languages = ["*"]
    options.notdef_outline = True
    options.drop_tables = ["DSIG"]
    subsetter = subset.Subsetter(options)
    subsetter.populate(unicodes=codes)
    subsetter.subset(font)
    Path(job["out"]).parent.mkdir(parents=True, exist_ok=True)
    font.flavor = "woff2"
    font.save(job["out"])


def short_hash(data):
    return hashlib.sha256(data).hexdigest()[:8]


def address(path):
    """A cut file as the pages name it under /fonts/: OpenMono/OpenMono-Regular-latin.woff2."""
    return Path(path).relative_to(OUT / "fonts").as_posix()


def write_css(family, jobs):
    rules = []
    for job in jobs:
        file = Path(job["out"]).name
        ranges = job["ranges"] if job["part"] != "rest" else None
        unicode_range = (
            ",".join(f"U+{a:04X}" if a == b else f"U+{a:04X}-{b:04X}" for a, b in ranges)
            if ranges
            else rest_range(job["family"])
        )
        rules.append(
            "@font-face{"
            f"font-family:'{FAMILIES[family]['name']}';"
            f"src:url('{file}?v={job['hash']}') format('woff2');"
            f"font-weight:{job['weight']};font-stretch:{job['stretch']};font-style:{job['style']};"
            "font-display:swap;"
            f"unicode-range:{unicode_range}"
            "}"
        )
    css = OUT / "fonts" / family / "fonts.css"
    css.write_text(
        f"/* Generated by site/script/fonts.py from fonts/{FAMILIES[family]['dir']}/ttf. Do not edit. */\n" + "\n".join(rules) + "\n"
    )
    return css


def write_versions(versions):
    """The hashes for the addresses the site writes by hand: app.css's sample faces, and the document's links."""
    styles = SITE / "src" / "app.css"
    text = styles.read_text()
    rewritten = re.sub(
        r'url\("/fonts/([^"?]+)(?:\?[^"]*)?"\)',
        lambda match: f'url("/fonts/{match.group(1)}?v={versions[match.group(1)]}")',
        text,
    )
    if rewritten != text:
        styles.write_text(rewritten)
    # What the document names: each family's fonts.css, its Regular files and Medium's Cyrillic file.
    named = {
        name: value
        for name, value in sorted(versions.items())
        if name.endswith(".css") or "-Regular-" in name or name.endswith("-Medium-cyrillic.woff2")
    }
    (SITE / "src" / "lib" / "font-versions.json").write_text(json.dumps(named, indent=2) + "\n")


def outside_rest(family):
    """What a family's `rest` file leaves to a file of its own, beside `latin` and the icons."""
    return CYRILLIC if family == "OpenMono" else []


def rest_range(family):
    edges = sorted(LATIN + ICONS + outside_rest(family))
    gaps, start = [], 0
    for a, b in edges:
        if a > start:
            gaps.append((start, a - 1))
        start = max(start, b + 1)
    return ",".join(f"U+{a:04X}" if a == b else f"U+{a:04X}-{b:04X}" for a, b in gaps)


if __name__ == "__main__":
    main()
