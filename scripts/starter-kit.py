"""Build a deterministic handoff ZIP containing the setup tool and shared code, never the garden data."""
import argparse
import io
import re
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

root = Path(__file__).resolve().parents[1]
target = root / "onboarding/garden-starter.zip"
files = {
    "AGENTS.md", "ONBOARDING.md", "onboarding/HANDOFF.md", "onboarding/index.html",
    "scripts/guide-pages.py", "scripts/pdf-covers.mjs", "scripts/check-garden.mjs",
    "scripts/portable.mjs", "scripts/start-garden.mjs", "scripts/terrain.py", "scripts/map-garden.py", ".gitignore",
    "garden-32.png", "garden-192.png", "garden-512.png", "apple-touch-icon.png",
    "manifest.json", "index.html", "style.css", "favicon.svg", "icons.svg", "icon.svg",
    "LICENSE-lucide.txt", "sw.js",
}
pending = ["app.js"]
while pending:
    name = pending.pop()
    if name in files:
        continue
    files.add(name)
    pending.extend(re.findall(r"""from ['"]\./([\w-]+\.js)['"]""", (root / name).read_text()))

archive = io.BytesIO()
with ZipFile(archive, "w") as out:
    for name in sorted(files):
        out.writestr(ZipInfo("garden-starter/" + name), (root / name).read_bytes(), compress_type=ZIP_DEFLATED)
    out.writestr(ZipInfo("garden-starter/README.md"), (root / "ONBOARDING.md").read_bytes(), compress_type=ZIP_DEFLATED)
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--check", action="store_true")
if parser.parse_args().check:
    def contents(blob):
        with ZipFile(blob) as z:
            return {name: z.read(name) for name in z.namelist()}
    if not target.is_file() or contents(archive) != contents(target):
        parser.error("Refresh onboarding/garden-starter.zip with python3 scripts/starter-kit.py")
else:
    target.write_bytes(archive.getvalue())
print(len(files)+1, "starter files,", len(archive.getvalue()), "bytes")
