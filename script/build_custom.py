"""Builds a custom cut of OpenMono from the compiled fonts in fonts/*/ttf.

The cut:

- has no ligatures: `calt`, `dlig` and Iosevka's per-language ligation sets (the upper-case tags such as `HSKL` and
  `JSPT`) are dropped, with every glyph that only they could reach;
- draws the tall-slashed zero of OpenMono Kinky as its only zero. The family's `cv01` alternate is that same shape:
  the script makes it the default for `0` and every glyph made from it (superscript, subscript, old-style, `⅒`, `↉`,
  `⏨` and the rest), drops `cv01`, and checks the new `0` against OpenMono Kinky's, point for point;
- keeps everything else: the cells, the other three optional letters (`cv02` to `cv04`), fractions, `locl`, and the
  mark positioning (`mark`, `mkmk`). The build checks that every feature it did not mean to drop is still there.

With `--latin-only`, the cut keeps only the Latin letters of the Western and Central European languages (see
RARE_LATIN_BLOCKS), with every glyph that only the dropped letters could reach: it drops the letters of every other
alphabet (Greek, Cyrillic, Armenian), the Vietnamese and the rare Latin letters, and the optional letters (`cv02` to
`cv04`). Digits, punctuation, symbols, marks and icons stay, whatever their script, and so does the ohm sign `Ω`,
which Unicode counts as a Greek letter (see SYMBOL_LETTERS).

OpenMono (90 styles) is the default base; `--base nerd` builds the 4 styles of OpenMono Nerd instead. The cut gets
its own family name, so it installs next to the released fonts: by default "Open Mono S" from OpenMono and
"Open Mono S Nerd" from OpenMono Nerd (`--name` sets another).

Each run builds into a temporary folder and replaces the output folder only when every style has passed its checks,
so the output folder always holds exactly the styles of the last run that succeeded. The zero check needs the
matching style of OpenMono Kinky in fonts/OpenMonoKinky/ttf; `--no-zero-check` builds without it.

Run from the repository root with script/build-custom.sh, which runs this file with fontTools and Brotli.
"""

import argparse
import os
import re
import shutil
import sys
import unicodedata as stdlib_unicodedata
from collections import Counter
from concurrent.futures import ProcessPoolExecutor, as_completed
from pathlib import Path

from fontTools import subset, unicodedata
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parent.parent
FONTS = ROOT / "fonts"

BASES = {"nerd": "OpenMonoNerd", "openmono": "OpenMono"}
KINKY = "OpenMonoKinky"
DEFAULT_NAMES = {"nerd": "Open Mono S Nerd", "openmono": "Open Mono S"}
DESCRIPTION = "{family} is {base} with no ligatures and the tall-slashed zero of OpenMono Kinky. Built on Iosevka."
LATIN_DESCRIPTION = ("{family} is {base} with no ligatures, the tall-slashed zero of OpenMono Kinky, no optional "
                     "letters, and only the Latin letters of Western and Central European languages. Built on Iosevka.")

# The slashed zero, as an optional letter, in OpenMono and OpenMono Nerd.
ZERO_FEATURE = "cv01"
# Features that draw ligatures. The upper-case tags are Iosevka's ligation sets, one per language; any other
# upper-case tag that has a contextual or ligature lookup is dropped as well (see ligature_features).
LIGATURE_FEATURES = {"calt", "dlig", "liga", "clig", "rlig", "hlig"}
# Registered features that use contextual lookups but draw no ligatures.
KEEP_CONTEXTUAL = {"ccmp", "locl", "frac"}
# GSUB lookup types: 4 ligature, 5 context, 6 chained context, 8 reverse chained context.
LIGATURE_LOOKUP_TYPES = {4, 5, 6, 8}
# The scripts whose letters a --latin-only build keeps: Latin and the letters shared by every script.
LATIN_SCRIPTS = {"Latn", "Zyyy", "Zinh"}
# Letters of other scripts that are used as symbols, kept by --latin-only: the ohm sign.
SYMBOL_LETTERS = {0x2126}
# The blocks whose Latin letters --latin-only drops: Latin Extended-B, the IPA and phonetic letters, the modifier
# letters, Latin Extended Additional (Vietnamese) and Latin Extended-C to G. Latin letters elsewhere stay: ASCII,
# Latin-1, Latin Extended-A, and those used as symbols (superscripts, subscripts, `K`, `Å`, `ﬁ`).
RARE_LATIN_BLOCKS = [(0x0180, 0x024F), (0x0250, 0x02AF), (0x02B0, 0x02FF), (0x1D00, 0x1DBF), (0x1E00, 0x1EFF),
                     (0x2C60, 0x2C7F), (0xA720, 0xA7FF), (0xAB30, 0xAB6F), (0x10780, 0x107BF), (0x1DF00, 0x1DFFF)]
# Latin letters of those blocks that --latin-only keeps: the comma-below Ș ș Ț ț of Romanian and the capital ẞ.
WESTERN_LATIN = {0x0218, 0x0219, 0x021A, 0x021B, 0x1E9E}
# The optional letters, dropped by --latin-only (cv01, the zero, is dropped by every build).
OPTIONAL_LETTERS = re.compile(r"cv\d\d")


class BuildError(Exception):
    """A style failed to build or failed one of its checks."""


def lookup_type(lookup):
    if lookup.LookupType == 7:
        return lookup.SubTable[0].ExtSubTable.LookupType
    return lookup.LookupType


def subtables(lookup):
    if lookup.LookupType == 7:
        return [st.ExtSubTable for st in lookup.SubTable]
    return list(lookup.SubTable)


def features(font, table="GSUB"):
    """Maps each feature tag of the table (GSUB or GPOS) to the lookups that it uses, in all scripts and languages."""
    if table not in font:
        return {}
    out = {}
    for record in font[table].table.FeatureList.FeatureRecord:
        out.setdefault(record.FeatureTag, set()).update(record.Feature.LookupListIndex)
    return out


def anchor(a):
    return None if a is None else (a.XCoordinate, a.YCoordinate)


def mark_positioning(font, glyphs):
    """What the mark attachment lookups of GPOS do to the given glyphs, in a form that does not depend on lookup
    order, glyph IDs or class numbers, so it can be compared across a subset: per lookup, each class of marks with
    their anchors, and each base (or base mark) with its anchor for each class."""
    if "GPOS" not in font:
        return Counter()
    out = Counter()
    for lookup in font["GPOS"].table.LookupList.Lookup:
        sts = [st.ExtSubTable for st in lookup.SubTable] if lookup.LookupType == 9 else lookup.SubTable
        for st in sts:
            if st.LookupType == 4:
                marks, mark_array = st.MarkCoverage.glyphs, st.MarkArray.MarkRecord
                bases, base_array = st.BaseCoverage.glyphs, [r.BaseAnchor for r in st.BaseArray.BaseRecord]
            elif st.LookupType == 6:
                marks, mark_array = st.Mark1Coverage.glyphs, st.Mark1Array.MarkRecord
                bases, base_array = st.Mark2Coverage.glyphs, [r.Mark2Anchor for r in st.Mark2Array.Mark2Record]
            else:
                raise BuildError(f"GPOS has a lookup of type {st.LookupType}, which the build cannot check.")
            classes = {}
            for mark, record in zip(marks, mark_array):
                if mark in glyphs:
                    classes.setdefault(record.Class, set()).add((mark, anchor(record.MarkAnchor)))
            classes = {c: frozenset(m) for c, m in classes.items()}
            attached = frozenset(
                (base, frozenset((classes[c], anchor(a)) for c, a in enumerate(anchors) if c in classes and a))
                for base, anchors in zip(bases, base_array) if base in glyphs)
            attached = frozenset(entry for entry in attached if entry[1])
            if classes and attached:
                out[(st.LookupType, frozenset(classes.values()), attached)] += 1
    return out


def ligature_features(font):
    gsub = font["GSUB"].table
    drop = set()
    for tag, lookups in features(font).items():
        if tag in LIGATURE_FEATURES:
            drop.add(tag)
        elif tag.isupper() and tag not in KEEP_CONTEXTUAL:
            types = {lookup_type(gsub.LookupList.Lookup[i]) for i in lookups}
            if types & LIGATURE_LOOKUP_TYPES:
                drop.add(tag)
    return drop


def zero_mapping(font):
    """The single substitutions of cv01: each zero glyph to its tall-slashed form."""
    gsub = font["GSUB"].table
    mapping = {}
    for i in sorted(features(font).get(ZERO_FEATURE, ())):
        lookup = gsub.LookupList.Lookup[i]
        if lookup_type(lookup) != 1:
            raise BuildError(f"{ZERO_FEATURE} has a lookup of type {lookup_type(lookup)}, not a single substitution.")
        for st in subtables(lookup):
            mapping.update(st.mapping)
    if "zero" not in mapping:
        raise BuildError(f"{ZERO_FEATURE} does not substitute the zero, so the font has no slashed zero to use.")
    return mapping


def bake_zero(font, mapping):
    """Gives each zero glyph the outline and advance of its cv01 form. The outlines are decomposed and all read
    before any is written, so a form built from components of the plain zero still draws the slashed shape."""
    glyph_set = font.getGlyphSet()
    glyf = font["glyf"]
    hmtx = font["hmtx"]
    drawn = {}
    for source, target in mapping.items():
        recording = DecomposingRecordingPen(glyph_set)
        glyph_set[target].draw(recording)
        pen = TTGlyphPen(None)
        recording.replay(pen)
        drawn[source] = (pen.glyph(), hmtx[target])
    for source, (glyph, metrics) in drawn.items():
        glyph.recalcBounds(glyf)
        glyf[source] = glyph
        hmtx[source] = (metrics[0], glyph.xMin if glyph.numberOfContours else metrics[1])


def feature_name_ids(font, tags):
    """The name IDs of the UI labels of the given features (such as "Zero, tall slash" for cv01)."""
    ids = set()
    for record in font["GSUB"].table.FeatureList.FeatureRecord:
        params = record.Feature.FeatureParams
        if record.FeatureTag in tags and params is not None:
            for attr in ("UINameID", "FeatUILabelNameID", "FeatUITooltipTextNameID", "SampleTextNameID"):
                if getattr(params, attr, 0):
                    ids.add(getattr(params, attr))
    return ids


def latin_only_characters(cmap):
    """The characters of cmap but the letters of scripts other than Latin and the Latin letters of
    RARE_LATIN_BLOCKS: digits, punctuation, symbols, marks, icons and the letters of SYMBOL_LETTERS and
    WESTERN_LATIN stay, whatever their script."""
    def dropped(cp):
        if cp in SYMBOL_LETTERS or cp in WESTERN_LATIN or not stdlib_unicodedata.category(chr(cp)).startswith("L"):
            return False
        script = unicodedata.script(cp)
        if script == "Latn":
            return any(lo <= cp <= hi for lo, hi in RARE_LATIN_BLOCKS)
        return script not in LATIN_SCRIPTS

    return {cp for cp in cmap if not dropped(cp)}


def drop_features(font, drop, unicodes, prune_ranges):
    """Subsets the font to the given characters and to the features of GSUB and GPOS that are not in drop. The
    subsetter applies one list of features to both tables, so the list has the GPOS tags (mark positioning) as well
    as the GSUB ones. With prune_ranges, the OS/2 Unicode ranges and code pages are set from the characters left."""
    options = subset.Options()
    options.layout_features = sorted((set(features(font, "GSUB")) | set(features(font, "GPOS"))) - drop)
    options.layout_scripts = ["*"]
    options.name_IDs = ["*"]
    options.name_languages = ["*"]
    options.name_legacy = True
    options.notdef_glyph = True
    options.notdef_outline = True
    options.recommended_glyphs = True
    options.glyph_names = True
    options.legacy_kern = True
    options.hinting = True
    options.prune_unicode_ranges = prune_ranges
    options.prune_codepage_ranges = prune_ranges
    options.drop_tables = []
    options.passthrough_tables = True
    subsetter = subset.Subsetter(options)
    subsetter.populate(unicodes=unicodes)
    subsetter.subset(font)


def rename(font, family, ps_family, template):
    """Gives the font its new family and PostScript names, and a description of the cut (from template) in place of
    the base's."""
    name = font["name"]
    old_family = name.getDebugName(16) or name.getDebugName(1)
    old_ps = name.getDebugName(6).split("-")[0]
    description = template.format(family=family, base=old_family)
    for record in name.names:
        text = record.toUnicode()
        if record.nameID in (1, 4, 16, 18, 21):
            text = text.replace(old_family, family, 1)
        elif record.nameID in (3, 6, 20):
            text = text.replace(old_ps, ps_family, 1)
        elif record.nameID == 10:
            text = description
        else:
            continue
        record.string = text


def style_of(path, base):
    return path.stem.removeprefix(f"{base}-")


def outline(font, glyph_name):
    recording = DecomposingRecordingPen(font.getGlyphSet())
    font.getGlyphSet()[glyph_name].draw(recording)
    return recording.value


def build(job):
    source, kinky, out_dir, family, ps_family, woff2, latin_only = job
    try:
        return build_style(source, kinky, out_dir, family, ps_family, woff2, latin_only)
    except BuildError as error:
        raise BuildError(f"{source.name}: {error}") from None


def build_style(source, kinky, out_dir, family, ps_family, woff2, latin_only):
    base = source.parent.parent.name
    style = style_of(source, base)
    font = TTFont(source)
    cmap_before = dict(font.getBestCmap())
    advances_before = {cp: font["hmtx"][g][0] for cp, g in cmap_before.items()}
    keep = latin_only_characters(cmap_before) if latin_only else set(cmap_before)

    mapping = zero_mapping(font)
    bake_zero(font, mapping)
    drop = ligature_features(font) | {ZERO_FEATURE}
    if latin_only:
        drop |= {tag for tag in features(font) if OPTIONAL_LETTERS.fullmatch(tag)}
    kept_before = {table: set(features(font, table)) - drop for table in ("GSUB", "GPOS")}
    font_before = TTFont(source)
    unused_names = feature_name_ids(font, drop)
    drop_features(font, drop, keep, latin_only)
    font["name"].names = [r for r in font["name"].names if r.nameID not in unused_names]
    rename(font, family, ps_family, LATIN_DESCRIPTION if latin_only else DESCRIPTION)

    # Checks: the same characters (but the letters --latin-only drops) at the same widths, every feature kept but those dropped (with all the mark
    # positioning), and the zero of OpenMono Kinky.
    cmap_after = font.getBestCmap()
    if set(cmap_after) != keep:
        raise BuildError("the build lost or added characters.")
    changed = [cp for cp, g in cmap_after.items() if font["hmtx"][g][0] != advances_before[cp]]
    if changed:
        raise BuildError(f"{len(changed)} characters changed width, such as U+{changed[0]:04X}.")
    for table in ("GSUB", "GPOS"):
        after = set(features(font, table))
        left = after & drop
        if left:
            raise BuildError(f"{table} features {sorted(left)} are still in the font.")
        lost = kept_before[table] - after
        if lost:
            raise BuildError(f"{table} features {sorted(lost)} were lost.")
    # The subsetter drops the mark positioning of glyphs that only the ligatures reached; every glyph left must
    # still attach its marks as it did.
    glyphs = set(font.getGlyphOrder())
    if mark_positioning(font, glyphs) != mark_positioning(font_before, glyphs):
        raise BuildError("the mark positioning of the glyphs left changed.")
    if kinky is not None:
        kinky_font = TTFont(kinky)
        zero = cmap_after[0x30]
        kinky_zero = kinky_font.getBestCmap()[0x30]
        if outline(font, zero) != outline(kinky_font, kinky_zero):
            raise BuildError(f"the zero does not match the zero of {kinky.name}.")
        if font["hmtx"][zero][0] != kinky_font["hmtx"][kinky_zero][0]:
            raise BuildError(f"the zero is not as wide as the zero of {kinky.name}.")

    name = f"{ps_family}-{style}"
    ttf_dir = out_dir / "ttf"
    ttf_dir.mkdir(parents=True, exist_ok=True)
    font.flavor = None
    font.save(ttf_dir / f"{name}.ttf")
    if woff2:
        woff2_dir = out_dir / "woff2"
        woff2_dir.mkdir(parents=True, exist_ok=True)
        font.flavor = "woff2"
        font.save(woff2_dir / f"{name}.woff2")
    checked = "matches Kinky's zero" if kinky is not None else "zero check skipped"
    letters = f", {len(cmap_before) - len(keep)} letters dropped" if latin_only else ""
    return f"{name}: dropped {len(drop)} features, {len(mapping)} zero glyphs slashed{letters}, {checked}"


def check_replaceable(out_dir):
    """Refuses an output folder that is a file, or whose removal would take the repository or the home folder with
    it. Any other folder is replaced whole by the build, whatever it holds."""
    if out_dir.exists() and not out_dir.is_dir():
        raise SystemExit(f"{out_dir} is a file, not a folder.")
    for protected in (ROOT, Path.home().resolve()):
        if out_dir == protected or out_dir in protected.parents:
            raise SystemExit(f"{out_dir} is or holds {protected}, which a build would delete. Pick another --out.")


def run(jobs, staging):
    """Builds every job into staging, stopping at the first style that fails."""
    with ProcessPoolExecutor() as pool:
        futures = [pool.submit(build, job) for job in jobs]
        try:
            for future in as_completed(futures):
                print(f"  {future.result()}")
        except BaseException:
            # Cancels the styles not yet started and waits for those running, so nothing writes into staging
            # after it is removed.
            pool.shutdown(wait=True, cancel_futures=True)
            raise


def main():
    parser = argparse.ArgumentParser(description="Build OpenMono with no ligatures and the tall-slashed zero.")
    parser.add_argument("--base", choices=sorted(BASES), default="openmono",
                        help="the family to start from (default: openmono)")
    parser.add_argument("--name", help='the family name of the build (default: "Open Mono S" from openmono, '
                                       '"Open Mono S Nerd" from nerd)')
    parser.add_argument("--out", type=Path, help="the output folder, replaced by each build (default: "
                                                 "dist/<family name without spaces>)")
    parser.add_argument("--no-woff2", action="store_true", help="write TTF files only")
    parser.add_argument("--style", action="append", help="build only this style, such as Regular (repeatable)")
    parser.add_argument("--latin-only", action="store_true",
                        help="keep only the Latin letters of Western and Central European languages: drop other "
                             "alphabets (Greek, Cyrillic, Armenian), Vietnamese, rare Latin letters and the optional "
                             "letters cv02 to cv04; digits, punctuation, symbols, marks and icons stay")
    parser.add_argument("--no-zero-check", action="store_true",
                        help="build without checking the zero against OpenMono Kinky")
    args = parser.parse_args()

    base = BASES[args.base]
    source_dir = FONTS / base / "ttf"
    styles = {style_of(s, base): s for s in sorted(source_dir.glob(f"{base}-*.ttf"))}
    if not styles:
        raise SystemExit(f"No fonts to build in {source_dir}.")
    if args.style:
        unknown = [s for s in args.style if s not in styles]
        if unknown:
            raise SystemExit(f"{base} has no style {', '.join(unknown)}. Its styles are: {', '.join(styles)}.")
        styles = {s: styles[s] for s in dict.fromkeys(args.style)}

    family = args.name or DEFAULT_NAMES[args.base]
    ps_family = re.sub(r"[^A-Za-z0-9]", "", family)
    if not ps_family:
        raise SystemExit("The family name needs at least one letter or digit.")
    out_dir = (args.out or ROOT / "dist" / ps_family).resolve()
    check_replaceable(out_dir)

    kinky_dir = FONTS / KINKY / "ttf"
    kinky = {style: None if args.no_zero_check else kinky_dir / f"{KINKY}-{style}.ttf" for style in styles}
    missing = [path.name for path in kinky.values() if path is not None and not path.exists()]
    if missing:
        raise SystemExit(f"No OpenMono Kinky font to check the zero against: {', '.join(missing)} is not in "
                         f"{kinky_dir}. Build OpenMono Kinky first, or pass --no-zero-check.")

    out_dir.parent.mkdir(parents=True, exist_ok=True)
    staging = out_dir.parent / f".{out_dir.name}.tmp-{os.getpid()}"
    staging.mkdir()
    jobs = [(source, kinky[style], staging, family, ps_family, not args.no_woff2, args.latin_only)
            for style, source in styles.items()]

    latin = " (Latin only)" if args.latin_only else ""
    print(f"Building {len(jobs)} style{'' if len(jobs) == 1 else 's'} of {family}{latin} from {base} into {out_dir}")
    try:
        run(jobs, staging)
    except BaseException as error:
        shutil.rmtree(staging, ignore_errors=True)
        if isinstance(error, BuildError):
            raise SystemExit(f"{error} Nothing was written to {out_dir}.") from None
        raise

    # Swaps the new build in: the old folder moves aside, the new one takes its name, then the old one goes.
    old = out_dir.parent / f".{out_dir.name}.old-{os.getpid()}"
    if out_dir.exists():
        out_dir.rename(old)
    staging.rename(out_dir)
    shutil.rmtree(old, ignore_errors=True)
    return 0


if __name__ == "__main__":
    sys.exit(main())
