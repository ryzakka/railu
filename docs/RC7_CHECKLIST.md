# Rail U 1.0 RC7 — UI & Game Experience

RC7 is cumulative from RC6. No save-schema change, no Supabase migration, no new npm dependencies. Existing `.env.local` retained. Use the same browser origin, account and slot. Back up your project and saves first; avoid simultaneous tabs using one slot.

## Changes
- HUD: station identity, money, reputation, clock, weather icon, contextual information button; dynamically measured header and footer offsets. Desktop/landscape side panel and portrait bottom panel. On compact widths five primary navigation buttons plus More, expanding six secondary actions. Panels use scrollable tabs and larger inputs; focused controls in progression/passenger panels are protected from automatic refresh. Menu and panels use supplied pixel UI assets.
- Construction catalog: search combines category filter and asset name; cards show price and footprint. Existing actions remain intact.
- Title screen: textured station facade, platform, moving train; local slot preview shows name, level and day (not a cloud availability check).
- Seven-step bilingual manager guide (first entry on each device, finish/skip remembered); accessible from menu or HUD. Dialog uses supplied platform-officer portrait. Guide is informational, not a task-completion tutorial. Opening a guide/settings/information dialog pauses simulation and restores prior speed when dismissed.
- Information center displays weather, full bins, low money and cumulative missed passengers (not just new incidents); badge counts alert categories, not individuals. No automatic disruptive event popups.
- Device preferences: background music, button sound, volume, weather/night overlay, interface motion, large text and keyboard shortcuts. Music and button effects default off. Audio uses an original synthesized 17.6-second loop and synthesized click, not existing copyrighted music. User interaction required by browser for playback. Language selection remains in main menu; existing partial localization is not full translation. Graphic options do not alter economic simulation or weather effects on NPCs.
- PWA cache version updated; audio is cacheable as a same-origin public asset. No private API responses cached.

## Install / test
Node.js 22+; in folder containing package.json:
```
npm install
npm audit
npm test
npm run build
npm run dev
```
No need to run SQL again on configured Supabase. Keep the generated package-lock.json. No lockfile generated here because package cache is missing dependencies.

## Browser checklist (run on actual game)
1. Desktop: confirm menu and moving train, local slot summary and sign-in; continue existing RC6 save. Check header, clock and all footer actions.
2. Tutorial: first launch opens guide; Next/Back/Skip/Finish; ensure time pauses and prior speed restores, guide reopens manually and completion persists on reload.
3. Settings: toggle large text, visual weather, keyboard shortcuts, interface animation, music, sound; move volume and reload. Music should only play after interaction. Check disabling music and hiding tab pauses it. Do not expect weather simulation to stop when visual effects are disabled.
4. Catalog: search for a known facility, combine with categories, confirm no-results message, price and dimensions; place valid item and cancel. Ensure selecting a shop or NPC closes the catalog.
5. Portrait 360x640 and 390x844: verify all five primary actions and More menu. Open each secondary action. Verify footer doesn't cover construction actions; panels leave usable map space; modal can scroll.
6. Landscape 844x390: inspect HUD, side panels, navigation and touch controls; confirm pinch/pan on actual devices. Desktop 1440x900: verify panels don't obscure HUD or navigation, keyboard focus and Escape/Space.
7. Trigger rain, low funds, full bins and missed passengers, verify information center. Count represents alert categories and missed count is cumulative.
8. Confirm finance, railway, shop, staff, progression and saving still work. Cloud sign-up, email confirmation, sign-in and cross-device restore must be tested with actual account and deployment URL.

## Verification in authoring environment
- 109/109 simulation and helper tests pass (103 inherited + 6 RC7).
- TypeScript independent module type check for experience.ts and experience-ui.ts passes; all 19 implementation TS modules transpile without syntax diagnostics.
- 1,270 manifest image paths and CSS asset paths verified on disk; original asset bytes preserved.
- npm offline install failed ENOTCACHED for Supabase JS; full Phaser build unavailable. Chromium launched but localhost test navigation blocked by administrator, so no browser layout or interaction test is claimed. No live Supabase calls or schema changes in RC7.
- Remaining: actual UI/device validation, complete localization, full soundtrack and station sound effects, more detailed scene animation, full free-form railway construction and final performance/balancing.
