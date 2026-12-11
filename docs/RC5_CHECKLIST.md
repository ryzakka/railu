# Rail U 1.0 RC5 — Station Life & Service Remastered

## Install / update
Back up the previous project and game saves. Stop Vite. Extract the complete `rail-u` project, preserve the existing `.env.local` and browser origin, account and slot. Node.js 22+; use the existing Supabase project, no new SQL required. Do not open an RC5 save with an older client because the new buildable item types are not supported by older versions.

```powershell
npm install
npm audit
npm test
npm run build
npm run dev
```

## Changes and manual checks
1. **Pekerja:** assign a ticket clerk or cashier to a distant facility; the worker must physically reach a free adjacent workstation before live NPC service advances. Cooks must reach their workstations for made-to-order NPC sales. Direct management batch production still uses the existing availability check and is immediate. Existing queue layout and single checkout per shop remain. Check activity in the Staff panel after refresh.
2. **Bisnis → Gudang:** allocate stock manually as before. The actual assigned porter travels to the fixed warehouse pickup point, collects the allocation, then walks to the shop. Subsequent jobs require a return to pickup. The first reserved allocation is processed at a time; no new worker means delivery waits. Verify stock is added once only. A small box indicator is drawn over the carrying worker. Incoming supplier and rail cargo delivery into the warehouse still uses abstract accounting, not physical unloading.
3. **Bangun → Fasilitas:** build information desk (2×2, 300), staff rest bench (2×1, 180), dining table (2×1, 160), premium bench (2×1, 220). New facility assets follow the six station themes. Hire/assign an information worker; nearby waiting/ticket NPCs can gain satisfaction. Platform staff assist nearby boarding-phase passengers. Both use a periodic proximity check rather than scripted conversations. Staff rest at the rest bench (or existing fallback rest point); energy recovery is faster near a rest bench. Premium seating is free and recovers fatigue faster, not a separate paid lounge.
4. Stock a cafe or restaurant with food. Place a dining table near it with reachable seats. A food buyer may walk to the table and sit if sufficient time remains; the sale happens once, before sitting. Two seat positions per table are reserved individually. Test moving/removing the table, and boarding priority. Meal consumption is represented by existing sit sprite, not a dedicated eating animation.
5. Place a bin near a busy area; it holds six abstract waste units, becomes full and can no longer absorb litter. Cleaner must walk to empty it. Service panel shows bins and counters. Security incidents depend on nearby on-shift guard within zone, rather than presence anywhere. No damage or deterioration system.
6. Test older save loading, same slot cloud sync, keyboard/mouse/touch and actual pixel layering. Save schema remains 8 with optional new fields; no Supabase schema changes.

## Verified locally
- 94/94 simulation tests (85 inherited + 9 RC5).
- Strict TypeScript check of independent simulation and UI modules passed. Main Phaser/Supabase-dependent entrypoints not covered.
- 1,270 active asset manifest references exist. All 8,515 RC4 asset files are byte-identical.
- Dependencies unavailable in this environment, so full Phaser build, rendering, real authentication and cloud save are not verified. No new lockfile generated; npm install generates the local lockfile. This is a release candidate.

## Remaining
Physical depot/workshop/driver and dispatcher workstations, multi-porter parallel deliveries, actual cargo unloading, paid lounge rooms, full staff break rooms, kitchen production times, queue redesign, and fully free track placement are not implemented in RC5. Pricing and timing remain provisional. Validate actual appearance on the user's browser before final release.
