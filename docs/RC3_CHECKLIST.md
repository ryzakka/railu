# RC3 — Construction & Modular Freedom

A cumulative source release based on RC2. Preserve the existing browser origin, account and save slot; back up local/cloud save before using a release candidate. The save schema remains version 8 with additive item kinds and optional `parent` link. Older binaries do not understand these item kinds; never load an RC3 save into RC2.

## Install / verify

Node.js 22+ (same dependencies as RC2). Stop the previous Vite server, back up your project, extract this archive and copy the contents of `rail-u` into your project root containing `package.json`. Keep your existing lockfile if it was generated. Run `npm install`, `npm audit`, `npm test`, `npm run build`, `npm run dev` separately; stop and investigate errors. Supabase's existing configuration and table remain unchanged. No database migration is needed for this release.

## New construction controls

Open **Bangun / Build**. Selecting a construction tool pauses time. The action bar exposes floor-area mode, snap toggle, Undo and Done. Done exits the tool; resume the game with 1× or another speed. Mouse/touch camera gestures still pan or zoom. The area tool uses two taps rather than a drag to avoid conflicting with camera movement.

- **Arsitektur:** horizontal/vertical wall pieces (70 each) and horizontal open doorway (100, 2×1 main tiles). The doorway can replace up to two horizontal player-built wall/partition pieces without refunds. It does not block walking. Original hall perimeter and entrances remain protected. Purchased annexes support new walls and floor finishes; this is not yet fully free building-envelope construction.
- **Area lantai:** select a floor material, turn area mode on, tap opposite corners. Repainting same explicit floor tiles is skipped. The entire operation validates and charges as one transaction, with a cap of 512 tiles. Invalid or unaffordable areas are not partially built.
- **Grid 8 px:** lamps, bins and benches use half-tile snapping by default. Switch to 16 px if desired. Other facilities use the main 16 px grid. NPC pathfinding remains on the main grid, conservatively blocking any main tile touched by a fractional footprint. Sitting targets remain on main-grid cells; fine animation alignment still needs visual review.
- **Gandakan:** select an existing item, then place a fresh copy of its type. Pays normal construction price. Does not copy inventory, prices, staff or identity.
- **Putar:** supports horizontal/vertical wall and partition pairs. No arbitrary rotation of sprites or shops.
- **Perpanjang toko:** click a shop to append one 1×2 themed module on its right (150 each, max four per shop). Each adds 30 stock capacity to the same shop, with existing prices, staff, stock, reservations and ID preserved. Modules are not independent counters; no extra checkout speed. To move a shop, first remove its rightmost modules. Module removal is blocked if stock/reservations would exceed resulting capacity. Demolition never refunds.
- **Undo:** one last reversible construction action (build, move, rotate, floor area, shop extension, door placement) while the entire simulation state remains unchanged. Restores the prior snapshot and cash ledger. Demolition and platform changes are not undoable. Starting time or performing another management change invalidates an older undo. Undo state is not persisted across reload.
- **Kereta → Rel & peron:** secondary platforms (2,3) can now be shortened in 4-tile steps without refunds while no train is active and no affected passenger occupies the removed area. Extension continues to use existing controls and cost. Primary platform and track alignment stay fixed; no free-form switches or arbitrary platform position yet.

## Browser smoke test (not yet performed in the authoring environment)

1. Load your existing RC2 save. Check money, track layout, staff, shops, warehouse, schedules, city data, and station level. Pause before editing. Verify no missing textures.
2. Build a short wall in a clear area, rotate one piece, place a horizontal doorway, and check walking routes. Buy an annex and build a room boundary with an opening.
3. Paint a small rectangular floor area, then Undo. Attempt an invalid area across a track; no tile or money should change. Try half-grid lamp placement and collision, then move it.
4. Extend a shop in a clear location. Check its capacity in Business and existing stock/prices. Click the extension to open its parent shop. Remove from the rightmost edge only; check removal blocked with too much stock. Ensure old shop data survives reload.
5. Add/extend a secondary platform, shorten it when idle, and inspect crossing/boarding. Confirm primary platform is not editable. Resume at 1× and observe NPC paths.
6. Test keyboard, touch, portrait/landscape, screenshots, save/reload, renovation, real email login and cloud restore. Existing cloud settings must not be re-created.

## Verification and known limitations

73/73 automated simulation tests passed (63 existing plus 10 new). Independent TypeScript modules type-checked; missing Phaser and Supabase packages prevent the complete app build in the authoring environment. No new browser screenshots have been produced. All source assets were retained. The archive contains the existing public Supabase client configuration; no privileged keys or schema changes are required. No dependency lockfile was available in RC2, and offline npm install failed with ENOTCACHED; generate/retain package-lock.json on your machine.
