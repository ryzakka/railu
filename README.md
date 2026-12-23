# Rail U 1.0.0-rc.11.3 — Early Game Balance & Campaign Flow

**Mulai di sini:** [Spesifikasi RC11.3](docs/RC11.3-EARLY-GAME-AND-CAMPAIGN-FLOW.md) · [Checklist QA RC11.3](docs/RC11.3-QA.md) · [Campaign RC11.2](docs/RC11.2-CAMPAIGN-EXPERIENCE.md). RC11.3 memperbaiki ekonomi pembukaan dengan stok awal toko dan roster pekerja yang sesuai kebutuhan awal, menambah kontrak Tier 1 dua gelombang yang terbuka setelah renovasi pertama, memberi petunjuk campaign kontekstual, serta memberi toleransi satu menit untuk hambatan kabut yang sangat kecil. Save tetap v11; tidak ada SQL atau perubahan skema Supabase. Jalur freight tetap opsional. Ini paket kandidat QA, bukan klaim rilis final sebelum build, browser, perangkat, FPS, cloud dan deployment diuji.

Baca [panduan Stasiun yang Hidup](docs/STASIUN-HIDUP.md) untuk memantau perjalanan, memilih proyek kota dan mencoba langsiran manual.

Panduan [kereta langsung dan pengaturan lalu lintas](docs/LALU-LINTAS.md) menjelaskan pos wesel, persilangan, penyusulan, dan misi operator.

## Cloudflare Pages

Gunakan cabang produksi `main`, direktori akar repositori, perintah `npm run build`, dan direktori keluaran `dist`. Cloudflare Pages membaca versi Node.js dari [`.node-version`](.node-version). Vite membaca [`.env.production`](.env.production) saat build produksi maupun pratinjau.

Berkas `.env.production` sudah memuat URL dan publishable key Supabase untuk login dan simpanan cloud Rail U. Cloudflare Pages dapat membangun gim tanpa mengatur kedua variabel itu di dasbor. Nilai `VITE_*` masuk ke JavaScript yang diunduh pemain. Jangan masukkan kunci rahasia, `service_role`, atau kata sandi ke berkas ini.

Vite memprioritaskan variabel yang sudah ada di lingkungan build. Jika nilai di dasbor berbeda dan ingin mengikuti repo, hapus duplikat `VITE_SUPABASE_URL` dan `VITE_SUPABASE_PUBLISHABLE_KEY` di lingkungan terkait lalu jalankan build ulang. Untuk proyek pengembangan yang berbeda, gunakan `.env.local` saat `npm run dev` atau `.env.production.local` saat `npm run build` dan isi kedua nilai dari proyek tersebut. Git mengabaikan kedua berkas lokal ini.

## Install

```powershell
npm install
npm test
npm run sim:early
npm run sim:contracts
npm run build
npm run dev
```

Jalankan `npm run sim:early` untuk simulasi campaign awal dan `npm run sim:contracts` untuk simulasi kontrak penumpang serta manifest barang tier 3. Pertahankan `.env.local`, cadangkan proyek dan slot save sebelum mengganti folder. Jangan jalankan ulang SQL Supabase; tidak ada perubahan skema database.

## Previous baseline: RC11.2 — Persistent Campaign & Guided Gameplay

Lihat [spesifikasi campaign RC11.2](docs/RC11.2-CAMPAIGN-EXPERIENCE.md) untuk sistem pencapaian campaign permanen dan panduan bermain per bab.

## Previous baseline: RC10.8 — Contract System Foundation

Lihat [spesifikasi RC10.8](docs/RC10.8-CONTRACT-SYSTEM-FOUNDATION.md) untuk fondasi permainan baru tanpa jadwal/armada dan sistem setup kontrak.


## Previous baseline: RC10.6 — Business & Economic Balance

**Mulai di sini:** [Panduan ekonomi, simulasi dan QA](docs/RC10-ECONOMIC-BALANCE.md). Pembaruan kumulatif RC10.5. Node.js 22+, `npm install`, `npm test`, `npm run build`, `npm run dev`. Cadangkan save; skema 8 dan konfigurasi Supabase tetap. Catatan versi sebelumnya di bawah bersifat historis.

# RC10.2 — Staff & Workforce Remastered

**Mulai di sini:** [Panduan staff dan QA](docs/RC10-WORKFORCE.md). Pembaruan kumulatif RC10 Logistics Update; Node.js 22+, `npm install`, `npm test`, `npm run build`, `npm run dev`. Cadangkan save sebelum upgrade. Tidak ada migrasi database Supabase.

# Rail U 1.0.0-rc.10.1 — Warehouse & Supply Chain

**Mulai di sini:** [Panduan logistik dan QA](docs/RC10-LOGISTICS.md). Pembaruan kumulatif RC10, bukan v1.0 Final. Node.js 22+, `npm install`, `npm test`, `npm run build`, `npm run dev`. Save schema 8 dan konfigurasi Supabase tetap. Cadangkan save sebelum memperbarui; jangan downgrade save saat kiriman sedang aktif.

# Rail U 1.0.0-rc.10 — Final Integration & Optimization

**Start here:** [RC10 release checklist (Indonesia)](docs/RC10-RELEASE-CHECKLIST.md). This is a cumulative candidate, not the final release. Node.js 22+ (automated tests run on 22.16.0). Install dependencies with `npm install`, run `npm audit`, `npm test`, `npm run build`, then `npm run preview`. Preserve existing `.env.local`, account and save slots. No database migration or new audio files required. Older notes below are historical.

# Rail U 1.0.0-rc.9 — Simulation Depth & Gameplay Balancing

**Start here:** [RC9 changes, benchmark and browser checklist](docs/RC9_CHECKLIST.md). Cumulative release; save schema 8, Supabase configuration and audio slots retained.

## Previous release

# Rail U 1.0.0-rc.8 — World & Atmosphere

**Start here:** [RC8 changes, audio manifest and browser checklist](docs/RC8_CHECKLIST.md). Cumulative release; existing save schema and Supabase configuration retained.

## Previous: Rail U 1.0.0-rc.7 — UI & Game Experience

**Start here:** [RC7 changes and browser checklist](docs/RC7_CHECKLIST.md). This cumulative release preserves RC6 saves, assets and configured Supabase. No new database changes. Full build and actual browser testing remain outstanding.

**Current version: 1.0 RC6 — Economy, Management & Business Remastered.** Start with [RC6 installation and test checklist](docs/RC6_CHECKLIST.md). Existing Supabase configuration and save schema version 8 are retained.

**Current version: 1.0 RC5 — Station Life & Service Remastered.** Start with [RC5 installation and test checklist](docs/RC5_CHECKLIST.md). Existing Supabase settings and save schema version 8 are retained.

# Rail U 1.0.0-rc.3 — Construction & Modular Freedom

**Start here:** [RC3 changes and test checklist](docs/RC3_CHECKLIST.md). The existing Supabase configuration, account and three save slots are retained. Do not run setup.sql again. Back up the project and saves before updating; do not downgrade a save with RC3 modules.

# Rail U 1.0.0-rc.2 — Station Architecture & World Remastered

**Start here:** [RC2 changes and test checklist](docs/RC2_CHECKLIST.md). Supabase configuration remains the same; do not rerun setup.sql. Existing saves are compatible with RC2; do not downgrade saves containing new architecture types.

# Rail U 1.0.0-rc.1 — Integration & QA

**Start here:** [RC1 changes, installation and test checklist](docs/RC1_CHECKLIST.md). The configured Supabase project already has its table and RLS policies. Do not rerun setup.sql. Use the existing account and slot. The historical release notes below document older versions.

# Rail U 0.8 — Progression & Cloud

Continues v0.6; all 20 source asset kits retained. Prototype, not production release.

## Run
Node.js 22+; `npm install`, `npm run dev`. `npm test` runs simulation tests. `npm run build` checks TypeScript and bundles Vite. Dependency installation/build was unavailable in the authoring environment; browser and real cloud tests are outstanding. No lockfile was generated because npm packages could not be resolved here. Generate and commit one after installation.

## Progression
Open **Perkembangan / Progress**: level, land, research, missions and finance. Six level themes, 32 matching sprite keys per level from Theme Upgrade Kit V2, plus fallback textures. Upgrade requires cash and passengers boarded + alighted. Five independent instantaneous research purchases, six expansion parcels with rising prices, four example missions/achievements. Weather cycles deterministically by day (clear/rain/fog), affects comfort and game dispatch; day/night and weather overlays are drawn procedurally. Information dialog uses a popup portrait in the progression panel. All amounts and thresholds are provisional. Tax 5% of measured operating receipts; example loan 5,000 repay 5,500 in daily installments up to 500. Cashflow ledger starts at migration; it is not accrual accounting. Loan proceeds and rewards are cash inflows but not taxable operating receipts. Legacy statistics remain available in Business. Local save migrations are supported from v0.1–0.6.

## Cloud setup for a separate Supabase project
1. Create/use your own Supabase project. In SQL Editor run `supabase/setup.sql` once (policies are intentionally not idempotent). Enable email/password Auth and configure your site's URL/redirect URLs. Keep email confirmation enabled unless you explicitly decide otherwise.
2. Copy `.env.example` to `.env.local`; fill URL and **publishable** key (never secret or service_role). Restart Vite. For a production build of your own fork, update both public values in `.env.production`.
3. Sign up, confirm email if required, sign in. Account-scoped local slots and 3 cloud slots. Without configured cloud, local-only development mode works. **Import old save** copies a pre-account local save into the selected account slot; it never deletes the old save. The local database is scoped by browser origin.
4. Local autosave ~30 seconds; cloud autosave ~120 seconds when online and authenticated, manual Save attempts both. Cloud revision is stored alongside the local snapshot. Writes are conditional on the known revision, new slots use insert, and conflicts fail closed rather than overwriting. Menu provides explicit restore and upload with confirmation when replacing an existing cloud record. If a cloud conflict occurs, local play is preserved. Offline continuation of an already-authenticated session is best-effort; no cross-tab lock, no robust full offline authentication. Never use multiple tabs for the same slot.
5. Verify with two accounts: each sees only its own rows, slots 1–3 only; no unauthenticated access; stale revision cannot update. Test two devices, offline restore, email confirmation, refresh/login, and build. No live Supabase database has been changed by this package.

Docs: https://supabase.com/docs/guides/auth/passwords ; https://supabase.com/docs/guides/database/postgres/row-level-security ; https://supabase.com/docs/guides/getting-started/api-keys

## Limits
Full free-form rails, expansion beyond fixed map, fully redesigned expandable hall walls, subgrid furniture, full profession animations, rich mission content, detailed inventory accounting, PWA installation and complete localization are outstanding. Visual rendering, cloud integration, SQL RLS and actual browser performance not yet tested. Do not treat the prototype as finished.

## v0.9.0 — Visual & Cloud integration

This release preserves the v0.8 save schema (version 8), all 20 asset packs, and previous simulation modules. The revised HUD uses the supplied pixel-art icons and nine-slice button/panel images, a collapsible construction catalog, camera controls and responsive portrait/landscape layouts. Entrances and track cells are reserved against new blocking furniture. The local/cloud save operations are serialized. Language selection persists locally. A web app manifest, app icons and a production-only service worker provide a basic PWA shell and runtime caching of public assets; full offline play is not guaranteed, especially for account authentication.

### Configured Supabase project
- Project ref: `xlowubplrgzckjcqrqbz`.
- See [Cloudflare Pages](#cloudflare-pages) for production settings. For local development, copy `.env.example` to `.env.local` if you need cloud saves.
- The `public.rail_u_saves` table and three ownership policies have been installed on the specified project. RLS is enabled; anonymous access is revoked. Do not run setup again on that project unless intentionally repairing the schema. Never put a secret/service-role key in the frontend.
- In the Supabase Authentication settings, verify email/password is enabled, set the Site URL and redirect allowlist to your actual deployment URL and development URL as appropriate. Test sign-up, email confirmation if enabled, sign-in, save, reload and restore on another device using a test account you control.

### Run / deploy
```sh
npm install
npm run dev
npm test
npm run sim:contracts
npm run build
```
For Cloudflare Pages, build command `npm run build`, output directory `dist`. Deploy only after local build and browser smoke tests pass. Keep the generated package-lock.json when npm installation succeeds.

### Verified and pending
52 simulation tests pass; independent TypeScript modules pass type-checking; 843 manifest paths and 8,325 original PNG files are present. Supabase database metadata confirms RLS and role grants, and security advisor returned no lints at setup. npm install failed in the authoring environment because registry DNS resolution was unavailable (EAI_AGAIN). Full Phaser/Supabase build, actual rendering, PWA installation, email flow and cross-device saves remain to be tested. The current release is a prototype, not a production-ready v1.0. Free-form tracks and modular shop expansion, comprehensive subgrid placement, complete localization and remaining gameplay balancing are not completed by this release.

## RC9.2 — Motion & World Detail
See [the RC9.2 checklist](docs/RC9_2_MOTION_AND_WORLD.md) for the motion, world detail and validation changes. This is a complete cumulative release; installation does not require previous RCs.

## RC9.3 — Comprehensive Asset Integration, phase 1
See [integration notes and test checklist](docs/RC9.3-asset-integration.md) and [static asset audit](docs/RC9.3-asset-audit.json). This cumulative version retains RC9.2 source assets and adds all passenger appearances, actor texture atlases, expanded fleet, visual variants and decorative construction, modular shop ends, portraits and selected management UI icons. Full browser build is not verified.

## RC9.4
See [RC9.4 integration and local verification](docs/RC9.4-ASSET-INTEGRATION.md).

## RC9.5 — Architecture, Facilities & Asset Integration III
See [RC9.5 facilities and local validation](docs/RC9.5-FACILITIES.md) and [asset audit](docs/RC9.5-asset-audit.json). This cumulative release includes luggage lockers, paid lounge, first aid and gardening staff, and assignable physical service desks. The physical rail depot and fully free-form exterior remain pending.

## RC9.6 — Living Station & Animation Integration
See [RC9.6 implementation and local checklist](docs/RC9.6-LIVING-STATION.md). Door-target presentation, smooth camera controls, canopy fade, street decoration, service activity feedback and multi-planter gardening. Full browser validation remains pending.

## RC9.7 — Architecture & Game Flow
See [RC9.7 notes and playtest checklist](docs/RC9.7-ARCHITECTURE-UX.md). Use this cumulative project in place of RC9.6. No database or audio migration is required.

## RC9.8 — Game Experience Polish
See [RC9.8 notes and playtest checklist](docs/RC9.8-GAME-EXPERIENCE.md). Use this cumulative project in place of RC9.7. No database, save schema or audio changes are required.

## RC9.9 — Railway Flow & Timetable
See [RC9.9 notes and playtest checklist](docs/RC9.9-RAILWAY-FLOW.md). Cumulative release; no database or audio migration needed.

### RC10.3 — Passenger Life & Station Services
Inventori dan staff RC10.2 dipertahankan; lihat [panduan](docs/RC10-PASSENGER-LIFE.md). 251 tes logika lulus; build/browser belum terverifikasi.

### RC10.4 — Construction & Architecture
Open **Bangun → Editor denah & ruangan** (Build → Layout & room planner) for a paused, transactional layout editor. See [RC10-ARCHITECTURE](docs/RC10-ARCHITECTURE.md) for controls, migration and current scope.
