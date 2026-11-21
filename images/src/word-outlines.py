# Writes the outlines and the points of a word, for the posters. Run from the repository root:
#   uvx --from fonttools==4.60.1 python images/src/word-outlines.py \
#     fonts/OpenMonoKinky/ttf/OpenMonoKinky-Bold.ttf images/src/kinky-word.json Kinky
#   uvx --from fonttools==4.60.1 python images/src/word-outlines.py \
#     fonts/OpenMonoNerd/ttf/OpenMonoNerd-Bold.ttf images/src/nerd-word.json U+E725 Nerd
# A word argument of the form U+XXXX is one character, by code point.
import json, sys
from fontTools.ttLib import TTFont
from fontTools.pens.recordingPen import DecomposingRecordingPen

font = TTFont(sys.argv[1])
glyphs, cmap = font.getGlyphSet(), font.getBestCmap()
out = []
word = "".join(chr(int(a[2:], 16)) if a.startswith("U+") else a for a in sys.argv[3:])
for ch in word:
    name = cmap[ord(ch)]
    pen = DecomposingRecordingPen(glyphs)
    glyphs[name].draw(pen)
    d, on, off, handles = [], [], [], []
    cur = start = None
    for op, pts in pen.value:
        if op == "moveTo":
            cur = start = pts[0]; on.append(cur); d.append("M%g %g" % (cur[0], -cur[1]))
        elif op == "lineTo":
            cur = pts[0]; on.append(cur); d.append("L%g %g" % (cur[0], -cur[1]))
        elif op == "qCurveTo":
            offs, end = list(pts[:-1]), pts[-1]
            if end is None:  # a contour with no on-curve point
                end = ((offs[-1][0] + offs[0][0]) / 2, (offs[-1][1] + offs[0][1]) / 2)
                cur = start = end; d.append("M%g %g" % (cur[0], -cur[1]))
            poly = [cur] + offs + [end]
            handles.append(poly)
            for i, o in enumerate(offs):
                off.append(o)
                nxt = end if i == len(offs) - 1 else ((o[0] + offs[i + 1][0]) / 2, (o[1] + offs[i + 1][1]) / 2)
                d.append("Q%g %g %g %g" % (o[0], -o[1], nxt[0], -nxt[1]))
            cur = end; on.append(end)
        elif op in ("closePath", "endPath"):
            d.append("Z")
    xs = [p[0] for p in on + off]; ys = [p[1] for p in on + off]
    out.append({"ch": ch, "advance": font["hmtx"][name][0], "d": " ".join(d),
                "on": sorted(set(on)), "off": sorted(set(off)), "handles": handles,
                "box": [min(xs), min(ys), max(xs), max(ys)]})
json.dump({"upm": font["head"].unitsPerEm, "ascender": 965, "descender": -285, "cap": 690, "x": 520, "glyphs": out},
          open(sys.argv[2], "w"), separators=(",", ":"))
for g in out: print("U+%04X" % ord(g["ch"]), g["advance"], len(g["on"]), len(g["off"]), g["box"])
