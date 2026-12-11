# RC9.6 — Living Station & Animation Integration

Cumulative from RC9.5. No database migration and no save-format change. Boarding/alighting presentation events are emitted only when passenger simulation performs the corresponding action; they do not change ticket sales, dwell, dispatch, passenger counts, or the serialized state. Door horizontal coordinates are measured against the original open/closed sprites by car type; the approach from the platform and occlusion at the train are approximations. Transitions are one game minute, so may be brief at 5×. The original simulation does not yet route each passenger all the way to a specific carriage door; animation bridges the last platform cell to that door.

Smooth zoom uses the cursor or pinch midpoint as an anchor; drag remains direct, centering eases to the station, and platform canopies fade in/out. Construction uses immediate zoom for precise placement. Exterior building cutaway/roof switching is not included. Street traffic uses three new simple 34×17 pixel-car sprites, plus existing walking actors. These are decorative, not part of station population or road traffic simulation. Service details use existing bag, food and shop icons and steam; no bespoke eating or bag-transfer sprites. Automatic gardeners can tend multiple reachable planters within their zone; manual mode retains the assigned plant. New original atmosphere frames: amber leaves, steam and sparkle. Audio unchanged.

Validation: 189/189 Node logic tests (11 new), strict independent TypeScript check of simulation modules, manifest 4,892 entries / 4,640 unique paths, 0 missing, all 8,825 prior asset files byte-identical. Full Phaser build blocked by npm offline ENOTCACHED for @supabase/supabase-js; real rendering and FPS not verified.

## Local checklist
- npm install; npm audit; npm test; npm run build; npm run dev.
- Continue an existing save; check boarding at 1× and 5×, east/west, island and main platforms; observe for sprite jumps or misalignment on each carriage type.
- Zoom at cursor near screen edge, pinch, drag, center, build mode, canopy toggle; test portrait and landscape.
- Observe locker, seated dining, active production, gardener with multiple planters, and outdoor traffic. Toggle reduced motion. Pause; camera still responds while simulation animations freeze.
- Test cash changes, save/load and cloud sync; back up existing save first.
