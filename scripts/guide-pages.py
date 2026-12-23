"""Render the public Journal PDF pages and links. Run at repo root with PyMuPDF and Pillow."""
import json
import re
from pathlib import Path
from urllib.parse import urlsplit

import fitz

garden = json.loads(Path("data/garden.json").read_text())
folder = Path("plans/pages")
folder.mkdir(exist_ok=True)
books = {}
for entry in garden["journal_notes"] + garden["journal_plans"]:
    name = entry["id"]
    if not re.fullmatch(r"[a-z0-9-]+", name):
        raise ValueError("Expected a lowercase Journal ID")
    path = Path("plans", name + ".pdf")
    if not path.is_file():
        if entry.get("pdfPages") or entry.get("guide"):
            raise FileNotFoundError(path)
        continue
    pages = []
    with fitz.open(path) as doc:
        if entry.get("pdfPages") and entry["pdfPages"] != len(doc):
            raise ValueError(f"{name} has {len(doc)} pages, check pdfPages")
        for i, page in enumerate(doc):
            target = folder / f"{name}-{i + 1}.webp"
            raster = page.get_pixmap(matrix=fitz.Matrix(2.75, 2.75), alpha=False)
            target.write_bytes(raster.pil_tobytes(format="WEBP", quality=85, method=5))
            links = []
            for link in page.get_links():
                uri = link.get("uri", "")
                if urlsplit(uri).scheme == "https":
                    dest = uri
                elif str(link.get("page", "")).isdigit() and isinstance(link.get("page"), str):
                    dest = int(link["page"])
                elif 0 <= link.get("page", -1) < len(doc):
                    dest = link["page"] + 1
                else:
                    continue
                if isinstance(dest, int):
                    assert 1 <= dest <= len(doc)
                box = link["from"] & page.rect
                if box.is_empty:
                    continue
                geometry = [round(100 * a / b, 3) for a, b in zip(
                    [box.x0, box.y0, box.width, box.height],
                    [page.rect.width, page.rect.height] * 2,
                )]
                label = " ".join(page.get_textbox(box + (-1, -1, 1, 1)).split())
                links.append([dest, label[:90], *geometry])
            pages.append({"image": str(target), "links": links, "text": page.get_text().strip()})
    books[name] = pages
    print(name, len(pages), flush=True)

Path("data/guide_pages.json").write_text(json.dumps(books, ensure_ascii=False, separators=(",", ":")) + "\n")
