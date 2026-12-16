# Tema grafis Rail U

Pilih **Pengaturan → Tema grafis** dari layar judul atau menu permainan. Classic tetap menjadi bawaan. Refined tersedia untuk uji coba. Pemain bisa berganti tema saat bermain. Pilihan tersimpan di perangkat melalui `rail-u-experience` dan berlaku lintas slot di peramban itu.

## Stasiun level 1

| Aula dan fasilitas | Tampilan luar |
| --- | --- |
| [![Aula stasiun](tema-grafis/aula.png)](tema-grafis/aula.png) | [![Atap stasiun](tema-grafis/atap.png)](tema-grafis/atap.png) |

Tekan **Atap stasiun** untuk melihat atap hijau dan jam di atas pintu utama. Jam dinding dan jam atap mengikuti setiap menit di dalam gim, termasuk saat dijeda. Atap yang disunting pemain mengikuti bentuk rancangan mereka. Jam besar hanya dipasang di atap utama bawaan.

Lantai krem menandai lorong menuju peron. Kafe dan minimarket menurunkan tirai saat tutup, termasuk pada setiap modul perluasan. Lampu mengikuti waktu dan pilihan efek visual yang sudah ada.

[Lihat aula pada layar kecil](tema-grafis/aula-ponsel.png)

## Perbandingan pada perjalanan pertama

Dua tangkapan layar berikut diambil saat permainan dijeda pada perjalanan Lembah Lokal yang sama. Klik gambar untuk melihat detailnya.

| Classic | Refined |
| --- | --- |
| [![Classic](tema-grafis/classic.png)](tema-grafis/classic.png) | [![Refined](tema-grafis/refined.png)](tema-grafis/refined.png) |

[Pengaturan di layar kecil](tema-grafis/pengaturan.png) · [Kanopi dan gerbong saat pintu terbuka](tema-grafis/kanopi.png)

## Cakupan awal

Audit pada basis `c46ab37` menemukan 5.017 kunci di `src/assets.json` untuk 4.731 jalur unik. Semua berkas tersebut tersedia. Satu tema visual dapat dipakai di berbagai level arsitektur. Renderer memilih kunci yang sesuai dengan level, model, warna, arah dan fase animasi terlebih dahulu. Refined hanya mengganti tekstur untuk kunci yang sudah tersedia dalam kelompok lengkap.

| Kelompok | Isi | Ukuran dalam piksel dunia |
| --- | --- | --- |
| Heritage Diesel | Kiri dan kanan, tiga warna | 128 × 44 |
| Ekonomi | Lima tahap pintu, tiga warna | 192 × 44 |
| Peron level 1 | Sisi selatan dan pulau, masing-masing kiri, tengah, kanan | 16 × 48 |
| Kanopi level 1 | Kiri, tengah, kanan | 16 × 24 |
| Rel level 1 | Potongan berulang | 64 × 32 |
| Penanda level 1 | Patok, papan tujuan, nomor peron | 16 × 24, 48 × 32, 16 × 24 |
| Lantai dan dinding | Papan kayu, ubin, ambang, pintu, jendela, kolom dan sudut | Modul 16 × 16 atau 16 × 32, pintu 32 × 32 |
| Loket, kafe dan minimarket | Loket tiket dan dua toko dengan modul perluasan | 48 × 32, modul 16 × 32 |
| Fasilitas | Bangku, lampu berdiri dan lentera | 32 × 16, 12 × 32 dan 12 × 16 |
| Jam | Jam dinding dan ornamen jam atap | 16 × 16 dan 228 × 120 |

Total 89 PNG tambahan berukuran sekitar 1,03 MiB. Tiga warna mengikuti pilihan armada yang sudah ada, yaitu hijau emas, biru krem dan merah krem. Kereta lain, bangunan dan peron level 2–6, fasilitas selain daftar di atas, pilihan tampilan alternatif, karakter, dekorasi sekitar stasiun dan cuaca masih menggunakan aset Classic.

## Membuat aset

1. Gunakan sudut pandang samping dengan atap terlihat, garis luar gelap, kaca biru, cahaya dari kiri atas dan aksen kuningan. Tiga gambar sumber hasil generasi di `art-source/refined/` berada di luar berkas rilis. Gunakan `heritage.png` untuk armada, `concourse.png` untuk kios dan bangku serta `gable.png` untuk ornamen atap.
2. Jalankan `node scripts/build-refined.mjs` dari akar repositori dengan ImageMagick yang menyediakan perintah `convert`. Skrip menyiapkan transparansi dan ukuran, memisahkan panel pintu, menggambar tangga dan interior, lalu menggeser panel dalam lima tahap. Skrip juga membuat varian arah dan warna, rel serta modul peron. Bagian `scripts/refined-concourse.mjs` menyiapkan kios, tirai, bangku, ubin, lampu, dinding dan muka jam. Kode `src/refined-architecture.ts` menggambar panel atap sesuai ukuran bangunan serta jarum jam menurut waktu gim. Berkas PNG dan `src/refined-assets.json` disimpan di repositori. Build gim biasa dapat langsung memakainya.
3. Pertahankan skala sumber 4×. Satu ubin dunia 16 piksel memakai 64 piksel sumber. Titik acuan kereta tetap di tengah bawah. Lebar, waktu pintu, posisi penumpang dan lintasan tetap mengikuti gim. Ujung kiri dan kanan ubin berulang harus menyambung pada semua tingkat zoom.
4. Untuk migrasi berikutnya, tambahkan kelompok kunci Classic yang lengkap di skrip. Pertahankan semua arah, tahap animasi dan variasi bentuk dalam kelompok yang sama. Sambungkan bagian renderer yang sesuai jika jenis objeknya baru. Uji ukuran, pergantian tema saat dijeda dan tampilan di level yang belum dimigrasikan.

## Pemuatan dan pengujian

Classic memuat gambar pembanding Refined saat pemain membuka pengaturan. Pilihan Refined memuat dua contoh di judul serta paket lengkap saat stasiun dibuka. Setiap kelompok dalam adegan dimuat terpisah. Jika satu gambar hilang, rusak atau salah ukuran, seluruh kelompok itu tetap memakai Classic. Pilih Classic lalu Refined untuk mencoba memuat ulang. Kelompok aula, perabot, kafe dan minimarket dimuat terpisah. Gambar judul dan pratinjau katalog punya cadangan sendiri.

- `node --experimental-strip-types scripts/audit-asset-sets.mjs` menghitung inventaris PNG dan GIF termasuk paket Refined.
- `npm test` mencakup preferensi lama, dimensi, kelengkapan animasi, kegagalan satu gambar, perpindahan tema saat memuat dan penutupan adegan.
- `npm run build` memeriksa TypeScript serta menyiapkan rilis. Gambar publik disimpan dalam cache sesuai permintaan.
- Untuk uji manual, terima kontrak Lembah Lokal, tunggu kereta berhenti dan pintunya terbuka, lalu jeda. Ganti tema dua arah, tampilkan kanopi, lanjutkan hingga kereta berangkat. Ulangi dengan permintaan `assets/refined/economy_green_gold_door2.png` diblokir pada profil baru. Rangkaian hijau harus tetap Classic dan peron harus tetap Refined.
- Blokir `assets/refined/theme1_market_closed.png` saat memulai permainan baru. Minimarket dan modulnya harus memakai Classic, sedangkan aula, loket dan kafe tetap memakai Refined.
