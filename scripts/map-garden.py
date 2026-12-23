"""Private US address to a north-up USGS 3DEP preview. Read the location from stdin.
The address goes to the US Census geocoder. USGS receives only the map location.
Only the broad region and ground model are emitted, never the locator or map URLs.
"""
import argparse
import datetime
import io
import json
import math
import re
import shutil
import subprocess
import sys
import urllib.error
import urllib.parse
import urllib.request

CENSUS = "https://geocoding.geo.census.gov/geocoder/locations/onelineaddress"
USGS = "https://elevation.nationalmap.gov/arcgis/rest/services/3DEPElevation/ImageServer"
CATALOG = "https://tnmaccess.nationalmap.gov/api/v1/products"
WIDTH = 96  # metres, centered on the approximate street match


def fetch(url, **params):
    query = urllib.parse.urlencode(params)
    for attempt in range(2):
        try:
            with urllib.request.urlopen(url + "?" + query, timeout=40) as response:
                return response.read(5_000_000)
        except urllib.error.HTTPError as exc:
            if attempt or exc.code not in (502, 503, 504):
                raise
        except (TimeoutError, urllib.error.URLError):
            if attempt:
                raise


def locate(address):
    response = json.loads(fetch(CENSUS, address=address, benchmark="Public_AR_Current", format="json"))
    matches = response["result"]["addressMatches"]
    if len(matches) != 1:
        raise ValueError("Use local GIS to resolve an uncertain match.")
    match = matches[0]
    parts = match["addressComponents"]
    region = ", ".join(filter(None, [parts.get("city", "").title(), parts.get("state")]))
    return match["coordinates"]["x"], match["coordinates"]["y"], region


def extent(lon,lat):
    # A square in local ground metres projected to Web Mercator.
    rad = math.radians(lat)
    x = 6378137 * math.radians(lon)
    y = 6378137 * math.asinh(math.tan(rad))
    delta = WIDTH / (2 * math.cos(rad))
    return [f"{q:.3f}" for q in (x-delta, y-delta, x+delta, y+delta)]


def read_grid(raster):
    from PIL import Image
    with Image.open(io.BytesIO(raster)) as dem:
        if dem.format != "TIFF" or dem.mode != "F" or dem.size != (WIDTH,WIDTH):
            raise ValueError("Unexpected grid format.")
        grid = [[round(dem.getpixel((i,j)),2) for i in range(WIDTH)] for j in range(WIDTH)]
    if not all(-200 < h < 6300 and math.isfinite(h) for row in grid for h in row):
        raise ValueError("Elevation grid incomplete.")
    return grid


def from_tiles(lon,lat):
    # A tile is usually hundreds of MB. GDAL reads the relevant blocks only.
    bbox = f"{lon-.00005},{lat-.00005},{lon+.00005},{lat+.00005}"
    result = json.loads(fetch(CATALOG,datasets="Digital Elevation Model (DEM) 1 meter",
                              bbox=bbox,outputFormat="JSON"))
    for item in sorted(result["items"],key=lambda r:r.get("publicationDate") or "",reverse=True):
        url = item.get("downloadURL","")
        year = re.search(r"_(19[89]\d|20\d{2})(?:_|$)",item.get("title",""))
        if not year or not re.fullmatch(r"https://prd-tnm\.s3\.amazonaws\.com/StagedProducts/Elevation/1m/[A-Za-z0-9_./-]+\.tif",url):
            continue
        cmd = ["gdalwarp","-q","--config","GDAL_DISABLE_READDIR_ON_OPEN","EMPTY_DIR",
               "--config","CPL_VSIL_CURL_ALLOWED_EXTENSIONS",".tif","-t_srs","EPSG:3857",
               "-te",*extent(lon,lat),"-ts",str(WIDTH),str(WIDTH),"-r","bilinear",
               "-dstnodata","-9999","-of","GTiff","/vsicurl/"+url,"/vsistdout/"]
        image = subprocess.run(cmd,capture_output=True,timeout=45)
        if image.returncode or not image.stdout:
            continue
        try:
            return year.group(1), read_grid(image.stdout)
        except ValueError:
            continue  # A tile edge or missing cells cannot support the entire view.
    raise ValueError("No complete 1 m raster tile.")


def from_service(lon,lat):
    # Lock the export to a catalogued 1 m ground survey. Never upsample a
    # coarse regional DEM and present the result as individual garden slopes.
    catalog = json.loads(fetch(
        USGS + "/query", geometry=f"{lon},{lat}", geometryType="esriGeometryPoint",
        inSR=4326, spatialRel="esriSpatialRelIntersects", returnGeometry="false",
        outFields="OBJECTID,title,AcquisitionDate,Category", where="Category=1", f="json"))
    records = [item["attributes"] for item in catalog["features"]]
    candidates = [r for r in records if r.get("Category") == 1 and r.get("AcquisitionDate")
                  and re.match(r"USGS 1 Meter\b", r.get("title") or "", re.I)]
    if not candidates:
        raise ValueError("No dated 1 m model.")
    survey = max(candidates, key=lambda r: r["AcquisitionDate"])
    year = datetime.datetime.fromtimestamp(survey["AcquisitionDate"]/1000, datetime.timezone.utc).year
    bbox = ",".join(extent(lon,lat))
    raster = fetch(
        USGS + "/exportImage", bbox=bbox, bboxSR=3857, imageSR=3857, size=f"{WIDTH},{WIDTH}",
        format="tiff", pixelType="F32", interpolation="RSP_BilinearInterpolation",
        renderingRule=json.dumps({"rasterFunction":"None"}),
        mosaicRule=json.dumps({"mosaicMethod":"esriMosaicLockRaster",
                               "lockRasterIds":[survey["OBJECTID"]]}), f="image")
    return str(year), read_grid(raster)


def elevation(lon,lat):
    if shutil.which("gdalwarp"):
        try:
            return from_tiles(lon,lat)
        except (OSError, ValueError, KeyError, TypeError, subprocess.TimeoutExpired):
            pass
    return from_service(lon,lat)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--point", action="store_true", help="Read verified US longitude,latitude instead")
    args = parser.parse_args()
    value = sys.stdin.readline().strip()
    try:
        if not value:
            raise ValueError("Missing location")
        if args.point:
            lon, lat = map(float, value.split(","))
            region = ""
        else:
            lon, lat, region = locate(value)
        if not (-180 <= lon <= 180 and -85 < lat < 85):
            raise ValueError("Invalid coordinates")
    except Exception:
        sys.exit("No unique US match or geocoder unavailable. Try official local maps or use --quick.")
    site = dict(version=1, region=region, terrain="lookup", top="North", bottom="South")
    try:
        year,grid = elevation(round(lon,6), round(lat,6))
        site["ground"] = dict(source="USGS 3DEP", date=year, unit="m", resolution="1 m ground model", grid=grid)
        center = "map pin" if args.point else "approximate street match"
        site["land"] = f"{WIDTH} m across, centered on the {center}. Property lines and beds are unconfirmed."
    except (OSError, ValueError, KeyError, TypeError, ImportError) as exc:
        # Never print an HTTP exception or query URL containing a location.
        reason = "HTTP " + str(exc.code) if isinstance(exc, urllib.error.HTTPError) else type(exc).__name__
        print(f"No usable USGS grid ({reason}). Check Pillow, local GIS and map coverage. Using a regional start.", file=sys.stderr)
        site["terrain"] = "skip"
    print(json.dumps(site, allow_nan=False))


if __name__ == "__main__":
    main()
