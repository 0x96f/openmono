"""Writes the outlines of each family's name, in Regular, for the hero's type-design view on hover
(src/lib/outlines/<family>.json, loaded on the first hover), and of the Letters grid's glyphs in OpenMono Regular,
for its pinned preview (src/lib/outlines/letters.json, loaded on the first pin), and of the digits 4 and 0 for the
page of an address the site does not have (src/lib/outlines/missing.json, drawn into that page's HTML).

For each family: the advance of each cell and SVG path data, in the hero's font units (the name set from x = -77,
y down): the outline, the on-curve points, the off-curve points and the handles. The points are zero-length
subpaths that the page draws with square or round caps, so they keep their size on screen.

Then each letter's curvature combs, drawn to look like a good type editor's rather than measured to the unit: each
run of curves between corners and straight lines is resampled at an even spacing, its curvature smoothed, the
teeth lengthened with a soft limit, their lengths smoothed again, widely, and tapered to nothing at both ends of
an open run (where it meets a corner or a straight stem), then fitted to a few smooth terms so each swells once or
twice and never ripples (`fit`). Each comb is a flat list of tooth bases and tips, [bx, by, tx, ty, ...], and
whether it is on the outside of the letter, its teeth pointing away from the ink (`outward`); the page draws a
spline through the tips.

Run from site/ with `bun run outlines`, which runs:

    uvx --from fonttools python script/outlines.py
"""

import json
import math
from pathlib import Path

from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.ttLib import TTFont

SITE = Path(__file__).resolve().parent.parent
ROOT = SITE.parent
OUT = SITE / "src" / "lib" / "outlines"

NAMES = {
    "openmono": ("OpenMono", "OpenMono"),
    "nerd": ("OpenMonoNerd", "Nerd"),
    "kinky": ("OpenMonoKinky", "Kinky"),
}

START = -77
# The Letters grid's set (src/routes/index.tsx, `basic`), in its order.
BASIC = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!?.,:;'\"-_()[]{}/\\@#$%&*+=<>|~^`€£§°±·"
# A tooth every SPACING units along the curve, the curvature times GAIN long, softly limited to REACH units.
SPACING = 11
GAIN = 14000
REACH = 110
# Joins sharper than this many degrees are corners: a comb stops there.
CORNER = 15
# How widely the curvature, then the tooth lengths, are smoothed, in teeth, before the fit; and the share of an
# open run, at each end, over which its teeth taper to nothing.
SMOOTH_CURVATURE = 3
SMOOTH_LENGTH = 6
TAPER = 0.22


def n(value):
    return f"{round(value):g}"


def family(folder, text):
    """The hero's name: every letter's drawing in one set of paths, set from x = START, and each letter's combs."""
    font = TTFont(ROOT / "fonts" / folder / "ttf" / f"{folder}-Regular.ttf")
    glyphs, cmap = font.getGlyphSet(), font.getBestCmap()
    outline, on, off, handles, cells, combs = [], [], [], [], [], []
    x = START
    for ch in text:
        name = cmap[ord(ch)]
        advance = font["hmtx"][name][0]
        cells.append(advance)
        drawn = draw(glyphs, name, x)
        outline += drawn["outline"]
        on += drawn["on"]
        off += drawn["off"]
        handles += ["M" + " L".join(f"{n(a)} {n(b)}" for a, b in line) for line in drawn["handles"]]
        combs.append(drawn["combs"])
        x += advance
    dots = lambda points: "".join(f"M{n(a)} {n(b)}h0" for a, b in sorted(set(points)))
    return {
        "cells": cells,
        "outline": "".join(outline),
        "on": dots(on),
        "off": dots(off),
        "handles": "".join(handles),
        "combs": combs,
    }


def letters(folder, text):
    """
    The Letters grid's glyphs, one cell each from x = 0, for the pinned preview, which draws them in steps: each
    contour's path (drawn on along its length; the page takes the handle lines from its curves), the points in
    contour order ([x, y, ...]), and the combs, as [bx, by, length, dx, dy, length, ...], each base after the first
    as a step from the one before (the page rebuilds each tooth's direction from its neighbours, as the curve's
    normal).
    """
    font = TTFont(ROOT / "fonts" / folder / "ttf" / f"{folder}-Regular.ttf")
    glyphs, cmap = font.getGlyphSet(), font.getBestCmap()
    out = {}
    for ch in text:
        drawn = draw(glyphs, cmap[ord(ch)], 0)
        contours = "".join(drawn["outline"]).replace("Z", "Z\n").split("\n")
        out[ch] = {
            "contours": [contour for contour in contours if contour],
            "on": flat(dict.fromkeys(drawn["on"])),
            "off": flat(drawn["off"]),
            "combs": [
                {"closed": run["closed"], "outer": run["outer"], "teeth": compact(run["teeth"])} for run in drawn["combs"]
            ],
        }
    return out


def flat(points):
    return [round(v) for pt in points for v in pt]


def compact(teeth):
    """[bx, by, tx, ty, ...] as [bx, by, signed length, ...], the sign on the side of the curve's normal."""
    out = []
    for i in range(0, len(teeth), 4):
        bx, by, tx, ty = teeth[i : i + 4]
        prev, nxt = teeth[max(i - 4, 0) : max(i - 4, 0) + 2], teeth[min(i + 4, len(teeth) - 4) : min(i + 4, len(teeth) - 4) + 2]
        normal = (nxt[1] - prev[1], -(nxt[0] - prev[0]))
        length = math.hypot(tx - bx, ty - by)
        sign = 1 if (tx - bx) * normal[0] + (ty - by) * normal[1] >= 0 else -1
        out += [bx, by, round(sign * length)]
    for i in range(len(out) - 3, 2, -3):
        out[i] -= out[i - 3]
        out[i + 1] -= out[i - 2]
    return out


def draw(glyphs, name, x):
    """One glyph set from x, y down: its outline path parts, its points, its handle polylines and its combs."""
    pen = DecomposingRecordingPen(glyphs)
    glyphs[name].draw(pen)
    outline, on, off, handles = [], [], [], []

    def p(point):
        return (point[0] + x, -point[1])

    cur = start = None
    contours, segments = [], []
    for op, pts in pen.value:
        if op == "moveTo":
            cur = start = p(pts[0])
            on.append(cur)
            outline.append(f"M{n(cur[0])} {n(cur[1])}")
        elif op == "lineTo":
            segments.append(("line", cur, p(pts[0])))
            cur = p(pts[0])
            on.append(cur)
            outline.append(f"L{n(cur[0])} {n(cur[1])}")
        elif op == "qCurveTo":
            offs, end = [p(o) for o in pts[:-1]], pts[-1]
            if end is None:  # a contour with no on-curve point
                end = ((offs[-1][0] + offs[0][0]) / 2, (offs[-1][1] + offs[0][1]) / 2)
                cur = start = end
                outline.append(f"M{n(cur[0])} {n(cur[1])}")
            else:
                end = p(end)
            handles.append([cur] + offs + [end])
            for i, o in enumerate(offs):
                off.append(o)
                nxt = end if i == len(offs) - 1 else ((o[0] + offs[i + 1][0]) / 2, (o[1] + offs[i + 1][1]) / 2)
                outline.append(f"Q{n(o[0])} {n(o[1])} {n(nxt[0])} {n(nxt[1])}")
                segments.append(("quad", cur, o, nxt))
                cur = nxt
            on.append(end)
        elif op in ("closePath", "endPath"):
            outline.append("Z")
            if start and math.dist(cur, start) > 0.5:
                segments.append(("line", cur, start))
            contours.append(segments)
            segments = []
    polygons = [polygon(contour) for contour in contours]
    combs = [{**run, "outer": outward(run, polygons)} for contour in contours for run in comb_runs(contour)]
    return {"outline": outline, "on": on, "off": off, "handles": handles, "combs": combs}


def comb_runs(segments):
    """The combs of one contour: one for each run of curves between corners and straight lines."""
    runs, run = [], []
    for i, seg in enumerate(segments):
        if seg[0] == "line":
            run and runs.append(run)
            run = []
            continue
        if run and angle(tangent(run[-1], 1), tangent(seg, 0)) > CORNER:
            runs.append(run)
            run = []
        run.append(seg)
    run and runs.append(run)
    # A contour of curves only, with a smooth join where it closes, is one closed run.
    closed = len(runs) == 1 and len(runs[0]) == len(segments) and angle(tangent(segments[-1], 1), tangent(segments[0], 0)) <= CORNER
    if not closed and len(runs) > 1 and segments[0][0] == "quad" and segments[-1][0] == "quad":
        if angle(tangent(segments[-1], 1), tangent(segments[0], 0)) <= CORNER:
            runs[0] = runs.pop() + runs[0]
    return [piece for run in runs for piece in comb(run, closed)]


def comb(run, closed):
    """One run's teeth, evenly spaced along it, from the smoothed curvature."""
    samples = []
    for index, seg in enumerate(run):
        table = [(0.0, 0.0)]
        for step in range(1, 65):
            t = step / 64
            table.append((t, table[-1][1] + math.dist(point(*seg[1:], table[-1][0]), point(*seg[1:], t))))
        length = table[-1][1]
        count = max(1, round(length / SPACING))
        for i in range(0 if index == 0 else 1, count + 1):
            if closed and index == len(run) - 1 and i == count:
                break
            target = length * i / count
            t = next(t for t, s in table if s >= target - 1e-9)
            samples.append(sample(seg, min(max(t, 1e-3), 1 - 1e-3)))
    if len(samples) < 3:
        return []
    ks = smooth([k for _, _, k in samples], closed, SMOOTH_CURVATURE)
    raw = smooth([REACH * math.tanh(k * GAIN / REACH) for k in ks], closed, SMOOTH_LENGTH)
    out = []
    for piece, is_closed in bend(raw, closed):
        # Too short or too flat to read as a comb.
        if len(piece) < 8:
            continue
        lengths = fit([raw[i] for i in piece], is_closed)
        if max(abs(length) for length in lengths) < 6:
            continue
        teeth = []
        for i, length in zip(piece, lengths):
            (at, normal, _) = samples[i]
            teeth += [round(at[0]), round(at[1]), round(at[0] + normal[0] * length), round(at[1] + normal[1] * length)]
        out.append({"closed": is_closed, "teeth": teeth})
    return out


def bend(raw, closed, least=6):
    """
    A run split where it bends the other way (an S's spine), so each piece turns one way only: lists of sample
    indices, with whether the piece is the whole closed run. Pieces shorter than `least` samples join their
    neighbour, so a flat stretch doesn't split a curve.
    """
    signs = [1 if value >= 0 else -1 for value in raw]
    pieces = []
    for i, sign in enumerate(signs):
        if pieces and pieces[-1][0] == sign:
            pieces[-1][1].append(i)
        else:
            pieces.append([sign, [i]])
    merged = []
    for sign, indices in pieces:
        if merged and (len(indices) < least or len(merged[-1][1]) < least):
            merged[-1][1].extend(indices)
            if len(merged[-1][1]) - len(indices) < least:
                merged[-1][0] = sign
        else:
            merged.append([sign, indices])
    if closed and len(merged) > 1 and merged[0][0] == merged[-1][0]:
        merged[0][1] = merged.pop()[1] + merged[0][1]
    if closed and len(merged) == 1:
        return [(merged[0][1], True)]
    return [(indices, False) for _, indices in merged]


def outward(run, polygons):
    """
    Whether a comb sits on the outside of the letter: most of its teeth point away from the ink, into the white
    around the letter. A curve that bulges out (the top of an n's arch) points out; the inside of the arch, the curl
    of an e's terminal and every counter point into the ink, and get no comb unless Design mode shows them all.
    """
    teeth = run["teeth"]
    votes = []
    for i in range(0, len(teeth), 4):
        bx, by, tx, ty = teeth[i : i + 4]
        length = math.hypot(tx - bx, ty - by)
        if length < 3:
            continue
        probe = (bx + (tx - bx) / length * 12, by + (ty - by) / length * 12)
        votes.append(not filled(probe, polygons))
    return bool(votes) and sum(votes) > len(votes) / 2


def polygon(contour):
    """A contour as a polygon, each curve in eight steps."""
    points = []
    for seg in contour:
        if seg[0] == "line":
            points.append(seg[1])
        else:
            points += [point(*seg[1:], step / 8) for step in range(8)]
    return points


def filled(at, polygons):
    """Whether a point is in the ink: inside an odd number of the letter's contours."""
    x, y = at
    hits = 0
    for points in polygons:
        for (ax, ay), (bx, by) in zip(points, points[1:] + points[:1]):
            if (ay > y) != (by > y) and x < ax + (y - ay) * (bx - ax) / (by - ay):
                hits += 1
    return hits % 2 == 1


def fit(raw, closed):
    """
    The tooth lengths as one calm curve along the run: a least-squares fit to a few cosine terms over the run's
    length (sines too around a closed run), so it swells once or twice and never ripples; then, on an open run, a
    raised-cosine taper to nothing at both ends. A run that bends one way only keeps its teeth on that side.
    """
    count = len(raw)
    at = [(i + 0.5) / count for i in range(count)]
    if closed:
        basis = [lambda s: 1.0] + [
            f for k in (1, 2, 4) for f in (lambda s, k=k: math.cos(2 * math.pi * k * s), lambda s, k=k: math.sin(2 * math.pi * k * s))
        ]
    else:
        basis = [lambda s, k=k: math.cos(math.pi * k * s) for k in range(3)]
    rows = [[f(s) for f in basis] for s in at]
    coefficients = solve(
        [[sum(row[i] * row[j] for row in rows) + (1e-6 if i == j else 0) for j in range(len(basis))] for i in range(len(basis))],
        [sum(row[i] * value for row, value in zip(rows, raw)) for i in range(len(basis))],
    )
    fitted = [sum(c * value for c, value in zip(coefficients, row)) for row in rows]
    positive = sum(value for value in raw if value > 0)
    negative = -sum(value for value in raw if value < 0)
    # One side only, unless the run really turns both ways (an S): then the fit crosses over smoothly.
    if min(positive, negative) < 0.25 * max(positive, negative):
        sign = 1 if positive >= negative else -1
        fitted = [sign * max(0.0, sign * value) for value in fitted]
    if closed:
        return fitted
    return [value * window(s) for value, s in zip(fitted, at)]


def window(s):
    """A raised-cosine taper over the first and last TAPER of a run, 1 between."""
    edge = min(s, 1 - s) / TAPER
    return 1.0 if edge >= 1 else 0.5 - 0.5 * math.cos(math.pi * edge)


def solve(matrix, vector):
    """Gaussian elimination, for the small fits above."""
    size = len(vector)
    rows = [row[:] + [value] for row, value in zip(matrix, vector)]
    for column in range(size):
        pivot = max(range(column, size), key=lambda row: abs(rows[row][column]))
        rows[column], rows[pivot] = rows[pivot], rows[column]
        for row in range(size):
            if row != column:
                factor = rows[row][column] / rows[column][column]
                rows[row] = [a - factor * b for a, b in zip(rows[row], rows[column])]
    return [rows[i][size] / rows[i][i] for i in range(size)]


def smooth(values, closed, sigma):
    radius = int(sigma * 3)
    weights = [math.exp(-(i * i) / (2 * sigma * sigma)) for i in range(-radius, radius + 1)]
    out = []
    for i in range(len(values)):
        total = weight = 0.0
        for j, w in zip(range(i - radius, i + radius + 1), weights):
            if closed:
                j %= len(values)
            elif not 0 <= j < len(values):
                continue
            total += values[j] * w
            weight += w
        out.append(total / weight)
    return out


def sample(seg, t):
    _, a, c, b = seg
    d1 = (2 * (1 - t) * (c[0] - a[0]) + 2 * t * (b[0] - c[0]), 2 * (1 - t) * (c[1] - a[1]) + 2 * t * (b[1] - c[1]))
    d2 = (2 * (b[0] - 2 * c[0] + a[0]), 2 * (b[1] - 2 * c[1] + a[1]))
    length = math.hypot(*d1) or 1e-9
    k = (d1[0] * d2[1] - d1[1] * d2[0]) / length**3
    return point(a, c, b, t), (d1[1] / length, -d1[0] / length), k


def tangent(seg, end):
    _, a, c, b = seg
    d = (b[0] - c[0], b[1] - c[1]) if end else (c[0] - a[0], c[1] - a[1])
    return math.atan2(d[1], d[0])


def angle(a, b):
    return abs(math.degrees((b - a + math.pi) % (2 * math.pi) - math.pi))


def point(a, c, b, t):
    return tuple((1 - t) ** 2 * a[i] + 2 * (1 - t) * t * c[i] + t**2 * b[i] for i in range(2))


if __name__ == "__main__":
    OUT.mkdir(exist_ok=True)
    for key, (folder, text) in NAMES.items():
        (OUT / f"{key}.json").write_text(json.dumps(family(folder, text), separators=(",", ":")) + "\n")
    drawn = letters("OpenMono", BASIC)
    (OUT / "letters.json").write_text(json.dumps(drawn, separators=(",", ":"), ensure_ascii=False) + "\n")
    # The 404's digits: their contours and their points, without the combs.
    missing = {ch: {key: drawn[ch][key] for key in ("contours", "on", "off")} for ch in "40"}
    (OUT / "missing.json").write_text(json.dumps(missing, separators=(",", ":")) + "\n")
