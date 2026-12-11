# RC9.2 — Motion & World Detail

Cumulative source based on RC9.1. Existing save format, cloud database and economic rules are unchanged. The changes in this release are rendering-only.

## Changes
- Train movement uses integrated cosine speed ramps rather than a linear constant-speed position. A stopping train gradually brakes to zero; departure first closes the doors, then accelerates. A through service retains uninterrupted motion. The original phase timings and dispatch rules remain intact.
- Each vehicle follows the chord of its own portion of the fictional track. Vehicle order and per-car livery are correctly mapped from the locomotive in either direction.
- Five pixel-aligned door states (closed, three intermediate crops of existing artwork, open) for all 12 passenger-car/livery combinations. The intermediate states are derived from the provided open/closed sprites and change only door columns; not new hand-drawn mechanical animation.
- Brake dust is restricted to the braking part of arrival; a small existing smoke effect marks diesel departure. Door indicators are restricted to the stopped/initial departure periods. Freight cars don't receive passenger-door indicators or illuminated passenger windows.
- Matching work/carry/queue/sit poses from the supplied Character Animation Kits; staff at their task locations animate work, workers carrying stock use the actual carry sprites, and nearby rest benches use sitting poses. Passenger entrances/exits fade briefly. High-speed walk cycle spacing is reduced to prevent excessively rapid frame switching while retaining positional interpolation.
- Detailed grass, formal planting beds, curb stones, road markings, pedestrian crossing, themed wall signage, clocks, lamps, and shadows. Decorations do not change the usable land or navigation.
- Weather layers fade between states; street/facade lights follow the time cycle; varied bird directions and curved leaf drift. All new animation effects are visual; no audio asset added.

## Validation performed
- `npm test`: 146/146 (135 regression tests + 11 additional tests).
- Strict TypeScript check of independent motion/detail modules and transpilation syntax check of 26 source modules passed.
- 1,853 asset references verified. All 8,515 existing asset files byte-identical to RC9.1; 36 generated intermediate door sprites added.
- Offline npm install failed because the Supabase package is not cached (ENOTCACHED). Full Phaser build, runtime visual quality, mobile FPS and live cloud were not verified.

## Manual checks
1. Stop the old server, back up the project, extract this complete ZIP, keep `.env.local`, run `npm install`, `npm test`, `npm run build`, `npm run dev`.
2. Observe a stopping service at 1x: smooth arrival, door opening, stationary dwell, door closure and acceleration. Observe a pass-through: no door opening or artificial stop. Repeat in both directions, with different consists and on additional lanes. Check coupling and sprite alignment on curves.
3. Compare NPC motion at 1x, 2x, 3x and 5x. Check queue poses, cleaners, cooks, carrying workers and rest benches. Pause halfway through movement and ensure positions remain stable.
4. Inspect the approach road, station wall details, landscaping, weather changes, local lights and shadows at all six themes. Check that construction and navigation are not affected.
5. Compare frame rate and loading time with RC9.1 at different zoom levels on desktop and mobile. Check browser console and save/load.

The NPC sheets still contain four walk poses per direction; smooth rendering does not create additional original poses. The train curve is a visual profile, not a physical railway simulation. Existing limitations of the track construction and overall game architecture remain. Audio files can be supplied later.
