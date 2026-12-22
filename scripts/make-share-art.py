"""Generate tiny palette and glyph assets for the Worker PNG renderer."""
import base64
import json
import sys
import zlib
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

FONT_DIR = Path(sys.argv[1]) if len(sys.argv) > 1 else Path("/usr/share/fonts/truetype/dejavu")
root = Path(__file__).resolve().parents[1]
image = Image.new("P", (1200, 630), 0)
colors = ["#192f24", "#284337", "#e9f2da", "#c1cebc", "#dcefb6", "#bf6549", "#4d7255", "#32523e"]

def rgb(value):
    return [int(value[i:i+2], 16) for i in (1, 3, 5)]

palette = [rgb(color) for color in colors]
for shade in range(1, 16):
    palette.append([round(low + shade * (high-low)/15) for low, high in zip(palette[0], palette[4])])
image.putpalette([channel for color in palette for channel in color])
draw = ImageDraw.Draw(image)

def font(name, size):
    return ImageFont.truetype(FONT_DIR / f"DejaVuSans{name}.ttf", size)

for x in range(0, 1200, 36):
    draw.line((x, 0, x, 630), fill=1)
for y in range(0, 630, 36):
    draw.line((0, y, 1200, y), fill=1)
draw.rounded_rectangle((62, 61, 123, 122), 11, fill=7)
for i, width in enumerate((32, 25, 18)):
    draw.line((107-width, 84 + i*9, 107, 77 + i*9), fill=4, width=3)
draw.text((140, 61), "underlist.", font=font("-Bold", 46), fill=2)
draw.rectangle((64, 185, 111, 190), fill=5)
draw.text((129, 168), "LLM COST REPORT", font=font("Mono", 30), fill=3)
draw.text((65, 353), "in estimated annual savings", font=font("", 38), fill=2)
draw.line((64, 486, 1135, 486), fill=6, width=2)
draw.text((64, 520), "Model rates, caching, batch and routing", font=font("Mono", 25), fill=3)
for i, width in enumerate((219, 167, 111)):
    draw.rounded_rectangle((1117-width, 230+i*49, 1117, 252+i*49), radius=3, fill=6+i % 2)
draw.text((885, 525), "USD", font=font("Mono", 25), fill=3)

def encode(data):
    return base64.b64encode(zlib.compress(data)).decode()

large = font("-Bold", 108)
glyphs = {}
for char in "$0123456789,.":
    width = int(large.getlength(char))
    glyph = Image.new("L", (width, 125))
    ImageDraw.Draw(glyph).text((0, 1), char, font=large, fill=255)
    glyphs[char] = {"width": width, "data": encode(glyph.tobytes())}

(root / "server" / "og-art.json").write_text(json.dumps({"base": encode(image.tobytes()), "palette": palette, "glyphs": glyphs}, separators=(",", ":")) + "\n")
favicon = image.crop((62, 61, 124, 123))
favicon.save(root / "public" / "favicon.png", optimize=True)
