# Simmer Gardens

A Seattle garden planner for a working plant inventory. Open **Analysis** and choose an area. Select any month for the flowering list, or **All areas** to compare a month across the garden. **Compare a combination** shows only the proposed changes to the planted baseline. Use **Try in full plan** to save those placements in this browser.

## Run locally

Serve the project directory with a static server.

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Open [Simmer Gardens](http://localhost:8000). No dependency installation or build step is required. The service worker requires HTTPS or localhost. Allow the first visit to finish downloading the offline copy before disconnecting. Wikimedia lookups in the hosted edition require a connection.

With Node 22.12 or later, run the tests and optionally create a self-contained HTML file.

```sh
node tests/garden.test.mjs
node scripts/portable.mjs ../Simmer-Gardens.html
```

Open the resulting HTML in a current browser that supports import maps. The file includes the JSON records, local reference images, any included survey images, styles, and scripts. Automatic online photo searches are disabled in this edition. Browser storage for downloaded files varies by browser and file path.

## Use the plan

- **Planted** counts distinct plant profiles from the existing inventory plus bulbs recorded as planted. A grouping can cover many individual plants or cultivars. A profile counts once garden-wide and can appear in multiple areas. The herb bed provisionally shares the existing rosemary profile.
- **+ Purchased** adds unplanted purchases. **Full plan** also includes definite intentions and local trials. Unassigned plants count only in the whole garden. An area's planting plan can move a purchased group between eligible locations. Research holds and uncertain stock are excluded.
- **Height & layers** uses mature ranges. Silhouette height represents the range midpoint. Width is illustrative. Look up the listed spread before choosing spacing.
- **Seasons** shows estimated bloom, colour, harvest and foliage. Two profiles with the same month may flower at different times within it. Empty cells indicate missing windows. Validate overlap, light, moisture, safety, mature dimensions and exact varieties on site.
- **Calendar** includes seeds, starts, planting and care. Choose growing methods for monthly reminders. **Shopping** orders reminders by the next purchase window. A nursery listing is a lead. Stock and discounts are unverified. The bulk calculator uses entered totals.
- **Journal** saves observations, placements, growing methods and task checks in the current browser. Export and import JSON to transfer these choices. Import replaces the local notebook after confirmation. Inventory records remain unchanged.

## Files and privacy

The JSON in `data/` supplies the inventory. `design.json` contains suggestions, estimated ranges, area notes and site checks. `garden.js` handles projection and timing. `analysis.js`, `elevation.js`, `planner.js`, `library.js` and `survey.js` render the main views.

The `yard/` directory contains selected garden photos approved for public use. The records in `data/media.json` also support text-only stops and local JPEGs under the ignored `walks/` directory. Keep full videos, location data, private images and album links outside the site. Anything placed in a web server's root or packed into a portable copy is visible to anyone with access. The portable HTML and exported notebook can contain sensitive information.

Bundled plant and landscape examples are Wikimedia Commons references. See the image credit links and `data/credits.json` for individual sources and licenses. Cultivar and flower colour can vary. Icons are from Lucide under the terms in `LICENSE-lucide.txt`.

## Seasonal comparisons

Open **Through time** in the atlas or analysis to compare the same viewpoint on different dates. The four switchback pairs come from handheld walks. Use the slider to compare foliage and structure. The viewpoints are approximate.

Use **Log a bloom** for flowers you see. Use **No blooms seen** with **General note** after checking the whole bed. Two distinct days without flowers prompt a gap review if that month has no recorded blooms. A missing photo or a general survey never implies a gap. The proposed six core and four optional views in `data/garden.json` are a plan for future cameras. The app does not connect to cameras.

The spring order is complete. The quantities bought are retained in `purchased_quantity`. Unknown planted counts remain null. Split locations share one profile. The roadside mix is an area-only description of the existing spring order.

## Garden atlas

Select a numbered area to see reference photography, planting guidance and projected flowering counts. Choose a month to open the analysis. The public diagram is schematic.

Use **Open private atlas** with the original or updated standalone Simmer Garden Atlas HTML export on HTTPS or localhost. The app checks the export's SHA-256 fingerprint before loading it in a sandboxed frame. The file stays in memory until you close the private atlas or refresh. Keep private exports outside the repository. A revised export needs a new reviewed fingerprint in atlas.js.
