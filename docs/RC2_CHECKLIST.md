# Rail U RC2 — Station Architecture & World Remastered

Upgrade directly from v0.9 or RC1. All previous asset kits are retained; the database configuration is unchanged. This is an incremental release candidate, not a production release.

## Changes
- Build > Architecture: four floor finishes (standard, terracotta, checker, paving), horizontal/vertical wood and glass partitions, and a column. All use original theme assets; horizontal runs use left/right end pieces where applicable. Existing 16px main grid is retained. Costs are provisional (10 per floor, 35 wood, 50 glass, 80 column).
- Floors can be painted under furniture, re-painted for the stated price, and never block walking. Repainting the identical finish is a no-op. Partitions/columns occupy a grid cell and cannot be constructed over the warehouse origin, currently occupied NPC cells, or if they disconnect any currently reachable walking cell from the entrance (except the new occupied cell itself). Leave doors as open gaps. Other facility placement retains RC1 rules; this is not a guarantee that all possible future layouts are traversable. Objects remain freely movable, demolition has no refund.
- Construction catalog categories and theme-aware thumbnails. Existing facilities are prioritized when selecting a tile with floor decoration.
- Hall materials visually distinguish the main aisle and waiting zone; entrance threshold and mats, corner pieces, garden details. Purchased plots get theme-aware paving/flooring instead of a flat highlight. Side openings and existing purchased plot dimensions are preserved. Canopies can be toggled using the fourth camera control; this is visual only, off by default, and does not add a weather shelter simulation.
- Service worker cache identifier updated. Save version remains 8, with new kinds stored in the existing item array. New RC2 saves containing the additional construction kinds should not be opened in older builds. Back up before upgrading.

## How to check
1. Stop Vite; copy the entire existing project to a backup directory. Keep the same URL/origin and account/slot, and use the full RC2 archive. Do not erase browser data. Do not rerun Supabase setup SQL.
2. `npm install`, `npm audit`, `npm test`, `npm run build`, `npm run dev` (Node 22+; keep generated lockfile).
3. Resume existing station. Compare funds, slots, employees, inventory, train schedule and items.
4. Pause and select Build > Architecture. Build one horizontal and one vertical partition; leave open walkways. Build next to other partitions to see their end caps. Resume and observe NPC routing.
5. Repaint a tile under an existing shop; inspect its stock and ensure shop remains selectable. Test moving and removing a partition. Test blocking both access tiles: second placement should fail if it disconnects the platform.
6. Buy adjacent land, place furniture and partitions in it, observe routing. Toggle canopy with the eye icon; verify it persists across rail changes within the current scene (not saved across sessions).
7. Review portrait and landscape, theme renovation, browser refresh, login and cloud sync.

## Verification and limits
63 simulation tests passed (56 RC1 + 7 RC2), independent TypeScript modules type-checked, 1,067 manifest keys resolve to existing files. npm offline installation failed with ENOTCACHED; DNS for registry.npmjs.org was unavailable. Full Phaser/Supabase typecheck, build, rendered visual quality, and end-to-end browser/cloud interactions remain unverified in this environment. No live database changes were made. Core hall exterior remains fixed; room partitions are modular but there is no free-form exterior shell, fully furnished room presets, roof construction, subgrid furniture, arbitrary rail graph, or complete shop expansion. Existing account, money and facilities are not deliberately rearranged.
