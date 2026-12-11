# Rail U RC9.9 — Railway Flow & Timetable

Based on RC9.8. Priority changed to the user's actual playtest blocker: existing schedules could not be fully edited and the owned fleet workflow did not explain the next action. This is a cumulative source release, not a claim that every planned World & Feature Completion feature is finished.

## Playing the new workflow (Indonesian)

- Kereta → Mulai armada pribadi. Choose either a ready-made train (Rangkaian → paket siap pakai) or individual vehicles (Beli kendaraan → purchase at least one head and one carriage → Rakit rangkaian). Individual assembly needs an available workshop employee; if a workshop desk exists, the worker needs to be at the desk. Successful new assembly or package purchase leads directly to the new service form with the train preselected.
- Kereta → Rangkaian → Buat jadwal / Ubah komposisi / Lihat jadwal. An unscheduled train does not create a trip. Owned passenger services earn ticket-sale revenue and incur operating costs. Owned freight services allow incoming regional orders into the warehouse (not direct cargo sales revenue).
- Kereta → Jadwal & rute → choose a service → Ubah jadwal / jalur. Choose bebas (any compatible track), prioritas (preferred, may fall back), or tetap (fixed track, no automatic or manual fallback). Save. Existing trip snapshots do not change; use Kereta → Operasional jalur for waiting trains. A fixed service waits if the lane is held or occupied, subject to the existing 180-game-minute waiting/cancellation rule.
- Filter timetable by train, day, or scheduled track. List shows track policy. Can edit name, route, direction, arrival time, days, dwell, virtual journey, assigned owned train and fare when permitted. When an existing trip or relevant waiting passenger exists, lock timing, route and fleet; active regional contract also locks its timing/route. Name/track remain editable for future trips. Existing fares and IDs are preserved when changing track.
- Warning if weekly services for the same owned train overlap, including across week boundary. Calculation uses entry + dwell + exit + virtual return, not live delay forecast. Runtime still prevents simultaneous use. Long service recurring daily may itself take longer than a day; timetable conflict check compares separate schedules, not self recurrence.
- Kereta → Operasional jalur: waiting reason indicates driver, unavailable train, incompatible platform, shared movement, unavailable track, manual assignment, or dispatcher. A preferred lane with no usable platform can fall back; fixed lanes cannot. If a fixed lane is invalid due to later platform changes, it waits until resolved.

## Verification checklist

1. `npm install`, `npm audit`, `npm test`, `npm run build`, `npm run dev`.
2. Use a backup save; add a second track and sufficiently long platform (or shared island platform), edit existing service A to fixed track 1, B to fixed track 2. Hold lane 2 and observe waiting, not fallback. Release lane 2. Check preferred mode can fall back.
3. Buy a complete train; create first service from the immediate form. Buy separate units, assemble, and check the form preselects the new train. Try overlapping times and verify warning. Check existing active service cannot change its route/time, but can change future track. Observe revenue and cost after a service.
4. Check keyboard navigation, landscape and portrait UI, save/reload and cloud on a real browser. No Supabase migration, audio asset changes, or new art are required.

## Scope and limitations

- 202 legacy + 12 new automated logic tests passed. Independent strict TypeScript check for railway UI, passenger module and navigation passed. Full build attempted but Phaser and Supabase dependencies were missing in the local environment; live browser/mobile/cloud not verified.
- All assets remain unchanged. Existing maximum three tracks and three carriages, physical depot storage, full workshop building, fully free exterior/track construction, and remaining asset polish are not implemented by this update. Do not label these features completed. Final release requires actual integrated testing.
