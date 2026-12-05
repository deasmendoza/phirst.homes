"""Cut one photo per house out of the six night renders of the very first hero (public/assets/img/hero/model-N.webp)
for the polaroids of the House Models section: public/assets/img/models/polaroid/<house id>.webp.

    pip install pillow numpy
    python3 design/house-models/make-polaroid.py

Each render holds one row of houses (1, 2, 3) or two or three separate houses (4, 5, 6). A house is found as a
run of lit columns, and the crop is the house with some sky above and the pavement below, in the proportions
of the photo area of the polaroid (ASPECT). Aurora has no render, so it has no photo here.
"""
from pathlib import Path

import numpy as np
from PIL import Image

HERE = Path(__file__).parent
HERO = HERE.parent.parent / "public" / "assets" / "img" / "hero"
OUT = HERE.parent.parent / "public" / "assets" / "img" / "models" / "polaroid"
ASPECT = 1.2  # width / height of the photo area of the polaroid (see .snp-pol in sneaker-product-hero.tsx)

# house id -> (render number, which lit run from the left, 0-based; None = the whole row)
HOUSES = {
    "calista": (1, None),
    "amani": (2, None),
    "alora": (3, None),
    "unna": (4, 0),
    "brenna": (4, 1),
    "dua": (4, 2),
    "cartland-54": (5, 0),
    "charles-70": (5, 1),
    "christie-90": (5, 2),
    "charles-150": (6, 0),
    "corin-120": (6, 1),
}


def runs(img):
    a = np.asarray(img.convert("RGB")).astype(int)
    band = a[430:760].mean(axis=2)
    cols = (band > 95).mean(axis=0) > 0.35
    xs = np.where(cols)[0]
    out, s, p = [], xs[0], xs[0]
    for x in xs[1:]:
        if x - p > 40:
            out.append((s, p))
            s = x
        p = x
    out.append((s, p))
    # the lamp-post trees at either edge are lit too: keep only runs that are wide enough to be a house
    return [r for r in out if r[1] - r[0] > 150]


def top_of(img, x0, x1):
    a = np.asarray(img.convert("L")).astype(int)
    rows = np.where(a[:, x0:x1].mean(axis=1) > 55)[0]
    rows = rows[rows > 150]
    return int(rows[0])


# Hand-set centres (x) for houses whose neighbours would otherwise creep in. Default: the middle of the house.
CENTRE = {"dua": 1400, "brenna": 880, "unna": 400, "cartland-54": 300, "christie-90": 1390}


def crop(img, house, x0, x1, row):
    W, H = img.size
    top = top_of(img, x0, x1)
    base = 800  # where the houses end and the shiny pavement begins
    if row:
        h = H
    else:
        h = (base - top) / 0.80  # sky above the roof, pavement below
        h = max(h, (x1 - x0) * 1.12 / ASPECT)
    w = min(h * ASPECT, W)
    h = w / ASPECT
    cx = CENTRE.get(house, (x0 + x1) / 2)
    left = int(round(min(max(cx - w / 2, 0), W - w)))
    topc = int(round(max(0, min(H - h, top - 0.12 * h))))
    return img.crop((left, topc, int(left + w), int(topc + h)))


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    cache = {}
    for house, (n, k) in HOUSES.items():
        img = cache.setdefault(n, Image.open(HERO / f"model-{n}.webp").convert("RGB"))
        r = runs(img)
        if k is None:
            x0, x1 = r[0][0], r[-1][1]
            c = crop(img, house, x0, x1, True)
        else:
            x0, x1 = r[k]
            c = crop(img, house, x0, x1, False)
        c.save(OUT / f"{house}.webp", "WEBP", quality=88, method=6)
        print(house, "render", n, "run", (x0, x1), "->", c.size)


if __name__ == "__main__":
    main()
