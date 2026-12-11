# Rail U — 1.0 RC8 | World, Atmosphere & Visual Identity

Cumulative update based on RC7. Save schema remains version 8. No database or Supabase changes. Existing audio and preferences are preserved.

## Changes
- Six original ambient textures (predawn, dawn, morning, day, sunset, night) blend according to the existing in-game clock, with no change to simulation speed.
- Original lamp, window, signal and headlight glow sprites follow world positions and station theme. Shadows follow feet or furniture bases; optional canopy shadows appear when canopy is visible.
- Rain and fog use original animated textures; roadside puddles and splash sprites appear in rain. No new weather rules, snowfall, degradation or construction collision changes.
- Theme-specific potted plants on permanent scenery strips, moving pigeons and leaves (fewer on smaller viewports). Decorative effects do not modify saves.
- Train door indicators follow existing stopped/leaving states. Original open/closed rolling-stock textures remain; this is not a new mechanical door opening animation. Brake dust is a light visual effect on incoming trains. Train movement and signaling rules are unchanged.
- Atmosphere settings disable overlays, glow and decorative movement without altering simulated weather. UI & environment animation settings stop decorative moving birds/leaves and advance animation frames only during active simulation. Shadows and permanent plants remain visible.
- Pooled visual objects are reused while their owning entities exist. Frame texture updates happen only on frame changes. Real frame rate and GPU consumption remain unmeasured.

## Audio: optional user assets, no new sounds supplied
Existing RC7 temporary `public/audio/rail-u-theme.wav` and button sound are retained. All five world audio slots are intentionally null and silent. No new audio downloads or generated assets were added.

To add your files later, copy audio into `public/audio/` and change `public/audio/world-audio.json`. Use simple filenames with letters, numbers, hyphens and underscores, followed by `.ogg`, `.mp3`, `.wav` or `.m4a`. OGG/MP3 are good options for compressed tracks; WAV for short SFX. For example (replace only when you actually have the files):

```json
{
  "stationLoop": "station-ambience.ogg",
  "rainLoop": "rain-ambience.ogg",
  "trainArrival": "train-arrival.ogg",
  "doorOpen": "train-door-open.ogg",
  "trainDeparture": "train-departure.ogg"
}
```

Keep unavailable entries `null`. Reload the page after editing the manifest. Enable Effects & ambience in Settings. Loops use lower volume than one-shot SFX. Existing BGM is controlled separately by Music; replace `rail-u-theme.wav` with a compatible WAV if desired. Browser autoplay rules apply: interact with the game first. Do not enable sound assets without checking usage rights. For a deployed PWA use a new filename for changed audio files to avoid stale cached audio.

## Installation and validation
Back up your current project. Extract this cumulative ZIP into a fresh project folder or replace the old files (preserve any custom user audio). Use the existing browser origin/account/save slot. Supabase setup.sql must not be rerun.

```powershell
npm install
npm audit
npm test
npm run build
npm run dev
```

## Browser acceptance checklist (not verified here)
- Start existing save; advance from 04:30 to 06:00, 08:00, 10:00, 17:00, 18:30, 20:00; no hard jumps in tint. Check UI stays readable.
- During night, build and move a lamp; glow follows its position. Compare warm vs cool themes after renovation.
- Zoom, pan and change orientation; weather should stay aligned with the world, no uncovered map edges within map bounds.
- Wait for rain/fog; look for correct texture, animation and no overlay on HTML HUD. Disable Weather and verify simulation unaffected. Disable motion and check decorative movement stops.
- Observe a stopped train (green door indicator), departing train (amber), passing train (no boarding indicator), nighttime headlight and incoming dust. No changes to actual scheduling/boarding rules.
- Check shadows remain under people, objects and trains; toggle canopy.
- Use settings with default null audio entries: no new sound-file requests or errors; then test with real user files and actual sound. Pause, hide page and return to menu: world audio should stop. Browser autoplay may require interacting again or toggling effects.
- Verify desktop, portrait and landscape plus visual FPS on a busy station. Test original saves and cloud manually.

## Verified here
117 Node simulation/helper tests passed (109 regression + 8 new), asset path checks passed, strict TypeScript checks of independent atmosphere and audio modules passed. The Phaser/Supabase dependencies were not present in npm's local cache; full TypeScript/Phaser build and browser rendering were not verified. No claim of a finished 1.0 release.
