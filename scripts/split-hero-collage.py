#!/usr/bin/env python3
"""Cut the flattened hero collage into opaque piece sprites.

No layered source files exist in git, so each piece is cut from the existing
portrait pixels (desktop, tablet, and mobile @2x). Every visible pixel belongs
to one piece, and stacking those masks reproduces the file exactly. The
sprites flatten each piece onto the paper color and store it at full opacity,
so a CSS fade does not paint a pale fringe around the artwork. The settled
page swaps back to the original portrait.

Requires Pillow, numpy, and scipy (used to generate assets, not at runtime).
"""

from __future__ import annotations

import argparse
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage

ROOT = Path(__file__).resolve().parents[1]
HERO = ROOT / "src/assets/images/hero"
CROPS = ("mobile", "tablet", "desktop")

PIECE_ORDER = (
    "whiteLine",
    "orbitTop",
    "orbitSide",
    "orbitBottom",
    "torn",
    "dotted",
    "floral",
    "orangeBar",
    "orangeRight",
    "stripes",
    "yellow",
    "green",
    "burgundy",
    "burgundyBottom",
    "woman",
)


def largest(mask: np.ndarray, k: int = 1, min_size: int = 1) -> np.ndarray:
    labeled, count = ndimage.label(mask)
    if count == 0:
        return np.zeros(mask.shape, dtype=bool)
    counts = np.bincount(labeled.ravel())
    counts[0] = 0
    keep = np.zeros(count + 1, dtype=bool)
    for index in np.argsort(counts)[::-1][:k]:
        if counts[index] >= min_size:
            keep[index] = True
    return keep[labeled]


def component_stats(mask: np.ndarray) -> list[tuple[int, int, float, float, int, int, int, int]]:
    labeled, count = ndimage.label(mask)
    stats = []
    if count == 0:
        return stats
    for index in range(1, count + 1):
        ys, xs = np.where(labeled == index)
        area = int(xs.size)
        stats.append(
            (
                area,
                index,
                float(xs.mean()),
                float(ys.mean()),
                int(xs.min()),
                int(ys.min()),
                int(xs.max()),
                int(ys.max()),
            )
        )
    stats.sort(reverse=True)
    return stats


def take_components(mask: np.ndarray, predicate, limit: int = 6) -> np.ndarray:
    labeled, count = ndimage.label(mask)
    chosen = np.zeros(mask.shape, dtype=bool)
    if count == 0:
        return chosen
    kept = 0
    for area, index, cx, cy, x0, y0, x1, y1 in component_stats(mask):
        if predicate(area, cx, cy, x0, y0, x1, y1):
            chosen[labeled == index] = True
            kept += 1
            if kept >= limit:
                break
    return chosen


def segment(path: Path) -> tuple[np.ndarray, dict[str, np.ndarray]]:
    image = np.array(Image.open(path).convert("RGBA"))
    height, width = image.shape[:2]
    scale = width / 1684
    red = image[:, :, 0].astype(np.int16)
    green_ch = image[:, :, 1].astype(np.int16)
    blue = image[:, :, 2].astype(np.int16)
    rgb = image[:, :, :3].astype(np.float32)
    alpha = image[:, :, 3]
    luminance = rgb.mean(axis=2)
    saturation = np.where(
        rgb.max(axis=2) > 0,
        (rgb.max(axis=2) - rgb.min(axis=2)) / np.maximum(rgb.max(axis=2), 1),
        0,
    )
    opaque = alpha > 16
    rows, cols = np.mgrid[0:height, 0:width]

    def area_floor(px: float) -> int:
        return max(8, int(px * scale))

    # --- flat color shapes -------------------------------------------------
    green = opaque & (green_ch > red + 8) & (green_ch >= blue - 8) & (red < 95) & (
        green_ch < 140
    ) & (blue < 115) & (green_ch > 16)
    green = ndimage.binary_opening(green, iterations=1)
    green = green & (cols < width * 0.58)
    green = largest(green, k=2, min_size=area_floor(400))
    green = ndimage.binary_closing(green, iterations=max(2, int(3 * scale)))
    green = ndimage.binary_fill_holes(green) & opaque

    pure_orange = opaque & (red > 150) & (green_ch > 28) & (green_ch < 150) & (blue < 110) & (
        (red - green_ch) > 65
    ) & ((red - blue) > 85)
    pure_orange = ndimage.binary_opening(pure_orange, iterations=1)
    warmth = (red - green_ch) + (red - blue) * 0.35
    face_band = (
        opaque
        & (warmth > 78)
        & (rows > height * 0.36)
        & (rows < height * 0.64)
        & (cols > width * 0.25)
        & (cols < width * 0.64)
    )
    face_orange = largest(
        ndimage.binary_opening(face_band, iterations=1),
        k=2,
        min_size=area_floor(80),
    )
    orange = pure_orange | face_orange
    orange_right = orange & (cols > width * 0.68)
    orange_bar = orange & ~orange_right
    orange_bar, orange_right = split_orange_bar(orange_bar, orange_right, width)

    yellow = opaque & (red > 135) & (green_ch > 80) & (blue < 115) & ((green_ch - blue) > 30) & (
        (red - green_ch) > 0
    ) & ((red - green_ch) < 110) & ((red - blue) > 55) & ~pure_orange
    yellow = ndimage.binary_opening(yellow, iterations=1)
    yellow = take_components(
        yellow,
        lambda area, cx, cy, *_: area > area_floor(500) and cx < width * 0.5 and cy < height * 0.5,
        limit=1,
    )
    # The bottom of the yellow circle matches the eye-bar color test on desktop
    # and would otherwise travel with the bar. A thin ink line splits that
    # bottom from the rest of the circle, so close across a few pixels.
    yellow_colored = (
        opaque
        & (red > 230)
        & (green_ch > 145)
        & (blue < 30)
        & ((green_ch.astype(np.int16) - blue) > 110)
    )
    if yellow.any() and yellow_colored.any():
        body = ndimage.binary_closing(yellow | yellow_colored, iterations=8)
        body = largest(body, 1, area_floor(400)) & opaque
        yellow = yellow | (body & yellow_colored) | (body & orange_bar & yellow_colored)
        orange_bar = orange_bar & ~yellow
        orange_right = orange_right & ~yellow

    burgundy = opaque & (red > 75) & (red < 205) & (green_ch < 110) & (blue < 130) & (
        (red - green_ch) > 48
    ) & ((red - blue) > 36) & (np.abs(green_ch - blue) < 50) & ~pure_orange & ~green
    burgundy = ndimage.binary_opening(burgundy, iterations=1)
    burgundy = largest(burgundy, k=6, min_size=area_floor(180))
    burgundy_bottom = take_components(
        burgundy,
        lambda area, cx, cy, *_: area > area_floor(180) and cy > height * 0.72 and cx < width * 0.62,
        limit=2,
    )
    burgundy_main = burgundy & ~burgundy_bottom & (rows < height * 0.9)

    # --- stripes: horizontal black/cream bands ------------------------------
    shift = max(4, int(round(12 * scale)))
    light_band = (luminance > 165) & (saturation < 0.42)
    dark_band = (luminance < 95) & (saturation < 0.62)

    def shift_rows(mask: np.ndarray, delta: int) -> np.ndarray:
        moved = np.zeros_like(mask)
        if delta > 0:
            moved[delta:] = mask[:-delta]
        elif delta < 0:
            moved[:delta] = mask[-delta:]
        return moved

    striped = (
        (light_band & (shift_rows(dark_band, shift) | shift_rows(dark_band, -shift)))
        | (dark_band & (shift_rows(light_band, shift) | shift_rows(light_band, -shift)))
    ) & opaque
    striped &= (cols < width * 0.46) & (rows > height * 0.5)
    striped = ndimage.binary_opening(striped, iterations=1)
    stripes = take_components(striped, lambda area, cx, cy, *_: area > area_floor(1800) and cx < width * 0.4)
    stripes = ndimage.binary_closing(stripes, iterations=max(1, int(2 * scale)))
    stripes = ndimage.binary_fill_holes(stripes) & opaque

    # --- dotted halftone triangle -------------------------------------------
    window = max(5, int(round(9 * scale)))
    local_mean = ndimage.uniform_filter(luminance, window)
    local_sq = ndimage.uniform_filter(luminance * luminance, window)
    local_std = np.sqrt(np.clip(local_sq - local_mean * local_mean, 0, None))
    dotted_seed = (
        opaque
        & (local_std > 22)
        & (local_mean > 115)
        & (cols > width * 0.48)
        & (rows > height * 0.28)
        & (rows < height * 0.72)
        & (saturation < 0.55)
        & ~stripes
    )
    dotted_seed = largest(ndimage.binary_opening(dotted_seed, iterations=1), 1, area_floor(80))
    dotted = ndimage.binary_closing(dotted_seed, iterations=max(2, int(4 * scale)))
    dotted = ndimage.binary_fill_holes(dotted)
    dotted = largest(dotted, 1, area_floor(80)) & opaque

    # --- floral scrap: cream paper on the right, including the drawing ------
    cream = (
        opaque
        & (luminance > 168)
        & (saturation < 0.5)
        & (red + 8 > green_ch)
        & (green_ch + 18 > blue)
        & (cols > width * 0.55)
        & ~dotted
        & ~stripes
    )
    cream = ndimage.binary_opening(cream, iterations=1)
    floral_seed = take_components(
        cream,
        lambda area, cx, cy, *_: area > area_floor(250)
        and cx > width * 0.6
        and height * 0.32 < cy < height * 0.78,
        limit=1,
    )
    floral = ndimage.binary_fill_holes(floral_seed)
    floral = ndimage.binary_closing(floral, iterations=max(1, int(2 * scale)))
    floral = floral & ndimage.binary_dilation(floral_seed, iterations=max(3, int(6 * scale)))
    floral = (floral | floral_seed) & (opaque | floral_seed)
    floral = ndimage.binary_fill_holes(floral & opaque) & opaque

    # --- torn paper ribbon ---------------------------------------------------
    tear_seed = (
        opaque
        & (luminance > 178)
        & (saturation < 0.4)
        & ((red - blue) > 8)
        & (red > 185)
        & (green_ch > 160)
        & ~floral
        & ~dotted
        & ~stripes
    )
    torn = np.zeros_like(opaque)
    labeled, count = ndimage.label(tear_seed)
    for index in range(1, count + 1):
        component = labeled == index
        area = int(component.sum())
        if area < area_floor(40):
            continue
        ys, xs = np.where(component)
        length = max(int(xs.max() - xs.min()), int(ys.max() - ys.min()))
        thickness = float(ndimage.distance_transform_edt(component)[component].max())
        # The lip highlight and dress flecks are short. The torn ribbon runs
        # a long way down the portrait, so length is the reliable test.
        if length > height * 0.22 and thickness < (18 * scale + 6):
            torn[component] = True
    if torn.any():
        # The ribbon sometimes touches the bright dress and swallows it.
        # Keep only the thin spine so the dress stays with the portrait.
        spine = torn & (ndimage.distance_transform_edt(torn) <= max(5.5, 8 * scale))
        torn = np.zeros_like(opaque)
        labeled, count = ndimage.label(spine)
        for index in range(1, count + 1):
            component = labeled == index
            ys, xs = np.where(component)
            length = max(int(xs.max() - xs.min()), int(ys.max() - ys.min()))
            if length > height * 0.18:
                torn[component] = True
    # The ruffled dress sits on the bottom edge and shares the paper color.
    torn &= rows < int(height * 0.84)

    # --- floating orbit lines (ink sitting on the empty background) ---------
    distance = ndimage.distance_transform_edt(opaque)
    thick = distance > max(3.2, 4.2 * scale)
    near_thick = ndimage.binary_dilation(thick, iterations=max(3, int(round(6 * scale))))
    floating = opaque & (distance <= max(2.0, 3.0 * scale)) & ~near_thick
    floating = largest(floating, k=8, min_size=area_floor(35))
    orbit_top = take_components(
        floating,
        lambda area, cx, cy, *_: area > area_floor(40) and cy < height * 0.5 and cx < width * 0.72,
    )
    orbit_side = take_components(
        floating,
        lambda area, cx, cy, *_: area > area_floor(40) and cx > width * 0.72 and cy < height * 0.7,
    )
    orbit_bottom = floating & ~orbit_top & ~orbit_side
    orbit_bottom = largest(orbit_bottom, k=4, min_size=area_floor(30))

    # --- white ink lines drawn across the portrait and shapes ---------------
    radius = max(1, int(round(2 * scale)))
    footprint = ndimage.iterate_structure(ndimage.generate_binary_structure(2, 1), radius)
    tophat = luminance - ndimage.grey_opening(luminance, footprint=footprint)
    bright = opaque & (tophat > 28) & (luminance > 155) & (saturation < 0.5) & ~dotted & ~floral & ~stripes
    white = np.zeros_like(opaque)
    labeled, count = ndimage.label(bright)
    diagonal_points: list[tuple[np.ndarray, np.ndarray]] = []
    for index in range(1, count + 1):
        component = labeled == index
        area = int(component.sum())
        if area < area_floor(12):
            continue
        ys, xs = np.where(component)
        length = max(int(xs.max() - xs.min()), int(ys.max() - ys.min()))
        thickness = float(ndimage.distance_transform_edt(component)[component].max())
        if thickness > 3.4 or length < 16 * scale:
            continue
        cy = float(ys.mean())
        if cy > height * 0.9:
            continue
        white[component] = True
        if xs.mean() < width * 0.6 and height * 0.4 < cy < height * 0.9:
            diagonal_points.append((xs, ys))

    if len(diagonal_points) >= 2:
        xs = np.concatenate([pair[0] for pair in diagonal_points])
        ys = np.concatenate([pair[1] for pair in diagonal_points])
        slope, intercept = np.polyfit(xs, ys, 1)
        span = (cols >= xs.min() - 8) & (cols <= xs.max() + 8)
        distance_to_line = np.abs(slope * cols + intercept - rows) / np.hypot(slope, 1)
        bridge = span & (distance_to_line <= max(2.5, 3.2 * scale)) & opaque & (tophat > 10) & ~dotted & ~floral
        white |= bridge

    candidates = {
        "whiteLine": white,
        "orbitTop": orbit_top,
        "orbitSide": orbit_side,
        "orbitBottom": orbit_bottom,
        "torn": torn,
        "dotted": dotted,
        "floral": floral,
        "orangeBar": orange_bar,
        "orangeRight": orange_right,
        "stripes": stripes,
        "yellow": yellow,
        "green": green,
        "burgundy": burgundy_main,
        "burgundyBottom": burgundy_bottom,
    }

    claimed = np.zeros_like(opaque)
    pieces: dict[str, np.ndarray] = {}
    for name in PIECE_ORDER:
        if name == "woman":
            continue
        mask = candidates[name] & opaque & ~claimed
        component_limit = {
            "yellow": 1,
            "dotted": 1,
            "floral": 1,
            "green": 2,
            "orangeBar": 3,
            "orangeRight": 2,
            "stripes": 1,
            "burgundy": 4,
            "burgundyBottom": 2,
            "torn": 2,
        }.get(name, 6)
        minimum = area_floor(40 if name == "whiteLine" else 12 if name.startswith("orbit") or name == "torn" else 20)
        mask = largest(mask, k=component_limit, min_size=minimum)
        pieces[name] = mask
        claimed |= mask
    pieces["woman"] = opaque & ~claimed

    # Anti-aliased fringe (alpha 1–16) has to travel with the piece it belongs
    # to, otherwise the settled frame loses the soft edge.
    fringe = (alpha > 0) & (alpha <= 16) & ~claimed
    names = [name for name in PIECE_ORDER if name != "woman"]
    if fringe.any():
        distances = np.stack(
            [ndimage.distance_transform_edt(~pieces[name]) for name in names],
            axis=0,
        )
        nearest = distances.argmin(axis=0)
        near_enough = distances.min(axis=0) <= 3
        for index, name in enumerate(names):
            pieces[name] |= fringe & near_enough & (nearest == index)
        pieces["woman"] |= fringe & ~near_enough

    join_orange_corridor(pieces, width)

    covered = np.zeros(opaque.shape, dtype=bool)
    for mask in pieces.values():
        covered |= mask
    missing = int(((alpha > 0) & ~covered).sum())
    if missing:
        raise SystemExit(f"{path.name}: {missing} visible pixels were not assigned")
    return image, pieces


def split_orange_bar(
    orange_bar: np.ndarray,
    orange_right: np.ndarray,
    width: int,
) -> tuple[np.ndarray, np.ndarray]:
    """Keep the eye on the bar. Only the far-right wedge is a separate scrap."""
    labeled, count = ndimage.label(orange_bar)
    if count == 0:
        return orange_bar, orange_right
    counts = np.bincount(labeled.ravel())
    kept = np.zeros_like(orange_bar)
    moved = np.zeros_like(orange_bar)
    for index in range(1, count + 1):
        if counts[index] < 40:
            continue
        ys, xs = np.where(labeled == index)
        if float(xs.mean()) > width * 0.62:
            moved[labeled == index] = True
        else:
            kept[labeled == index] = True
    return kept, orange_right | moved


# Page background the semi-transparent shape pixels were designed to sit on.
PAPER = np.array([247, 244, 238], dtype=np.float32)


def join_orange_corridor(pieces: dict[str, np.ndarray], width: int) -> None:
    """Give the bar the real pixels that sit between the tape and the tinted eye.

    Those pixels are hair, not a painted stroke. Moving them keeps the scrap
    one piece while the stacked masks still match the portrait.
    """
    bar = pieces["orangeBar"]
    labeled, count = ndimage.label(bar)
    if count < 2:
        return
    counts = np.bincount(labeled.ravel())
    minimum = max(400, int(width * 0.004))
    comps: list[tuple[np.ndarray, np.ndarray]] = []
    for index in range(1, count + 1):
        if counts[index] < minimum:
            continue
        ys, xs = np.where(labeled == index)
        comps.append((ys, xs))
    corridor = np.zeros_like(bar)
    max_gap = max(28, int(round(width * 0.05)))
    for left in range(len(comps)):
        for right in range(left + 1, len(comps)):
            ays, axs = comps[left]
            bys, bxs = comps[right]
            if float(axs.mean()) > float(bxs.mean()):
                ays, axs, bys, bxs = bys, bxs, ays, axs
            y0 = max(int(ays.min()), int(bys.min()))
            y1 = min(int(ays.max()), int(bys.max()))
            # Two bands of the same bar can miss each other on every row when
            # one sits above the other. Bridge that stack when the gap is short.
            if y1 < y0:
                if float(ays.mean()) > float(bys.mean()):
                    ays, axs, bys, bxs = bys, bxs, ays, axs
                gap = int(bys.min()) - int(ays.max())
                overlap = min(int(axs.max()), int(bxs.max())) - max(int(axs.min()), int(bxs.min()))
                if 0 < gap <= int(width * 0.09) and overlap > max_gap:
                    x0 = max(int(axs.min()), int(bxs.min()))
                    x1 = min(int(axs.max()), int(bxs.max()))
                    corridor[int(ays.max()) : int(bys.min()) + 1, x0 : x1 + 1] = True
                continue
            if y1 - y0 < 8:
                continue
            gaps: dict[int, tuple[int, int, int]] = {}
            close_rows: list[int] = []
            for y in range(y0, y1 + 1):
                left_xs = axs[ays == y]
                right_xs = bxs[bys == y]
                if left_xs.size == 0 or right_xs.size == 0:
                    continue
                start = int(left_xs.max())
                end = int(right_xs.min())
                gap = end - start
                gaps[y] = (start, end, gap)
                if 0 < gap <= max_gap:
                    close_rows.append(y)
            if len(close_rows) < 6:
                continue
            runs: list[list[int]] = [[close_rows[0]]]
            for y in close_rows[1:]:
                if y - runs[-1][-1] <= 14:
                    runs[-1].append(y)
                else:
                    runs.append([y])
            run = max(runs, key=len)
            if len(run) < 6:
                continue
            for y in range(run[0], run[-1] + 1):
                if y not in gaps:
                    continue
                start, end, gap = gaps[y]
                if 0 < gap <= max_gap * 2:
                    corridor[y, start + 1 : end] = True
    corridor &= pieces["woman"]
    if corridor.any():
        pieces["orangeBar"] |= corridor
        pieces["woman"] &= ~corridor


def _fit_circle(xs: np.ndarray, ys: np.ndarray) -> tuple[float, float, float] | None:
    if xs.size < 40:
        return None
    design = np.c_[2 * xs.astype(float), 2 * ys.astype(float), np.ones(xs.size)]
    target = xs.astype(float) ** 2 + ys.astype(float) ** 2
    if xs.size > 3000:
        sample = np.linspace(0, xs.size - 1, 3000).astype(int)
        design, target = design[sample], target[sample]
    cx, cy, constant = np.linalg.lstsq(design, target, rcond=None)[0]
    radius = float(np.sqrt(max(0.0, constant + cx * cx + cy * cy)))
    if radius < 8:
        return None
    return float(cx), float(cy), radius


def _outer_edge(mask: np.ndarray, transparent: np.ndarray) -> np.ndarray:
    edge = mask & ~ndimage.binary_erosion(mask, border_value=0)
    return edge & ndimage.binary_dilation(transparent, iterations=2)


def _disk(shape: tuple[int, int], circle: tuple[float, float, float]) -> np.ndarray:
    height, width = shape
    yy, xx = np.ogrid[:height, :width]
    cx, cy, radius = circle
    return (xx - cx) ** 2 + (yy - cy) ** 2 <= radius ** 2


def _complete_green(image: np.ndarray, pieces: dict[str, np.ndarray]) -> np.ndarray:
    """Fill the ink line that cuts the green sheet, and the hair bite on its edge.

    The white line is drawn on top of solid green. While the line has not
    arrived, that cut reads as a crack. The hair later covers a ragged bite
    on the right; the sheet's own edge is the straight side of that bite.
    Both fills stay under other pieces, so the stacked masks still match.
    """
    green = pieces["green"]
    if not green.any():
        return np.zeros_like(green)
    height, width = green.shape
    # Straight paper edge. The hair, the orange bar, and the ink lines are
    # drawn on top of that sheet, so they cut a bite out of the early sprite.
    ys, xs = np.where(green)
    hull = Image.new("L", (width, height), 0)
    try:
        from scipy.spatial import ConvexHull

        points = np.column_stack((xs, ys))
        if points.shape[0] >= 3:
            vertices = points[ConvexHull(points).vertices]
            ImageDraw.Draw(hull).polygon([(int(x), int(y)) for x, y in vertices], fill=1)
    except Exception:
        return np.zeros_like(green)
    hull_mask = np.array(hull) > 0
    occluders = (
        pieces["woman"]
        | pieces["whiteLine"]
        | pieces["orangeBar"]
        | pieces["orangeRight"]
        | pieces["orbitTop"]
        | pieces["orbitSide"]
        | pieces["orbitBottom"]
    )
    return hull_mask & ~green & occluders & (image[:, :, 3] > 16)


# The floral scrap keeps moving after the photo is back, so it needs a plate of
# the color behind it. The orange bar, the thin lines, and the stripes stay still:
# the face shows through the gel, a moved line doubles in the hair, and the torn
# stripe edge is a soft blend that turns into a pale rim when it moves.
IDLE_PIECES = ("floral",)


def visible_rgb(image: np.ndarray) -> np.ndarray:
    """The portrait as it sits on the paper, with straight alpha already flattened."""
    cover = image[:, :, 3].astype(np.float32) / 255.0
    rgb = image[:, :, :3].astype(np.float32)
    return rgb * cover[..., None] + PAPER * (1.0 - cover[..., None])


def build_ground(
    image: np.ndarray,
    pieces: dict[str, np.ndarray],
    name: str,
    footprint: np.ndarray,
    halo: int = 0,
) -> np.ndarray:
    """The opening this scrap leaves, filled by whatever is actually behind it.

    Sampling skips scraps painted in front of this one, and the pale blend
    just outside the torn edge. Only the opening is opaque. The sprite covers
    the plate while the scrap is at rest.
    """
    visible = visible_rgb(image)
    front = np.zeros(footprint.shape, dtype=bool)
    passed = False
    for other in PIECE_ORDER:
        if other == name:
            passed = True
            continue
        if not passed:
            front |= pieces[other]
    exclude = footprint
    if halo > 0:
        exclude = ndimage.binary_dilation(footprint, iterations=halo)
    behind = ~exclude & ~front & (image[:, :, 3] > 16)
    if int(behind.sum()) < 100:
        behind = ~exclude
    _, indices = ndimage.distance_transform_edt(~behind, return_indices=True)
    sampled = visible[indices[0], indices[1]]
    plate = np.zeros((*footprint.shape, 4), dtype=np.uint8)
    plate[footprint, :3] = np.clip(sampled[footprint], 0, 255).astype(np.uint8)
    plate[footprint, 3] = 255
    return plate


def floral_ground_footprint(
    image: np.ndarray,
    pieces: dict[str, np.ndarray],
    footprint: np.ndarray,
) -> np.ndarray:
    """Cover the pale torn blend that sits just outside the hard sprite.

    The sprite drops that blend, and the ground used to stop at the sprite.
    A sway then left the pale paper edge behind as a torn outline. The plate
    covers those blend pixels with the color behind the scrap. Scraps painted
    in front of the floral paper stay uncovered.
    """
    visible = visible_rgb(image)
    paper = np.array([247.0, 244.0, 238.0])
    near_paper = np.linalg.norm(visible - paper, axis=2) < 155
    front = np.zeros(footprint.shape, dtype=bool)
    passed = False
    for other in PIECE_ORDER:
        if other == "floral":
            passed = True
            continue
        if not passed:
            front |= pieces[other]
    ring = ndimage.binary_dilation(footprint, iterations=3) & ~footprint & ~front
    pale = ring & near_paper & (image[:, :, 3] > 16)
    return footprint | pale


def seat_floral_edge(sprite: np.ndarray, ground: np.ndarray) -> np.ndarray:
    """Stop a swaying scrap from growing a pale torn outline.

    Rotating the sprite filters its alpha edge against the transparent texels
    beside it. Those texels used to carry the pale paper color, so the filter
    drew a cream rim and the opening showed that rim instead of the burgundy
    behind the scrap. Paint the texels with the color behind the scrap. The
    opaque torn edge stays exactly as it is.
    """
    opaque = sprite[:, :, 3] > 0
    if not opaque.any():
        return sprite
    # A rotated hard edge filters the paper color into a pale rim. Carry two
    # pixels of the color behind the scrap, fully opaque, so that filter blends
    # burgundy into burgundy. The torn paper edge stays inside, unchanged.
    has_ground = ground[:, :, 3] > 0
    if has_ground.any():
        _, ground_index = ndimage.distance_transform_edt(~has_ground, return_indices=True)
        rim = ndimage.binary_dilation(opaque, iterations=2) & ~opaque
        sprite[rim, :3] = ground[ground_index[0][rim], ground_index[1][rim], :3]
        sprite[rim, 3] = 255
        opaque = sprite[:, :, 3] > 0
    distance, indices = ndimage.distance_transform_edt(~opaque, return_indices=True)
    bleed = (~opaque) & (distance > 0) & (distance <= 3)
    sprite[bleed, :3] = ground[ground_index[0][bleed], ground_index[1][bleed], :3]
    return sprite


def finish_visible_shapes(
    image: np.ndarray,
    pieces: dict[str, np.ndarray],
) -> tuple[dict[str, np.ndarray], np.ndarray]:
    """Make the early shapes read as whole objects, and keep the portrait solid.

    Yellow and burgundy are only the scraps that stick out past the woman, so
    alone they look shattered. The sprite is filled out to the circle those
    scraps belong to. Pixels hidden behind her stay in front once she arrives.
    The little flower rides with the floral scrap. The portrait keeps the
    orange bar, floral scrap, and dotted triangle, so it never has paper holes.
    """
    alpha = image[:, :, 3]
    transparent = ndimage.binary_dilation(alpha == 0, iterations=2)
    opaque = alpha > 16
    underpaint: dict[str, np.ndarray] = {}
    empty = np.zeros(alpha.shape, dtype=bool)

    # The flower drawn on the burgundy circle is part of the floral scrap.
    labeled, count = ndimage.label(pieces["burgundy"])
    if count:
        counts = np.bincount(labeled.ravel())
        flower = np.zeros_like(pieces["burgundy"])
        for index in range(1, count + 1):
            if 80 <= counts[index] <= 8000:
                flower[labeled == index] = True
        if flower.any():
            pieces["burgundy"] &= ~flower
            pieces["floral"] |= flower

    for name in ("yellow", "burgundy"):
        mask = pieces[name]
        labeled, count = ndimage.label(mask)
        if count == 0:
            continue
        counts = np.bincount(labeled.ravel())
        main_index = int(counts[1:].argmax()) + 1
        edge = _outer_edge(labeled == main_index, transparent)
        ys, xs = np.where(edge)
        circle = _fit_circle(xs, ys)
        if circle is None:
            continue
        disk = _disk(mask.shape, circle)
        # A chunk that does not lie on this circle arrives with the portrait,
        # instead of floating beside a broken disk.
        stray = np.zeros_like(mask)
        for index in range(1, count + 1):
            if counts[index] < 80 or index == main_index:
                continue
            component = labeled == index
            if float((component & disk).sum()) / float(counts[index]) < 0.45:
                stray |= component
        if stray.any():
            pieces[name] &= ~stray
            pieces["woman"] |= stray
        # A tail that hangs off the fitted circle arrives with the portrait,
        # so the early shape is one disk rather than a disk with a shard.
        overhang = pieces[name] & ~ndimage.binary_dilation(disk, iterations=4)
        labeled_over, over_count = ndimage.label(overhang)
        if over_count:
            over_counts = np.bincount(labeled_over.ravel())
            hanging = np.zeros_like(overhang)
            for index in range(1, over_count + 1):
                if over_counts[index] >= 30:
                    hanging[labeled_over == index] = True
            if hanging.any():
                pieces[name] &= ~hanging
                pieces["woman"] |= hanging
        # Fill the circle where another piece currently covers it. Empty paper
        # outside the original artwork stays empty.
        underpaint[name] = disk & opaque & ~pieces[name]

    green_fill = _complete_green(image, pieces)
    if green_fill.any():
        underpaint["green"] = underpaint.get("green", empty) | green_fill

    # These sit on the portrait. The portrait sprite carries them so she never
    # shows a paper hole, but the masks stay unique so the stacked source matches.
    carry = empty.copy()
    for name in ("orangeBar", "orangeRight", "dotted", "floral", "torn"):
        carry |= pieces[name]
    return underpaint, carry


def raster_piece(
    image: np.ndarray,
    mask: np.ndarray,
    fill: np.ndarray | None = None,
    min_alpha: int = 200,
) -> np.ndarray:
    """Opaque sticker of this piece, without the source file's translucent rim.

    Decorative shapes are stored at about 85% opacity. Masking those pixels and
    then fading the element makes a pale halo. Flatten them onto the paper color
    and drop the soft fringe below alpha 200 so only the artwork travels.
    """
    alpha = image[:, :, 3]
    cover = alpha.astype(np.float32) / 255.0
    flat = image[:, :, :3].astype(np.float32) * cover[..., None] + PAPER * (1.0 - cover[..., None])
    keep = mask & (alpha >= min_alpha)
    if fill is not None and fill.any():
        # The restored part of a circle is hidden behind the portrait. Paint it
        # in the shape color, and cover the old cut edge so it does not leave a seam.
        ink = flat[mask & (alpha >= min_alpha)]
        if ink.size:
            color = np.median(ink, axis=0)
            # Recolor the disk interior. The old crescent's torn edge would
            # otherwise sit inside the completed circle as a floating shard.
            # A thin outer rim keeps the paper edge.
            body = keep | fill
            rim = body & ~ndimage.binary_erosion(body, border_value=0, iterations=5)
            flat[body & ~rim] = color
            keep = body
    sprite = np.zeros_like(image)
    sprite[:, :, :3] = np.clip(flat, 0, 255).astype(np.uint8)
    sprite[:, :, 3] = np.where(keep, 255, 0)
    # Bleed the edge color into transparent texels so scaling does not fringe.
    opaque = sprite[:, :, 3] > 0
    if opaque.any():
        distance, indices = ndimage.distance_transform_edt(~opaque, return_indices=True)
        bleed = (~opaque) & (distance > 0) & (distance <= 2)
        sprite[bleed, :3] = sprite[indices[0][bleed], indices[1][bleed], :3]
    return sprite


def save_sprite(sprite: np.ndarray, path: Path) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    Image.fromarray(sprite, mode="RGBA").save(path, format="WEBP", quality=86, method=4)


def dilate_pieces(image: np.ndarray, pieces: dict[str, np.ndarray], radius: int = 2) -> dict[str, np.ndarray]:
    """Overlap fully opaque pixels so CSS scaling cannot open a seam.

    Semi-transparent pixels stay in exactly one piece. Source-over of the same
    fully opaque pixel is idempotent, so the extra fringe does not darken the
    settled collage. Soft edges would darken if they were stacked twice.
    """
    fully_opaque = image[:, :, 3] == 255
    dilated: dict[str, np.ndarray] = {}
    for name, mask in pieces.items():
        if not mask.any():
            dilated[name] = mask
            continue
        grown = ndimage.binary_dilation(mask, iterations=radius)
        dilated[name] = mask | (grown & fully_opaque)
    return dilated


def composite(image: np.ndarray, pieces: dict[str, np.ndarray]) -> np.ndarray:
    canvas = Image.new("RGBA", (image.shape[1], image.shape[0]), (0, 0, 0, 0))
    source = Image.fromarray(image)
    # Back to front. Overlapping dilated fringes share the original pixel.
    for name in reversed(PIECE_ORDER):
        mask = pieces[name]
        if not mask.any():
            continue
        layer = image.copy()
        layer[:, :, 3] = np.where(mask, image[:, :, 3], 0)
        canvas = Image.alpha_composite(canvas, Image.fromarray(layer))
    return np.array(canvas)


def diff_report(image: np.ndarray, pieces: dict[str, np.ndarray], label: str) -> None:
    stacked = composite(image, pieces)
    source = image.astype(np.int16)
    result = stacked.astype(np.int16)
    # Compare premultiplied color so transparent fringe does not matter.
    def premultiply(array: np.ndarray) -> np.ndarray:
        alpha = array[:, :, 3:4].astype(np.float32) / 255
        return np.concatenate([array[:, :, :3].astype(np.float32) * alpha, array[:, :, 3:4]], axis=2)

    delta = np.abs(premultiply(source) - premultiply(result))
    opaque = image[:, :, 3] > 16
    print(
        f"  {label}: max {delta.max():.3f}  "
        f"opaque rgb max {delta[:, :, :3][opaque].max():.3f}  "
        f"alpha max {delta[:, :, 3].max():.3f}"
    )
    if delta[:, :, :3][opaque].max() > 0.6 or delta[:, :, 3].max() > 0.6:
        raise SystemExit(f"{label} composite does not match the source portrait")


def save_mask(mask: np.ndarray, path: Path) -> None:
    # Alpha masks so CSS mask-mode can use the alpha channel directly.
    rgba = np.zeros((*mask.shape, 4), dtype=np.uint8)
    rgba[:, :, :3] = 255
    rgba[:, :, 3] = np.where(mask, 255, 0)
    path.parent.mkdir(parents=True, exist_ok=True)
    Image.fromarray(rgba, mode="RGBA").save(path, format="WEBP", lossless=True, method=6)


def save_overlay(image: np.ndarray, pieces: dict[str, np.ndarray], path: Path) -> None:
    colors = {
        "woman": None,
        "yellow": (255, 196, 0),
        "burgundy": (214, 48, 90),
        "burgundyBottom": (150, 24, 60),
        "green": (16, 164, 84),
        "orangeBar": (255, 112, 24),
        "orangeRight": (230, 70, 16),
        "dotted": (64, 146, 255),
        "floral": (168, 104, 255),
        "stripes": (0, 196, 204),
        "torn": (255, 214, 96),
        "orbitTop": (0, 220, 90),
        "orbitSide": (120, 255, 80),
        "orbitBottom": (180, 255, 0),
        "whiteLine": (255, 0, 220),
    }
    base = np.array(
        Image.alpha_composite(
            Image.new("RGBA", (image.shape[1], image.shape[0]), (28, 28, 28, 255)),
            Image.fromarray(image),
        )
    )
    for name, mask in pieces.items():
        color = colors[name]
        if color is None or not mask.any():
            continue
        tint = np.array(color, dtype=np.float32)
        base[mask, :3] = (base[mask, :3].astype(np.float32) * 0.35 + tint * 0.65).astype(np.uint8)
    preview = Image.fromarray(base)
    preview.thumbnail((900, 900), Image.Resampling.BILINEAR)
    path.parent.mkdir(parents=True, exist_ok=True)
    preview.save(path)


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--out", type=Path, default=HERO / "pieces")
    parser.add_argument("--qa", type=Path, default=None)
    args = parser.parse_args()

    for crop in CROPS:
        source = HERO / f"portrait-{crop}@2x.webp"
        image, pieces = segment(source)
        underpaint, portrait_carry = finish_visible_shapes(image, pieces)
        print(f"\n{crop} {image.shape[1]}x{image.shape[0]}")
        for name in PIECE_ORDER:
            print(f"  {name:16} {int(pieces[name].sum()):7d}")
        diff_report(image, pieces, "tight")
        for name in PIECE_ORDER:
            min_alpha = 48 if name in {"whiteLine", "orbitTop", "orbitSide", "orbitBottom"} else 200
            mask = pieces[name] | portrait_carry if name == "woman" else pieces[name]
            sprite = raster_piece(image, mask, underpaint.get(name), min_alpha)
            if name in IDLE_PIECES:
                footprint = pieces[name] & (image[:, :, 3] >= min_alpha)
                footprint = floral_ground_footprint(image, pieces, footprint)
                halo = max(3, round(8 * image.shape[1] / 1684))
                ground = build_ground(image, pieces, name, footprint, halo)
                sprite = seat_floral_edge(sprite, ground)
                Image.fromarray(ground, mode="RGBA").save(
                    args.out / f"{crop}-ground-{name}.webp",
                    format="WEBP",
                    lossless=True,
                    method=6,
                )
            sprite_path = args.out / f"{crop}-{name}.webp"
            if name in IDLE_PIECES:
                # Lossless so the torn edge stays a hard alpha cut. A lossy
                # encode softens it back into the pale rim the sway reveals.
                Image.fromarray(sprite, mode="RGBA").save(
                    sprite_path, format="WEBP", lossless=True, method=6
                )
            else:
                save_sprite(sprite, sprite_path)
            kept = int((sprite[:, :, 3] == 255).sum())
            print(f"    sprite {name:16} {kept:7d}")
        if args.qa:
            save_overlay(image, pieces, args.qa / f"{crop}-overlay.png")
    print(f"\nsprites written to {args.out}")


if __name__ == "__main__":
    main()
