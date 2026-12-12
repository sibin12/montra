"""Render Montra's PNG app icons from the same geometry as public/favicon.svg.

Run from the project root:  python3 scripts/generate-icons.py
Requires Pillow. The M is a single stroked path on a 64-unit grid with an
emerald -> cyan gradient, on a near-black rounded tile.
"""
from PIL import Image, ImageDraw

GRID = 64
M_POINTS = [(18, 44), (18, 21), (32, 35), (46, 21), (46, 44)]
STROKE = 6.5
BG_TOP, BG_BOTTOM = (39, 39, 42), (9, 9, 11)          # zinc-800 -> zinc-950
M_FROM, M_TO = (16, 185, 129), (103, 232, 249)       # emerald-500 -> cyan-300
SS = 4  # supersampling factor for smooth edges


def lerp(a, b, t):
    return tuple(round(x + (y - x) * t) for x, y in zip(a, b))


def diagonal_gradient(size, start, end):
    """Top-left -> bottom-right gradient."""
    img = Image.new('RGB', (size, size))
    px = img.load()
    for y in range(size):
        for x in range(size):
            px[x, y] = lerp(start, end, (x + y) / (2 * (size - 1)))
    return img


def render(size, maskable=False):
    s = size * SS
    unit = s / GRID
    # Maskable icons must keep content inside the central safe zone, so the M shrinks.
    m_scale = 0.78 if maskable else 1.0
    offset = (GRID - GRID * m_scale) / 2

    bg = diagonal_gradient(s, BG_TOP, BG_BOTTOM).convert('RGBA')
    shape = Image.new('L', (s, s), 0)
    d = ImageDraw.Draw(shape)
    if maskable:
        d.rectangle([0, 0, s, s], fill=255)
    else:
        d.rounded_rectangle([0, 0, s - 1, s - 1], radius=round(15 * unit), fill=255)
    out = Image.new('RGBA', (s, s), (0, 0, 0, 0))
    out.paste(bg, (0, 0), shape)

    # Soft highlight along the top edge for a subtle "lit" surface.
    hl = Image.new('L', (s, s), 0)
    hd = ImageDraw.Draw(hl)
    for y in range(int(s * 0.45)):
        hd.line([(0, y), (s, y)], fill=int(26 * (1 - y / (s * 0.45))))
    white = Image.new('RGBA', (s, s), (255, 255, 255, 255))
    hl_masked = Image.composite(hl, Image.new('L', (s, s), 0), shape)
    out = Image.composite(white, out, hl_masked)

    # The M: a round-capped polyline, filled with a diagonal brand gradient.
    pts = [((offset + x * m_scale) * unit, (offset + y * m_scale) * unit) for x, y in M_POINTS]
    width = round(STROKE * m_scale * unit)
    m_mask = Image.new('L', (s, s), 0)
    md = ImageDraw.Draw(m_mask)
    md.line(pts, fill=255, width=width, joint='curve')
    r = width / 2
    for x, y in (pts[0], pts[-1]):
        md.ellipse([x - r, y - r, x + r, y + r], fill=255)
    grad = diagonal_gradient(s, M_FROM, M_TO).transpose(Image.FLIP_TOP_BOTTOM).convert('RGBA')
    out.paste(grad, (0, 0), m_mask)

    return out.resize((size, size), Image.LANCZOS)


if __name__ == '__main__':
    render(192).save('public/pwa-192.png')
    render(512).save('public/pwa-512.png')
    render(512, maskable=True).save('public/pwa-maskable-512.png')
    render(180, maskable=True).save('public/apple-touch-icon.png')
    print('icons written to public/')
