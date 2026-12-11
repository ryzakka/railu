# RC10 — Final Integration & Optimization

Kandidat kumulatif dari RC9.9. Tidak ada perubahan schema save (8), aset, SQL, maupun audio. Fokus perbaikan: penyimpanan, beban pathfinding, dan konsistensi cache produksi. Jangan menyebut kandidat ini v1.0 final sampai pengujian integrasi berikut berhasil.

## Instalasi dan verifikasi awal (Windows / PowerShell)

Cadangkan folder proyek lama dan pastikan save cloud terbaru dapat dipulihkan sebelum mengganti versi. Gunakan origin browser yang sama untuk save lokal (misalnya http://localhost:5173). Ekstrak ke folder baru, buka terminal pada folder yang memiliki package.json. Jangan menimpa .env.local yang sudah dikonfigurasi jika berbeda. Jalankan tiap perintah secara terpisah; berhenti bila gagal.

```powershell
node -v
npm install
npm audit
npm test
npm run build
npm run dev -- --host 127.0.0.1 --port 5173 --strictPort
```

Jika origin sebelumnya http://localhost:5173, buka alamat localhost yang sama; jangan beralih ke 127.0.0.1 untuk membaca save IndexedDB. Jika port sibuk, hentikan server lama terlebih dahulu. Node 22.16.0 digunakan untuk tes logika. Simpan package-lock.json hasil npm install ke Git; setelah tersedia gunakan npm ci pada CI. Jangan jalankan npm audit fix --force tanpa memeriksa perubahan dependensi.

## Gerbang A — alur permainan (desktop)

- [ ] Lanjutkan save RC9.9; ulangi dengan slot baru. HUD dan dunia tampil, tidak ada layar kosong/error konsol.
- [ ] Bangun loket, rekrut petugas, tugaskan, lihat penumpang dilayani. Buka objek langsung; navigasi kembali sesuai konteks.
- [ ] Bangun/perpanjang peron kedua. Kereta → Jadwal & rute → pilih jadwal → Ubah jadwal/jalur; set Tetap jalur 2. Tahan jalur, pastikan kereta menunggu; lepas, pastikan masuk. Ulangi mode Prioritas dan pastikan fallback bila kompatibel.
- [ ] Kereta → Mulai armada pribadi → beli paket atau beli unit → rakit (teknisi siap) → buat jadwal. Pastikan armada terpilih otomatis, jadwal aktif, masinis bertugas, tiket menghasilkan pendapatan, biaya muncul.
- [ ] Periksa bentrok jadwal dan alasan menunggu. Pastikan perubahan pada jadwal yang terkunci tidak mengubah perjalanan aktif.
- [ ] Pesan barang, distribusikan, uji produksi, toko, fasilitas dan staf. Uji tarif bagasi/lounge, pengambilan bagasi dan penumpang yang hampir terlambat.
- [ ] Uji pause/1×/2×/3×/5×, zoom, drag, pintu gerbong, boarding dan alighting, perubahan waktu/cuaca. Periksa 6 tema pada save uji yang memenuhi syarat.

## Gerbang B — ponsel & performa

- [ ] Desktop 1366×768 dan 1920×1080; potret 360×800 dan 390×844; landscape 844×390. Lakukan juga pengujian perangkat nyata, bukan hanya emulasi.
- [ ] Panel dapat ditutup/kembali, tidak ada teks terpotong, kontrol dapat disentuh, dunia tidak tertutup seluruhnya saat tidak mengelola, pinch dan drag tidak memicu pembangunan tak sengaja.
- [ ] Buka DevTools Performance, rekam 30–60 detik dengan stasiun ramai pada 1× dan 5×. Catat FPS, long tasks, RAM dan error. Target awal 60 FPS desktop, 30 FPS ponsel; bukan hasil yang telah tercapai.
- [ ] Mainkan setidaknya 7 hari gim, cek pertumbuhan memori dan keseimbangan bisnis. Uji stasiun tingkat tinggi secara terpisah.

## Gerbang C — save & akun (gunakan akun/slot uji, bukan save utama)

- [ ] Simpan lokal, refresh alamat yang sama, bandingkan saldo, jadwal, fasilitas dan inventory.
- [ ] Uji pindah slot saat pemuatan; tombol harus terkunci sampai aksi selesai. Uji beberapa penyimpanan beruntun.
- [ ] Uji gagal tulis IndexedDB di lingkungan uji; kembali ke judul tidak boleh menghilangkan permainan saat penyimpanan lokal gagal.
- [ ] Dua akun berbeda tidak dapat membaca save satu sama lain. Uji login, logout, pemulihan cloud dan unggah lokal eksplisit.
- [ ] Dua perangkat pada slot uji: perubahan dengan revision lama ditolak; save lokal tidak hilang. Jangan menjalankan dua tab aktif untuk slot yang sama; belum ada kunci lintas tab.
- [ ] Putus koneksi sesudah login, simpan lokal, sambungkan lagi, cek sinkronisasi. Offline login penuh tidak dijamin.

## Gerbang D — produksi & deployment

- [ ] `npm run build` berhasil; output dist/sw.js mempunyai nama cache berbasis hash dan daftar app-shell JS/CSS.
- [ ] `npm run preview` dan buka alamat yang diberikan (save origin preview berbeda dari dev). Uji pembaruan service worker: tutup semua tab versi lama, buka ulang, pastikan versi terbaru. Art dimuat/cache sesuai kebutuhan; permainan offline penuh tidak dijamin.
- [ ] Cloudflare Pages: build command `npm run build`, output directory `dist`; konfigurasi VITE_SUPABASE_URL dan VITE_SUPABASE_PUBLISHABLE_KEY dengan nilai publik proyek yang sudah ada. Jangan commit secret/service role. Atur URL autentikasi untuk domain produksi. Tidak menjalankan SQL ulang.
- [ ] Audit dependensi dari lockfile dan tes browser setelah deployment. Pastikan HTTPS, login, save/restore, PWA dan aset tidak menghasilkan 404.

## Yang telah diuji di lingkungan authoring

- 214 tes RC9.9 + 8 tes RC10 = 222 lulus. Perbandingan rute BFS, save roundtrip, antrean save, kontrol dan injeksi cache build menggunakan fixture.
- 4.920 referensi manifest, 56 pasangan atlas, 8.828 berkas aset RC9.9 tidak berubah.
- Benchmark simulasi headless 7 hari penuh: RC9.9 1.151 ms; RC10 870 ms (satu pengukuran, bukan benchmark FPS). Snapshot JSON akhir identik (SHA-256 6bd12beb7917f493699dcd3314ea597ccdfa8b14d98f909e744483ab1215dc40), 403 naik, 362 tertinggal, saldo 18.538.
- TypeScript independen tanpa modul Phaser/Supabase berhasil. Instalasi npm gagal EAI_AGAIN registry.npmjs.org. Full build, audit terbaru, pengujian browser, performa GPU, serta cloud nyata belum lulus/terverifikasi. Lockfile tidak dapat dibuat.
- Lingkup yang belum selesai: depo dan bengkel fisik penuh, pembangunan rel dan eksterior bebas, batas 3 jalur/3 gerbong, pemolesan seluruh aset fungsional, audio tambahan, dan balancing tingkat tinggi. Jangan menganggap telah diimplementasikan. Tentukan bersama apakah fitur ini menjadi syarat rilis atau ditunda.
