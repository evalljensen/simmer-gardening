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

For an approved PDF-only Journal entry, use a dated note with a stable ID and numeric `pdfPages`, place the file at `plans/<id>.pdf`, and update the service worker cache and file list. Verify the Journal deep link, PDF and portable build. Preserve prior guides and dates.
