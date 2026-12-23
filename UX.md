# Simmer Gardens UX review

The first question on a garden walk is “What should I do now?” The next is “What in my garden suggests that?” The [common scenarios in the README](README.md#common-scenarios) are a short route finder.

## Decisions by screen

| Where | What made it difficult | Current behavior |
| --- | --- | --- |
| Navigation | Nine destinations occupied three rows on a phone. | This month and Analysis share shortcuts. The other seven destinations use a single header with Back, Refresh and Note. The menu groups destinations by purpose. The calendar icon restores the current month. |
| This month | A previous planting milestone competed with current jobs. The order of entire sections changed by month. | One next job, three persistent checklist groups and two separate decisions. The completed bulb history lives in Inventory and Atlas. Checks can be reversed within their group. |
| Analysis | Opening a bed could jump to its busiest month. Several layers of tabs obscured the plants behind each number. | Start with the selected month. Pick a bed and expand one measure. Its twelve bars change the month. The View selector keeps balance, year, layers, inventory, photo history, area comparisons and design options available. |
| Garden care | A general calendar range could look like an instruction to cut or feed. | A rose reminder leads to the guide and its bud and frost cues. Mark it done once for the whole window. Feeding reviews are independent and may end with no fertilizer. |
| Calendar and Shopping | Buying a packet and sowing it can be months apart. | Both screens share order checks. A guide purchase can appear once in Plant & sow in its planting window, with the split by zone. Checking off a job leaves the planted inventory unchanged. |
| Garden atlas | The photo grid repeated the bed selector and tapping a bar unexpectedly changed screens. | The map and selector update the same bed in place. Show recorded plants separately from tentative ones. Analyze area keeps the selected month. The Map button returns to the selected pin on a phone. |
| Encyclopedia and Inspiration | A plausible addition can look like an existing plant. | Search the encyclopedia for profiles. Use Inspiration, My vision or Planting plan to explore an addition. Monthly estimates count existing inventory. |
| Journal | A quick thought and a measured observation serve different purposes. | Note opens a dated thought or wish. Use an observation for flowers, fragrance, harvest weight or visits. The Journal retains clickable page previews for its PDF guides. |

## Walk through the decisions

1. **I have a few minutes outside.** Open This month. Follow the short cue, check Details or the pruning guide, then mark the job done. Open its checklist group and uncheck it to correct a mistake. Required work takes precedence, followed by on-hand planting and main pruning windows, then recurring checks. The order uses the saved calendar. It cannot detect today's weather.
2. **I want to know if the backyard needs pink.** Select April and Backyard in Analysis. Expand Flower colors. Check the azalea and dogwood from one spot, log the plants separately with their actual dates, and mark the azalea’s peak. The plan can compare a lower pink layer. A shared month cannot establish simultaneous bloom.
3. **I’m at the nursery.** Open Shopping from the month. Under **Filter**, pick a guide or area. Expand the plant name for a supplier or purchase check. A single purchase covers all the zones on that line. For the 2027 cucumber order, April is for buying and June is the estimated sowing window. The task covers the patio and dog pen together. Check soil temperature before sowing.
4. **I’m comparing months.** Use the arrows through December and January. The year should roll over while the arrows, job panel, group summaries and decisions stay in place. Switch to Analysis and confirm the same month. The calendar icon restores Seattle’s current month.
5. **I want to learn or remember something.** Open the monthly reading, or Garden care → Reading. Save a thought with Note. For an observation that should inform Analysis, use the relevant measure or Journal → Add observation. Export before switching devices.

6. **I want a fragrant winter.** In Across the year, tap February in Fragrance. Look for scented blossom separately from aromatic leaves. A missing window means the inventory needs checking. Open Ideas for a test or a planting trial in that area.
7. **I need to retrace my steps.** Open Shopping under Decisions, select a zone, then open a PDF entry. Go back twice. The zone filter, checklist, month and scroll position should return. Nested profiles and care guides have a separate Back button.
8. **I want to share one thought.** Save and export one note. Check the four fields before sharing. The optional pull request helper runs outside the public app. Keep full notebook backups private.
9. **I want to think it over.** In Shopping, open the Edibles PDF and find a plant. Save it to Sounds cool, then move it to Maybe and Will buy. My lists should count it once. My lists by month should open a month with the saved order. Check that returning from a layout restores the list.
10. **Is this PDF suggestion worth buying?** Open Backyard in July and expand Edibles to pick. Open Ideas, then the chard layout. Close the guide and save the packet from Ideas. My lists should show one order with links to pages 8 and 12. In February 2027 that saved choice should appear under Decisions. Marking the order purchased should add one April planting job and leave planted totals unchanged.

## Checks for future changes

- Run `node tests/garden.test.mjs`. Check the website and a new build from `node scripts/portable.mjs`.
- At 320, 390, 768 and 1280 pixels, verify the menu opens and closes by keyboard and touch, long names wrap or remain available on expansion, and no page scrolls sideways.
- Test quiet and busy months with the checklist collapsed. Compare the positions of the date controls, next action, checklist and decisions. Opening a group should reveal its details in place. Marking a job should preserve the open group.
- Check that a February rose completion persists in March, a feeding review can be skipped and an optional wish never counts as a required job. Check that a trial stays out of planted totals.
- Follow links to the atlas, a specific journal PDF, a care guide and a filtered buying list. Check browser Back, reload, offline operation after installation, and local notebook persistence.

These are interface and data checks. Actual bloom overlap, scent range, yields and safe pruning conditions still need observations in the garden.

## First garden checks

- Follow the start link at 320 px. Check that copying works, the manual fallback is readable, and the page collects no address. In a new chat, the agent should ask for the address only. No bed details are needed for the first view.
- Extract only the starter ZIP. Run the map and regional starts in onboarding/HANDOFF.md. Verify the destination rejects reuse and a clean browser shows the new name, private beds, empty guides and its own notebook.
- Confirm the sketch never shows invented heights. With a cropped test grid verify the gradient, middle profile, high/low values and attribution. Try a grid with missing heights and check it stays a sketch.
- Open Shopping → PDF guides in a blank project. Copy the prompt. Add an approved guide using the new README, render it and confirm both covers, exact bed links, split pack, purchase and planting months. Check offline and portable copies.
- Check the iPhone installation help on the start page and in the app menu. On a phone, launch the correct hosted site from the Home Screen after installation. Verify notebook backup before switching storage contexts.
