# Rail U RC9 — Simulation Depth & Gameplay Balancing

Cumulative update from RC8. Save schema remains version 8; existing slots, accounts and configured Supabase are retained. No SQL changes. Back up saves and source before replacing; do not downgrade active RC9 saves. The audio files and optional manifest slots remain unchanged.

## Implemented
- Deterministic regional calendar (14-day cycle): city festival days 3–4 (+45% regional demand in Nirmala and Samudra), trade fair day 5 (+35% Arunika, Sentana, Cakrawala), regional holiday days 7–8 (+25% Wana, Pesisir, Lembah, Nirmala, Samudra). Calendar repeats; no forced choices or fees. Actual demand is bounded and influenced by other factors.
- Departure demand uses the departure's scheduled day, available class fares, peak/off-peak periods, regional demand, neighboring services to the same city within 90 minutes, and capacity. Target fixed at first spawn window evaluation for that occurrence; timetable/fare edits should be made before passengers start arriving. Existing passenger NPCs retained on migration; no retroactive simulation. Demand beyond the 180 NPC cap is counted separately from missed passengers, not added as physical NPCs.
- Per-minute simulation clock now advances inside each tick, ensuring long batches and small batches agree in the regression test. Boarding preparation begins 38 rather than 28 minutes before departure; ticket service base progress requirement reduced 4 to 3. Meal-time hunger and rainy-day thirst rates vary mildly. Existing wage/skill/energy logic remains unchanged.
- Owned railway operating expense now scales with virtual travel length: round((80 + 30 × cars) × (0.65 + 0.35 × clamped travel minutes / 120) × research factor). Research factor 0.85 when purchased; 120-minute baseline unchanged. External contract revenue unchanged.
- Four additional one-time missions: 50 on-time trips, 100 total retail units, 50 litter cleaned, all five research purchases. Existing four missions and level requirements unchanged. Renovation panel warns about less than two days' wage reserve but does not impose a new requirement.
- Progress → Performance: 7-day totals of recorded boardings, missed passengers, completed/cancelled services, on-time ratio, peak NPC and ticket queue, minutes with queue but no ready clerk, capacity-limited omitted departure spawns. Up to 90 days retained. Rates use recorded completed outcomes, not projected trips; partial days possible. Older saves start collecting metrics on the next tick. Progress → Events: current plus six upcoming days.

## Reproducible offline simulation benchmark
Fresh station, no player actions, seven full 24-hour intervals starting at 06:00, 1×. The second RC9 scenario builds a ticket counter at grid (28,10) and hires one ticket clerk before advancing; auto assignment remains enabled. No purchase/sale of shop inventory, no renovation, no mission claim. All values are virtual game money.

| Scenario | Boarded | Missed | Completed trips | Final cash |
|---|---:|---:|---:|---:|
| RC8 | 329 | 429 | 28 | 18538 |
| RC9 | 403 | 362 | 28 | 18538 |
| RC9 extra ticket counter + clerk | 726 | 39 | 28 | 17829 |

These are deterministic model results, not real gameplay/browser benchmarks. Default staffing intentionally creates a bottleneck; extra staff costs money. Longer-term economics, later-level progression and full shop/owned-fleet strategies still need playtesting. Level prices and tax unchanged.

## Browser checklist
1. In the project directory run `npm install`, `npm audit`, `npm test`, `npm run build`, `npm run dev`.
2. Start a fresh slot (keep existing saves backed up) and inspect Progress → Events and Performance. Resume time, confirm counters update; pause and verify no change.
3. Place an extra ticket counter and hire/assign a clerk. Observe queues and boarding over several in-game days. Check the performance panel; compare with a fresh baseline.
4. Compare class fares and virtual journey lengths in the railway panel. Test several schedules to the same destination; observe next departures rather than expecting existing NPCs to disappear.
5. Verify missions claim once, existing missions and renovation work, RC8 save loads, autosave and cloud login/sync work. Inspect desktop, portrait, landscape. Optional audio slots stay empty.

## Verification
127 node tests including 10 new RC9 cases; strict TypeScript check on the independent modules and progression panel. Full dependency installation is blocked by offline npm cache (ENOTCACHED). Full Phaser build, actual UI rendering, authentication and cloud sync were not verified in this environment.
