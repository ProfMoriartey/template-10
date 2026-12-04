"""Turn fabric product photos into tileable texture maps for the 3D curtains.

The photos show the cloth draped and lit, so they can't be used as textures as-is.
For each colourway this script:
  1. removes the fold shading so only the weave's own colour remains (albedo),
  2. stitches a new, larger texture from in-focus, evenly lit patches (image quilting),
     so no fold or crease from the photo survives, then makes it tile seamlessly,
  3. derives a normal map from the thread relief,
  4. derives roughness + metalness from the metallic yarn (copper / gold / silver),
and writes them to public/fabrics/<collection>/<id>/, plus web-sized copies of the photo
and a small swatch tile.

Usage:  python3 scripts/make_fabric_textures.py
Needs:  Pillow, numpy.
"""

import json
import os

import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "assets", "utah")
OUT = os.path.join(ROOT, "public", "fabrics", "utah")
META = os.path.join(ROOT, "lib", "generated", "utah.json")

# (id, source photo, metallic yarn). Colourway ids are working names; rename freely.
COLOURWAYS = [
    ("ivory", "1.jpg", None),
    ("copper", "2.jpg", "warm"),
    ("sand", "3.jpg", None),
    ("graphite", "4.jpg", "silver"),
    ("bark", "5.jpg", None),
    ("onyx", "6.jpg", "warm"),
    ("pewter", "7.jpg", "silver"),
    ("bronze", "8.jpg", "warm"),
]

SIZE = 1024     # output texture size, at the photo's own resolution
ORM_SIZE = 512


def blur_wrap(a, sigma):
    """Gaussian blur (via FFT) that treats the image as tiling, so the result stays seamless."""
    h, w = a.shape
    fy = np.fft.fftfreq(h)[:, None]
    fx = np.fft.rfftfreq(w)[None, :]
    g = np.exp(-2 * (np.pi * sigma) ** 2 * (fx ** 2 + fy ** 2))
    return np.fft.irfft2(np.fft.rfft2(a) * g, s=(h, w)).astype(np.float32)


def blur(a, sigma):
    """Gaussian blur with mirrored edges."""
    pad = min(int(sigma * 3) + 1, min(a.shape) - 1)
    big = np.pad(a, pad, mode="reflect")
    return blur_wrap(big, sigma)[pad:-pad, pad:-pad]


def luminance(rgb):
    return rgb[..., 0] * 0.2126 + rgb[..., 1] * 0.7152 + rgb[..., 2] * 0.0722



def delight(rgb):
    """Divide out the soft shading of the folds, keeping the weave's own contrast."""
    lum = np.maximum(luminance(rgb), 1e-3)
    # Work in log space so shading is a subtraction; folds are larger than the weave's flecks.
    log_shade = blur(np.log(lum), 16)
    target = np.percentile(log_shade, 70)
    gain = np.exp(np.clip(target - log_shade, -1.0, 1.4))
    return np.clip(rgb * gain[..., None], 0, 1)


def flatten_tile(rgb, sigma=24):
    """Second pass on the finished tile: even out what shading is left, keeping it seamless."""
    lum = np.maximum(luminance(rgb), 1e-3)
    log_shade = blur_wrap(np.log(lum), sigma)
    gain = np.exp(np.clip(log_shade.mean() - log_shade, -0.5, 0.5))
    return np.clip(rgb * gain[..., None], 0, 1)


def tile_axis(img, axis):
    """Blend the image with a half-shifted copy along one axis, preserving texture contrast."""
    n = img.shape[axis]
    shifted = np.roll(img, n // 2, axis=axis)
    w = np.sin(np.pi * (np.arange(n) + 0.5) / n) ** 0.75
    shape = [1] * img.ndim
    shape[axis] = n
    w = w.reshape(shape)
    mean = img.mean(axis=(0, 1), keepdims=True)
    blended = (img - mean) * w + (shifted - mean) * (1 - w)
    norm = np.sqrt(w ** 2 + (1 - w) ** 2)
    return np.clip(mean + blended / norm, 0, 1)


def candidate_positions(rgb, patch, count, rng):
    """In-focus, evenly lit places in the photo to take patches from."""
    lum = luminance(rgb)
    detail = blur(np.abs(lum - blur(lum, 1.2)), patch / 3)
    local = blur(lum, patch / 2)
    flat = -np.abs(local - np.median(local))
    score = (detail - detail.mean()) / (detail.std() + 1e-6) + (flat - flat.mean()) / (flat.std() + 1e-6)
    h, w = lum.shape
    ys, xs = np.mgrid[0:h - patch:4, 0:w - patch:4]
    sc = score[ys + patch // 2, xs + patch // 2].ravel()
    keep = np.argsort(sc)[-max(count, sc.size * 35 // 100):]
    pick = rng.choice(keep, size=min(count, keep.size), replace=False)
    return ys.ravel()[pick], xs.ravel()[pick]


def min_cut_mask(err):
    """Mask (rows x overlap) that is 0 left of the cheapest top-to-bottom seam and 1 right of it."""
    h, w = err.shape
    cost = err.copy()
    for i in range(1, h):
        prev = cost[i - 1]
        left = np.r_[np.inf, prev[:-1]]
        right = np.r_[prev[1:], np.inf]
        cost[i] += np.minimum(np.minimum(left, prev), right)
    mask = np.ones((h, w), np.float32)
    j = int(np.argmin(cost[-1]))
    for i in range(h - 1, -1, -1):
        mask[i, :j] = 0
        if i:
            lo, hi = max(j - 1, 0), min(j + 2, w)
            j = lo + int(np.argmin(cost[i - 1, lo:hi]))
    return blur(mask, 1.0)


def quilt(rgb, size, patch=112, overlap=28, pool=1100, seed=7):
    """Image quilting (Efros & Freeman): a new texture stitched from small patches of the photo."""
    rng = np.random.default_rng(seed)
    ys, xs = candidate_positions(rgb, patch, pool, rng)
    cands = np.stack([rgb[y:y + patch, x:x + patch] for y, x in zip(ys, xs)]).astype(np.float32)
    # Drop patches holding a crease shadow or a glare spot: they would repeat as stamps.
    soft = blur(luminance(rgb), 3)
    lo, hi = np.percentile(soft, 1.5), np.percentile(soft, 99.5)
    soft_c = np.stack([soft[y:y + patch, x:x + patch] for y, x in zip(ys, xs)])
    outliers = ((soft_c < lo) | (soft_c > hi)).mean((1, 2))
    cands = cands[outliers <= np.percentile(outliers, 70)]
    step = patch - overlap
    n = int(np.ceil((size - overlap) / step))
    full = n * step + overlap
    out = np.zeros((full, full, 3), np.float32)
    used = np.zeros(len(cands), np.float32)
    for i in range(n):
        for j in range(n):
            y, x = i * step, j * step
            cost = np.zeros(len(cands), np.float32)
            if j:
                cost += ((cands[:, :, :overlap] - out[None, y:y + patch, x:x + overlap]) ** 2).sum((1, 2, 3))
            if i:
                cost += ((cands[:, :overlap, :] - out[None, y:y + overlap, x:x + patch]) ** 2).sum((1, 2, 3))
            if i or j:
                # Penalise patches already placed so no fleck repeats as a visible stamp.
                cost += used * np.median(cost) * 0.6
                ok = np.flatnonzero(cost <= cost.min() * 1.3 + 1e-6)
                k = rng.choice(ok)
            else:
                k = rng.integers(len(cands))
            used[k] += 1
            new = cands[k]
            mask = np.ones((patch, patch), np.float32)
            if j:
                e = ((new[:, :overlap] - out[y:y + patch, x:x + overlap]) ** 2).sum(-1)
                mask[:, :overlap] *= min_cut_mask(e)
            if i:
                e = ((new[:overlap, :] - out[y:y + overlap, x:x + patch]) ** 2).sum(-1)
                mask[:overlap, :] *= min_cut_mask(e.T).T
            region = out[y:y + patch, x:x + patch]
            out[y:y + patch, x:x + patch] = region * (1 - mask[..., None]) + new * mask[..., None]
    return out[:size, :size]


def make_tileable(img):
    return tile_axis(tile_axis(img, 1), 0)


def smoothstep(e0, e1, x):
    t = np.clip((x - e0) / max(e1 - e0, 1e-6), 0, 1)
    return t * t * (3 - 2 * t)


def metal_mask(rgb, kind):
    if kind is None:
        return np.zeros(rgb.shape[:2], np.float32)
    mx, mn = rgb.max(-1), rgb.min(-1)
    sat = (mx - mn) / np.maximum(mx, 1e-4)
    lum = luminance(rgb)
    if kind == "warm":
        warm = (rgb[..., 0] > rgb[..., 2] * 1.15).astype(np.float32)
        m = warm * smoothstep(0.1, 0.4, sat) * smoothstep(np.percentile(lum, 60), np.percentile(lum, 94), lum)
    else:  # silver: the brightest thread highlights
        hp = lum - blur_wrap(lum, 3)
        m = smoothstep(np.percentile(hp, 88), np.percentile(hp, 99), hp)
    return np.clip(blur_wrap(m, 0.6) * 1.4, 0, 1)


def normal_map(lum, strength=5.0):
    fine = lum - blur_wrap(lum, 2.5)
    mid = blur_wrap(lum, 2.5) - blur_wrap(lum, 10)
    h = fine + 0.45 * mid
    h = h / (h.std() + 1e-6)
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * 0.5
    dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * 0.5
    n = np.stack([-dx * strength / 10, dy * strength / 10, np.ones_like(h)], -1)
    n /= np.linalg.norm(n, axis=-1, keepdims=True)
    return n * 0.5 + 0.5


def to_img(a):
    return Image.fromarray((np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8))


def main():
    os.makedirs(os.path.dirname(META), exist_ok=True)
    meta = {}
    for cid, fname, metal in COLOURWAYS:
        src = Image.open(os.path.join(SRC, fname)).convert("RGB")
        rgb = np.asarray(src, dtype=np.float32) / 255
        flat = delight(rgb)
        tile = flatten_tile(make_tileable(quilt(flat, SIZE)))
        tile_img = to_img(tile)
        albedo = np.asarray(tile_img, dtype=np.float32) / 255

        lum = luminance(albedo)
        mask = metal_mask(albedo, metal)
        rough = 0.86 - 0.5 * mask - 0.06 * smoothstep(0.3, 0.8, lum)
        orm = np.stack([np.ones_like(lum), rough, mask], -1)

        d = os.path.join(OUT, cid)
        os.makedirs(d, exist_ok=True)
        tile_img.save(os.path.join(d, "albedo.webp"), quality=88, method=6)
        to_img(normal_map(lum)).save(os.path.join(d, "normal.webp"), quality=92, method=6)
        to_img(orm).resize((ORM_SIZE, ORM_SIZE), Image.LANCZOS).save(os.path.join(d, "orm.webp"), quality=90, method=6)
        src.save(os.path.join(d, "photo.webp"), quality=84, method=6)
        tile_img.resize((256, 256), Image.LANCZOS).save(os.path.join(d, "swatch.webp"), quality=82, method=6)
        src.resize((600, 400), Image.LANCZOS).save(os.path.join(d, "thumb.webp"), quality=82, method=6)

        avg = albedo.reshape(-1, 3).mean(0)
        meta[cid] = {
            "color": "#%02x%02x%02x" % tuple(int(c * 255 + 0.5) for c in avg),
            "lightness": round(float(luminance(avg[None, :])[0]), 3),
            "metal": float(round(mask.mean(), 4)),
        }
        print(f"{cid:9s} avg {meta[cid]['color']}  metal coverage {meta[cid]['metal']:.3f}")

    with open(META, "w") as f:
        json.dump(meta, f, indent=2)
        f.write("\n")


if __name__ == "__main__":
    main()
