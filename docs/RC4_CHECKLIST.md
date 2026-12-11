# Rail U 1.0 RC4

## Installation (Windows / VS Code)
Back up the RC3 project and local/cloud saves. Extract the complete `rail-u` folder from this ZIP. Preserve `.env.local` (the provided configuration is included). Use the same browser origin and account/slot. Stop the previous Vite server before updating. Use Node.js 22+.

```powershell
npm install
npm audit
npm test
npm run build
npm run dev
```

Do not rerun `supabase/setup.sql` against the already-configured database. No database changes are required. Do not use a pre-RC4 client to write a save that has RC4 depot or track settings.

## New operations
- **Kereta → Rel & peron:** add up to three tracks as before, with shared left/right approach lengths of 10, 14 or 16 tiles. Change layout while no trains are active. This is configurable shared geometry, not free tile placement or an arbitrary network. All tracks use the same two approach layouts. Reconfiguring is free for this prototype.
- Build/extend/shorten additional platforms as before; shift an additional platform by up to four tiles left or right, within the original 48-tile-wide platform zone. Shifting is free and requires no active trains or passengers on that platform row. Train stops remain centered at x=42; a shifted platform must cover the full centered train to accept a stop. Island platform compatibility remains supported. The initial platform is protected.
- **Kereta → Kontrol:** hold/reopen arrivals per track. Red/green indicators show whether the track is occupied, held, or the shared approach is busy. A hold does not stop departures from an already occupied track. The signal does not guarantee that a particular consist fits the platform; existing capacity checks still apply. These are abstract game signals.
- **Kereta → Armada:** existing ready-made and custom train purchases remain. Each purchase creates inventory records automatically. The depot limits are 240 individual units, and one locomotive plus 1–3 cars per consist.
- **Kereta → Depo & bengkel:** buy a locomotive (heritage diesel 2,500; hood diesel 3,200; electric 4,200) or a carriage individually. Choose livery. Select a locomotive and 1–3 cars in order to create a consist without buying them again. Reconfigure available consists; removed vehicles return to depot. Release entire unused consists if there are no schedules referencing them. Assigned units cannot belong to multiple consists. Existing owned schedules are synchronized with updated consists, but a consist with a queued/active/off-map trip cannot be modified. Pending freight orders prevent removing the last freight car from the associated consist. Assembly, disassembly and repaint require an available workshop employee; repaint costs 120 per vehicle. No routine deterioration. Electric locomotive is a visual option; no power supply simulation for it.
- **Kereta → Jadwal:** choose newly assembled consist as owned service. Existing passenger/cargo logic still uses the derived consist cars. Freight color uses the corresponding box-van variants from the rolling stock kit. Livery can vary per car. No new coupler or bogie animation; door animation uses existing stopped/open sprites. Depot and workshop are management panels, not yet physical buildable buildings. Prices are provisional.

## Smoke tests in browser
1. Continue an RC3 save with previously purchased train; verify funds, scheduled services, employees and shops unchanged and check the new depot inventory. Reload and ensure vehicles are not duplicated.
2. Buy individual vehicles, assemble, repaint, verify costs and image variants, then schedule a journey. Try editing while the train is waiting, arriving, stopped, leaving or on a virtual journey; action must be rejected. Test workshop absence by changing shift, then restore it.
3. Add second and third tracks. Change bend profiles while idle and observe alignment of train movement and graphics. Test both directions, hold/reopen arrivals, and platform shortening/shifting. Ensure platform position does not strand passengers.
4. Test touch UI, portrait and landscape, cloud save, reload, restore and same-account cross-device revision conflicts. Do not open same save in two active tabs.
5. Capture screenshots of track transitions, depot panel and any browser console errors. Run `npm run build` before publishing.

## Verified here
- All 85 automated simulation tests passed (73 inherited + 12 RC4).
- Strict TypeScript check of simulation and independent UI modules passed using local TypeScript; Phaser/Supabase-dependent entrypoints not covered by that check.
- All 1,242 active manifest paths exist. All 8,419 previous asset files remain byte-identical. 96 derived rail textures generated and PNG dimensions/integrity validated.
- npm dependencies unavailable in the authoring environment; full Phaser build, actual rendering, PWA installation and real cloud account flow not verified. No lockfile generated here. Use the lockfile npm creates locally. This is a release candidate, not a final release.
