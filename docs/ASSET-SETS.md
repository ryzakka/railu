# Inventaris set aset Rail U

Jalankan dari direktori proyek dengan Node.js dan simpan hasilnya sebagai JSON.

```sh
node --experimental-strip-types scripts/audit-asset-sets.mjs > /tmp/railu-asset-sets.json
```

Setiap entri mencantumkan fungsi aset, folder set dan jalur gambar. Salinan identik diberi jalur padanannya bila gambar yang sama sudah tercatat sebagai rujukan langsung atau kandidat jalur dinamis. Frame satu pose tetap terkelompok dalam folder per karakter. Hasil pencocokan statis membantu menyeleksi aset. Aset pilihan kemudian diperiksa melalui penggunaan di gim.

## Inventaris setelah koper terpasang

| Kelompok | Set | Gambar tanpa rujukan teridentifikasi |
| --- | ---: | ---: |
| Dekorasi | 2 | 5 |
| Fasilitas | 16 | 152 |
| Tema | 252 | 1.918 |
| Animasi | 76 | 688 |
| Pratinjau dan lembar sprite | 82 | 431 |
| Antarmuka | 24 | 411 |
| Pencahayaan | 3 | 130 |
| Arsitektur | 6 | 49 |
| Armada | 1 | 16 |
| Potret | 5 | 5 |
| **Total** | **467** | **3.805** |

Snapshot ini mencakup 8.771 gambar. Dari kelompok yang belum teridentifikasi, 820 identik dengan file yang punya rujukan langsung dan 30 identik dengan file kandidat rujukan dinamis. Kedua hitungan salinan memakai SHA-256 dan dihitung per jalur.

## Tahap integrasi pertama

- **Dekorasi.** Koper biru, cokelat, dan merah menjadi satu dekorasi satu petak. Pilih **Bangun → Dekorasi → Koper pajangan**, lalu pilih warna melalui **Ganti tampilan**. Kotak bunga, air mancur, umbul-umbul, miniatur, dan troli berada di katalog yang sama.
- **Fasilitas.** Prioritaskan pasangan sprite yang cocok dengan keadaan fasilitas dan dapat memakai mekanik yang sudah ada, termasuk lampu yang menyala dan padam. Kursi lepas dan gerbang membutuhkan pemeriksaan petak, akses, dan penggunaan.
- **Tema.** Cocokkan elemen interior dengan enam tingkat yang sudah ada. Uji pergantian tema ketika stasiun direnovasi.
- **Animasi.** Integrasikan per role, kegiatan, dan empat arah. Set gerak troli porter mendapat prioritas karena aktivitas pengantaran sudah tersedia.

Jumlah gambar dihitung per file. Set animasi dinilai kelengkapan frame dan arah, sedangkan ukuran dan titik pijak sprite furnitur dicocokkan dengan petak permainan.
