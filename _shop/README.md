# Simmer Garden Shop

This companion for the Seattle garden runs as an owner-private ChatGPT Site. Keep the original garden and its illustrated plans as the public reference. Live shopping records, preferences and notification subscriptions reside in the private Site's D1 database. GitHub tracks source and already public garden material. GitHub Pages cannot run this backend.

## Shopping

1. In Discover, type a plant name or “Let’s get saffron.” Review the item, quantity, area, timing and priority. Saving does not order anything. An unlisted plant can be added by name, form and month.
2. Pick an atlas area and a buying month, or use Tailor picks to target a bloom, color, height, scent or harvest in a particular month. My garden links seasonal cells to suggestions. A zero indicates no recorded evidence. The catalog uses planned areas and guide prices. Verify the cultivar, site fit, safety, price and stock with the nursery before ordering.
3. My list groups Will buy, Maybe, Sounds cool and Purchased. Mark bought to silence reminders. Use Edit to undo or change priority. Inventory is separate.
4. To bring over existing local shopping decisions, use Journal → Back up notebook in the older garden, then My list → Import garden choices here. Review matched guide lines. Notes and other records stay local. Existing shop entries are preserved. Export list downloads a readable JSON snapshot.
5. Turn on notifications via the bell on each device. On iPhone use Safari → Share → View More → Add to Home Screen, launch the icon, sign in and enable notifications. The device receives generic buying-window alerts without plant names. The scheduled check requires private Site service access. It does not monitor retailer stock.

## Maintaining this app

Node 24, npm ci, npm run build, npm test. The test suite exercises a bundled Worker, an in-memory SQLite substitute for D1, DOM controls and encrypted notifications against a simulated push service. scripts/dev.mjs is for isolated local development only. It supplies a mock identity and must never be exposed to the internet. Run npm run build before starting it.

To refresh reference data run node scripts/sync.mjs /path/to/garden and review the diff, including light, safety, names, color mappings, image attribution and pack estimates. Keep guide IDs stable. The GitHub copy uses an empty seed.json. Never add private records or service credentials there. The private site's first-use seed is only for a new list, never a replacement for the database.

Only deploy this Worker behind an owner-private Sites boundary that authenticates visitors, strips caller identity headers and supplies the verified Site user ID. Provide .openai/hosting.json for your own private Site with project_id, d1 binding DB, r2 null and capabilities containing mcp. Run the schema migrations in drizzle in order. Keep a private Site private. The internal reminder job relies on that boundary. Never serve the Worker directly as public HTTP. The public garden does not share sessions or browser storage with this shop.

The private Site plugin supports browse_plants, shopping_list and save_plant. Only save on explicit intent. When ambiguous, show varieties or ask for the missing detail. Check the saved choice before changing it. Never treat a view, recommendation or a plant already growing as a purchase. No payment or automatic checkout is implemented.

For the daily check, retrieve the current owner-private Site with Sites get_site. Verify it is still private. Use its current service credential only as OAI-Sites-Authorization Bearer to that exact live origin. POST JSON {"action":"check-buying-windows"} to /api/run-reminders with no redirect following, no browser Origin and no user impersonation. Keep credentials out of logs and files. Check the counts of devices, sent, failed and expired. One retry on a transport error is safe. The writer suppresses repeats per device and window. No redeploy is needed.

Media credits and original licenses are in catalogue/credits.json and on product details. Images were resized and converted to WebP. The first two poppy illustrations are labeled. See web/LICENSE-lucide.txt and web/LICENSE-pushforge.txt.
