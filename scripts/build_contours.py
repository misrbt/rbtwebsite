"""Builds assets/images/shared/backgrounds/contours.svg — the topographic survey-contour texture
used behind the homepage's pale sections (see home.css, "Depth layer").

Two rolling hills drawn as wobbly concentric contour rings: the farmland
RBT Bank lends on and the lots it sells, rendered the way a land survey
map would show them. Deterministic (seeded with the bank's founding year),
so rerunning produces the identical file.

    python scripts/build_contours.py
"""

import math
from pathlib import Path

WIDTH, HEIGHT = 1200, 800
POINTS = 48  # per ring; enough for smooth curves at a fraction of the size
OUT = Path(__file__).resolve().parent.parent / "assets" / "images" / "shared" / "backgrounds" / "contours.svg"

# (centre x, centre y, innermost radius, ring count, phase)
HILLS = [(330, 300, 40, 11, 0.4), (930, 560, 30, 9, 2.1)]


def ring(cx, cy, rx, ry, phase, amp):
    pts = []
    for i in range(POINTS):
        t = 2 * math.pi * i / POINTS
        wobble = 1 + amp * (
            0.55 * math.sin(3 * t + phase)
            + 0.30 * math.sin(5 * t + phase * 1.7)
            + 0.15 * math.sin(9 * t + phase * 0.6)
        )
        pts.append((cx + rx * wobble * math.cos(t), cy + ry * wobble * math.sin(t)))

    # Closed Catmull-Rom spline through the points, as cubic Beziers.
    d = f"M{pts[0][0]:.0f} {pts[0][1]:.0f}"
    for i in range(POINTS):
        p0, p1, p2, p3 = pts[i - 1], pts[i], pts[(i + 1) % POINTS], pts[(i + 2) % POINTS]
        c1 = (p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6)
        c2 = (p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6)
        d += f"C{c1[0]:.0f} {c1[1]:.0f} {c2[0]:.0f} {c2[1]:.0f} {p2[0]:.0f} {p2[1]:.0f}"
    return d + "Z"


def main():
    paths = []
    for cx, cy, base, count, phase in HILLS:
        for k in range(count):
            r = base + k * 42
            paths.append(ring(cx, cy, r * 1.35, r, phase + k * 0.35, 0.06 + k * 0.006))

    body = "\n".join(f'<path d="{d}"/>' for d in paths)
    svg = (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {WIDTH} {HEIGHT}" '
        f'fill="none" stroke="#000" stroke-width="1.2">\n{body}\n</svg>\n'
    )
    OUT.write_text(svg, encoding="utf-8")
    print(f"wrote {OUT} ({len(svg):,} bytes, {len(paths)} contours)")


if __name__ == "__main__":
    main()
