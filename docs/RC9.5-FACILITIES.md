# RC9.5 — Facilities and asset integration III

Install this complete cumulative package in a new folder; back up your existing project and saves. Use Node.js compatible with the existing dependencies. `npm install`, `npm audit`, `npm test`, `npm run build`, `npm run dev`. No SQL or Supabase schema changes. Existing optional state initializes on demand. Do not reopen new saves in older versions. Audio unchanged.

## Facilities
- Luggage locker: existing lockerDecor now supports 6 held bags/reservations; default fee 5, access 2 game minutes. Selected relaxed travelers with sufficient time may deposit baggage; they return to collect it before departure without a second fee. Capacity counts both active visits and stored bags. If a route becomes blocked or the trip is too close, luggage is returned abstractly. It is not a persistent inventory item. A reserved/occupied locker cannot be moved or demolished.
- Lounge: 320, 2x2 tiles, two seats, default fee 12, 8 game minutes. Reduces fatigue and increases satisfaction. Payment only upon completed service. Regular premium benches remain free.
- First aid station: 380, 2x2, one visitor, free; recruit a first aid worker in the Staff panel. The assigned worker must arrive before the abstract fatigue-relief service. This is a game comfort mechanic, not a clinical simulation.
- Gardener: recruit and assign to a planter; optional task increases local passenger satisfaction for a limited duration. Plants do not deteriorate. Current assignment targets one planter per gardener.
- Security post (260), dispatch desk (300), workshop desk (350): 2x2 physical fixtures. Existing professions can be assigned manually or via assignment assistance. An assigned security guard works from the post; its existing local coverage rules apply. The dispatch desk is a workstation, not a new timetable or signalling requirement. If a workshop desk exists, assembly, dismantling and repainting require a workshop employee present at a desk; without desks, the previous workshop behavior remains.
- Fees and occupancy: Staff > Services; fee range 0-100 for lockers and lounge. Service income included in operating report and taxable cash ledger. Service occupancy prevents moving/demolition. New placement validates access to service points.
- Asset options: open glass doorway, open shutter doorway, two floor finishes, red lounge. Six theme variants, 96 original staff frames packed into two atlases. New physical facilities are composed from existing furniture and room signs, not complete room shells. No extra audio.

## Validation
178/178 Node simulation tests (166 regression + 12 added). Strict type check of independent modules including management and passenger UI succeeds. Full TypeScript/Phaser/Supabase build could not run: npm offline install reports ENOTCACHED for @supabase/supabase-js. Browser, mobile layout, visual scale in scene, live cloud save and performance still need testing.

## Manual checks
1. Build a locker, lounge and first aid station in accessible positions; open Staff > Services and set fees. Inspect passenger activities during a long wait. Check fee accounting in Business > Finance.
2. Recruit first aid worker and gardener, assign them, run simulation and inspect arrival/energy/task counters. Check lounge seat and clinic visual alignment at different zoom levels.
3. Build workshop desk, confirm painting fails until technician arrives. Test automatic assignment and manual changes. Verify security/dispatch workstations.
4. Select doorway/floor/lounge appearance; renovate and check theme replacement; confirm no sprite distortion. Test on portrait and landscape.
5. Save locally, reload, then verify cloud save and restore on a second device only after backup. Confirm no duplicate service revenue.

## Pending
Physical rail depot with storage tracks/workshop bay, complete enclosed room construction, free-form external walls, garden zones and multi-plant routes, dedicated bag-service clerk, detailed boarding and baggage carry animation, remaining peron/atmosphere/UI assets, and full visual QA remain future work. The new facilities are functional fixtures rather than complete enclosed buildings.
