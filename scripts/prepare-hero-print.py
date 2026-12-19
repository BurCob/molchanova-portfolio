#!/usr/bin/env python3
"""Prepare the hero print plate and thin-line masks.

The original portraits already contain the orbit curves and the white ink line.
The print reveal holds those strokes back, so this script lifts them into alpha
masks and repairs the plate underneath. The settled page still uses the
untouched original portrait.

Requires Pillow, numpy, and scipy. Runtime does not.
"""

from __future__ import annotations

import argparse
import importlib.util
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = Path(__file__).resolve().parents[1]
HERO = ROOT / "src/assets/images/hero"
CROPS = ("mobile", "tablet", "desktop")
LINE_NAMES = ("orbitTop", "orbitSide", "orbitBottom", "whiteLine")
ORBIT_NAMES = ("orbitTop", "orbitSide", "orbitBottom")
SHAPE_NAMES = (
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


def load_splitter():
    spec = importlib.util.spec_from_file_location(
        "split_hero_collage",
        Path(__file__).with_name("split-hero-collage.py"),
    )
    if spec is None or spec.loader is None:
        raise SystemExit("Could not load split-hero-collage.py")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def long_thin(mask: np.ndarray, min_length: float, max_thickness: float) -> np.ndarray:
    labeled, count = ndimage.label(mask)
    kept = np.zeros_like(mask)
    for index in range(1, count + 1):
        component = labeled == index
        if int(component.sum()) < 8:
            continue
        ys, xs = np.where(component)
        length = max(int(xs.max() - xs.min()), int(ys.max() - ys.min()))
        thickness = float(ndimage.distance_transform_edt(component)[component].max())
        if length >= min_length and thickness <= max_thickness:
            kept[component] = True
    return kept


def ransac_line(
    xs: np.ndarray,
    ys: np.ndarray,
    *,
    tol: float = 2.8,
    slope_range: tuple[float, float] = (-1.9, -0.45),
) -> tuple[float, float, int] | None:
    points = np.c_[xs, ys].astype(float)
    if len(points) < 12:
        return None
    rng = np.random.default_rng(4)
    best: tuple[int, np.ndarray] | None = None
    for _ in range(500):
        i, j = rng.choice(len(points), 2, replace=False)
        if abs(points[j, 0] - points[i, 0]) < 8:
            continue
        slope = (points[j, 1] - points[i, 1]) / (points[j, 0] - points[i, 0])
        if not (slope_range[0] <= slope <= slope_range[1]):
            continue
        intercept = points[i, 1] - slope * points[i, 0]
        residual = np.abs(slope * points[:, 0] + intercept - points[:, 1]) / np.hypot(slope, 1)
        inliers = residual < tol
        score = int(inliers.sum())
        if best is None or score > best[0]:
            best = (score, inliers)
    if best is None or best[0] < 12:
        return None
    slope, intercept = np.polyfit(points[best[1], 0], points[best[1], 1], 1)
    if not (slope_range[0] <= float(slope) <= slope_range[1]):
        return None
    return float(slope), float(intercept), int(best[0])


def stamp_band(
    mask: np.ndarray,
    image: np.ndarray,
    luminance: np.ndarray,
    xx: int,
    yy: int,
    nx: float,
    ny: float,
    radius: int,
) -> None:
    height, width = mask.shape
    peak = float(luminance[yy, xx])
    for step in range(-radius, radius + 1):
        x = int(round(xx + nx * step))
        y = int(round(yy + ny * step))
        if 0 <= x < width and 0 <= y < height and image[y, x, 3] > 16 and luminance[y, x] >= peak - 36:
            mask[y, x] = True


def collect_line(
    image: np.ndarray,
    slope: float,
    intercept: float,
    x_start: int,
    x_end: int,
    region: np.ndarray,
    min_contrast: float,
    *,
    search: float = 6,
    max_gap: int = 28,
) -> np.ndarray:
    height, width = image.shape[:2]
    luminance = image[:, :, :3].astype(np.float32).mean(axis=2)
    nx, ny = -slope, 1.0
    norm = float(np.hypot(nx, ny))
    nx /= norm
    ny /= norm
    mask = np.zeros((height, width), dtype=bool)
    step = 1 if x_end >= x_start else -1
    gap = 0
    started = False
    for x in range(int(x_start), int(x_end) + step, step):
        y = slope * x + intercept
        best: tuple[float, int, int] | None = None
        for offset in np.linspace(-search, search, int(search * 4) + 1):
            xx = int(round(x + nx * offset))
            yy = int(round(y + ny * offset))
            if not (4 <= xx < width - 4 and 4 <= yy < height - 4):
                continue
            if image[yy, xx, 3] < 16 or not region[yy, xx]:
                continue
            sides: list[float] = []
            for side in (-8, -7, -6, 6, 7, 8):
                sx = int(round(xx + nx * side))
                sy = int(round(yy + ny * side))
                if 0 <= sx < width and 0 <= sy < height and image[sy, sx, 3] > 16:
                    sides.append(float(luminance[sy, sx]))
            if len(sides) < 3:
                continue
            contrast = float(luminance[yy, xx] - np.median(sides))
            if best is None or contrast > best[0]:
                best = (contrast, xx, yy)
        if best and best[0] >= min_contrast:
            stamp_band(mask, image, luminance, best[1], best[2], nx, ny, 3)
            gap = 0
            started = True
        elif started:
            gap += 1
            if gap > max_gap:
                break
    return mask


def pale_on_shape(
    image: np.ndarray,
    shape: np.ndarray,
    scale: float,
    *,
    blue_delta: float = 18,
    lum_delta: float = 14,
    close: bool = True,
) -> np.ndarray:
    filled = ndimage.binary_fill_holes(ndimage.binary_closing(shape, iterations=2))
    inward = filled & (ndimage.distance_transform_edt(filled) > max(1.6, 2.0 * scale)) & (image[:, :, 3] > 160)
    if not inward.any():
        return np.zeros(shape.shape, dtype=bool)
    rgb = image[:, :, :3].astype(np.float32)
    luminance = rgb.mean(axis=2)
    ref_b = ndimage.median_filter(np.where(inward, rgb[:, :, 2], float(np.median(rgb[:, :, 2][inward]))), size=11)
    ref_l = ndimage.median_filter(np.where(inward, luminance, float(np.median(luminance[inward]))), size=11)
    pale = inward & ((rgb[:, :, 2] > ref_b + blue_delta) | (luminance > ref_l + lum_delta))
    if close:
        pale = ndimage.binary_closing(pale, iterations=max(1, int(round(2 * scale)))) & inward
    return long_thin(pale, max(10, int(14 * scale)), 4.0)


def follow_pale_curve(
    image: np.ndarray,
    seed: np.ndarray,
    region: np.ndarray,
    scale: float,
) -> np.ndarray:
    if int(seed.sum()) < 14:
        return seed
    ys, xs = np.where(seed)
    if int(xs.max() - xs.min()) < 12:
        return seed
    coef = np.polyfit(xs.astype(float), ys.astype(float), 2)
    predicted = np.polyval(coef, xs)
    if float(np.median(np.abs(predicted - ys))) > 5.0:
        return seed
    height, width = image.shape[:2]
    luminance = image[:, :, :3].astype(np.float32).mean(axis=2)
    mask = seed.copy()
    weak = 0
    started = False
    for x in range(max(1, int(xs.min()) - 2), min(width - 2, int(xs.max()) + int(22 * scale))):
        y = float(np.polyval(coef, x))
        slope = 2 * coef[0] * x + coef[1]
        nx, ny = -slope, 1.0
        norm = float(np.hypot(nx, ny))
        nx /= norm
        ny /= norm
        best: tuple[float, int, int] | None = None
        for offset in np.linspace(-5, 5, 21):
            xx = int(round(x + nx * offset))
            yy = int(round(y + ny * offset))
            if not (3 <= xx < width - 3 and 3 <= yy < height - 3):
                continue
            if not region[yy, xx] or image[yy, xx, 3] < 160:
                continue
            sides: list[float] = []
            for side in (-7, 7):
                sx = int(round(xx + nx * side))
                sy = int(round(yy + ny * side))
                if 0 <= sx < width and 0 <= sy < height and image[sy, sx, 3] > 160:
                    sides.append(float(luminance[sy, sx]))
            if len(sides) < 2:
                continue
            contrast = float(luminance[yy, xx] - np.median(sides))
            if best is None or contrast > best[0]:
                best = (contrast, xx, yy)
        if best and best[0] >= 7:
            stamp_band(mask, image, luminance, best[1], best[2], nx, ny, 3)
            weak = 0
            started = True
        elif started:
            weak += 1
            if weak > 12:
                break
    return mask


def component_slope(xs: np.ndarray, ys: np.ndarray) -> float:
    if len(xs) < 4:
        return 0.0
    points = np.c_[xs, ys].astype(float)
    points -= points.mean(axis=0)
    _, vectors = np.linalg.eigh(points.T @ points)
    dx, dy = vectors[:, 1]
    if abs(float(dx)) < 1e-3:
        return 99.0
    return float(dy / dx)


def collect_ransac_strokes(image: np.ndarray, pieces: dict[str, np.ndarray]) -> np.ndarray:
    """Fit the long pale diagonals that broken follower walks leave behind."""
    height, width = image.shape[:2]
    luminance = image[:, :, :3].astype(np.float32).mean(axis=2)
    ridge = luminance - ndimage.median_filter(luminance, size=9)
    candidates = (ridge > 18) & (image[:, :, 3] > 180) & (luminance > 145)
    region = np.zeros((height, width), dtype=bool)
    region[int(height * 0.38) : int(height * 0.78), : int(width * 0.62)] = True
    for name in ("dotted", "stripes", "floral", "torn"):
        region &= ~ndimage.binary_dilation(pieces[name], iterations=2)
    remaining = candidates & region
    mask = np.zeros((height, width), dtype=bool)
    scale = width / 1684.0
    luminance_i = luminance
    dark = luminance_i < 36
    bright = luminance_i > 188

    def near_eye(xx: int, yy: int) -> bool:
        y0, y1 = max(0, yy - 9), min(height, yy + 10)
        x0, x1 = max(0, xx - 9), min(width, xx + 10)
        return bool(dark[y0:y1, x0:x1].any() and bright[y0:y1, x0:x1].sum() >= 4 and pieces["woman"][yy, xx])

    for _ in range(1):
        ys, xs = np.where(remaining)
        fit = ransac_line(xs, ys, tol=2.6, slope_range=(-1.35, -0.42))
        if fit is None or fit[2] < 28:
            break
        slope, intercept, _ = fit
        residual = np.abs(slope * xs + intercept - ys) / np.hypot(slope, 1)
        inliers = residual < 2.8
        if int(inliers.sum()) < 28:
            break
        span = int(xs[inliers].max() - xs[inliers].min())
        if span < 36:
            remaining[ys, xs] = False
            continue
        mask[ys[inliers], xs[inliers]] = True
        remaining[ys[inliers], xs[inliers]] = False

        nx, ny = -slope, 1.0
        norm = float(np.hypot(nx, ny))
        nx /= norm
        ny /= norm
        # Refit on the inliers, then extend only inside a tight corridor so the
        # walk cannot jump onto the eye or a nearby hair highlight.
        slope, intercept = np.polyfit(xs[inliers].astype(float), ys[inliers].astype(float), 1)
        nx, ny = -slope, 1.0
        norm = float(np.hypot(nx, ny))
        nx /= norm
        ny /= norm
        x_start = int(xs[inliers].min()) - 4
        x_end = min(width - 3, int(xs[inliers].max()) + int(78 * max(scale, 0.45)))
        gap = 0
        started = False
        for x in range(max(2, x_start), x_end):
            y = slope * x + intercept
            best: tuple[float, int, int] | None = None
            for offset in np.linspace(-4.5, 4.5, 19):
                xx = int(round(x + nx * offset))
                yy = int(round(y + ny * offset))
                if not (2 <= xx < width - 2 and 2 <= yy < height - 2):
                    continue
                if image[yy, xx, 3] < 180 or not region[yy, xx] or near_eye(xx, yy):
                    continue
                sides: list[float] = []
                for side in (-6, 6):
                    sx = int(round(xx + nx * side))
                    sy = int(round(yy + ny * side))
                    if 0 <= sx < width and 0 <= sy < height:
                        sides.append(float(luminance[sy, sx]))
                if len(sides) < 2:
                    continue
                contrast = float(luminance[yy, xx] - min(sides))
                if best is None or contrast > best[0]:
                    best = (contrast, xx, yy)
            if best and best[0] >= 10 and luminance[best[2], best[1]] > 168:
                stamp_band(mask, image, luminance, best[1], best[2], nx, ny, 2)
                gap = 0
                started = True
            elif started:
                gap += 1
                if gap > 12:
                    break
    return ndimage.binary_dilation(mask, iterations=1)


def follow_white_strokes(image: np.ndarray, pieces: dict[str, np.ndarray]) -> np.ndarray:
    """Trace pale ink strokes, including segments the green-line fit misses."""
    height, width = image.shape[:2]
    rgb = image[:, :, :3].astype(np.int16)
    luminance = rgb.mean(axis=2).astype(np.float32)
    minimum = rgb.min(axis=2)
    saturation = rgb.max(axis=2) - rgb.min(axis=2)
    ridge = luminance - ndimage.median_filter(luminance, size=9)
    wide = luminance - ndimage.median_filter(luminance, size=15)
    pale = (
        (image[:, :, 3] > 180)
        & (luminance > 130)
        & ((ridge > 18) | (wide > 10))
        & ((minimum > 148) | ((saturation < 55) & (luminance > 175)))
    )
    seeds = pale & (minimum > 158) & ((ridge > 28) | (wide > 14))
    # Walk every uncovered seed. One start per component misses broken strokes.
    seed_points = list(zip(*np.where(seeds)))
    seed_points.sort(key=lambda point: float(ridge[point[0], point[1]]), reverse=True)
    starts = [(int(x), int(y)) for y, x in seed_points]

    mask = np.zeros((height, width), dtype=bool)

    def peak(x: float, y: float, nx: float, ny: float) -> tuple[float, int, int] | None:
        best: tuple[float, int, int] | None = None
        for offset in np.linspace(-6, 6, 25):
            xx = int(round(x + nx * offset))
            yy = int(round(y + ny * offset))
            if not (2 <= xx < width - 2 and 2 <= yy < height - 2):
                continue
            if image[yy, xx, 3] < 180:
                continue
            score = float(max(ridge[yy, xx], wide[yy, xx]))
            if minimum[yy, xx] < 140 and luminance[yy, xx] < 170:
                score -= 30
            if best is None or score > best[0]:
                best = (score, xx, yy)
        return best

    covered = np.zeros((height, width), dtype=bool)
    for sx, sy in starts:
        if covered[sy, sx] or mask[sy, sx]:
            continue
        ys, xs = np.where(pale[max(0, sy - 8) : sy + 9, max(0, sx - 8) : sx + 9])
        if len(xs) < 4:
            continue
        points = np.c_[xs, ys].astype(float)
        points -= points.mean(axis=0)
        _, vectors = np.linalg.eigh(points.T @ points)
        dx, dy = vectors[:, 1]
        for direction in (1, -1):
            x, y = float(sx), float(sy)
            vx, vy = float(dx) * direction, float(dy) * direction
            gap = 0
            path: list[tuple[int, int]] = []
            for _ in range(520):
                x += vx
                y += vy
                nx, ny = -vy, vx
                norm = float(np.hypot(nx, ny)) or 1.0
                nx /= norm
                ny /= norm
                found = peak(x, y, nx, ny)
                if (
                    found
                    and (found[0] > 12 or wide[found[2], found[1]] > 8)
                    and (minimum[found[2], found[1]] > 145 or luminance[found[2], found[1]] > 175)
                ):
                    x, y = found[1], found[2]
                    path.append((found[1], found[2]))
                    mask[found[2], found[1]] = True
                    covered[max(0, found[2] - 2) : found[2] + 3, max(0, found[1] - 2) : found[1] + 3] = True
                    for offset in range(-2, 3):
                        xx = int(round(x + nx * offset))
                        yy = int(round(y + ny * offset))
                        if (
                            0 <= xx < width
                            and 0 <= yy < height
                            and ridge[yy, xx] > 10
                            and image[yy, xx, 3] > 180
                        ):
                            mask[yy, xx] = True
                    gap = 0
                    if len(path) > 6:
                        vx = 0.7 * vx + 0.3 * (path[-1][0] - path[-6][0]) / 5
                        vy = 0.7 * vy + 0.3 * (path[-1][1] - path[-6][1]) / 5
                        norm = float(np.hypot(vx, vy)) or 1.0
                        vx /= norm
                        vy /= norm
                else:
                    gap += 1
                    if gap > 14:
                        break

    exclude = np.zeros((height, width), dtype=bool)
    for name in ("dotted", "stripes", "floral", "torn"):
        exclude |= ndimage.binary_dilation(pieces[name], iterations=3)
    mask &= ~exclude
    # Walks can land on broken cores. Join those fragments before measuring length.
    mask = ndimage.binary_closing(mask, iterations=2)

    shapes = np.zeros((height, width), dtype=bool)
    for name in ("yellow", "burgundy", "burgundyBottom", "green", "orangeBar", "orangeRight"):
        shapes |= ndimage.binary_dilation(ndimage.binary_fill_holes(pieces[name]), iterations=2)

    labeled, count = ndimage.label(mask)
    kept = np.zeros_like(mask)
    for index in range(1, count + 1):
        component = labeled == index
        ys, xs = np.where(component)
        if len(xs) < 10:
            continue
        length = max(int(xs.max() - xs.min()), int(ys.max() - ys.min()))
        thickness = len(xs) / max(length, 1)
        if length < 14 or thickness > 6.5:
            continue
        slope = component_slope(xs, ys)
        diagonal = -1.55 <= slope <= -0.28
        on_face = bool(pieces["woman"][component].mean() > 0.55)
        if on_face and not diagonal:
            continue
        if bool(shapes[component].mean() > 0.35) or diagonal:
            kept[component] = True
    return kept


def collect_burgundy_strokes(image: np.ndarray, pieces: dict[str, np.ndarray]) -> np.ndarray:
    """Catch pale flourishes the splitter assigns to the portrait instead of the circle."""
    rgb = image[:, :, :3].astype(np.int16)
    luminance = rgb.mean(axis=2).astype(np.float32)
    burgundy = np.zeros(luminance.shape, dtype=bool)
    for name in ("burgundy", "burgundyBottom"):
        burgundy |= ndimage.binary_fill_holes(pieces[name])
    near = ndimage.binary_dilation(burgundy, iterations=8)
    local = ndimage.median_filter(luminance, size=9)
    pale = (
        near
        & (image[:, :, 3] > 180)
        & (rgb.min(axis=2) > 150)
        & (luminance > local + 28)
        & (luminance > 170)
    )
    for name in ("stripes", "dotted", "floral", "torn"):
        pale &= ~ndimage.binary_dilation(pieces[name], iterations=2)
    pale = ndimage.binary_closing(pale, iterations=2)
    return long_thin(pale, 12, 5.5)


def nearest_orbit(pieces: dict[str, np.ndarray], component: np.ndarray) -> str:
    best_name = "orbitTop"
    best_distance = 1e9
    for name in ORBIT_NAMES:
        if not pieces[name].any():
            continue
        distance = float(ndimage.distance_transform_edt(~pieces[name])[component].min())
        if distance < best_distance:
            best_distance = distance
            best_name = name
    return best_name


def line_masks(image: np.ndarray, pieces: dict[str, np.ndarray]) -> dict[str, np.ndarray]:
    height, width = image.shape[:2]
    scale = width / 1684.0
    luminance = image[:, :, :3].astype(np.float32).mean(axis=2)
    opaque = image[:, :, 3] > 16
    orbits = {name: pieces[name].copy() for name in ORBIT_NAMES}
    white = pieces["whiteLine"].copy()
    floating = orbits["orbitTop"] | orbits["orbitSide"] | orbits["orbitBottom"]

    # The orbit and, on the tablet crop, a white stroke cross the yellow circle
    # as pale marks. Floating splitter masks stop at the circle edge.
    yellow_pale = pale_on_shape(image, pieces["yellow"], scale)
    if yellow_pale.any() and floating.any():
        distance = ndimage.distance_transform_edt(~floating)
        labeled, count = ndimage.label(yellow_pale)
        for index in range(1, count + 1):
            component = labeled == index
            if float(distance[component].min()) <= max(34, 52 * scale):
                orbits[nearest_orbit(pieces, component)] |= component
            else:
                white |= component

    # Main diagonal: seed from the green passage, then walk the fitted stroke
    # across hair, orange, and the cheek edge.
    green = ndimage.binary_dilation(
        ndimage.binary_fill_holes(pieces["green"]),
        iterations=max(3, int(round(5 * scale))),
    )
    green &= ~pieces["stripes"] & ~pieces["floral"] & ~pieces["dotted"] & ~pieces["burgundyBottom"]
    local = ndimage.median_filter(luminance, size=9)
    green_ridge = green & opaque & (luminance > local + 12) & (luminance > 96)
    near_green = ndimage.binary_dilation(green, iterations=max(8, int(round(16 * scale))))
    seed = green_ridge | (pieces["whiteLine"] & near_green)
    ys, xs = np.where(seed)
    fit = ransac_line(xs, ys)
    if fit is None and pieces["whiteLine"].any():
        left = pieces["whiteLine"] & (np.arange(width)[None, :] < width * 0.55) & ~pieces["burgundyBottom"]
        ys, xs = np.where(left)
        fit = ransac_line(xs, ys, slope_range=(-1.9, -0.40))
    if fit is not None:
        slope, intercept, _ = fit
        # Stay on the green passage. Hair and cheek segments are traced separately
        # so the fit cannot drift onto a parallel highlight.
        region = green & opaque
        mid = int(np.median(xs)) if len(xs) else width // 3
        white |= collect_line(image, slope, intercept, mid, 0, region, 5.5, max_gap=18)
        white |= collect_line(image, slope, intercept, mid, width - 1, region, 5.5, max_gap=18)

    white |= follow_white_strokes(image, pieces)
    hair = collect_ransac_strokes(image, pieces)
    white |= hair
    white |= collect_burgundy_strokes(image, pieces)

    # Follower walks can land on eye or lip highlights. Keep face pixels only
    # when they belong to the hair stroke or sit on a burgundy flourish.
    face = pieces["woman"]
    burgundy_near = ndimage.binary_dilation(
        ndimage.binary_fill_holes(pieces["burgundy"]) | ndimage.binary_fill_holes(pieces["burgundyBottom"]),
        iterations=8,
    )
    hair_near = ndimage.binary_dilation(hair, iterations=14) if hair.any() else hair
    white &= ~(face & ~burgundy_near & ~hair_near)

    for name in ("burgundy", "burgundyBottom"):
        pale = pale_on_shape(
            image,
            pieces[name],
            scale,
            blue_delta=16,
            lum_delta=13,
            close=name != "burgundyBottom",
        )
        filled = ndimage.binary_fill_holes(pieces[name])
        region = filled & (ndimage.distance_transform_edt(filled) > 2)
        white |= follow_pale_curve(image, pale, region, scale)

    pad = max(3, int(round(3.0 * scale)))
    white = ndimage.binary_dilation(white, iterations=pad) & opaque
    orbit_all = orbits["orbitTop"] | orbits["orbitSide"] | orbits["orbitBottom"]
    # Keep a one-pixel gap so the later orbit stamp can cover its own crossing.
    white &= ~orbit_all

    claimed = np.zeros((height, width), dtype=bool)
    masks: dict[str, np.ndarray] = {}
    for name in ORBIT_NAMES:
        grown = ndimage.binary_dilation(orbits[name], iterations=max(1, int(round(1.8 * scale)))) | pieces[name]
        masks[name] = grown & ~claimed
        claimed |= masks[name]
    masks["whiteLine"] = white & ~claimed
    return masks


def shape_cover(pieces: dict[str, np.ndarray]) -> np.ndarray:
    cover = np.zeros(next(iter(pieces.values())).shape, dtype=bool)
    for name in SHAPE_NAMES:
        if name in pieces:
            cover |= ndimage.binary_fill_holes(pieces[name])
    return cover


def inpaint_plate(image: np.ndarray, pieces: dict[str, np.ndarray], lines: dict[str, np.ndarray]) -> np.ndarray:
    plate = image.copy()
    opaque = image[:, :, 3] > 16
    orbit = lines["orbitTop"] | lines["orbitSide"] | lines["orbitBottom"]
    white = lines["whiteLine"]
    cover = ndimage.binary_dilation(shape_cover(pieces), iterations=1)

    # Floating ink sits on the transparent ground. Strokes that cross a shape
    # stay opaque and are repaired from the surrounding paper, hair, or fill.
    floating = orbit & ~cover
    plate[floating] = 0

    repair = (white | (orbit & ~floating)) & opaque
    repair = ndimage.binary_dilation(repair, iterations=2) & opaque & ~floating
    known = opaque & ~repair
    radius = 14
    known_pad = np.pad(known, radius, constant_values=False)
    source = np.pad(image, ((radius, radius), (radius, radius), (0, 0)), mode="edge")
    ys, xs = np.where(repair)
    for y, x in zip(ys, xs, strict=True):
        window = known_pad[y : y + 2 * radius + 1, x : x + 2 * radius + 1]
        if not window.any():
            continue
        sample = source[y : y + 2 * radius + 1, x : x + 2 * radius + 1][window]
        plate[y, x, :3] = np.median(sample[:, :3], axis=0)
        plate[y, x, 3] = image[y, x, 3]

    # A second pass lifts any pale halo the first mask was too narrow to cover.
    luminance = plate[:, :, :3].astype(np.float32).mean(axis=2)
    local = ndimage.median_filter(luminance, size=9)
    halo = repair | (
        ndimage.binary_dilation(repair, iterations=3)
        & opaque
        & ~floating
        & (luminance > local + 16)
        & (luminance > 120)
    )
    if halo.any():
        known = opaque & ~halo
        known_pad = np.pad(known, radius, constant_values=False)
        source = np.pad(plate, ((radius, radius), (radius, radius), (0, 0)), mode="edge")
        ys, xs = np.where(halo & ~repair)
        for y, x in zip(ys, xs, strict=True):
            window = known_pad[y : y + 2 * radius + 1, x : x + 2 * radius + 1]
            if not window.any():
                continue
            sample = source[y : y + 2 * radius + 1, x : x + 2 * radius + 1][window]
            plate[y, x, :3] = np.median(sample[:, :3], axis=0)
            plate[y, x, 3] = image[y, x, 3]

    # Lift a leftover pale stroke or scar that the first mask only partly covered.
    # Stay next to the repaired strokes so the burgundy halftone is left alone.
    original_lum = image[:, :, :3].astype(np.float32).mean(axis=2)
    plate_lum = plate[:, :, :3].astype(np.float32).mean(axis=2)
    local_original = ndimage.median_filter(original_lum, size=9)
    local_plate = ndimage.median_filter(plate_lum, size=9)
    near_repair = ndimage.binary_dilation(repair, iterations=5) & opaque & ~floating
    burgundy = ndimage.binary_dilation(
        ndimage.binary_fill_holes(pieces["burgundy"]) | ndimage.binary_fill_holes(pieces["burgundyBottom"]),
        iterations=10,
    )
    # Flourish tips can sit farther from the first mask than a normal halo.
    flourish_band = ndimage.binary_dilation(repair, iterations=40) & burgundy & opaque & ~floating
    leftover = (
        near_repair
        & (
            (
                (np.abs(plate_lum - original_lum) < 18)
                & (original_lum > local_original + 22)
            )
            | (
                (plate_lum > local_plate + 14)
                & (plate[:, :, :3].min(axis=2) > 100)
            )
        )
    ) | (
        flourish_band
        & (np.abs(plate_lum - original_lum) < 12)
        & (original_lum > 170)
        & (plate[:, :, :3].min(axis=2) > 130)
        & (plate_lum > local_plate + 16)
    )
    if leftover.any():
        known = opaque & ~leftover & ~repair
        known_pad = np.pad(known, radius, constant_values=False)
        source = np.pad(plate, ((radius, radius), (radius, radius), (0, 0)), mode="edge")
        ys, xs = np.where(leftover)
        for y, x in zip(ys, xs, strict=True):
            window = known_pad[y : y + 2 * radius + 1, x : x + 2 * radius + 1]
            if not window.any():
                continue
            sample = source[y : y + 2 * radius + 1, x : x + 2 * radius + 1][window]
            plate[y, x, :3] = np.median(sample[:, :3], axis=0)
            plate[y, x, 3] = image[y, x, 3]

    plate[plate[:, :, 3] == 0] = 0
    return plate


def save_webp(array: np.ndarray, path: Path) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    Image.fromarray(array, mode="RGBA").save(path, format="WEBP", lossless=True, method=6)


def save_mask(mask: np.ndarray, path: Path) -> None:
    rgba = np.zeros((*mask.shape, 4), dtype=np.uint8)
    rgba[:, :, :3] = 255
    rgba[:, :, 3] = np.where(mask, 255, 0)
    save_webp(rgba, path)


def resize_rgba(image: np.ndarray, size: tuple[int, int]) -> np.ndarray:
    return np.array(Image.fromarray(image, mode="RGBA").resize(size, Image.Resampling.LANCZOS))


def resize_mask(mask: np.ndarray, size: tuple[int, int]) -> np.ndarray:
    resized = np.array(
        Image.fromarray(np.where(mask, 255, 0).astype(np.uint8), mode="L").resize(
            size, Image.Resampling.LANCZOS
        )
    )
    return resized >= 96


def write_qa(image: np.ndarray, plate: np.ndarray, lines: dict[str, np.ndarray], path: Path) -> None:
    paper = Image.new("RGBA", (image.shape[1], image.shape[0]), (247, 244, 238, 255))
    preview = np.array(Image.alpha_composite(paper, Image.fromarray(plate)))
    colors = {
        "orbitTop": (0, 180, 70),
        "orbitSide": (40, 200, 90),
        "orbitBottom": (90, 210, 40),
        "whiteLine": (255, 0, 220),
    }
    for name, mask in lines.items():
        preview[mask, :3] = (
            preview[mask, :3].astype(np.float32) * 0.25 + np.array(colors[name]) * 0.75
        ).astype(np.uint8)
    path.parent.mkdir(parents=True, exist_ok=True)
    Image.fromarray(preview).save(path)
    Image.fromarray(np.array(Image.alpha_composite(paper, Image.fromarray(plate)))).save(
        path.with_name(path.name.replace("-lines", "-plate"))
    )


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--out", type=Path, default=HERO / "print")
    parser.add_argument("--qa", type=Path, default=None)
    args = parser.parse_args()
    splitter = load_splitter()

    for leftover in args.out.glob("*-lines*.webp"):
        leftover.unlink()

    for crop in CROPS:
        source_2x = HERO / f"portrait-{crop}@2x.webp"
        source_1x = HERO / f"portrait-{crop}.webp"
        image, pieces = splitter.segment(source_2x)
        lines = line_masks(image, pieces)
        plate = inpaint_plate(image, pieces, lines)
        size_1x = Image.open(source_1x).size

        print(f"\n{crop} {image.shape[1]}x{image.shape[0]}")
        for name in LINE_NAMES:
            print(f"  {name:12} {int(lines[name].sum()):7d}")

        save_webp(plate, args.out / f"{crop}-plate@2x.webp")
        save_webp(resize_rgba(plate, size_1x), args.out / f"{crop}-plate.webp")
        for name in LINE_NAMES:
            save_mask(lines[name], args.out / f"{crop}-{name}@2x.webp")
            save_mask(resize_mask(lines[name], size_1x), args.out / f"{crop}-{name}.webp")

        if args.qa:
            write_qa(image, plate, lines, args.qa / f"{crop}-lines.png")

    print(f"\nprint assets written to {args.out}")


if __name__ == "__main__":
    main()
