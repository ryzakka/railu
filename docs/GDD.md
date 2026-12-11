# Rail U — Game Design Document (baseline I–VII)

## I. Foundation
Singleplayer with cloud save, one station, one-level 2D horizontal/vertical expansion, three-quarter top-down orthographic pixel art. Free modular grid, own trains and external contracts, optional automatic/manual scheduling. Time advances only in active play. Player operates all stores. Entire architecture changes at level upgrade. Sandbox with missions and achievements; deep but accessible.

## II. World and mechanics
Start with a small operating station. Purchase adjacent land parcels. Horizontal tracks with branches and switches; one platform may serve one or two tracks. Preset and custom routes; whole trains or separate locomotive/carriage purchases. Dynamic regional cities. Choose number of employees, recruit manually or automatically; dedicated facilities and work zones. Manual orders and distribution. Day = 12 real minutes at 1×. Paid station renovation. No facility condition degradation. One currency. Level progression and research. One difficulty.

## III. Railway and passengers
12 initial fictional cities; left/right train access, external trains can stop or pass through. Schedule can vary by day. Player sets own train fares; seat/standing capacity and reservations depend on service. Off-map travel consumes simulation time, and train cannot be double-booked. Returning and random NPCs; dynamic needs and personality. Congestion slows movement. Passengers who miss trains due to queues, crowding or access problems immediately exit with annoyed bubble; AI does not intentionally waste time until late. Varied ticket types. Construction instant. Manual mass stock allocation. Own/external freight. Weather, demand spikes and delays, no facility breakdown. Aggregate and individual NPC statistics. Simulated routing must avoid conflicts in-game.

## IV. Commerce and logistics
Multiple products per shop; all catalog products available from start. Made-to-order and batch food production; no expiry. Dynamic supplier prices; delivery once daily. One expandable warehouse. Manual allocation carried by workers; per-product pricing; modular shop expansion; configurable opening hours. Only station-wide reputation, no separate store popularity. Public customers allowed in public zone. Freight contracts and internal logistics. Fixed percentage tax (rate TBD), bank loans, recruitment fees and wages, automatic utility charges based on use. Research costs money only (instant). Reports daily/weekly/monthly/all-time.

## V. Employees and services
Skill is only progression attribute, increases with experience; energy is a temporary working/resting status. Custom shifts; wages affect productivity. Visible litter and cleaners. Minor security disturbances affect satisfaction. Player sets toilet fee. Water/electricity are automatic operating expenses without networks. Manual employee management with optional automation.

## VI. Construction and progression
Land price increases each purchase. Demolition no refund; moving free. Main grid with furniture subgrid. Level requirements: money and passengers served only. Paid instant upgrade with short transition; architecture changes while layout and data persist. Six themes: Rural Heritage, Classic Metropolitan, Art Deco Regional, Grand Central, Modern Transit, Future Terminal. Research is permanent, independently purchasable without prerequisites or time cost; level can unlock facilities, no product catalog gate. Weather visual and affects simulation. Character dialogue/events informational only (no choice consequences). Main and side missions, achievements.

## VII. Experience and technical architecture
Official name Rail U. Phaser.js + TypeScript + Vite. Responsive web/PWA, phone portrait and landscape, desktop. Email/password authentication, three save slots per account. Local IndexedDB + Supabase cloud save, autosave and manual save. Indonesian/English selectable. GitHub, Cloudflare Pages planned. Simulation independent of renderer; browser client runs gameplay. Save ownership via RLS and safe conflict handling; no realtime multiplayer requirement. Never expose Supabase secret keys. Proposed HUD compact, contextual interaction, full management screens for scheduling/finance/armada etc. Original visual kits to be integrated. Exact pricing, tile footprints, thresholds and balancing pending gameplay tests.

## Roadmap
0.1 Foundation; 0.2 Railway Operation; 0.3 Passenger Life; 0.4 Commercial Life; 0.5 Employees; 0.6 Regional World; 0.7 Progression; 0.8 Cloud & Management; 0.9 Polishing; 1.0 tested release.

The 0.1 starter only implements a subset of the above. README lists actual scope and verification limitations.
