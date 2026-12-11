"""Turn a drawing into the coloured-pencil picture used by Spot the Hazard (Year 7, Area 2).

    python3 tools/make-pencil.py scan.png assets/img/lab-hazards.webp

Needs Python 3 with Pillow and NumPy. The picture is doubled in size, then gets grey pencil
outlines (traced from the drawing's own lines), coloured-pencil strokes with the paper showing
through, a little paper grain and a light pixel finish (2-pixel blocks).
The tap areas in _data/year7/lab_safety.yml are measured on a 1000 x 834 picture: a sharper scan
of the same drawing works as long as it has the same shape (the game stretches it to fit).
"""
import sys
import numpy as np
from PIL import Image, ImageEnhance, ImageFilter, ImageOps

src_path, out_path = sys.argv[1], sys.argv[2]
src = Image.open(src_path).convert('RGB')
W, H = src.size[0] * 2, src.size[1] * 2
big = src.resize((W, H), Image.LANCZOS)


def arr(im):
    return np.asarray(im, dtype=np.float32) / 255.0


def streaks(angle, length, seed):
    """Pencil grain: random noise smeared along one direction, scaled 0..1."""
    n = np.random.default_rng(seed).random((H, W)).astype(np.float32)
    acc = np.zeros_like(n)
    dy, dx = np.sin(np.radians(angle)), np.cos(np.radians(angle))
    for i in range(-length, length + 1):
        acc += np.roll(np.roll(n, int(round(i * dy)), 0), int(round(i * dx)), 1)
    return (acc - acc.min()) / (acc.max() - acc.min())


gray = arr(big.convert('L'))
# Outlines: a "colour dodge" of the picture with its own blurred negative leaves just the lines.
inv_blur = arr(ImageOps.invert(big.convert('L')).filter(ImageFilter.GaussianBlur(3)))
sketch = np.clip(gray / np.maximum(1e-3, 1.0 - inv_blur), 0, 1) ** 2.2
pressure = 0.65 + 0.35 * streaks(60, 3, 5)                  # lines vary in darkness
lines = np.clip((1.0 - sketch) * 1.15, 0, 1) * pressure * 0.9
lead = np.array([0.20, 0.19, 0.25], dtype=np.float32)      # graphite grey
paper = np.array([0.965, 0.945, 0.905], dtype=np.float32)  # warm paper
grain = 0.94 + 0.06 * streaks(80, 2, 3)
paper_img = np.ones((H, W, 3), np.float32) * paper * grain[..., None]

# Colour: the drawing's own colours, laid on in two directions of strokes; darker colours
# get more pressure, and paper shows through the gaps.
colour = arr(ImageEnhance.Color(big).enhance(1.25))
s1 = np.clip((streaks(28, 6, 21) - 0.30) * 3.2, 0, 1)
s2 = np.clip((streaks(-62, 6, 22) - 0.42) * 3.2, 0, 1)
strength = np.clip(1.0 - gray, 0, 1)
cover = np.clip(0.55 * s1 + 0.45 * s2 * (0.4 + strength), 0, 1)[..., None]
wash = 1.0 - (1.0 - colour) * 0.9
out = paper_img * (1 - cover) + wash * cover * grain[..., None]
out = out * (1 - lines[..., None]) + lead * lines[..., None]
img = Image.fromarray((np.clip(out, 0, 1) * 255).astype(np.uint8))

# Light pixel finish: 2 x 2 blocks
img = img.resize((W // 2, H // 2), Image.BOX).resize((W // 2 * 2, H // 2 * 2), Image.NEAREST)
img.save(out_path, quality=88, method=6)
print(out_path, img.size)
