# RC9.1 — NPC motion polish

- Both passengers and staff now use the same render-only interpolation between whole-minute simulation states; sprite position, facing, gait and seat transition are sampled from this timeline.
- Walk textures follow distance rather than a free-running Phaser animation timer. No change to the original 4-frame pixel art, movement speed, staffing, transactions, or save schema.
- Logistics research may move a porter two cells per tick; the real intermediate waypoint is forwarded to the renderer so corners are preserved.
- Pause freezes the fractional simulation clock, including the walking frame. Visual tracks are not serialized. Loading starts from saved actor positions.
- Nearest-neighbor textures and pixelated canvas CSS remain enabled, but camera coordinate rounding is disabled. Check for tile seams and pixel shimmer at fractional zoom levels.
- Verify locally: npm install, npm test, npm run build, npm run dev. Test 1x, 2x, 3x and 5x at several zoom levels; pause and resume mid-step; turns, sitting and standing, porters carrying goods, loading an existing save. Check both desktop and mobile.
- Logic tests do not establish actual browser FPS. The full Phaser/Supabase build requires installed npm dependencies; the build could not be completed in the packaging environment.
