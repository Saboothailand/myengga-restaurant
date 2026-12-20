"""Render the delivered PDF and create contact sheets for reviewing every page."""
from pathlib import Path
import hashlib
import html
import json
import math
import os
import subprocess
import sys
from PIL import Image, ImageDraw, ImageFont, ImageOps

root = Path(__file__).resolve().parents[1]
vessels = "--vessels" in sys.argv
pdf = root / ("output/pdf/Myeongga_Complete_Menu_26Pages_Vessels.pdf" if vessels else "output/pdf/Myeongga_Complete_Menu_26Pages.pdf")
work = root / ("output/menu-vessels-20261220" if vessels else "output/menu-complete")
previews = work / "previews"
proofs = root / ("docs/previews/menu-vessels-20261220" if vessels else "docs/previews/menu-complete-20261220")
cache = work / "fontcache"
for directory in [previews, proofs, cache]:
    directory.mkdir(parents=True, exist_ok=True)

# Bundled Poppler's default cache path can refer to its build machine. Give
# this process an output-local cache without changing the machine's settings.
directories = [Path("/System/Library/Fonts"), Path("/Library/Fonts"), Path("/usr/share/fonts")]
if os.environ.get("WINDIR"):
    directories.append(Path(os.environ["WINDIR"]) / "Fonts")
config = work / "fontconfig.xml"
config.write_text("<fontconfig>" + "".join("<dir>" + html.escape(str(p)) + "</dir>" for p in directories if p.exists()) + "<cachedir>" + html.escape(str(cache)) + "</cachedir></fontconfig>")
with (work / "render.log").open("wb") as log:
    subprocess.run(["pdftoppm", "-scale-to", "1000", "-jpeg", "-jpegopt", "quality=90", str(pdf), str(previews / "page")], env={**os.environ, "FONTCONFIG_FILE": str(config)}, stdout=log, stderr=subprocess.STDOUT, check=True)

pages = json.loads((root / ("design/menu-vessels-20261220/verification.json" if vessels else "design/menu-complete-20261220/verification.json")).read_text())["pages"]
assert len(pages) == 26
assert len(list(previews.glob("page-*.jpg"))) == 26
font_path = str(root / "dist/assets/menu-myeongjo.ttf")
heading = ImageFont.truetype(font_path, 27)

def contact(selected, name, columns, width, image_height):
    margin, gap, header, row_height = 24, 16, 80, image_height + 48
    cell_width = (width - margin * 2 - gap * (columns - 1)) // columns
    canvas = Image.new("RGB", (width, header + math.ceil(len(selected) / columns) * row_height + margin), "#171513")
    draw = ImageDraw.Draw(canvas)
    draw.text((margin, 20), "명가 · 기물 반영 메뉴북" if vessels else "명가 · 전체 메뉴북 통합본", font=heading, fill="#EDC463")
    caption = ImageFont.truetype(font_path, 17 if columns == 4 else 18)
    for i, page in enumerate(selected):
        tile = Image.open(previews / f"page-{page['number']:02d}.jpg").convert("RGB")
        tile = ImageOps.contain(tile, (cell_width, image_height), Image.Resampling.LANCZOS)
        left = margin + (i % columns) * (cell_width + gap)
        top = header + (i // columns) * row_height
        x = left + (cell_width - tile.width) // 2
        canvas.paste(tile, (x, top))
        draw.text((left, top + image_height + 8), f"{page['number']:02d}  {page['label']['ko']}", font=caption, fill="#F3ECE2")
    canvas.save(proofs / name, quality=92)

for start in range(0, 26, 9):
    contact(pages[start:start + 9], f"overview-{start+1:02d}-{min(start+9,26):02d}.jpg", 3, 1200, 500)
contact(pages, "all-pages-overview.jpg", 4, 1320, 430)
if vessels:
    changed = json.loads((root / "design/menu-vessels-20261220/verification.json").read_text())["changedPages"]
    contact([p for p in pages if p["number"] in changed], "changed-pages-overview.jpg", 3, 1200, 500)
(proofs / "pdf-render-verification.json").write_text(json.dumps({"sourcePdf": str(pdf.relative_to(root)), "sha256": hashlib.sha256(pdf.read_bytes()).hexdigest(), "renderedPages": 26, "renderer": "Poppler pdftoppm", "contactSheets": 5 if vessels else 4}, indent=2) + "\n")
print(f"Rendered all 26 PDF pages and created {5 if vessels else 4} contact sheets.")
