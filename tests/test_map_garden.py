"""Offline checks for the private address and topography handoff."""
import io
import json
import runpy
import sys
import unittest
from contextlib import redirect_stderr, redirect_stdout
from pathlib import Path
from unittest.mock import patch


main = runpy.run_path(str(Path(__file__).resolve().parents[1] / "scripts/map-garden.py"))["main"]
mapper = main.__globals__
address = "44 Sample Road, Sampletown, OR"
point = {"coordinates": {"x": -123.4567, "y": 44.5678},
         "addressComponents": {"city": "SAMPLETOWN", "state": "OR"}}


def matches(*results):
    return json.dumps({"result": {"addressMatches": results}})


class MapGarden(unittest.TestCase):
    def run_lookup(self, response, elevation, value=address, args=()):
        out, err = io.StringIO(), io.StringIO()

        def fetch(url, **params):
            self.assertEqual(url, mapper["CENSUS"])
            self.assertEqual(params["address"], address)
            return response

        with patch.dict(mapper, fetch=fetch, elevation=elevation), \
                patch.object(sys, "argv", ["map-garden.py", *args]), \
                patch.object(sys, "stdin", io.StringIO(value)), redirect_stdout(out), redirect_stderr(err):
            main()
        for private in ("Sample Road", "-123.4567", "44.5678"):
            self.assertNotIn(private, out.getvalue() + err.getvalue())
        return json.loads(out.getvalue()), err.getvalue()

    def test_approximate_address_and_verified_point(self):
        def elevation(lon, lat):
            self.assertEqual((lon, lat), (-123.4567, 44.5678))
            return "2025", [[21, 22], [20, 19]]

        site, err = self.run_lookup(matches(point), elevation)
        self.assertFalse(err)
        self.assertEqual(site["region"], "Sampletown, OR")
        self.assertIn("approximate street match", site["land"])
        self.assertEqual(site["ground"]["grid"], [[21, 22], [20, 19]])
        pin, _ = self.run_lookup(None, elevation, "-123.4567,44.5678", ["--point"])
        self.assertIn("map pin", pin["land"])

    def test_ambiguity_and_missing_coverage(self):
        def unavailable(*_):
            raise OSError("Could not download -123.4567,44.5678")

        for response in (matches(), matches(point, point)):
            with self.assertRaisesRegex(SystemExit, "No unique US match"):
                self.run_lookup(response, unavailable)
        site, err = self.run_lookup(matches(point), unavailable)
        self.assertEqual(site["terrain"], "skip")
        self.assertNotIn("ground", site)
        self.assertIn("regional start", err)

    def test_service_uses_only_a_dated_one_meter_surface(self):
        def record(name, timestamp, oid):
            return {"attributes": {"title": name, "Category": 1, "AcquisitionDate": timestamp, "OBJECTID": oid}}

        items = [record("USGS 10 Meter", 1735689600000, 1), record("USGS 1 Meter", None, 2)]
        def fetch(url, **params):
            if url.endswith("/query"):
                return json.dumps({"features": items})
            self.assertTrue(url.endswith("/exportImage"))
            self.assertEqual(json.loads(params["mosaicRule"])["lockRasterIds"], [3])
            self.assertEqual(params["size"], "96,96")
            return b"terrain"

        with patch.dict(mapper, fetch=fetch, read_grid=lambda blob: [[1, 2], [2, 3]]):
            with self.assertRaisesRegex(ValueError, "No dated"):
                mapper["from_service"](-123, 44)
            items.append(record("USGS 1 Meter Test", 1704067200000, 3))
            self.assertEqual(mapper["from_service"](-123, 44)[0], "2024")


if __name__ == "__main__":
    unittest.main()
