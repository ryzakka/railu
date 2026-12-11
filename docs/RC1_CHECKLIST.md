# Rail U 1.0 RC1 — Integration & Quality Assurance

Based on the two v0.9 screenshots supplied by the player. This is a release candidate, not a verified 1.0 release. The saved data schema remains version 8; no database migration is needed. Existing save items are retained, even if a new placement rule would reject them. Move any legacy item that obstructs access.

## Changes
- All six station themes now have 1-, 2- and 3-lane pixel rail composites derived from the original track textures; the geometry matches the existing trackRow game function. The track model is still the fixed branch model, not free-form switches.
- Island platform sprites have their middle strip shortened from 64 to 48 pixels while preserving edges, so they fit between the existing track rows. A paved route joins short island platforms to the shared crossing; the crossing uses the theme asset.
- Hall side wall depth corrected. Windows, pillars, floor perimeter, central aisle and paved entrances added with existing theme art. Twelve decorative tree placements outside purchase parcels. Side doors open after buying the adjacent parcel, and navigation follows the same rule.
- Construction mode grid, clear green/red preview (including available cash), and wall and track placement validation. Existing furniture dimensions unchanged to avoid distorting original sprites.
- Updated Vite and Supabase client dependency pins to the versions in the player's npm audit recommendations. New service worker cache version. Supabase configuration and schema unchanged.

## Verification here
56 simulation tests passed (52 previous + 4 added). Independent TypeScript modules pass strict checking; syntax transpilation passes for all modules. All manifest paths exist, and all 18 track composite sizes checked. npm registry DNS still unavailable, so full build, browser visuals, PWA and authenticated cloud sync have NOT been tested here. Dependency pins still need npm audit and build on the player's machine. No package-lock fabricated.

## Player verification
1. Stop Vite (Ctrl+C) and save/backup the existing folder first. Overwrite source/assets from this package, keeping the existing package-lock if present; run npm install to update it. Do not clear browser site data. Use the same localhost address and account/slot. Do not select New Game for an existing slot.
2. Run npm audit, npm test, npm run build, npm run dev. Check the existing station loads with its funds, equipment and schedule. Sign in with the same account. If the port changes, stop the other server and reuse the old port.
3. Compare one-, two- and three-lane track views. Check trains remain centered and platform edges do not cover tracks. Check passenger movement and boarding. Buy adjacent plot; verify NPC can walk through side door and cannot pass intact walls.
4. Check zoom/drag, preview, free move, demolish without refund, and portrait/landscape. Test manual save, refresh and restore. Cloud integration should be tested with two accounts and two devices; do not overwrite a cloud conflict without checking.

## Remaining scope
Free-form switches and arbitrary station layout expansion, full furniture subgrid, detailed worker activities, advanced localization, complete offline mode, economic balancing and release testing are still outstanding. Do not market as a completed 1.0 yet.
