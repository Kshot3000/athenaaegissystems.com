"""Makes Athena's depth picture fit to be turned.

Her relief was read off a painting, which made her neck a sharp ridge and let
the dark beside it leak in, so it folded over itself when she turned. This
gives her a round neck, then limits every slope to what her largest turn can
show without one part passing in front of another.

    python3 tools/relief.py old-depth.webp assets/goddess/athena-depth.webp

Needs numpy and Pillow. Run it on the depth picture from before the change
(site commit 8f6e8b6), not on its own result.
"""
import sys
import numpy as np
from PIL import Image, ImageFilter

RELIEF, TALL = .19 / 255, 1536          # one grey step in her heights; the painting's height in dots
ACROSS, DOWN = 1.7, 4.0                 # steepest slopes, for her turn (about 26 degrees) and her nod
FRONT, ROUND = 106, 38                  # the front of her neck, and how far its sides lie behind that

old = Image.open(sys.argv[1]).convert("L")
w, h = old.size
grid_y, grid_x = np.mgrid[0:h, 0:w]
x, y = (grid_x + .5) * 1024 / w, (grid_y + .5) * TALL / h      # places on the painting
depth = np.asarray(old, dtype=float)
soft = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))

# Her hair behind the neck is never deeper than the back of it.
beside = soft(180, 215, y) * (1 - soft(300, 330, y)) * soft(425, 445, x) * (1 - soft(600, 630, x))
depth = np.maximum(depth, 58 * beside)
# The neck: a round column between its two edges, from the line of her jaw to where it widens into her shoulders.
rows = [200, 262, 272, 282, 292, 304]
left, right = np.interp(y, rows, [478, 478, 474, 466, 452, 430]), np.interp(y, rows, [553, 553, 557, 564, 580, 604])
t = (x - (left + right) / 2) / ((right - left) / 2)
column = FRONT - ROUND * (1 - np.sqrt(np.clip(1 - t * t, 0, 1)))
jaw = 234 - 16 * np.clip(np.abs(x - 516) / 38, 0, 1.4) ** 2.2
inside = soft(-4, 6, y - jaw) * (1 - soft(276, 306, y)) * (1 - soft(1., 1.12, np.abs(t)))
depth = depth * (1 - inside) + column * inside

# Raise whatever lies too steeply beside something nearer.
def raised(d, step, axis):
    d = np.moveaxis(d.copy(), axis, 0)
    for i in range(1, len(d)): d[i] = np.maximum(d[i], d[i - 1] - step)
    for i in range(len(d) - 2, -1, -1): d[i] = np.maximum(d[i], d[i + 1] - step)
    return np.moveaxis(d, 0, axis)

dot = 1 / h / RELIEF                     # one dot of this picture, in grey steps, at a slope of one
depth = raised(raised(depth, ACROSS * dot, 1), DOWN * dot, 0)
# The rays of her crown are straight: each keeps the depth of the place where it leaves the crown.
from_x, from_y = (x - 517) / 88, (y - 169) / 122
far = np.maximum(np.hypot(from_x, from_y), 1e-6)
root_x, root_y = np.clip((517 + (x - 517) / far) * w / 1024, 0, w - 1).astype(int), np.clip((169 + (y - 169) / far) * h / TALL, 0, h - 1).astype(int)
smooth = np.asarray(Image.fromarray(np.uint8(depth)).filter(ImageFilter.GaussianBlur(2)), dtype=float)
owl = (1 - soft(434, 440, x)) * soft(176, 184, y)
ray = soft(.95, 1.02, far) * (1 - soft(214, 232, y)) * (1 - owl)
depth = depth * (1 - ray) + smooth[root_y, root_x] * ray
made = Image.fromarray(np.uint8(np.clip(depth + .5, 0, 255))).filter(ImageFilter.GaussianBlur(.8))
made.convert("RGB").save(sys.argv[2], lossless=True, method=6)
