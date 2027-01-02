"""Makes the public version of the CV, and the pictures of it on the site.

Run from the project root with Python 3, PyMuPDF and Pillow:

    python3 scripts/cv.py ~/Documents/my-cv.pdf

The site is public, so phone numbers and the contact details of the referees are
taken out of the file, not only covered. Look at the result before you commit it.
"""

import re
import sys
from pathlib import Path

import pymupdf
from PIL import Image, ImageChops

PDF = Path("public/Rithika_Mandiv_CV.pdf")
PICTURES = Path("public/cv")
PHONE = re.compile(r"\+?\d[\d ]{8,}\d")
#: The font of the CV, so nobody sees that a line was changed.
FONTS = (
    "/Applications/LibreOffice.app/Contents/Resources/fonts/truetype/Carlito-Regular.ttf",
    "/usr/share/fonts/truetype/crosextra/Carlito-Regular.ttf",
)
#: Width of a picture in pixels, twice its largest size on the site.
WIDTH = 1000
#: From lib/theme.ts: panel, bone and brass.
PAPER, INK, ACCENT = (16, 14, 12), (233, 225, 210), (199, 154, 75)


def spans(page):
    for block in page.get_text("dict")["blocks"]:
        for line in block.get("lines", []):
            yield from line["spans"]


def write(page, parts, y, size, font, left=None):
    """Writes (text, colour) parts on one line, in the middle or from the left."""
    total = sum(font.text_length(text, size) for text, _ in parts)
    x = (page.rect.width - total) / 2 if left is None else left
    places = []
    for text, color in parts:
        writer = pymupdf.TextWriter(page.rect)
        writer.append((x, y), text, font=font, fontsize=size)
        writer.write_text(page, color=pymupdf.sRGB_to_pdf(color))
        end = x + font.text_length(text, size)
        places.append(pymupdf.Rect(x, y - size, end, y + size * 0.3))
        x = end
    return places


def without_phone(page, font):
    """Takes the phone number out of the line below the name, and centres it."""
    phone = next((s for s in spans(page) if PHONE.fullmatch(s["text"].strip())), None)
    if not phone:
        return
    line = sorted((s for s in spans(page) if abs(s["origin"][1] - phone["origin"][1]) < 2), key=lambda s: s["bbox"][0])
    kept = [(s["text"], s["color"]) for s in line if not PHONE.fullmatch(s["text"].strip())]
    while kept and not re.search(r"\w", kept[-1][0]):
        kept.pop()
    for span in line:
        page.add_redact_annot(pymupdf.Rect(span["bbox"]) + (0, 1, 0, -1))
    page.apply_redactions()
    for (text, _), place in zip(kept, write(page, kept, phone["origin"][1], phone["size"], font)):
        if "@" in text:
            page.insert_link({"kind": pymupdf.LINK_URI, "from": place, "uri": f"mailto:{text.strip()}"})


def without_referees(page, font):
    title = next((s for s in spans(page) if s["text"].strip() == "REFERENCES"), None)
    if not title:
        return
    below = [s for s in spans(page) if title["bbox"][3] < s["bbox"][1] and "| Page" not in s["text"]]
    for span in below:
        page.add_redact_annot(pymupdf.Rect(span["bbox"]))
    # Only the text goes. The line under the title stays.
    page.apply_redactions(graphics=pymupdf.PDF_REDACT_LINE_ART_NONE)
    write(page, [("Available on request.", 0)], below[0]["origin"][1], 10.5, font, left=title["bbox"][0])


def picture(page):
    """The page in the colours of the site: bone and brass on black."""
    zoom = WIDTH / page.rect.width
    pixels = page.get_pixmap(matrix=pymupdf.Matrix(zoom, zoom), alpha=False)
    image = Image.frombytes("RGB", (pixels.width, pixels.height), pixels.samples)
    # The blue of the titles has a stronger blue than red, and black text has not.
    red, _, blue = image.split()
    ink = image.convert("L").point(lambda value: 255 - value)
    accent = ImageChops.subtract(blue, red).point(lambda value: min(value * 5, 255))
    text = Image.composite(Image.new("RGB", image.size, ACCENT), Image.new("RGB", image.size, INK), accent)
    return Image.composite(text, Image.new("RGB", image.size, PAPER), ink)


def main():
    document = pymupdf.open(sys.argv[1])
    font_file = next((path for path in FONTS if Path(path).exists()), None)
    if not font_file:
        sys.exit("Carlito, the font of the CV, comes with LibreOffice. Add its place to FONTS.")
    font = pymupdf.Font(fontfile=font_file)
    for page in document:
        without_referees(page, font)
        without_phone(page, font)
    left = [hit for page in document for hit in PHONE.findall(page.get_text()) if hit.startswith("+")]
    if left:
        sys.exit(f"There is still a phone number: {left}")
    document.subset_fonts()
    document.save(PDF, garbage=4, deflate=True, clean=True)

    PICTURES.mkdir(parents=True, exist_ok=True)
    for index, page in enumerate(pymupdf.open(PDF), 1):
        picture(page).save(PICTURES / f"page-{index}.webp", quality=82, method=6)
    print(f"{PDF}: {PDF.stat().st_size // 1000} kB, {len(document)} pages")


if __name__ == "__main__":
    main()
