# RC9.7 — Architecture & Game Flow

## Player flow
- Bottom bar: Build, Railway, Station, Business, Develop. Save, settings, guide and return to title are grouped in the HUD game menu.
- Workspaces present task choices; opening one takes the player directly to the selected page. Back returns to the hub; close returns to the map. Opening another workspace closes the previous one.
- Railway: individual purchase, assembly, depot inventory, fleet, timetable, and infrastructure are separate pages. Schedule and ready-made train purchase forms are collapsed by default (unless empty).
- Station: passenger overview, active list, individual profile and history are separate. Employee recruitment and service management have direct routes.
- Business: direct ordering, distribution, shop and finance pages; product controls expand per product. Bank / cash flow is separate from operating reports.
- Build: architecture, services, furniture, shops; editing tools under a disclosure. Tap an object on the map to open a contextual inspector (management, available appearances, move, repeat-build, applicable rotate/extend, demolish). Demolish still requires confirmation and no refund.
- Title screen: station-name input is shown only when starting a new game. Short-lived status notifications disappear after 4.5 s when not constructing. Tutorial copy follows new routes.

## Architecture
- Toggle Station roof (layers icon) separately from platform canopy (eye icon). Six theme palettes, procedural tile/ridge/eave detail, original wall corner sprites. Purchased side parcels gain matching roofs; northern parcels stay open. Roof fades in/out and is hidden during construction; tapping the exterior opens interior view. The main building footprint and pathfinding remain unchanged. The roof is a visual layer, not a collision surface or an additional floor. Annex boundary floor detail is updated.
- No new save fields or database changes. Existing RC9.6 art is retained. No new audio assets.

## Verification
- `npm test`: 196 tests passing (189 regression + 7 new).
- Independent type check: navigation, architecture-view, rail-ui, commercial-ui, management-ui, progression-ui, passenger-ui and imported modules passed.
- Full TypeScript transpile syntax checks passed. Full build cannot be verified in this runtime: missing Phaser and Supabase packages (and Vite environment types). Chromium file probe timed out. No assertion of real browser rendering or FPS.

## Manual playtest checklist
1. Desktop: each of the 29 destination routes, back/close, repeated switching without stacking. Save and exit confirmation.
2. Mobile portrait (360/390px) and landscape: all five nav buttons accessible; panels scroll; HUD and construction actions remain reachable; native select changes pages correctly.
3. Buy unit → assemble → inventory → add timetable → change fares; verify no duplicated vehicle or purchase.
4. Order stock → distribute → manage shop; expand product controls, edit price and production; verify data.
5. Tap facility → manage / move / appearance / duplicate / rotate / extend / demolish; check grid, confirmation and undo. Tap passenger → profile → list. Tap empty map to close.
6. Roof toggle and canopy toggle separately; build while roof active; tap exterior to open interior; buy side parcels, renovate and verify palette. Check sprites and shadows at 1x and 5x.
7. Test existing cloud and local save; verify no changes to money, inventory and schedules solely from navigation or roof toggles.

Remaining: genuinely free external building footprint, enclosed standalone depot and workshop buildings, detailed store interiors, live browser layout QA, actual FPS, cloud integration tests. This is an intermediate UX/architecture release candidate, not final.
