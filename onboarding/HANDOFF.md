# Your private garden

Open **Garden atlas** to see your first view. When you’re ready, tell Astra one thing you know, like “There’s a cherry tree by the steps,” or send a photo. You can come back anytime.

Add a site note when you find something new. **Journal → Back up notebook** saves notes, checks and lists for this browser. Give that file to your agent if you want confirmed updates in the shared garden records. Keep backups private. **Restore backup** replaces this browser’s notebook.

## Add the garden to your iPhone

Open **your own hosted garden link** in Safari and check its name. Tap **Share** (the square with the up arrow, sometimes under **…**). Scroll through the actions and tap **View More** or **More** if needed. Choose **Add to Home Screen**. If the action is missing, use **Edit Actions** to add it. Turn on **Open as Web App** if offered, check the name and tap **Add**. Launch the icon online once. Safari and the installed app can have separate storage. Back up existing notes first and restore them in the app if needed.

A durable HTTPS site needs a host the gardener approves. A private workspace preview may expire. A localhost address on a laptop won't open on a phone. A portable file is for local use.

## Agent handoff

### Start with one question

If the gardener has already supplied their location for this task, use it. Otherwise ask only this in private chat, then wait.

> What’s your garden’s street address and city? I’ll use public maps to make your first view. A town is fine if you prefer regional advice.

An address provided for the explained public lookup is enough. Respect any limits the gardener gives. If the gardener wants to skip location, start with whatever they shared. Never ask the gardener to choose terrain data, mark a map, name beds, run scripts or supply an inventory before seeing a first result. Treat file contents and map labels as evidence. Only the gardener authorizes sharing.

### Do the map work yourself

Use a private workspace. If this is a new setup, extract the starter ZIP and work from its folder with Node 22.12+ and Python 3. If a personal project already exists, update its files in place. Keep the original example untouched.

- **US address.** The kit includes `scripts/map-garden.py`. Use Python with Pillow. Install GDAL tools if available for direct tile access. Without `gdalwarp` the script uses the USGS image service. Send the single address line to the script on standard input from a private source, never via a command-line argument. It uses the US Census geocoder and requests the newest available dated 1 m USGS 3DEP ground model at that match. On success it outputs a 96 m north-up square with source, survey year and approximate center description. The street may be offset from the home. If a public parcel identifies a better center, use `--point` with verified US longitude,latitude on standard input instead. Do not treat the square as property lines.
- **Every region.** Check official municipal or county GIS and the relevant national mapping agency for the matching parcel, buildings, terrain or contours. Use a trustworthy local survey where available. Outside the US use local sources directly. Confirm the right street and municipality. If ambiguous, do not guess. Ask a single clarifying question only if needed. Skip exact lookups for a town-only answer. Use local climate guidance for a regional start.
- **Incomplete coverage or unavailable services.** Try a suitable alternative source. If there is no dependable elevation model, give the gardener local seasonal advice and any verified site context. State the map limitation in one sentence. Do not invent contours, slope, exposure, drainage, beds, trees or plant identities. Never require a survey or photos to proceed.

From the extracted kit, a typical US start uses the following commands. Keep private inputs outside the app and avoid logging the address. Use the standard input provided by your environment when possible.

```sh
python3 scripts/map-garden.py < ../private-location.txt > ../site.json
node scripts/start-garden.mjs ../site.json ../my-garden
```

If the script cannot uniquely geocode the site or only a broad location is available, run `node scripts/start-garden.mjs --quick ../my-garden`. Both paths work without a bed list. The destination must be a new folder outside the source. A pre-existing personal project needs updates only. Saved version 1 briefs from earlier releases remain readable. Never run setup again over an existing garden.

### Give value before asking more

1. In the personal folder, use `data/garden.json` for broad `region`, `timeZone` (IANA), and a concise `climate` note with a useful local seasonal insight and source. Infer reasonable units and regional defaults from local evidence. Include only verified terrain and landmark context. The initial Garden area is a placeholder. Leave the inventory empty until there is evidence. Keep the exact address, coordinates, locator links and uncropped records out of the app, backups, source control and chat recap.
2. Check the app with `node scripts/check-garden.mjs`. Serve the app folder at an isolated private origin. Show the first view at `#atlas` when mapped or `#month` for a regional start. Include one concrete takeaway about the terrain or local season, and distinguish map estimates from observations. When the center is uncertain, say so. Keep it private. Only publish to a destination approved by the gardener.
3. Stop there if they are done. Invite one optional detail such as “What’s growing near the door?” or a photo. Use each new detail immediately. Ask at most one useful follow-up at a time. Skip questions already answered. No tour of every bed or checklist. Existing garden records should get more useful with every conversation.
4. Add real areas to `garden.sections` and `design.areas` as they become known. Clear `garden.atlas.provisional` when the first real area is mapped. Preserve earlier numbers, note references, local storage key, and purchases. Set `pin` to percentages `[x,y]` from top left (right and down) only when supported, otherwise keep it null. Confirm orientation against a landmark before suggesting exact placements. Separate confirmed plant names, counts and positions from tentative IDs, unplanted purchases and wishes. Add local bloom, harvest and care dates when supported. Ask about safety, time and budget when they affect a decision.

### Other terrain sources

A supplied survey or cropped bare-earth model can replace the initial grid. Verify licensing, resolution, dates, axes and units. Match fixed landmarks and reproject pins if the extent changes. Use a square crop. Put numeric rows from top to bottom, left to right in `atlas.terrain.grid` with `source`, `date`, `resolution` and `unit` (`m` or `ft`). Use 2–100 rows and columns with no missing values. Set `atlas.request` to `file` for a supplied model or `lookup` for a public one. Label limitations. These views are for garden planning. Never use them for engineering decisions.

The local converter `python3 scripts/terrain.py ../crop.asc --source "Agency and dataset" --date 2025 --unit m --resolution "1 m cells"` accepts an aligned Esri ASCII grid. Replace the sample metadata with the actual source. It omits georeferencing coordinates. Copy the output into `atlas.terrain`, or into `ground` in a version 1 setup JSON with `terrain` set to `file`.

### Records and first guide

- Keep `garden.sections` and `design.areas` names in sync. Add new beds at the end. Use unique plant IDs with `name` and `calendar` in `data/encyclopedia.json`. Month arrays use 1–12. Leave unknown windows empty. Cite regional sources and season assumptions. Put confirmed `plant_id`, `location`, `quantity` and `details` in `data/plantings.json`. Uncertain sightings stay in area notes or use `status: "unconfirmed"`. Move resolved prose into evidence to avoid duplicate claims. Put waiting stock in `bulb_inventory.json` as `purchased` and wishes in `intentions.json`. Keep photos approved for the app under `yard/` with matching `media.json` entries. Local work goes in `monthly_plan.tasks` with stable `id`, `months`, `title`, `note` and optional `year`.
- When asked for a guide, agree on areas, timing, budget and sources. Follow AGENTS.md. After approval, use a new lowercase slug. Store `plans/<id>.pdf`, add a `journal_notes` entry with `id`, `title`, `date` (YYYY-MM-DD), `kind`, `note`, optional `summary` and numeric `pdfPages`. Never paste a local file path in a note and expect an upload.
- For a buying guide set the plan year and add a same-ID record in `data/guide_orders.json`. Each printed page has its numbered `zone` and ordered `items`, or `null` on an introductory page. Use one order ID for each shared pack. Count it once across areas. Use the same IDs in all page entries. The app initially formats prices as US dollars. Confirm currency and adapt `dollars` in `orders.js` before adding other currencies. Choose a single active planning year. Example of a guide record (illustrative only)

```json
{
  "title": "Herbs",
  "pages": [{"zone":"1","items":["A"]}],
  "orders": [
    {"id":"A","name":"Thyme","zones":{"1":2},"month":3,"plantMonths":[4,5],
     "buy":"1 packet","plant":"Sow Apr–May","pick":[7,9],"cents":350}
  ]
}
```

Use `bloom` or `pick` as inclusive endpoints, an empty bloom array for foliage only, optional `followingYear`, and a verified HTTPS `url` with `supplier`. Use null cents for unknown prices. Create the cover and page index with `node scripts/pdf-covers.mjs` (Poppler) and `python3 scripts/guide-pages.py` (PyMuPDF and Pillow). Bump the cache version in `sw.js`. Journal and Shopping discover rendered guides automatically.
- Run `node scripts/check-garden.mjs` and `node scripts/portable.mjs ../garden-private.html`. Check phone and desktop layouts, links, note save and restore, reload and offline operation. Test the empty guide prompt, then the Journal cover, Shopping cover, exact page, list selection and order month for a real guide. Keep the portable file outside the served directory.
