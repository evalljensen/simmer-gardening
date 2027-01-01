# Simmer Gardens

**[Open the private garden shop](https://simmer-garden-shop.rainyflour256.chatgpt.site/)** · Owner sign-in required. Browse by plant form, target a seasonal gap in an atlas bed and save buying priorities and alerts. [Shop source and setup](_shop/README.md) are here. Your saved shop data stays in the private hosted database.

The original garden below remains public. Its existing notebook and shopping decisions stay in that browser. To copy matching PDF guide choices, go to Journal → Back up notebook, then open the private shop → My list → Import garden choices.

**Starting your own garden?** [Start with Astra](https://evalljensen.github.io/simmer-gardening/onboarding/). Send that link to a friend. Astra asks for just the garden address in private chat.

Start at [This month](https://evalljensen.github.io/simmer-gardening/#month) for the next job in this Seattle garden. [Analysis](https://evalljensen.github.io/simmer-gardening/#analysis) explains what to look for in the same month. Open the three-line menu for the rest of the garden. The calendar icon between the arrows returns to the current month in Seattle. Refresh and Note stay at the top. Other pages show a back arrow that restores the previous view in this tab.

## Common scenarios

| I want to… | Where to start | What to expect |
| --- | --- | --- |
| Get one job done | This month → Start here | Required work comes first, followed by planting on hand, main pruning windows and routine checks. Done advances the list. Reopen the group to undo. |
| See what’s happening next month | Next month arrow → Analysis | The date follows you. Pick a bed and open a row for its plants, a full year of estimates and any relevant observations. |
| Decide if the azalea needs a companion | Analysis → Backyard → April or May → Flower colors | Look from the patio and record both plants on the same day. Choose Balance for evidence or Planting plan for possible changes. |
| Check before cutting, feeding or mulching | [Garden care](https://evalljensen.github.io/simmer-gardening/#care) → All | Search for a plant or choose a month. See when to act, how much to use and when to skip. |
| Decide what to buy | Shopping → PDF guides | Tap a cover to see a layout, then save the plants you like. |
| See what fits this month | Shopping → By month | Switch between **Buy** and **Plant**. Use **Filter** to narrow the view to an area, a guide or your lists. |
| Plant a packet bought earlier | This month → Plant & sow | A checked PDF order appears during its planting window in the guide year. The checklist and inventory stay separate. Optional ideas remain outside the count. |
| Find a gap | Analysis → Across the year | Choose an area and select a month in Fragrance or Harvest. Open Ideas and pick a month without an estimate. Guide proposals stay separate from the inventory. |
| Find a specific trait | Encyclopedia → Explore by | Select Edible, Scented or Flower color to get a second filter. The inventory selector keeps references separate from planted entries. |
| Find a plant or a bed | Menu → Garden atlas or Encyclopedia | Choose an area to analyze, or search by plant name for care instructions. |
| Remember a thought or record evidence | Note or Journal → Add observation | Use a note for a wish. Use an observation for a dated sighting, scent or harvest. Export the notebook to move personal records between browsers. |

## From a garden question to a purchase

1. Open [Shopping](https://evalljensen.github.io/simmer-gardening/#buying) → **PDF guides**. Tap a cover, choose a page and look at the layout. Use zoom or **Read as text**. **Close guide** takes you back. **Save PDF** downloads a copy.
2. Find a plant below or beside the page. **Save to list** gives you three choices, **Will buy**, **Maybe** and **Sounds cool**. Tap the list name to move or remove it. Older saves appear in **Maybe**.
3. In **My lists**, review the cost of each group. Tap an area to reopen its layout or the plant name to see suppliers and details. **My lists by month** jumps to a relevant buying or planting month. Switch between **Buy** and **Plant** to see the two schedules.
4. After buying, check **Mark purchased**. If you change your mind, open **Purchased** and uncheck it. A purchased guide item appears under **This month → Plant & sow** in its planting window. Saving, buying and completing a job leave the planted inventory unchanged.
5. Lists stay in this browser. Use **Journal → Back up notebook** to save lists and checks or move them to another browser.

You can also start from [Analysis](https://evalljensen.github.io/simmer-gardening/#analysis). Pick an area and month, expand **Edibles to pick** or **In bloom**, and open **Ideas** to compare a proposed plant with your recorded garden. Save it there or open its PDF first.

For example, [Backyard, page 12](https://evalljensen.github.io/simmer-gardening/#journal/edibles-2027/page/12) proposes four chard plants at marker R. The February order is one $4.99 packet for the backyard and three more plants along the back path. Sow in April for an estimated June–October harvest. The packet appears once in My lists and links to both layouts. Prices and stock in the guides are estimates at publication.

See [the UX review](UX.md) for the navigation decisions and repeatable checks.

## Make your own garden

[Copy the starter message](https://evalljensen.github.io/simmer-gardening/onboarding/) into a private chat with Astra. If Astra already has this repo, just say **Start my garden**. Give an address for a topographic map where data is available, or a town for regional advice. Add a photo or name a plant later. [How setup works](ONBOARDING.md).

### iPhone · Add to Home Screen

Open your own garden site in **Safari**. Tap **Share** (sometimes under **…**), scroll down, then **View More** or **More** if needed → **Add to Home Screen**. Use **Edit Actions** if it’s missing. Turn on **Open as Web App** if offered, check the name and tap **Add**. Open the new icon online once. Back up existing notes in Journal before switching, as Safari and the Home Screen app can use separate storage.

## Run locally

Serve the project directory with a static server.

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Open [Simmer Gardens](http://localhost:8000). No dependency installation or build step is required. The service worker requires HTTPS or localhost. Allow the first visit to finish downloading the offline copy before disconnecting. Wikimedia lookups in the hosted edition require a connection.

With Node 22.12 or later, run the tests and optionally create a self-contained HTML file.

```sh
node tests/garden.test.mjs
node --test tests/onboarding.test.mjs
python3 tests/test_map_garden.py
python3 scripts/starter-kit.py --check
node scripts/portable.mjs ../Simmer-Gardens.html
```

After editing shared app code or onboarding materials, rebuild the small starter ZIP with `python3 scripts/starter-kit.py` before the ZIP check.

Open the resulting HTML in a current browser that supports import maps. The file includes the JSON records, local reference images, any included survey images, styles, and scripts. Automatic online photo searches are disabled in this edition. Browser storage for downloaded files varies by browser and file path.

## Use the plan

- **What’s here** counts distinct plant profiles from the existing inventory plus bulbs recorded as planted. A grouping can cover many individual plants or cultivars. A profile counts once garden-wide and can appear in multiple areas. The herb bed provisionally shares the existing rosemary profile.
- **Balance** shows estimated flower colors by month and height. A dot marks a month with a dated observation. Select a month to see the evidence and any available garden frames. The height breakdown uses measured height first, then the midpoint of the mature range. Missing heights stay separate. **All areas** lets you filter the entire garden by flower color.
- **My vision** holds goals, suggested directions and album studies. In the patio concept, compare four and six trees. The drawing shows relationships only. Actual tree counts, walnut species and safe setbacks need a site check.
- **Planting plan** is the place to test changes. **+ Purchased** adds unplanted purchases. **Full plan** also includes definite intentions and local trials. Unassigned plants count only in the whole garden. An area's planting plan can move a purchased group between eligible locations. Research holds and uncertain stock are excluded.
- **Height & layers** uses mature ranges. Silhouette height represents the range midpoint. Width is illustrative. Look up the listed spread before choosing spacing.
- **Analysis → Across the year** compares eight dimensions for a selected bed or the whole garden. Color, height and texture count distinct groups. Bloom, fragrance, harvest, pollinators and evergreen structure count matching plant profiles. Shading scales within each row. Select a month to see plants, date ranges, exclusions and a link to ideas for that month. In Whole garden, open Compare garden areas to see other beds. The seasonal tables are below the chart.
- **Compare plan** keeps the month and dimension selected. Gold corners identify additions, including a repeated pink flower in an existing color family. Dated flower observations provide evidence for actual overlap. Winter daphne is an optional trial with a toxicity warning. It stays outside the planted inventory.
- **Estimates and evidence** come from separate sources. `traits.js` holds working horticultural estimates for scent, leaf shape, months in leaf, food groups, forage and shelter. `metrics.js` combines them with calendars, measured or estimated heights and foliage persistence. Conditional flower forms and unknowns stay outside the respective counts. These estimates cannot measure canopy cover, insect abundance, scent distance or yield.
- **Journal** accepts pollinator visits, fragrance observations with an optional distance category and harvest weights in ounces. Analytics groups weights by year for the selected month and area. A blank weight leaves the yield unknown. These records never create tasks.
- **This month** opens first. Check off a pruning job once for the whole window. Change which jobs appear using the reminder checkbox in each plant’s guide. Frost, irrigation, moisture and cleanup checks follow Seattle seasons. These are in-app prompts without live weather or camera data.
- **Garden care** opens on **All** for **This month**. Tap a plant to see its care instructions, locations and suppliers. Use the arrows to step through months. Tap the date between them to choose a month, **This month** or **All year**. On a phone, tap the magnifying glass to find a plant. If nothing is scheduled, jump to the next month with matching care. **All** groups work under **Pruning**, **Fertilize**, **Mulch** and **Seasonal care**. Each month starts with the sections collapsed so you can see the counts and a short preview of each. Tap a heading to expand it. Searching for a plant opens matching sections automatically. A plant can have several kinds of work and only counts once in the total. The other icons show one topic at a time. A Calendar link keeps the selected bed until you clear its name. Open a guide for timing cues, limits, technique, sources and care history. The encyclopedia links to the same guides. Tag individual specimens when logging pruning, feeding or mulching.
- **Reading** in the main menu contains twelve original illustrated essays about the plants and places in this garden. April’s bloom dates and August’s shade geometry are illustrative. The home page links directly to the selected month’s essay. The bookshelf credits the known March–May page numbers in Christine Allison’s 1995 edition. Earlier reading notes remain in Journal, including former reading tasks. Saved ideas remain in My vision.
- **Fertilizer** suggests a single review per profile each year. A review can record a decision to skip. Check off the profile once you have considered all its plants. For split applications, follow the product label. Keep the amounts and dates in Journal. The examples link to product information and local suppliers. Check that the label matches your plant and any soil test. Call ahead for availability.
- **Mulch** shows Seattle timing, material and total depth by plant. Top up only where the existing layer is thin. **All year** includes plants to leave clear. Select a row to see placement guidance or log mulch in Journal. The calendar shows the same local windows under **Seasonal care**.
- **Calendar** starts with flowering. The selector beside the title also offers harvest, pruning, care, buying and planting ideas. Flower and harvest windows use existing plants until you turn on **Include plans**.
- **Calendar → Buying** shares orders and lists with [Shopping](https://evalljensen.github.io/simmer-gardening/#buying). **By month** uses the order date for **Buy** and planting dates for **Plant**, including orders made earlier. Use the arrows or tap the month for another month or a full year. **Filter** can narrow the view to your saved choices, an area or a source. A shared pack has one price and purchase check across its areas.
- **Shopping → More → Buying tools** includes the planting schedule, growing methods and bulk price comparison. Check stock and pricing before ordering. **Inventory** holds the original stock records.
- **Journal → [A year of edibles](https://evalljensen.github.io/simmer-gardening/#journal/edibles-2027)** links to the [13-page edible plan](plans/edibles-2027.pdf) for all twelve numbered areas and three dog pen planters. Includes shared packet costs, harvest estimates and planting sketches.
- **Journal → [Notes](https://evalljensen.github.io/simmer-gardening/#journal/notes)** shows dated notes and wishes first. Write a note using the original date, which defaults to today in Seattle. Entries written in the app stay in the current browser alongside observations, placements, growing methods and task checks. Export and import JSON to transfer these choices. Import replaces the local notebook after confirmation. Published notes are stored separately in `data/garden.json`. Wishes never change the planted inventory, survey evidence or shopping tasks.
- **Journal → [All 68 plants by area](https://evalljensen.github.io/simmer-gardening/#journal/winter-by-area)** links to the [five-page PDF](plans/winter-by-area.pdf) with yard photos, proposed layouts, itemized costs and savings at full quantities.
- **Journal → [Winter buying guide](https://evalljensen.github.io/simmer-gardening/#journal/winter-buying)** compares the first 11, original 28 and maximum 68 plants, with price sources, depth, light, space and buying advice for each map letter. Change the calculator’s quantities and prices for local quotes. Changes last until reload. The PDF and CSV keep the original estimates.
- **Journal → [What to buy and when](https://evalljensen.github.io/simmer-gardening/#journal/nursery-guides)** opens the December 20, 2026 planting maps. Select an area for a closer view across seasons, or open, save and print one map per buying season. Each letter marks one proposed plant. Outlined letters are optional. The February order combines the original 28 plants with up to 40 extras. Spring includes the three potted peonies in May. Summer shows each bulb or corm as a dot for fall planting. Check space on site before buying. The December 19 files preserve the original quantities.
- **Journal → [After the crocuses](https://evalljensen.github.io/simmer-gardening/#journal/after-the-crocuses)** opens the December 19, 2026 proposal for the five front areas. Click the entry title to bookmark it. The interactive plan saves its own quantities in this browser. The PDF and CSV preserve the original proposal. Published plans are included with the site and portable edition, separate from personal notebook exports and planted counts.

## Export a journal note

**Note → Save & export this note** downloads just the text, date, type and area as a JSON file. For an existing note, choose **Journal → Export** beside it. For a complete backup use **Journal → Back up notebook**. **Restore backup** accepts the full notebook and replaces local data after confirmation. A personal backup may contain private observations. Keep it outside the repository.

### Optional GitHub pull request

The public app saves locally. It never needs a GitHub token. To publish a chosen note, use Node 22.12 or newer in a trusted local checkout. Start with a local preview and check the wording, area and date.

```sh
node scripts/note-pr.mjs ~/Downloads/garden-note-YYYY-MM-DD.json
```

When you want the note in repository history, use an authenticated GitHub CLI with permission to push branches and open pull requests. Substitute your file path and repository.

```sh
node scripts/note-pr.mjs ~/Downloads/garden-note-YYYY-MM-DD.json --publish OWNER/REPO
```

This creates a branch from the latest `main`, inserts one note in `data/garden.json` and opens a pull request. It rejects full notebooks and duplicate entries. Anyone with repository access can read the branch even before merge. Publishing to a public repository makes the note public immediately. Check the pull request before merging. If GitHub blocks the pull request after the commit, the branch will still exist. The script leaves your local note in place.

## Files and privacy

The JSON in `data/` supplies the inventory. `care.js` and `data/care.json` supply plant guides and reminders. Use one guide per established profile and a unique work type per guide window. Each default reminder is a short cue in `remind`. `design.json` contains suggestions, estimated ranges, area notes and site checks. `garden.js` handles projection and timing. `analysis.js`, `elevation.js`, `planner.js`, `library.js` and `survey.js` render the main views.

The `yard/` directory contains selected garden photos approved for public use. The records in `data/media.json` also support text-only stops and local JPEGs under the ignored `walks/` directory. Keep full videos, location data, private images and album links outside the site. Anything placed in a web server's root or packed into a portable copy is visible to anyone with access. The portable HTML and exported notebook can contain sensitive information.

Bundled plant and landscape examples are Wikimedia Commons references. See the image credit links and `data/credits.json` for individual sources and licenses. Cultivar and flower colour can vary. Icons are from Lucide under the terms in `LICENSE-lucide.txt`.

## Seasonal comparisons

Open **Through time** in the atlas or analysis to compare the same viewpoint on different dates. The four switchback pairs come from handheld walks. Use the slider to compare foliage and structure. The viewpoints are approximate.

Use **Log a bloom** for flowers you see. Enter the area, plant, visit date and flower color for each plant separately. A same-day repeat requires two distinct profiles of the same color in the same area on the same date. The backyard azalea entry has a shortcut for recording peak pink. April and May are estimates until the gardener logs a dated peak.

Use regular survey notes to track the rest of a visit. Use **No blooms seen** with **General note** after checking the whole bed. Two distinct days without flowers prompt a gap review if that month has no recorded blooms. A missing photo or a general survey never implies a gap. The proposed six core and four optional views in `data/garden.json` are a plan for future cameras. The app does not connect to cameras.

The spring order is complete. The quantities bought are retained in `purchased_quantity`. Unknown planted counts remain null. Split locations share one profile. The roadside mix is an area-only description of the existing spring order.

## Garden atlas

[Garden atlas](https://evalljensen.github.io/simmer-gardening/#atlas) includes all 16 areas. Pick a map number or choose a bed in the selector. Four map numbers cover two beds each. Each bed has its own photo where available, plant list, tentative identifications and site notes. **Analyze area** opens seasonal estimates and **Shopping** shows orders for the numbered zone. Use **Map** on a phone to return to the selected pin. **Locations to confirm** groups plants with unknown beds. **Garden-wide records** includes totals that already cover individual beds. **Private terrain map** opens the local atlas controls.

Use **Open private atlas** with the original or updated standalone Simmer Garden Atlas HTML export on HTTPS or localhost. The app checks the export's SHA-256 fingerprint before loading it in a sandboxed frame. The file stays in memory until you close the private atlas or refresh. Keep private exports outside the repository. A revised export needs a new reviewed fingerprint in atlas.js.

## Inspiration

The eight chapters in **Inspiration** include the patio sequences, seasonal studies and separately labeled AI examples. Switch to **Planting ideas** there for the edible almanac. The personal edition can embed local images. In a hosted copy, **Open private photos** loads a local Simmer-Inspiration.json file for the current tab. Closing private photos or reloading clears that selection. The app never adds these references to the garden surveys or notebook.

The optional file is a JSON array of groups. Each group has a title matching a design study and an images array of base64 JPEG strings. Keep this file outside the site root.
