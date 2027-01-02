"""Sculpts the figures of the site and writes them as dots to public/statues/.

Run from the project root with Python 3 and NumPy:

    python3 scripts/statues.py            # writes the .bin files
    python3 scripts/statues.py preview    # also draws statues.png to look at

Every figure is an original design, described with signed distance functions: a
function that says how far any point is from the surface. Rays are sent at it
from a few angles, and the places they hit become dots.

A file is a list of dots of 10 bytes each, in random order:
    x, y, z    3 x uint16    place, from -RANGE to RANGE
    normal     2 x uint8     direction of the surface, packed as an octahedron
    light      uint8         how open the place is, dark in folds
    tag        uint8         part number, plus GLOW when it gives light itself
"""

import sys
from pathlib import Path

import numpy as np

OUT = Path("public/statues")
RANGE = 2.5
GLOW = 128
rng = np.random.default_rng(1420)


# --- Building blocks --------------------------------------------------------

def vec(*items):
    return np.array(items, np.float32)


def size(p):
    return np.sqrt((p * p).sum(-1))


def ball(p, center, radius):
    return size(p - vec(*center)) - radius


def egg(p, center, radii):
    return (size((p - vec(*center)) / vec(*radii)) - 1) * min(radii)


def limb(p, start, end, r0, r1=None):
    """A tube between two points, which may get thinner."""
    a, b = vec(*start), vec(*end)
    along = np.clip(((p - a) @ (b - a)) / ((b - a) @ (b - a)), 0, 1)
    r1 = r0 if r1 is None else r1
    return size(p - a - along[..., None] * (b - a)) - (r0 + (r1 - r0) * along)


def block(p, center, half):
    q = np.abs(p - vec(*center)) - vec(*half)
    return size(np.maximum(q, 0)) + np.minimum(q.max(-1), 0)


def ring(p, center, radius, thickness, axis=1):
    q = p - vec(*center)
    flat = [i for i in range(3) if i != axis]
    return np.hypot(np.hypot(q[..., flat[0]], q[..., flat[1]]) - radius, q[..., axis]) - thickness


def join(a, b, soft):
    """Both shapes, melted together where they meet."""
    h = np.clip(0.5 + 0.5 * (b - a) / soft, 0, 1)
    return b + (a - b) * h - soft * h * (1 - h)


def carve(a, b, soft):
    return -join(-a, b, soft)


def turn(p, angle):
    c, s = np.cos(angle), np.sin(angle)
    x, y, z = p[..., 0], p[..., 1], p[..., 2]
    return np.stack([c * x + s * z, y, c * z - s * x], -1).astype(np.float32)


def tilt(p, angle):
    c, s = np.cos(angle), np.sin(angle)
    x, y, z = p[..., 0], p[..., 1], p[..., 2]
    return np.stack([x, c * y - s * z, s * y + c * z], -1).astype(np.float32)


def mirror(p):
    q = p.copy()
    q[..., 0] = np.abs(q[..., 0])
    return q


# --- Parts of a bust --------------------------------------------------------

def torso(p, neck=0.125, collar=0):
    m = mirror(p)
    d = join(egg(p, (0, -0.66, -0.1), (0.5, 0.36, 0.27)), limb(m, (0.1, -0.38, -0.1), (0.56, -0.53, -0.13), 0.11, 0.15), 0.12)
    d = join(d, limb(p, (0, 0.2, -0.05), (0, -0.3, -0.1), neck, neck * 1.25), 0.11)
    d = join(d, limb(m, (0.04, -0.42, 0.11), (0.5, -0.44, -0.02), 0.026), 0.04)
    d = carve(d, egg(p, (0, -0.36, 0.14), (0.05, 0.05, 0.06)), 0.05)
    # Folds of cloth, which also make the base look like stone.
    for i in range(7):
        x = 0.07 + i * 0.085
        d = join(d, limb(m, (x * 0.75, -0.62 + i * 0.012, 0.17 - i * 0.034), (x, -1.1, 0.16 - i * 0.045), 0.02, 0.034), 0.03)
    for i in range(collar):
        d = np.minimum(d, ring(p, (0, -0.37 - 0.065 * i, -0.08 + 0.01 * i), 0.19 + 0.085 * i, 0.02))
    return np.maximum(d, -0.98 - p[..., 1])


def strings(p, top, width=0.05):
    """Tendons of a long neck."""
    m = mirror(p)
    d = limb(m, (width, top, 0.05), (0.06, -0.3, 0.1), 0.026)
    return np.minimum(d, limb(m, (width * 2.1, top, -0.04), (0.14, -0.3, -0.02), 0.022))


def face(d, p, y, w=1.0, eye=0.08, eye_x=0.125, nose=1.0, mouth=1.0, lids=True):
    m = mirror(p)
    if nose:
        d = join(d, limb(p, (0, y + 0.03, 0.36), (0, y - 0.13 * nose, 0.425), 0.028, 0.045), 0.05)
    d = join(d, limb(m, (0.04, y + 0.1, 0.355), (0.21 * w, y + 0.1, 0.235), 0.036), 0.06)
    d = carve(d, egg(m, (eye_x * w, y + 0.005, 0.38), (eye * 1.1, eye * 0.8, eye * 1.1)), 0.045)
    d = join(d, ball(m, (eye_x * w, y + 0.005, 0.285), eye * 0.74), 0.012)
    if lids:
        d = join(d, ring(tilt(m - vec(eye_x * w, y + 0.03, 0.3), 1.2), (0, 0, 0), eye * 0.72, 0.012), 0.02)
    if mouth:
        d = join(d, limb(m, (0, y - 0.235, 0.372), (0.072 * mouth, y - 0.243, 0.34), 0.02, 0.012), 0.025)
        d = join(d, limb(m, (0, y - 0.275, 0.362), (0.055 * mouth, y - 0.273, 0.338), 0.022, 0.012), 0.025)
    return d


def skull(p, y, w=1.0, crown=0.0, back=0.0, jaw=1.0):
    d = egg(p, (0, y + 0.14 + crown * 0.45, -0.06 - back * 0.4), (0.325 * w, 0.355 + crown * 0.75, 0.39 + back * 0.6))
    d = join(d, egg(p, (0, y - 0.1, 0.1), (0.235 * w, 0.32, 0.265)), 0.12)
    d = join(d, egg(p, (0, y - 0.34 * jaw, 0.17), (0.115 * w, 0.09, 0.12)), 0.11)
    return join(d, limb(mirror(p), (0.15 * w, y - 0.05, 0.25), (0.22 * w, y - 0.02, 0.1), 0.045), 0.08)


def neck(p, y, r=0.12):
    return limb(p, (0, y - 0.2, -0.05), (0, -0.25, -0.09), r, r * 1.15)


def ear(p, y, w=1.0):
    m = mirror(p)
    d = egg(m, (0.32 * w, y + 0.0, -0.03), (0.03, 0.1, 0.065))
    return carve(d, egg(m, (0.35 * w, y + 0.01, -0.015), (0.025, 0.06, 0.035)), 0.015)


# --- The six figures of the gallery -----------------------------------------

def human(p):
    y = 0.45
    d = face(skull(p, y), p, y)
    d = join(d, ear(p, y), 0.02)
    # Short hair, as a cap with a clear edge.
    hair = np.maximum(egg(p, (0, y + 0.18, -0.085), (0.345, 0.36, 0.41)), 0.16 + y - p[..., 1] * 1.0 + np.clip(p[..., 2], -0.3, 1) * 0.55 - 0.1)
    d = join(d, hair, 0.015)
    return join(join(d, neck(p, y), 0.1), torso(p), 0.08)


def deep_mind(p):
    """One brain for a whole city. It needs a brace to hold it up."""
    y = 0.34
    d = skull(p, y, 0.86, jaw=0.9)
    mind = egg(p, (0, y + 0.64, -0.16), (0.56, 0.58, 0.58))
    # The folds of the brain show through.
    a = np.arctan2(p[..., 0], p[..., 1] - y - 0.3)
    mind = mind + 0.022 * np.sin(a * 15 + 2.2 * np.sin(p[..., 1] * 11) + 3 * np.sin(p[..., 2] * 6)) * np.clip((p[..., 1] - y - 0.32) * 5, 0, 1)
    d = join(d, mind, 0.14)
    d = face(d, p, y, 0.86, eye=0.05, eye_x=0.11, nose=0.8, mouth=0.7)
    m = mirror(p)
    brace = limb(m, (0.47, -0.45, -0.1), (0.63, y + 0.5, -0.16), 0.026)
    brace = np.minimum(brace, limb(m, (0.4, -0.48, 0.05), (0.5, y + 0.4, 0.12), 0.018))
    brace = np.minimum(brace, ring(tilt(p - vec(0, y + 0.5, -0.16), 0.12), (0, 0, 0), 0.615, 0.026))
    d = np.minimum(d, brace)
    return np.minimum(join(d, neck(p, y, 0.1), 0.08), torso(p, collar=2))


def drifter(p):
    """Grew up without weight or daylight."""
    y = 1.1
    q = p
    m = mirror(q)
    d = egg(q, (0, y + 0.16, -0.16), (0.27, 0.3, 0.46))
    d = join(d, egg(q, (0, y - 0.1, 0.12), (0.18, 0.28, 0.2)), 0.12)
    d = carve(d, egg(m, (0.2, y + 0.03, 0.2), (0.15, 0.17, 0.15)), 0.03)
    d = join(d, ball(m, (0.175, y + 0.03, 0.13), 0.142), 0.008)
    d = carve(d, limb(m, (0.018, y - 0.17, 0.33), (0.018, y - 0.21, 0.33), 0.012), 0.012)
    d = carve(d, egg(q, (0, y - 0.29, 0.28), (0.035, 0.012, 0.06)), 0.012)
    d = join(d, limb(q, (0, y - 0.1, -0.08), (0.0, 0.3, -0.14), 0.07, 0.066), 0.09)
    d = join(d, limb(q, (0, 0.3, -0.14), (0, -0.25, -0.08), 0.066, 0.1), 0.06)
    for i in range(9):
        d = join(d, ring(q, (0, 0.78 - i * 0.115, -0.1 - 0.05 * np.sin(i * 0.5)), 0.062, 0.013), 0.02)
    d = join(d, strings(q, 0.75, 0.035), 0.03)
    # Gills on both sides.
    for i in range(3):
        d = carve(d, limb(m, (0.17, y - 0.1 - i * 0.05, -0.02), (0.12, y - 0.13 - i * 0.05, 0.14), 0.01), 0.012)
    return join(d, torso(p * vec(1.12, 1, 1), 0.08), 0.05)


def sealed(p):
    """Their faces closed, and the armour never came off again."""
    y = 0.47
    m = mirror(p)
    d = skull(p, y, 1.08, crown=0.1, jaw=1.1)
    # Plates that overlap from the chin to the crown.
    for i in range(8):
        h = y - 0.33 + i * 0.125
        bulge = np.sqrt(max(1 - ((i - 3.6) / 5.2) ** 2, 0.05))
        d = join(d, ring(tilt(p - vec(0, h, 0.01), -0.16), (0, 0, 0), 0.3 * bulge, 0.03), 0.018)
    d = join(d, limb(p, (0, y + 0.62, -0.1), (0, y - 0.42, 0.4), 0.03, 0.04), 0.03)
    d = carve(d, block(m, (0.11, y + 0.015, 0.42), (0.085, 0.013, 0.2)), 0.012)
    for i in range(5):
        d = carve(d, block(m, (0.075, y - 0.16 - i * 0.042, 0.45), (0.045, 0.009, 0.2)), 0.008)
    # Bolts, and a crest like the spires of a church.
    for i in range(4):
        d = np.minimum(d, ball(m, (0.335 - 0.02 * i, y - 0.12 + i * 0.15, 0.02), 0.028))
    for x, h in ((0.0, 0.66), (0.13, 0.48), (0.24, 0.32)):
        d = np.minimum(d, limb(m, (x, y + 0.42 - x, -0.1), (x * 1.2, y + 0.5 + h - x, -0.14), 0.05, 0.004))
    for i in range(3):
        d = np.minimum(d, limb(m, (0.2, y - 0.3, 0.12 - i * 0.13), (0.42, -0.42, 0.06 - i * 0.12), 0.032))
    d = join(d, neck(p, y, 0.17), 0.05)
    body = torso(p, collar=3)
    body = np.minimum(body, egg(m, (0.58, -0.44, -0.12), (0.24, 0.2, 0.25)))
    body = np.minimum(body, ring(tilt(m - vec(0.58, -0.44, -0.12), 0.2), (0, 0, 0), 0.25, 0.022))
    return np.maximum(np.minimum(d, body), -0.98 - p[..., 1])


def mouth(d, p, y, z, w):
    """An open, singing mouth."""
    d = join(d, egg(p, (0, y, z), (w * 1.35, w * 1.05, 0.1)), 0.04)
    return carve(d, egg(p, (0, y, z + 0.06), (w * 0.95, w * 0.72, 0.13)), 0.015)


def choir(p):
    """One throat with many mouths, and a crown to send the song."""
    y = 0.98
    m = mirror(p)
    d = skull(p, y, 0.82, crown=0.05, jaw=0.85)
    # No eyes. Smooth skin where they used to be.
    d = join(d, limb(p, (0, y + 0.05, 0.33), (0, y - 0.08, 0.37), 0.025, 0.03), 0.06)
    d = carve(d, egg(m, (0.1, y + 0.03, 0.38), (0.07, 0.03, 0.05)), 0.05)
    d = mouth(d, p, y - 0.25, 0.29, 0.07)
    d = join(d, limb(p, (0, y - 0.25, 0.0), (0, -0.25, -0.05), 0.15, 0.2), 0.08)
    for i, (h, w) in enumerate(((0.5, 0.075), (0.27, 0.085), (0.02, 0.095))):
        d = mouth(d, p, h, 0.11 + i * 0.025, w)
    d = join(d, strings(p, y - 0.3, 0.09), 0.03)
    for a in np.linspace(0.0, 1.62, 9):
        s, c = np.sin(a), np.cos(a)
        long = 0.98 if round(a / 0.2025) % 2 == 0 else 0.76
        d = np.minimum(d, limb(m, (s * 0.24, y + 0.14 + c * 0.32, -0.14), (s * long, y + 0.14 + c * long, -0.24), 0.018, 0.006))
    d = np.minimum(d, ring(tilt(p - vec(0, y + 0.14, -0.16), 0.1), (0, 0, 0), 0.62, 0.012, axis=2))
    return join(d, torso(p, 0.16, collar=1), 0.06)


def lit(p):
    """A shell around the light of a star."""
    y = 0.72
    d = egg(p, (0, y + 0.06, -0.04), (0.33, 0.46, 0.38))
    d = join(d, limb(p, (0, y - 0.25, -0.05), (0, -0.25, -0.09), 0.07, 0.11), 0.1)
    shell = egg(p, (0, y + 0.06, 0.02), (0.26, 0.38, 0.33))
    d = carve(d, egg(p, (0, y + 0.05, 0.3), (0.215, 0.33, 0.3)), 0.02)
    d = carve(d, shell, 0.02)
    # Cracks that spread over the shell.
    a = np.arctan2(p[..., 0], p[..., 1] - y)
    d = d + 0.012 * (np.abs(np.sin(a * 4.5 + 1.5 * np.sin(p[..., 1] * 9))) < 0.1)
    star = ball(p, (0, y + 0.05, 0.08), 0.115)
    d = np.minimum(d, star)
    q = tilt(p - vec(0, y + 0.08, -0.05), 0.2)
    for r, t in ((0.64, 0.013), (0.72, 0.008)):
        d = np.minimum(d, ring(q, (0, 0, 0), r, t, axis=2))
    for i in range(12):
        b = i * np.pi / 6
        d = np.minimum(d, limb(q, (np.sin(b) * 0.64, np.cos(b) * 0.64, 0), (np.sin(b) * (0.84 if i % 3 == 0 else 0.76), np.cos(b) * (0.84 if i % 3 == 0 else 0.76), 0), 0.011, 0.005))
    d = join(d, strings(p, y - 0.35, 0.03), 0.03)
    return join(d, torso(p * vec(1.06, 1, 1), 0.09, collar=3), 0.04)


def lit_glow(p):
    return ball(p, (0, 0.77, 0.08), 0.122) < 0


# --- The halls, Contact, Skills and the end -----------------------------------------------------

def listener(p):
    """Its ears are dishes, and its crown is made of aerials."""
    y = 0.52
    m = mirror(p)
    d = face(skull(p, y, 1.0, crown=0.12, back=0.05), p, y, eye=0.075)
    # The eyes are closed.
    d = join(d, egg(m, (0.125, y + 0.002, 0.3), (0.075, 0.055, 0.06)), 0.01)
    d = carve(d, limb(m, (0.07, y - 0.022, 0.37), (0.185, y - 0.014, 0.31), 0.007), 0.008)
    q = turn(m - vec(0.4, y + 0.03, -0.06), 0.5)
    dish = egg(q, (0, 0, 0), (0.085, 0.27, 0.27))
    dish = carve(dish, egg(q, (0.1, 0, 0.0), (0.12, 0.235, 0.235)), 0.012)
    dish = np.minimum(dish, limb(q, (0, 0, 0), (0.2, 0, 0), 0.012))
    dish = np.minimum(dish, ball(q, (0.21, 0, 0), 0.028))
    for r in (0.11, 0.18):
        dish = np.minimum(dish, ring(q, (0.0 - 0.02 + r * 0.12, 0, 0), r, 0.008, axis=0))
    d = np.minimum(d, dish)
    for i, a in enumerate(np.linspace(0.0, 1.25, 7)):
        s, c = np.sin(a), np.cos(a)
        long = (1.12, 0.86, 1.02, 0.8, 0.96, 0.74, 0.86)[i]
        d = np.minimum(d, limb(m, (s * 0.3, y + 0.16 + c * 0.38, -0.14), (s * long, y + 0.16 + c * long, -0.3), 0.022, 0.006))
        d = np.minimum(d, ball(m, (s * long, y + 0.16 + c * long, -0.3), 0.02))
    d = np.minimum(d, ring(tilt(p - vec(0, y + 0.3, -0.08), 0.18), (0, 0, 0), 0.365, 0.026))
    d = join(d, neck(p, y, 0.13), 0.1)
    d = join(d, strings(p, y - 0.3), 0.04)
    body = torso(p, collar=3)
    body = np.minimum(body, join(egg(m, (0.6, -0.5, -0.14), (0.25, 0.2, 0.25)), ring(tilt(m - vec(0.6, -0.5, -0.14), 0.25), (0, 0, 0), 0.245, 0.02), 0.02))
    return np.maximum(join(d, body, 0.05), -0.98 - p[..., 1])


def last_human(p):
    """Seen from behind, looking at the galaxy. Its outline is also in
    components/layout/galaxy.ts, where it hides the stars behind it."""
    q = turn(p, np.pi)
    m = mirror(q)
    y = 0.62
    d = egg(q, (0, y + 0.12, -0.03), (0.27, 0.37, 0.33))
    d = join(d, limb(q, (0, y - 0.1, -0.04), (0, -0.2, -0.06), 0.085, 0.13), 0.1)
    d = join(d, strings(q, y - 0.2, 0.045), 0.03)
    shoulders = join(egg(q, (0, -0.52, -0.04), (0.62, 0.34, 0.3)), limb(m, (0.1, -0.3, -0.04), (0.66, -0.5, -0.05), 0.12, 0.19), 0.12)
    d = join(d, shoulders, 0.1)
    # A cloak with long folds hangs from the shoulders.
    h = q[..., 1]
    a = np.arctan2(q[..., 0] * 0.55, q[..., 2])
    wide = 0.84 + np.clip(-0.5 - h, 0, 9) * 0.16
    cloak = (np.hypot(q[..., 0], q[..., 2] * 2.3) - wide - 0.03 * np.sin(a * 30) * np.clip(-h - 0.45, 0, 1)) * 0.45
    d = join(d, np.maximum(cloak, h + 0.5), 0.12)
    d = np.minimum(d, ring(q, (0, -0.13, -0.04), 0.2, 0.035))
    d = np.minimum(d, ring(q, (0, -0.22, -0.03), 0.3, 0.022))
    for i, angle in enumerate(np.linspace(0, 1.35, 8)):
        s, c = np.sin(angle), np.cos(angle)
        long = (1.05, 0.8, 0.95, 0.74, 0.9, 0.7, 0.84, 0.7)[i]
        d = np.minimum(d, limb(m, (s * 0.25, y + 0.12 + c * 0.34, -0.02), (s * long, y + 0.12 + c * long, -0.1), 0.015, 0.005))
    return d


KEEPER_LAMP = (0, 0.66, 0.56)


def keeper(p):
    """A stone giant in the hall of the machines, with a lamp in its hands."""
    m = mirror(p)
    h = p[..., 1]
    a = np.arctan2(p[..., 0], p[..., 2])
    low = np.clip(0.95 - h, 0, 9)
    # A long robe with deep folds.
    wide = 0.27 + low * 0.1 + 0.03 * np.clip(low - 2.2, 0, 1) ** 2
    robe = (np.hypot(p[..., 0], p[..., 2] * 1.35) - wide - 0.026 * np.sin(a * 13 + 0.5 * np.sin(h * 2)) * np.clip(low, 0, 1)) * 0.6
    d = np.maximum(np.maximum(robe, h - 0.95), -2.08 - h)
    # A mantle lies over the shoulders, and its hem has a point in front.
    drop = np.clip(1.22 - h, 0, 9)
    mantle = (np.hypot(p[..., 0], p[..., 2] * 1.3) - 0.2 - 0.36 * np.sqrt(drop + 1e-4) - 0.012 * np.sin(a * 9)) * 0.55
    mantle = np.maximum(mantle, 0.52 - 0.16 * np.cos(a * 1.0) + np.abs(p[..., 0]) * 0.1 - h)
    d = np.minimum(d, np.maximum(mantle, h - 1.22))
    hood = join(egg(p, (0, 1.4, -0.03), (0.225, 0.33, 0.27)), limb(p, (0, 1.62, -0.08), (0, 1.9, -0.22), 0.09, 0.012), 0.14)
    hood = join(hood, limb(p, (0, 1.2, -0.02), (0, 1.0, -0.02), 0.2, 0.3), 0.12)
    # Nothing is inside of the hood.
    hood = carve(hood, egg(p, (0, 1.36, 0.22), (0.135, 0.235, 0.24)), 0.014)
    d = join(d, hood, 0.04)
    # Wide sleeves, and two hands around the lamp.
    sleeve = limb(m, (0.3, 0.9, 0.02), (0.42, 0.34, 0.22), 0.13, 0.11)
    sleeve = join(sleeve, limb(m, (0.42, 0.34, 0.22), (0.17, 0.5, 0.5), 0.1, 0.085), 0.08)
    for k in range(4):
        # The cloth hangs down from the arm in long points.
        x, z = 0.43 - k * 0.07, 0.24 + k * 0.07
        sleeve = join(sleeve, limb(m, (x, 0.36 + k * 0.03, z), (x + 0.04, -0.5 + k * 0.2, z - 0.05), 0.07, 0.014), 0.05)
    d = join(d, sleeve, 0.09)
    d = join(d, limb(m, (0.17, 0.5, 0.5), (0.06, 0.5, 0.56), 0.055, 0.045), 0.03)
    lamp = np.minimum(ball(p, KEEPER_LAMP, 0.085), ring(p, (0, 0.56, 0.56), 0.09, 0.02))
    for k in range(4):
        b = k * np.pi / 2 + np.pi / 4
        x, z = np.sin(b) * 0.1, 0.56 + np.cos(b) * 0.1
        lamp = np.minimum(lamp, limb(p, (x, 0.56, z), (x, 0.78, z), 0.009))
    lamp = np.minimum(lamp, limb(p, (0, 0.78, 0.56), (0, 0.92, 0.56), 0.115, 0.008))
    d = np.minimum(d, lamp)
    # A thin halo behind the hood, with short rays.
    d = np.minimum(d, ring(p, (0, 1.46, -0.3), 0.46, 0.014, axis=2))
    for b in np.linspace(-1.9, 1.9, 13):
        s, c = np.sin(b), np.cos(b)
        d = np.minimum(d, limb(p, (s * 0.46, 1.46 + c * 0.46, -0.3), (s * 0.56, 1.46 + c * 0.56, -0.3), 0.012, 0.004))
    round_ = np.hypot(p[..., 0], p[..., 2])
    for y, r in ((-2.16, 0.74), (-2.32, 0.84)):
        d = np.minimum(d, np.maximum(round_ - r, np.abs(h - y) - 0.08))
    return d


# The same number as the categories in SKILLS, in content/portfolio.ts.
FINGERS = 9


def finger_points():
    lines = []
    for i, angle in enumerate(np.linspace(-1.1, 1.1, FINGERS)):
        length = 1.0 - 0.24 * abs(angle) ** 1.3
        base = (np.sin(angle) * 0.38, -0.12 + np.cos(angle) * 0.3, 0.0)
        points, a = [base], angle
        for bone, z in ((0.44, 0.09), (0.37, 0.05), (0.27, -0.08)):
            a *= 0.92
            x, y, _ = points[-1]
            points.append((x + np.sin(a) * bone * length, y + np.cos(a) * bone * length, z + 0.05 * np.sin(i * 2.1)))
        lines.append(points)
    return lines


FINGER_LINES = finger_points()


def upright_hand(p):
    """One finger for every group of skills."""
    d = join(egg(p, (0, -0.2, 0), (0.4, 0.38, 0.12)), limb(p, (0, -0.45, 0), (0, -2.3, -0.05), 0.14, 0.25), 0.22)
    d = join(d, limb(p, (0.08, -0.6, 0.06), (0.11, -2.2, 0.12), 0.05, 0.1), 0.1)
    for points in FINGER_LINES:
        r = 0.064
        for k in range(3):
            d = join(d, limb(p, points[k], points[k + 1], r * (1 - 0.17 * k), r * (0.83 - 0.17 * k)), 0.03)
            d = join(d, ball(p, points[k + 1], r * (1.16 - 0.24 * k)), 0.022)
        x, y, _ = points[0]
        d = join(d, limb(p, (x * 0.25, -0.55, 0.09), (x, y, 0.085), 0.02, 0.034), 0.03)
        d = join(d, ball(p, (x, y, 0.03), 0.075), 0.03)
    for i in range(4):
        d = np.minimum(d, ring(p, (0, -0.72 - 0.11 * i, 0), 0.215 + 0.008 * i, 0.03 if i % 3 == 0 else 0.018))
    return d


def hand(p):
    """Lies on its side: the arm comes in from the left."""
    return upright_hand(np.stack([-p[..., 1], p[..., 0], p[..., 2]], -1))


def hand_part(p):
    """0 for the arm, and from 1 for the fingers from top to bottom."""
    q = np.stack([-p[..., 1], p[..., 0], p[..., 2]], -1)
    distances = np.stack([np.minimum(limb(q, a[0], a[1], 0), np.minimum(limb(q, a[1], a[2], 0), limb(q, a[2], a[3], 0))) for a in FINGER_LINES], -1)
    near = distances.argmin(-1)
    return np.where((distances.min(-1) < 0.1) & (q[..., 1] > 0.12), near + 1, 0)


# --- From shapes to dots ----------------------------------------------------

VIEWS = (-0.3, 0.0, 0.3)


def look(shape, box, width, angle):
    """Sends one ray per pixel and returns places, normals and openness."""
    x0, x1, y0, y1 = box
    height = int(width * (y1 - y0) / (x1 - x0))
    pixel = (x1 - x0) / width
    xs, ys = np.meshgrid(np.linspace(x0, x1, width), np.linspace(y1, y0, height))
    p = np.stack([xs, ys, np.full_like(xs, 2.4)], -1).astype(np.float32).reshape(-1, 3)

    def seen(q):
        return shape(turn(q, angle))

    alive = np.arange(len(p))
    hit = np.zeros(len(p), bool)
    for _ in range(140):
        d = seen(p[alive])
        p[alive, 2] -= d * 0.7
        hit[alive[d < pixel * 0.5]] = True
        alive = alive[(d >= pixel * 0.5) & (p[alive, 2] > -2.4)]
        if not len(alive):
            break
    p = p[hit]
    step = pixel
    normal = np.stack([seen(p + step * np.eye(3, dtype=np.float32)[k]) - seen(p - step * np.eye(3, dtype=np.float32)[k]) for k in range(3)], -1)
    normal /= size(normal)[:, None] + 1e-9
    openness = np.ones(len(p), np.float32)
    for reach in (0.03, 0.08, 0.18):
        openness -= np.clip(reach - seen(p + normal * reach), 0, reach) / reach * 0.32
    return p, normal, np.clip(openness, 0, 1)


def sample(shape, box, count, width=620, glow=None, part=None, scale=1.0, edges=False):
    places, normals, opens, weights = [], [], [], []
    for angle in VIEWS:
        p, n, o = look(shape, box, width, angle)
        # A slanted surface covers fewer pixels than it should get dots.
        weight = 1 / np.maximum(n[:, 2], 0.2)
        if edges:
            # Lit from behind only the edges are seen, so most dots go there.
            weight = weight * (0.04 + np.clip(1 - n[:, 2], 0, 1) ** 1.3)
        weights.append(weight)
        places.append(turn(p, angle))
        normals.append(turn(n, angle))
        opens.append(o)
    p, n, o, w = map(np.concatenate, (places, normals, opens, weights))
    chosen = rng.choice(len(p), count, replace=len(p) < count, p=w / w.sum())
    p, n, o = p[chosen], n[chosen], o[chosen]
    p = p + rng.uniform(-0.5, 0.5, p.shape) * (box[1] - box[0]) / width
    tag = np.zeros(count, np.uint8)
    if part is not None:
        tag += part(p).astype(np.uint8)
    if glow is not None:
        tag += (glow(p) * GLOW).astype(np.uint8)
    return p * scale, n, o, tag


def pack(name, sets):
    p, n, o, tag = (np.concatenate(items) for items in zip(*sets))
    order = rng.permutation(len(p))
    p, n, o, tag = p[order], n[order], o[order], tag[order]
    flat = n / np.abs(n).sum(-1, keepdims=True)
    octa = flat[:, :2].copy()
    behind = flat[:, 2] < 0
    sign = np.where(octa >= 0, 1, -1)
    octa[behind] = ((1 - np.abs(octa[:, ::-1])) * sign)[behind]
    dots = np.zeros(len(p), np.dtype([("place", "<u2", 3), ("normal", "u1", 2), ("light", "u1"), ("tag", "u1")]))
    dots["place"] = np.round(np.clip(p / RANGE * 0.5 + 0.5, 0, 1) * 65535)
    dots["normal"] = np.round((octa * 0.5 + 0.5) * 255)
    dots["light"] = np.round(o * 255)
    dots["tag"] = tag
    OUT.mkdir(parents=True, exist_ok=True)
    dots.tofile(OUT / f"{name}.bin")
    print(f"{name}: {len(dots)} dots, {dots.nbytes // 1000} kB")
    return p, n, o, tag


ASIDE = 0.36
BUST = (-1.05, 1.05, -1.0, 2.05)
GALLERY = (human, deep_mind, drifter, sealed, choir, lit)


def main():
    gallery = []
    for index, figure in enumerate(GALLERY):
        # Turned a little to the side, like the portrait in the opening.
        p, n, o, tag = sample(lambda q: figure(turn(q, ASIDE)), BUST, 10500, glow=(lambda q: lit_glow(turn(q, ASIDE))) if figure is lit else None)
        gallery.append((p, n, o, tag + np.uint8(index)))
    sets = {"gallery": pack("gallery", gallery)}
    sets["listener"] = pack("listener", [sample(listener, (-1.3, 1.3, -1.0, 1.9), 30000, 900)])
    sets["hand"] = pack("hand", [sample(hand, (-2.3, 1.5, -1.5, 1.5), 22000, 900, part=hand_part)])
    sets["last"] = pack("last", [sample(last_human, (-1.35, 1.35, -2.3, 1.9), 30000, 900, edges=True)])
    sets["keeper"] = pack("keeper", [
        sample(keeper, (-1.0, 1.0, -2.42, 2.1), 24000, 700),
        # The lamp is small, so it gets dots of its own.
        sample(lambda p: ball(p, KEEPER_LAMP, 0.1), (-0.12, 0.12, 0.54, 0.78), 260, 120, glow=lambda p: ball(p, KEEPER_LAMP, 0.2) < 0),
    ])
    if "preview" in sys.argv:
        preview(sets)


def preview(sets):
    from PIL import Image

    sheet = np.zeros((1500, 1900, 3), np.float32)

    def paint(p, n, o, tag, cx, cy, scale):
        key = vec(-0.55, 0.75, 0.45) / np.linalg.norm((-0.55, 0.75, 0.45))
        edge = np.clip(1 - n[:, 2], 0, 1) ** 1.6
        c = (np.clip(n @ key, 0, 1) ** 1.3 * o**1.6 * 0.85)[:, None] * vec(0.91, 0.88, 0.82)
        c = c + (edge * np.clip(-n[:, 0], 0, 1) * 1.7 * o)[:, None] * vec(1, 0.29, 0.24) + (edge * np.clip(n[:, 0], 0, 1) * 1.7 * o)[:, None] * vec(0.31, 0.89, 0.94)
        c[tag >= GLOW] = vec(1.2, 1.0, 0.7)
        show = (n[:, 2] > 0) & (rng.random(len(p)) < c.max(-1) * 1.6 + 0.05)
        x = (cx + p[show, 0] * scale).astype(int).clip(0, 1898)
        y = (cy - p[show, 1] * scale).astype(int).clip(0, 1498)
        for dx, dy in ((0, 0), (1, 0), (0, 1), (1, 1)):
            np.maximum.at(sheet, (y + dy, x + dx), c[show])

    p, n, o, tag = sets["gallery"]
    for i in range(6):
        mine = (tag & 15) == i
        paint(p[mine], n[mine], o[mine], tag[mine], 160 + i * 316, 480, 205)
    paint(*sets["listener"], 420, 1130, 300)
    paint(*sets["hand"], 1390, 1130, 250)
    Image.fromarray((sheet.clip(0, 1) * 255).astype(np.uint8)).save("statues.png")


if __name__ == "__main__":
    main()
