# First setup

When someone wants their own garden, start a private conversation. If they already shared the location for this purpose, use it. Otherwise the first reply should be just this question and its short explanation.

> What’s your garden’s street address and city? I’ll use public maps to make your first view. A town is fine if you prefer regional advice.

Follow [the map-first instructions](onboarding/HANDOFF.md) yourself. Do the lookup, create a private project and show a useful first view before inviting any extra detail. No intake form, bed list, survey or setup chores. If the location is ambiguous, ask only what resolves the match. Let the gardener return with a photo, a plant or a correction whenever they like. Update the same project over time. Never put the street address or coordinates in the app or publish without permission. The preferences below belong to the example garden only.

For changes to shared code or setup docs in the source repository, run `node --test tests/onboarding.test.mjs`. Rebuild `onboarding/garden-starter.zip` with `python3 scripts/starter-kit.py` and run it again with `--check`. Keep the kit free of data, garden media, plans and credentials.

# Private shopping

When the gardener explicitly says “let’s get” a plant, use their connected private garden shop to look up the plant and check their list. Confirm ambiguous varieties, quantities or timing. Save the chosen item as Will buy with a window reminder unless they specify otherwise. Report the source, timing and saved status. Keep casual interest separate from a decision. Never order, pay, publish a wish, or mark planted as part of saving. If no tool is available and garden.private_shop is configured, link to its #want/ fragment followed by the URL-encoded plant name. The link opens a review, so make clear the item is unsaved. Never put a private list, addresses, service credentials or push keys in Git. For the example app see _shop/README.md.

# Garden journal

When the gardener mentions a new wish for the garden or a preference about plants or suppliers, offer a short first-person journal entry in chat. Include the date of the original statement in Seattle time and ask if they want it in the public app. An explicit request to add the note is already confirmation.

Save approved entries in `data/garden.json` under `journal_notes` with a unique linkable ID. Preserve the original date when recording something later. Keep wishes separate from observations, purchases, tasks and planted inventory.

## Planting and buying guides

Use [the 68-plant area guide](plans/winter-by-area.pdf) as the visual reference for future planting and shopping PDFs. Default to one consistent page per atlas area, even for a single plant. For overflow, repeat the template and clearly identify the continuation. Use the same order on every page.

1. Show the atlas number, area name, proposed plant count and full area price. Pair an approved photo of that area with a separate proposed layout oriented to real landmarks. Key one marker per proposed plant to the item rows. Label approximations and distinguish existing plants.
2. Explain where to plant relative to the paths, light, water and existing roots. Use the same columns throughout for plant, placement, full cost and ways to save. Include a credited plant photo, cultivar, season, spacing, size sold, quantity × unit price, line total and clickable supplier for each item.
3. Put cheaper alternatives beside each plant. Prioritize quality and low effort. Compare smaller containers, bulbs or corms, bare roots, divisions, cuttings or seed where appropriate. Give sources, prices, timing, effort and time to fill or flower. Flag stock limits, substitutions and unverified prices. Check Brent & Becky’s first for bulbs.
4. Repeat area and whole-garden counts, original cost, lower estimate and savings in the same position. Compare identical quantities and varieties. Preserve the full requested planting density when asked to save money. Keep smaller orders, deferrals, unconfirmed substitutions, seeds and potential propagation separate from like-for-like savings. State price assumptions and exclusions. Keep separate seasonal orders outside the current total.
5. Before delivery, count map markers against each line, reconcile the sums across areas, render every page and check text, photos and links. Keep plans separate from actual purchases and plantings.

For an approved PDF-only Journal entry, use a dated note with a stable ID and numeric `pdfPages`, place the file at `plans/<id>.pdf`, and update the service worker cache and file list. Always show the PDF’s first page beside its entry. Run `node scripts/pdf-covers.mjs` with Poppler installed whenever a PDF changes, include the resulting `plans/covers/<id>.jpg`, and bump the service worker cache. Verify the Journal deep link, clickable cover, PDF and portable build. Preserve prior guides and dates.

Run `python scripts/guide-pages.py` with PyMuPDF and Pillow after changing a PDF. Include `data/guide_pages.json` and its `plans/pages/` images. For new guides put a `pages` array of numbered zones and printed order IDs in `data/guide_orders.json` as described in [the handoff](onboarding/HANDOFF.md). Existing fixed layouts remain in `orders.js`. Check both the PDF button and cover, page navigation and Close guide, including a direct link to `#journal/<id>/page/<number>`.

## Shopping from guides

When adding a buying PDF, include its proposed order lines in `data/guide_orders.json` under the journal ID. Use stable item IDs, order month (1–12), planting window, pack size, full order cost in cents when known, supplier links where available and a count per atlas zone. A shared pack has one order and a split across zones. Superseded quantities belong in the earlier guide only. Record estimated `bloom` or `pick` months as an inclusive start and end, using an empty bloom array for foliage only. Check that Analysis suggests the right month and bed, that Save to list works for Will buy, Maybe and Sounds cool independently of the purchase checkbox, and that Buying links back to each relevant page. Include the cover in Shopping → PDF guides and verify the Buy and Plant months separately. Flag alternatives, restocks and estimates. Reconcile counts and prices against the guide, include explicit planting months and existing plant IDs where applicable, test the shared Buying view from Calendar and Shopping and preserve the distinction between proposed, purchased and planted.
