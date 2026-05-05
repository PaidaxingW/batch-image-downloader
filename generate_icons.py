#!/usr/bin/env python3
"""Generate black background with white letter 'B' icons for batch image downloader."""
from PIL import Image, ImageDraw, ImageFont
import os

ICONS_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'icons')
SIZES = [16, 32, 48, 128]
BG_COLOR = (0, 0, 0)
TEXT_COLOR = (255, 255, 255)
LETTER = 'B'

def create_icon(size):
    img = Image.new('RGB', (size, size), BG_COLOR)
    draw = ImageDraw.Draw(img)

    try:
        font_paths = [
            '/System/Library/Fonts/Helvetica.ttc',
            '/System/Library/Fonts/Arial.ttf',
            '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',
            '/Windows/Fonts/arial.ttf',
        ]
        font = None
        for fp in font_paths:
            if os.path.exists(fp):
                font = ImageFont.truetype(fp, int(size * 0.7))
                break
        if font is None:
            font = ImageFont.load_default()
    except Exception:
        font = ImageFont.load_default()

    bbox = draw.textbbox((0, 0), LETTER, font=font)
    text_w = bbox[2] - bbox[0]
    text_h = bbox[3] - bbox[1]
    x = (size - text_w) / 2
    y = (size - text_h) / 2 - bbox[1]
    draw.text((x, y), LETTER, fill=TEXT_COLOR, font=font)

    out_path = os.path.join(ICONS_DIR, f'icon-{size}.png')
    img.save(out_path)
    print(f'Created {out_path}')

if __name__ == '__main__':
    for s in SIZES:
        create_icon(s)
    print('All icons generated.')
