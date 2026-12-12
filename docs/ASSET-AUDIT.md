# Audit aset dan dekorasi stasiun Rail U

Audit ini mencakup gambar PNG dan GIF di `public/assets`. Angka berikut diambil setelah paket dekorasi ditambahkan di atas `main` pada commit `8430ca6`.

| Kelompok rujukan | Jumlah file |
| --- | ---: |
| Jalur unik di manifest tekstur `src/assets.json` | 4.649 |
| Rujukan tambahan di potret, dialog, atlas aktor, HTML, CSS, dan kode | 162 |
| Kandidat di folder ikon dan barang yang dipilih lewat jalur dinamis | 152 |
| Di luar manifest, rujukan langsung, dan folder dinamis yang diperiksa | 3.808 |
| **Total gambar** | **8.771** |

Dari 3.808 file di baris terakhir, 844 identik byte demi byte dengan file pada tiga kelompok pertama. Beberapa di antaranya adalah salinan dari paket versi lain. Pemeriksaan statis membuktikan ada atau tidaknya rujukan yang ditemukan. Kemunculan tekstur di setiap situasi permainan perlu diuji terpisah.

## Cara pemeriksaan

- Hitung satu kali per jalur gambar. Manifest mencatat 4.929 kunci untuk 4.649 jalur unik. Cek target setiap jalur di direktori `public`.
- Tambahkan jalur dari `src/portraits.json`, daftar pose `dialogueCast`, dan URL gambar literal di sumber aplikasi. Tambahkan PNG atlas dari grup pada `src/actor-atlases.json`. Ada 3.120 kunci frame aktor dalam 56 grup atlas. Renderer dapat mengambil frame dari atlas tanpa meminta PNG aslinya.
- Kelompokkan sisa gambar di folder ikon kit UI V1, V3, V4 dan `rc10-logistics` sebagai kandidat rujukan dinamis. Bandingkan grup tersisa dengan grup terdahulu menggunakan SHA-256.
- Semua jalur yang dirujuk langsung dalam pemeriksaan ini memiliki file.

## Contoh aset di luar rujukan yang ditemukan

| Paket | Contoh |
| --- | --- |
| Furnitur penumpang | Rangkaian kursi tunggu biru, hijau, dan merah. Ada juga papan pengumuman, poster, dan versi papan rute dari kit furnitur. |
| Tema stasiun | 1.162 file dari kit V1 dan 770 dari kit V2. Rujukan bertema di gim mencakup elemen arsitektur dan furnitur yang bisa berbeda antarlevel. |
| Animasi dan UI | 627 file dari kit animasi V2 dan 161 dari kit UI V2. Arsip ini juga memuat gambar pratinjau. |

Sebelum perubahan ini, kedua sprite troli bagasi dari kit furnitur juga berada di luar kelompok berujukan. Keduanya sekarang bisa dipilih dari pemeriksa dekorasi.

## Dekorasi yang bisa dibangun

Buka **Bangun → Dekorasi**. Untuk mengganti rupa, pilih objek di peta lalu buka **Ganti tampilan**.

| Dekorasi | Petak | Biaya | Tampilan |
| --- | --- | ---: | --- |
| Kotak bunga | 2 × 1 | 85 | Aster putih, bugenvil |
| Air mancur | 2 × 2 | 260 | Batu alam, mozaik biru |
| Umbul-umbul | 2 × 1 | 90 | Warna-warni, merah putih |
| Miniatur lokomotif | 2 × 1 | 180 | Model lokomotif uap |
| Troli bagasi pajangan | 2 × 1 | 75 | Dengan koper, kosong |

Tujuh sprite baru ada di `public/assets/Rail_U_Station_Decor`. Troli berisi dan kosong memakai dua sprite yang sudah ada. Dekorasi menempati petak fisik dan memakai aturan konstruksi untuk menjaga akses penumpang serta staf. Jenis dekorasi dan pilihan rupa disimpan bersama objek stasiun.

Inventaris berikutnya mengelompokkan file per set dan mencatat integrasi koper. [Inventaris set](ASSET-SETS.md)
