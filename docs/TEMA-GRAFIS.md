# Tema grafis Rail U

Pilih **Pengaturan → Tema grafis** dari layar judul atau menu permainan. Classic tetap menjadi bawaan. Refined tersedia untuk uji coba. Pemain bisa berganti tema saat bermain. Pilihan tersimpan di perangkat melalui `rail-u-experience` dan berlaku lintas slot di peramban itu.

## Karakter, armada dan lingkungan

Galeri ini menampilkan satu pose untuk setiap penampilan karakter dan satu contoh warna untuk setiap model kereta. Klik gambar untuk melihat ukuran penuh.

| 36 penumpang dan 20 tampilan pegawai | 10 lokomotif dan 21 jenis gerbong |
| --- | --- |
| [![Karakter Refined](tema-grafis/karakter.png)](tema-grafis/karakter.png) | [![Armada Refined](tema-grafis/armada.png)](tema-grafis/armada.png) |

Ketiga belas profesi dan tujuh pilihan seragam mengikuti gerakan yang sudah ada, termasuk mengangkut barang dan mendorong troli. Profil penumpang dan panel pegawai memakai gambar dari pose menghadap depan.

[![Taman, jalan dan pintu masuk Stasiun Embun](tema-grafis/lingkungan.png)](tema-grafis/lingkungan.png)

Di semua level, taman bunga dan pohon menempati jalur dekorasi tetap. Lampu jalan mengikuti waktu dan pengaturan efek visual. Mobil, pejalan kaki dan merpati mengikuti pengaturan animasi. Petak yang bisa dibangun tetap tersedia.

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

## Cakupan Refined

Renderer memilih kunci sesuai level, model, warna, arah dan fase animasi. Tema mengganti gambar sambil mempertahankan ukuran di peta, titik pijak, jalur dan waktu animasi.

| Kelompok | Isi | Ukuran dalam piksel dunia |
| --- | --- | --- |
| Lokomotif dan kabin | Dua arah dan tiga warna, pintu sesuai model | 128 × 44 atau 192 × 44 |
| Gerbong | Tiga warna, lima tahap pintu pada ekonomi, bisnis, eksekutif dan restoran | 192 × 44 |
| Karakter | 56 atlas dengan 3.152 bingkai dan 56 avatar | 16 × 24, dengan troli 32 × 24 |
| Lingkungan level 1–6 | Pohon, tanaman, lampu jalan, mobil dan merpati | 12 × 32 sampai 40 × 54, merpati 16 × 12 |
| Peron level 1 | Sisi selatan dan pulau, masing-masing kiri, tengah, kanan | 16 × 48 |
| Kanopi level 1 | Kiri, tengah, kanan | 16 × 24 |
| Rel level 1 | Potongan berulang | 64 × 32 |
| Penanda level 1 | Patok, papan tujuan, nomor peron | 16 × 24, 48 × 32, 16 × 24 |
| Lantai dan dinding | Papan kayu, ubin, ambang, pintu, jendela, kolom dan sudut | Modul 16 × 16 atau 16 × 32, pintu 32 × 32 |
| Loket, kafe dan minimarket | Loket tiket dan dua toko dengan modul perluasan | 48 × 32, modul 16 × 32 |
| Fasilitas | Bangku, lampu berdiri dan lentera | 32 × 16, 12 × 32 dan 12 × 16 |
| Jam | Jam dinding dan ornamen jam atap | 16 × 16 dan 228 × 120 |

Paket Refined berisi 485 PNG (sekitar 9,90 MiB di penyimpanan). Sebanyak 261 gambar armada mencakup tiga warna yang tersedia dalam gim, yaitu hijau emas, biru krem dan merah krem. Arsitektur dan peron level 2–6, fasilitas di luar daftar, ilustrasi dialog, antarmuka utama dan efek cuaca masih memakai desain sebelumnya.

## Membuat aset

Jalankan `node scripts/build-refined.mjs` dari akar repositori dengan ImageMagick yang menyediakan perintah `convert`. PNG hasil olahan dan `src/refined-assets.json` disimpan di repositori sehingga build biasa dapat langsung memakainya. Enam gambar sumber hasil generasi di `art-source/refined/` berada di luar paket rilis.

- **Armada** menggunakan `heritage.png`, `engines.png` dan `freight.png`. Skrip utama dan `scripts/refined-fleet.mjs` menyiapkan transparansi, memisahkan pintu, menggambar interior, menata jendela, lalu membuat variasi arah, warna dan tahap pintu sesuai kunci Classic. Titik acuan kereta berada di tengah bawah.
- **Karakter** digambar secara terprogram oleh `scripts/refined-actors.mjs`. Skrip membaca posisi bingkai atlas Classic dan menggandakan resolusinya. Nama bingkai tetap sama. Setiap avatar berasal dari pose `idle_south_0`.
- **Lingkungan** menggunakan `gardens.png`. Skrip `scripts/refined-landscape.mjs` menyiapkan pohon, tanaman, kendaraan, lampu dan animasi merpati. Kode `src/terrain-art.ts` menggambar jalan, marka, taman serta hamparan rumput yang juga digunakan di tepi depo.
- **Bangunan** menggunakan `concourse.png` dan `gable.png`. Skrip `scripts/refined-concourse.mjs` menyiapkan kios, tirai, bangku, ubin, lampu, dinding dan muka jam. Kode `src/refined-architecture.ts` menggambar panel atap dan jarum jam.

Gunakan skala 4× untuk gambar dunia dan 2× untuk karakter. Saat menambahkan aset, pertahankan semua arah, tahap animasi dan variasi bentuk dalam kelompok yang sama.

## Pemuatan dan pengujian

Classic memuat gambar pembanding saat pemain membuka pengaturan. Refined memuat dua gambar kereta di judul. Saat stasiun dibuka, gim memuat lingkungan, fasilitas awal, Heritage Diesel dan gerbong ekonomi. Atlas karakter dan keluarga kereta lainnya dimuat saat pertama kali dibutuhkan.

Jika satu gambar hilang, rusak atau salah ukuran, kelompok terkait tetap memakai Classic. Pilih Classic lalu Refined untuk mencoba lagi. Gambar judul, avatar dan pratinjau katalog punya cadangan sendiri.

- `node --experimental-strip-types scripts/audit-asset-sets.mjs` menghitung inventaris PNG dan GIF termasuk paket Refined.
- `npm test` mencakup preferensi lama, dimensi, kelengkapan animasi, kegagalan satu gambar, perpindahan tema saat memuat dan penutupan adegan.
- `npm run build` memeriksa TypeScript serta menyiapkan rilis. Gambar publik disimpan dalam cache sesuai permintaan.
- Untuk uji manual, terima kontrak Lembah Lokal, tunggu kereta berhenti dan pintunya terbuka, lalu jeda. Ganti tema dua arah, tampilkan kanopi, lanjutkan hingga kereta berangkat. Ulangi dengan permintaan `assets/refined/economy_green_gold_door2.png` diblokir pada profil baru. Rangkaian hijau harus tetap Classic dan peron harus tetap Refined.
- Blokir `assets/refined/theme1_market_closed.png` saat memulai permainan baru. Minimarket dan modulnya harus memakai Classic, sedangkan aula, loket dan kafe tetap memakai Refined.
