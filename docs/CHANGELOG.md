## 1.0.0-rc.11.3 — Early Game Balance & Campaign Flow

- New stations now open with a small, real shelf inventory in the cafe and market. The initial roster is reduced to roles useful to the opening station; driver, workshop and information specialists remain available for later recruitment.
- Tier 1 feeder contracts last 21 days, reducing the risk of the first agreement ending before the station can establish its second service and prepare the first renovation.
- Added a repeatable Tier 1 two-window local passenger contract after the Reliable Service chapter. It is a normal catalogue offer, not a festival dependency, and its windows are separated from the starter schedules.
- Added one contextual campaign hint at a time for the second contract slot, First Journey mission reward, empty shop stock, and pending contract renewal.
- A one-minute fog hold no longer counts as a delayed settlement; meaningful delays retain their existing penalties.
- Save schema remains v11. Existing RC11.2 saves are not reseeded or reset; no Supabase SQL/schema/RLS change.
- Added an early-game deterministic simulation and seven RC11.3 regression tests. See [RC11.3 QA](RC11.3-QA.md).

## 1.0.0-rc.11.2 — Persistent Campaign & Guided Gameplay

- Campaign chapter completion is now recorded monotonically in `progress.campaign.completedStages`. Once a chapter is earned, temporarily closing shops, disabling services, changing staff, or losing short-term reputation cannot move the station backwards or relock contract tiers.
- Save schema v10 → v11. RC11.1 and older supported saves reconstruct their highest already-earned chapter from existing station data during migration; subsequent progress is retained in the save. Supabase table schema, RLS and SQL remain unchanged because the save is stored as JSON.
- Added a compact campaign shortcut to the HUD with the current chapter counter and a chapter-unlocked notification.
- Added a focused “next step” action in the campaign panel that opens the relevant contracts, timetable, passenger, shop, staffing, depot or infrastructure screen.
- The manager guide now explains the agreed campaign order. Its practical task list follows the current chapter rather than presenting unrelated parallel chores; freight is explicitly optional.
- No new public assets or dependencies.
- Automated tests and simulations are recorded in [RC11.2 QA](RC11.2-QA.md). Full browser, mobile, production build, cloud sync and deployment verification remain required in the user's environment.

## 1.0.0-rc.11.1 — Campaign & Progressive Station Growth

- Added an eight-chapter main campaign: Pioneer Station, Reliable Service, Local Station, Station Business, Independent Operator, Regional Hub, Intercity Terminal, and National Terminal.
- Campaign objectives are derived from existing contracts, completed trips, passenger activity, destinations, shop operations, staff, depot, owned train sets, punctuality, reputation and platform capacity.
- Renovation levels 2–6 now require the relevant campaign milestones in addition to the existing cash and passenger-activity thresholds.
- Contract tiers now unlock through campaign completion, station level, reputation and platform compatibility. Elapsed game days no longer act as hard tier gates; offer expiry and regional event calendars still use game time.
- Freight and logistics remain an optional branch and are not required to complete the national passenger campaign.
- Added a compact campaign overview with current chapter objectives, next-chapter preview and optional freight branch note in Development.
- At RC11.1, campaign progress was derived from existing station data and save schema remained v10. RC11.2 adds permanent milestone recording with a v11 local-save migration; Supabase schema remains unchanged.
- `npm test` passes 313/313. Targeted strict TypeScript checks for progression, regional, state and progression UI pass. Full app build/browser/device/cloud/deployment remain unverified because dependencies could not be installed in this authoring environment; see [RC11.1 QA](RC11.1-QA.md).

## 1.0.0-rc.11.0 — Contract Economy, Freight & Regional Network

- Completed the early-game contract flow: catalogue filters, eligibility reasons, contribution estimates, clearer timetable setup and contract finance reporting.
- Added contract settlement rules: +5% on-time, −10% delayed and 25% base-fee missed-trip penalty; contract contribution includes handling cost, outbound goods cost and penalties.
- Added progressive passenger/freight contract families through tier 6, including outbound warehouse loading and inbound manifest unloading.
- Added time-limited festival, trade and holiday special offers with event bonuses.
- Added contract finance in Business → Finance → Contracts and freight manifest history in Regional → Cargo.
- Save schema v9 → v10; old arrival times are not shifted again. Supabase schema and public assets unchanged; no SQL migration or new dependency.
- `npm test` passes 308/308; `npm run sim:economy` and `npm run sim:contracts` also pass. Build/browser/device/cloud/deployment gates are recorded separately in `docs/RC11.0-QA.md`.

## 1.0.0-rc.10.8 — Contract System Foundation

- New games now open with no train schedules, trips, or player-owned rolling stock.
- Added three initial partner-operator offers, two initial active contract slots, offer expiry after three game days, and daily 06:00 catalogue refresh.
- Added progressive passenger contract types from local feeder/regional to commuter, intercity, express, night and national services; offer eligibility uses elapsed game days, station level, reputation and platform capacity.
- Accepting an offer creates a `setup` contract only. Player timetable setup is required for every service window before the contract activates.
- Contract services use partner-owned trains and crews; the player chooses arrival time, fixed track and dwell time within the contract window and limits.
- Timetable minute now means the exact platform arrival time; entry animation begins 18 game minutes earlier. Existing v8 schedules are migrated to preserve their former arrival timing.
- Added contract setup deadlines, renewal offers three days before expiry, manual renewal decisions, cancellation penalties, performance counters and operator trust.
- Tutorial now teaches contract selection and timetable setup before private fleet ownership.
- Save schema bumped from v8 to v9. Legacy services/contracts are retained and migrated; Supabase table/schema and public assets are unchanged.
- Freight partner contracts, manifest handling, event-triggered special contracts, and browser/device/cloud release testing remain future work.

## 1.0.0-rc.10.7 — Game Experience Polish & QA

- Reorganized the in-game HUD into a responsive two-row mobile layout and a compact desktop layout; Menu and Alerts remain in the top action group.
- Replaced subpage dropdowns with scrollable section buttons and keyboard focus navigation.
- Added accessible pressed/expanded states for navigation, speed and construction controls.
- Expanded the manager guide with private fleet/depot and finance flows; added a practical private-fleet objective.
- Dismissing the first-run guide now persists its dismissed state.
- No save schema, Supabase schema, or asset changes. Full browser/build/device/cloud verification remains a release gate.

## 1.0.0-rc.10 — Final Integration & Optimization

- Save queue coalesces redundant pending background writes; manual requests remain ordered. Failed local save prevents exiting the station. Title-screen actions lock controls while awaiting storage/authentication.
- IndexedDB migration errors and blocked upgrades no longer leave the read promise hanging silently.
- Compact integer-grid BFS and reused platform topology preserve routes. Seven-day simulation matched RC9.9's full serialized state in one benchmark.
- Production build generates content-versioned service worker with precached compiled shell; art loads on demand. Cloudflare cache headers included. No offline or live-browser claim.
- 222 logic tests pass; 4,920 manifest references and 56 atlas pairs exist; 8,828 asset files unchanged. Full build blocked by npm DNS, no package lock generated here. Release gates remain open.

## 1.0.0-rc.9 — Simulation Depth & Gameplay Balancing

- Regional events, stable departure demand, class fare sensitivity and nearby-service competition.
- Per-tick clock, faster ticket service, earlier platform approach, travel-based operating cost.
- Daily performance history, 7-day event calendar, four extra missions and renovation reserve advisory.
- No database, audio, or asset changes; 127 tests pass; full browser build remains outstanding.

## 1.0.0-rc.8 — World & Atmosphere

- Original day/night, local glow, weather, shadow, environmental and train FX textures.
- Theme-specific permanent decorative plants and viewport-budgeted ambience.
- Optional world audio manifest (all slots empty) with event-based playback; existing RC7 audio retained.
- No save schema or Supabase changes. 117 tests pass; full build/browser verification outstanding.

## 1.0 RC6 — Economy, Management & Business Remastered

- Timed cooking queue for live orders and manual production; ingredients reserved at order creation, finished goods added only when the cook is present and the shop is open.
- Parallel physical deliveries, one reservation per porter, reassignment when unavailable.
- Four suppliers have shipment capacity and specialty discounts; daily delivery schedule retained.
- Owned services have configurable economy/business/executive tariffs, class capacity and recorded ticket class; per-service daily tickets, boarding, fees and direct operating expenses.
- Regional demand varies by city characteristics and game day.
- Estimated operating statement and historical bars; catalog standard cost, detailed data from RC6 onward, not full accounting profit.
- Three simulated bank loan plans and extra repayments; one outstanding loan at a time.
- 103 simulation tests passed, independent TypeScript modules checked. Full build remains unverified (missing Phaser and Supabase packages in authoring environment).

## 1.0 RC5 — Station Life & Service Remastered

- Live NPC ticket and retail service now waits for assigned staff to reach workstations.
- Actual porter collects reserved stock and walks it to the shop; subsequent jobs return to the warehouse.
- Bin capacity, emptying, local security coverage, information/platform assistance, and staff rest recovery.
- Four new buildable themed facilities: information desk, staff rest bench, dining table, premium bench.
- Dining seat reservation, departure-priority checks, staff activity and service metrics, menu version and PWA cache version.
- 94 simulation tests pass; full browser/build not verified here.

# 1.0.0-rc.4 — Railway Infrastructure & Fleet Remastered

- Independent depot inventory for locomotives and cars; purchase complete presets or individual units, build/edit/release consists, and repaint units.
- Three locomotive models, three liveries and five carriage roles. Existing fleet migrated without cost, saved service identity retained.
- Nine shared approach layouts per theme and multi-track configuration, adjustable additional-platform positions, arrival holds and visual signals.
- Workshop staffing gates assembly and repaint; active/queued/away consists cannot be modified. Existing trips preserve snapshots.
- 85 simulation tests passed; all 1,242 manifest references resolved; 8,419 original asset files unchanged. Browser/build and live account tests pending.

# RC3 — Construction & Modular Freedom

- Added horizontal/vertical exterior wall pieces and a two-tile open doorway; original hall shell protected.
- Added atomic two-corner floor area paint, 8 px furniture snapping, duplication and paired wall rotation.
- Added right-side shop modules with shared inventory and +30 capacity, guarded removal.
- Added paused construction undo and platform shortening for secondary platforms.
- 73 simulation tests pass; browser/build still unverified.

## 1.0.0-rc.2
- Theme-aware modular partitions, columns, floor finishes, categorized catalog, annex paving, canopy toggle and architecture detail.
- Connectivity checks for new structures; shared collision footprints. 63 simulation tests passed; full build/browser pending.

## 1.0.0-rc.1
- Pixel rail junctions and fitted island platforms; architecture and access improvements.
- Side-door pathfinding, construction protections, grid preview.
- Updated dependency pins; 56 simulation tests. Full build/browser verification pending.

# Changelog

## 0.6.0 — Station Employees + Regional World
- Staff recruitment, assignments, wages, shift scheduling, XP and energy, staff-dependent services, animated staff, litter/cleaning and minor security events, configurable toilets.
- Twelve dynamic cities, regional schematic map, demand modifier, timed contracts, owned freight procurement with reserved warehouse capacity and cancellation.
- Local schema 6 migration; 43 simulation tests passed. Independent TypeScript modules checked; Phaser build remains blocked by missing dependency.


## 0.4.0 — Commercial Life
- Seven shop types, 18 catalog entries, retail and recipe inventory, price and hours controls, batch preparation.
- Four daily-priced suppliers, next-06:00 prepaid orders, single expandable warehouse, manual bulk distribution with temporary porter pathfinding.
- Passenger/visitor shopping, hunger and thirst relief, stockout indicators, commercial cash-flow reporting and local save migration v1–v3 to v4.
- 32 simulation tests passed; independent TypeScript modules checked. Full Phaser browser build remains unverified.

## 0.3.0 — Passenger Life
- Add persistent schedule-based departure, arrival and basic transfer NPCs; four-direction sprite animation, BFS routes, congestion, counter queues, ticket purchases, waiting/bench use, boarding and exit.
- Add missed-train anger, reason counts, satisfaction-based reputation, passenger inspector, and separate private/external ticket accounting.
- Save migration v1/v2 to v3; 22 simulation tests and independent module typecheck passed. Browser build unverified.

## 0.2.0 — Railway Operation
- Replace illustrative train cycle with recurring services and persistent trip state machine.
- Build additional fixed horizontal track corridors, branch visuals and extendable platforms; shared island platform eligibility.
- Automatic and manual allocation, simulated movement lock, occupancy checks, platform-length checks, waiting and cancellation.
- Preset/custom consist purchase, livery and door-state sprites, freight sprite, off-map cooldown, schedule weekdays and destinations.
- Railway management panel and external fees/private operating costs, counters and trip history.
- Migrate local v1 saves to v2; preserve previous station items and balances.
- Add railway unit tests. No browser build verification in this environment.

## 0.1.0 — Foundation
- Initial station map, camera, clock, construction, local slots and original asset collection.

## 0.8.0 — Progression & Cloud
- Six theme levels, mapped asset variants, renovation transition; fixed-map land expansion; five research effects; four example missions; day/night and weather effects.
- Prototype cashflow, operating-revenue tax and in-game loan.
- Supabase email/password client integration, RLS setup SQL, account-scoped local records and revision-aware cloud synchronization; live cloud not configured or tested.
- 50 simulation tests passing; full build unavailable pending dependencies.

## RC9.1 — NPC motion polish
Unified render interpolation, distance-synchronized walk frames, smooth seating transitions, and porter waypoint tracing. Existing saves and simulation rules unchanged. See docs/RC9_1_NPC_MOTION.md.

## RC9.2 — Motion & World Detail
- Smooth train braking and acceleration, five-stage doors, per-vehicle bend alignment and corrected consist order.
- Original character work/carry/queue/sit sprites, speed-adjusted walk cadence, passenger fades.
- More detailed road, gardens, station facade, lighting and weather transitions. No save schema or audio changes.
- 146 tests passed; full browser build not verified. See docs/RC9_2_MOTION_AND_WORLD.md.

## RC9.4
- Added V3/V4 panel skins, showroom, staff uniform options, role-based portrait dialogue, functional vending/recycling, and themed platform markers/signs. See docs/RC9.4-ASSET-INTEGRATION.md.

## 1.0.0-rc.9.6
- Presentation events for boarding/alighting, carriage-specific door targets, anchored zoom, canopy fade, street decorations, service activity effects, automatic multi-planter gardening, and HUD feedback.
- 189 logic tests pass; full browser build pending dependency installation.

## RC9.7
- Task-oriented five-button HUD navigation and grouped game menu.
- Separate vehicle purchase / assembly / depot inventory, collapsible schedule and product controls, contextual facility inspector.
- Themed station roof view, original wall corner assets and annex edge detailing.
- 196 tests passed; browser and full build unverified.

## RC9.9 — Railway Flow & Timetable
- Full schedule editor, three lane policies, filters, readiness diagnostics and guided owned-train workflow.
- Protect active trips and booked passengers; warn about weekly schedule conflicts.
- 12 new logic tests.
