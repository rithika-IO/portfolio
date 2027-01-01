"""Turns public/portrait.webp into the files that the opening uses.

Run it again only when the photo changes:
    pip install numpy pillow scipy
    python3 scripts/portrait-dots.py

It writes:
- public/portrait-bust.webp: the photo, cropped to head and shoulders
- public/portrait-dots.bin: 46,000 dots of 6 bytes each, in random order:
  x and y (two unsigned 16-bit numbers, little endian, 0..65535 over the crop),
  brightness (one byte) and edge (one byte: 255 is a left edge, 0 a right edge)
"""

from pathlib import Path

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter

PUBLIC = Path(__file__).resolve().parent.parent / "public"
CROP = (230, 120, 1000, 960)
DOTS = 46_000

photo = Image.open(PUBLIC / "portrait.webp").convert("RGBA").crop(CROP)
photo.save(PUBLIC / "portrait-bust.webp", quality=86)

pixels = np.asarray(photo).astype(float) / 255
light, alpha = pixels[..., :3].mean(axis=2), pixels[..., 3]
height, width = light.shape

# Details and the outline get more dots than flat areas, and the face more
# than the shirt. Towards the bottom the dots thin out.
detail = np.clip(np.hypot(*np.gradient(light * alpha)) * 6, 0, 1)
outline = np.clip(np.hypot(*np.gradient(alpha)) * 3, 0, 1)
down = np.arange(height)[:, None] / height
chance = (alpha > 0.5) * (0.22 + 0.9 * light + 1.1 * detail + 0.9 * outline)
chance *= np.clip((1 - down) / 0.42, 0, 1) ** 1.3
chance *= np.where(down < 0.53, 1.7, 1)

random = np.random.default_rng(7)
picked = random.choice(
    width * height, DOTS, replace=False, p=(chance / chance.sum()).ravel()
)
y, x = np.divmod(picked, width)

# Where the photo starts and ends from left to right, for the coloured light.
padded = np.pad(alpha, ((0, 0), (60, 60)))
side = np.gradient(gaussian_filter(padded, 9), axis=1)[:, 60:-60]
side = np.clip(side / 0.042, -1, 1)

dots = np.zeros(DOTS, dtype=[("x", "<u2"), ("y", "<u2"), ("light", "u1"), ("edge", "u1")])
dots["x"] = (x + random.random(DOTS)) / width * 65535
dots["y"] = (y + random.random(DOTS)) / height * 65535
dots["light"] = np.clip(light.ravel()[picked] * 0.92 + 0.35 * outline.ravel()[picked], 0, 1) * 255
dots["edge"] = (side.ravel()[picked] * 0.5 + 0.5) * 255
(PUBLIC / "portrait-dots.bin").write_bytes(dots.tobytes())
