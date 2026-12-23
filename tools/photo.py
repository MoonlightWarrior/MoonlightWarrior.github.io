#!/usr/bin/env python3
"""Prepare a photo for a post: python tools/photo.py photo.jpg shore-dusk "50% 40%"

Writes to images/photos/, without any metadata (a phone photo carries the place where it was taken):
    shore-dusk.webp          the large one, at most 1960 px wide: this is the file named in the post
    shore-dusk-1000.webp     for small screens
    shore-dusk-400.webp      for the list on the front page
    shore-dusk-og.jpg        1200 x 630, for the preview of a shared link
The site finds the smaller files by their names. The last argument is `position:` of the post, the part of
the photo that must stay visible when it is cropped (0% is left or top, 100% is right or bottom).
"""
import sys
from pathlib import Path

from PIL import Image, ImageOps

OUT = Path(__file__).resolve().parent.parent / "images" / "photos"


def scaled(im, width):
    if im.width <= width:
        return im
    return im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)


def cropped(im, width, height, x, y):
    k = max(width / im.width, height / im.height)
    im = im.resize((max(width, round(im.width * k)), max(height, round(im.height * k))), Image.LANCZOS)
    left, top = round((im.width - width) * x), round((im.height - height) * y)
    return im.crop((left, top, left + width, top + height))


def main():
    source, name = Path(sys.argv[1]), sys.argv[2]
    x, y = (float(v.rstrip("%")) / 100 for v in (sys.argv[3] if len(sys.argv) > 3 else "50% 50%").split())
    OUT.mkdir(parents=True, exist_ok=True)
    with Image.open(source) as opened:
        im = ImageOps.exif_transpose(opened).convert("RGB")
    scaled(im, 1960).save(OUT / f"{name}.webp", quality=84, method=6)
    for width in (1000, 400):
        if im.width > width:
            scaled(im, width).save(OUT / f"{name}-{width}.webp", quality=82, method=6)
    cropped(im, 1200, 630, x, y).save(OUT / f"{name}-og.jpg", quality=84, optimize=True, progressive=True)
    for f in sorted(OUT.glob(f"{name}*")):
        print(f"{f.relative_to(OUT.parent.parent)}  {f.stat().st_size // 1024} KB")


if __name__ == "__main__":
    main()
