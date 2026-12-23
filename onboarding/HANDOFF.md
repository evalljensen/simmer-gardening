# Your private garden

This is a separate starter app. Open **Garden atlas** to review the numbered beds. Select an area by name if it has no pin. The sketch shows approximate positions. A plus sign on a pin means several areas share it. Tap again to cycle through them.

Add a site note when you find something new. **Journal → Back up notebook** saves notes, checks and lists for this browser. Give that file to your agent if you want confirmed updates in the shared garden records. Keep backups private. **Restore backup** replaces this browser’s notebook.

## Add the garden to your iPhone

Open **your own hosted garden link** in Safari and check its name. Tap **Share** (the square with the up arrow, sometimes under **…**). Scroll through the actions and tap **View More** or **More** if needed. Choose **Add to Home Screen**. If the action is missing, use **Edit Actions** to add it. Turn on **Open as Web App** if offered, check the name and tap **Add**. Launch the icon online once. Safari and the installed app can have separate storage. Back up existing notes first and restore them in the app if needed.

A durable HTTPS site needs a host the gardener approves. A private workspace preview may expire. A localhost address on a laptop won't open on a phone. The downloaded worksheet and portable file are for setup and local use.

## Agent handoff

Start here on every update. Keep this copy private. Serve only the app directory on a dedicated local origin with `python3 -m http.server 3015 --bind 127.0.0.1`. Never serve raw surveys, intake files, source images with metadata or notebook backups. Keep those outside the served directory. Keep the source repository untouched.

1. Review `data/garden.json`. Confirm the broad region, units, currency, hemisphere, local time zone (set `timeZone` to an IANA name, blank uses device time), safety needs and first goal. Use evidence from this gardener only. Ask one useful question at a time. Start with what’s already growing.
2. Follow **Terrain** below. Show the gardener the map, ask which way they face and confirm one pair of landmarks before using the map for placements. Confirm left/right, slope and unmapped beds. Preserve area numbers across future edits.
3. Visit each numbered area. Ask what trees, shrubs, bulbs, ground covers, herbs, edibles and pots are present. Record counts, approximate mature sizes, colors, dates and positions relative to landmarks when known. Ask about shade, soil, summer water and drainage. Invite labeled wide photos and close-ups. Ask what is uncertain, removed, gifted, still in a package, or only a wish. Skip answered questions. Check for unmapped pots, side yards, outbuildings and other areas at the end.
4. Report back confirmed plants, open questions and proposals separately. The exported area answers are prose. Turn supported observations into records as described below, retaining uncertain details as questions. Do not infer identities, counts or dates from a shopping list. Show a first working bed and keep the interview moving without requiring the whole yard.
5. Test all visible routes. Give a private preview, a list of unknowns and an explanation of how to add the next area. The starter includes This month, Analysis, Calendar, Shopping, Garden atlas and Journal. More specialized features in the original project contain example-specific assumptions. Adapt and test them to this owner before enabling any of them. A source or portable copy still contains shared example code. Review files and location clues before any approved sharing.

### Terrain

Use `garden.atlas.request`. For `skip` or `sketch` work from the owner’s description only. For `file` ask for the map, units, north arrow, date, and one known length. For `lookup` ask privately for a map pin or parcel reference and permission to use public mapping services. Do not infer an address from a region. With permission, actually check the local government parcel viewer and open GIS, elevation or LiDAR catalog. In the US, also check USGS 3DEP. Prefer recent high-resolution bare-earth models or surveyed contours. Check coverage, date, licensing, horizontal and vertical units and datum. A parcel outline or aerial photograph alone cannot establish grade.

Match two stable landmarks and orient the crop to the sketch. Check for reversed axes and align bed centers as `[x,y]` percentages from top left (right and down). Leave unknown positions `null`. Never invent numeric grades. If only a coarse model is available, keep the sketch, report what was checked and ask for an on-site measurement. Keep actual coordinates, address, full source links with parcel identifiers and uncropped imagery outside the app.

For a suitable elevation raster, clip to the mapped area, remove no-data margins, rotate to the confirmed top, and sample a rectangular grid (2–100 rows and columns, no finer than source resolution). Set `atlas.terrain` in `data/garden.json`. Use `source` (agency and dataset), `date` (survey year), `resolution` (such as “1 m cells”), `unit` (`m` or `ft`), and `grid` (numeric rows from the top landmark down, each left to right). Use a square map extent or document distortion. The app renders a shaded elevation view and a central ground profile. Check high and low points against the walk. Label limits, particularly walls and drains. This is planning context, never an engineering survey.

You can convert an already aligned Esri ASCII ground grid locally with `python3 scripts/terrain.py ../crop.asc --source "Agency and dataset" --date 2025 --unit m --resolution "1 m cells"`. Replace the example metadata with the actual source. Check the output and put the printed JSON under `atlas.terrain`. It omits georeferencing coordinates and rejects missing values.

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
