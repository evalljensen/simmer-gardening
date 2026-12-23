"""Convert a cropped, oriented Esri ASCII ground grid to a private atlas terrain field.
Prints only the heights and supplied metadata. Raw coordinates are intentionally omitted.
"""
import argparse
import json
import math
from pathlib import Path

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("file", type=Path)
parser.add_argument("--source", required=True, help="Agency and dataset name, excluding property identifiers")
parser.add_argument("--date", required=True, help="Acquisition date or year")
parser.add_argument("--unit", required=True, choices=["m", "ft"], help="Elevation units")
parser.add_argument("--resolution", required=True, help="Source cell size and units")
args = parser.parse_args()

metadata, rows = {}, []
with args.file.open(encoding="utf-8-sig") as stream:
    for line in stream:
        parts = line.split()
        if not parts:
            continue
        key = parts[0].lower()
        if not rows and key in {"ncols", "nrows", "cellsize", "xllcorner", "yllcorner", "xllcenter", "yllcenter", "nodata_value"}:
            metadata[key] = float(parts[1])
            continue
        if not 2 <= len(parts) <= 100 or len(rows) >= 100:
            parser.error("Crop the map to 2–100 rows and columns before conversion.")
        row = list(map(float, parts))
        if any(not math.isfinite(v) or v == metadata.get("nodata_value", -9999) for v in row):
            parser.error("Missing ground heights. Recheck the source or crop the extent.")
        rows.append(row)
if (len(rows) < 2 or len(rows) != metadata.get("nrows")
        or any(len(row) != metadata.get("ncols") for row in rows)):
    parser.error("Check nrows, ncols and row lengths.")
print(json.dumps(dict(source=args.source, date=args.date, resolution=args.resolution,
                      unit=args.unit, grid=rows), allow_nan=False))
