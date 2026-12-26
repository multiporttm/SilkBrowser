# This Source Code Form is subject to the terms of the Mozilla Public
# License, v. 2.0. If a copy of the MPL was not distributed with this
# file, You can obtain one at http://mozilla.org/MPL/2.0/.
"""Draws the background of the Mac installer window, at 1x and 2x."""

import math
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

HERE = Path(__file__).parent
FONTS = HERE.parents[2] / "browser/branding/oneprivada-silk/content"
SIZE = (660, 420)
INK = (29, 11, 69)
SOFT = (104, 90, 140)
VIOLET = (112, 66, 224)


def font(weight, size):
    return ImageFont.truetype(str(FONTS / f"Inter-{weight}.otf"), size)


def draw(scale):
    w, h = (v * scale for v in SIZE)
    # Light, because Finder draws the icon names in black.
    top, bottom = (255, 255, 255), (232, 222, 255)
    image = Image.new("RGB", (w, h))
    pen = ImageDraw.Draw(image)
    for y in range(h):
        t = y / h
        pen.line(
            [(0, y), (w, y)],
            fill=tuple(round(a + (b - a) * t) for a, b in zip(top, bottom)),
        )

    # Waves along the foot of the window.
    wave = Image.new("RGBA", (w * 2, h * 2))
    ink = ImageDraw.Draw(wave)
    for base, swing, color in [
        (352, 16, (190, 160, 255, 120)),
        (372, 20, (146, 100, 240, 140)),
        (394, 14, (112, 66, 224, 210)),
    ]:
        points = [
            (x, (base + swing * math.sin(x / (scale * 2) / 58 + base)) * scale * 2)
            for x in range(0, w * 2 + 1, 4)
        ]
        ink.polygon(points + [(w * 2, h * 2), (0, h * 2)], fill=color)
    wave = wave.resize((w, h), Image.LANCZOS)
    image.paste(wave, (0, 0), wave)
    pen = ImageDraw.Draw(image)

    def text(y, words, face, color):
        pen.text((w / 2, y * scale), words, font=face, fill=color, anchor="mm")

    text(56, "OnePrivada Surf", font("Bold", 30 * scale), INK)
    text(90, "Drag Surf into Applications", font("Medium", 15 * scale), SOFT)

    # The arrow between the two icons, which sit at x=170 and x=490.
    y = 212 * scale
    for x in range(268, 376, 18):
        pen.rounded_rectangle(
            [x * scale, y - 3 * scale, (x + 10) * scale, y + 3 * scale],
            3 * scale,
            fill=VIOLET,
        )
    pen.polygon(
        [
            (378 * scale, y - 13 * scale),
            (396 * scale, y),
            (378 * scale, y + 13 * scale),
        ],
        fill=VIOLET,
    )
    return image


draw(1).save(HERE / "background.png")
draw(2).save(HERE / "background@2x.png")
