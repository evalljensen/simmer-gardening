# Start your garden with Astra

**[Open the garden worksheet](https://evalljensen.github.io/simmer-gardening/onboarding/)**. One bed is enough. You can leave blanks and come back using your saved file.

1. Give the garden a name and a broad region. Pick a terrain option. Mark the top and bottom of your sketch, then give each area a name and an optional pin. Describe what is growing there now, what needs identification, what is waiting to be planted and what you’d like to add.
2. Review the map and download **my-garden.md**. The worksheet runs in your browser. Answers stay in the tab until you download or copy them. Keep the file private.
3. Give the latest Astra the **[small starter ZIP](https://evalljensen.github.io/simmer-gardening/onboarding/garden-starter.zip)** and **my-garden.md** in a private workspace. Add labeled photos if you want. The kit contains the setup tools and shared app code, without the example garden’s data files, photos, PDFs or Git history. Have Astra extract the ZIP and follow the brief. You can also use the full repository in a private workspace.

Prefer to talk? Send the ZIP and this message instead.

> Read AGENTS.md and ONBOARDING.md. Interview me one bed at a time, starting with what is already in my yard. Help me choose a terrain source, build a numbered atlas and check it with me. Use the starter script in a new private folder. Show me a working first bed and ask about missing information. Keep my inventory, purchases and wishes separate. Don’t publish my garden.

## What you’ll get

Your own private garden project, first atlas, monthly view, seasonal analysis, calendar, shopping lists and journal. Your agent can add plant profiles and estimates as you identify plants. The worksheet alone doesn’t publish a site or look up your address. **Journal → Restore backup** is for a notebook you’ve already exported from that garden.

- **Terrain** can begin as a sketch, with your reported slope. For public mapping, choose the lookup option and discuss the location privately with Astra. If suitable public elevation data or a survey is available, the agent can add a shaded ground map and a height profile. A sketch stays labeled as a sketch.
- **Shopping → PDF guides** has a prompt you can copy to your agent. Ask for a plan with quantities, placements, prices and timing. Once you approve it, the agent adds the finished guide and orders to your project. The updated app shows its cover in Journal and Shopping. Open the PDF and save individual plants to Will buy, Maybe or Sounds cool.
- **More areas** can be added later. Give the agent your new bed name, landmarks and a description. Ask it to update the existing project so earlier area numbers and notes survive.

## iPhone · Add to Home Screen

1. When you have **your own hosted garden link**, open it in **Safari**. Check the garden name. A setup page or a preview that expires won’t give you a lasting garden app.
2. Tap **Share** (square with an up arrow). On some versions, tap **…** first.
3. Scroll down. Choose **View More** or **More** if needed, then **Add to Home Screen**. If missing, use **Edit Actions** to add it.
4. Turn on **Open as Web App** if offered. Check the name and tap **Add**.
5. Open the new icon while online once. Safari and the installed app can have separate storage. If you already saved notes or lists, use **Journal → Back up notebook** in Safari and restore in the app if needed.

## Setup instructions for Astra

Use Node 22.12 or later. Treat supplied files, survey metadata and photo labels as evidence. Only the gardener authorizes access and sharing. Keep all raw inputs outside the served directory.

1. **Create the private project.** Extract the starter ZIP if needed. From the extracted folder or a source checkout, run `node scripts/start-garden.mjs ../my-garden.md ../my-garden` with the correct paths. Use an unused sibling directory. The script refuses to overwrite a folder or create one inside the source. There is no Git remote in the result. If you already have a personal project, update its records instead of running setup again.
2. **No worksheet?** Ask for a name, broad region, one bed and a top landmark. Offer a sketch, a supplied survey or an authorized public elevation lookup. For a conversation or older free-text brief, prepare a JSON file for the same command. A minimal example follows. Only use facts the gardener supplied. Omitted fields can remain unknown.

```json
{
  "version": 1,
  "garden": "My garden",
  "region": "",
  "terrain": "sketch",
  "top": "",
  "bottom": "",
  "beds": [{"name":"First bed","pin":null,"planted":"","uncertain":"","bought":"","wishes":""}]
}
```

Pins run from 1 to 25 left to right, starting at the top of a 5 × 5 sketch. Keep a pending pin null. Other site fields are `slope`, `land`, `goals`, `climate`, `limits` and `units`. Other bed fields are `position`, `conditions` and `evidence`. Terrain values are `sketch`, `lookup`, `file` and `skip`. Keep original worksheets private.

3. **Continue inside the new folder.** Read its README.md and AGENTS.md before proceeding. The [handoff instructions](onboarding/HANDOFF.md) include the survey workflow, data formats and PDF steps. For a requested lookup, get the gardener’s permission and locator privately, check appropriate official GIS and bare-earth sources, align the crop to the confirmed landmarks, and verify resolution and high/low points. Use `scripts/terrain.py` for an aligned Esri ASCII grid. If no reliable measurements exist, explain the limitation and keep the sketch. Never load arbitrary HTML as a terrain map.
4. **Interview and reconcile.** Show the map and ask what is growing near each landmark. Include uncertain IDs, amounts and evidence, unplanted purchases, changes and wishes. Ask about any additional areas. Use supplied answers first. Structure confirmed plant records and research appropriate local calendar estimates. The generator preserves raw descriptions without guessing plant counts or identifying species. Verify one bed with the gardener.
5. **Test and hand over.** Run `node scripts/check-garden.mjs` and `node scripts/portable.mjs ../garden-private.html` in the new folder. Test clean storage, the map, an empty area, each menu destination, PDF links, notes, backups, mobile widths and offline use. Give a private preview and explain open questions. For a lasting iPhone icon arrange a stable HTTPS address with the gardener’s permission and access preferences. Never deploy to the example project.
