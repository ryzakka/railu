# Rail U RC9.8 — Game Experience Polish

## What changed
- Railway: illustrated vehicle catalogue with five filters, model search, livery preview, clear purchase confirmation; assembly preview and capacity/length; duplicate-unit guard; fleet cards and collapsible repaint controls.
- Timetable: chronological expandable service rows, weekday filters, scheduled next arrival (not actual ETA); disabled entries remain editable. Original creation and fare controls retained.
- Shops: illustrated directory, one shop profile with separate product, operation and statistics views; capacity meter and original pricing, production and opening-hour controls retained.
- Employees: individual sprite cards and profile with skill, XP, energy and wage; assignment, uniform, shift and dismissal kept separate.
- Finance: tracked income, estimated costs and estimated operating result; paired daily bar chart, detailed accounting method and historical sections on demand. Not an accrual accounting statement.
- Regional: existing schematic map made keyboard accessible with city statistics and demand indicators.
- Construction: default service category, searches across all categories, compact task hub labels, original placement mechanics unchanged.
- Guide: optional current-state checklist, links to actual workspaces; tutorial tasks carry no monetary rewards and are not required. Progress is derived from the current save, not a new persistent system.
- CSS: original UI V3 and V4 artwork for slots and KPI cards; responsive panel sizing, larger touch targets and fewer always-visible details.

## Deliberate scope
No change to simulation rules, Supabase tables, save schema, or audio. RC9.9 is reserved for world and feature completion (physical depot/workshop, architectural expansion, remaining assets). This is not a final release.

## Verification performed
- 202 Node logic tests pass (196 RC9.7 regression + 6 RC9.8 tests).
- Strict TypeScript checks on modified independent UI modules pass.
- Full build not verified: `npm install --offline --ignore-scripts` failed with ENOTCACHED on @supabase/supabase-js. Phaser is also absent. A separate Chromium UI test was attempted; local file navigation failed with ERR_BLOCKED_BY_ADMINISTRATOR. No browser visual/FPS or cloud save results are claimed.

## Local acceptance checklist
Run `npm install`, `npm audit`, `npm test`, `npm run build`, `npm run dev`. Use a copy of an existing save and the same origin/account/slot. Test at desktop 1366x768, portrait 390x844 and landscape 844x390. Verify:
- Buy vehicle: each category/search, livery preview, no results, insufficient funds, purchase; confirm it enters inventory once.
- Assemble: preview with actual unit sprites, capacity/length, duplicate selections rejected, workshop requirements; check existing consists can still be edited.
- Timetable: all/weekday filters, disabled entries, new service form, changing class fares, next scheduled arrival.
- Shop: directory to profile, product price and production, operating hours and stats, back navigation, direct facility inspector link.
- Employees: directory, uniform, assignment, wages, shifts and dismissal; hiring still works.
- Finance: each period, graph labels, breakdown/history, no-record state.
- Regional: 12 city points, mouse/touch/keyboard, contract and cargo tabs.
- Guide: open actual task workspace, complete goals and reopen guide; closing dialog restores time controls.
- Build catalog: category, global search, place/rotate/move/remove, undo and roof visibility.
- Check text wrapping, overflow, keyboard focus, scroll and navigation across both languages. Check save/reload and cloud synchronization.
