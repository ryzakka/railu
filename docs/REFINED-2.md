# Rail U · Refined 2.0

## Patokan gambar

Gunakan gerbong biru krem dan atap stasiun berjam sebagai acuan. Periksa bentuk saat kamera jauh sebelum menambahkan detail dekat. Tepian gelap memisahkan kaca dari logam. Pinggir atas dan kiri menangkap cahaya gading, sedangkan sisi bawah menampakkan bayangan lis.

| Unsur | Panduan |
|---|---|
| Kamera | Pandangan tinggi dari selatan. Garis bubungan utama sejajar rel. Hindari sisi bangunan yang membentuk perspektif isometrik. |
| Bangunan satu lantai | Sasaran 65–75% atap, 20–30% tampak depan, sekitar 5% kaki bangunan. Menara dan bangunan bertingkat memperlihatkan lebih banyak dinding. |
| Warna | Kontur biru arang, logam biru minyak, kaca nila, lis krem, bata terakota. Gunakan kuning keemasan untuk aksen. Hijau dedaunan lebih redup di tepi peta. |
| Detail | Pisahkan bidang terang dan gelap sebelum menambahkan gurat genteng. Kusen dan pintu harus terbaca dari jauh. |
| Jangkar | Titik tengah bawah untuk bangunan lepas. Pertahankan titik kiri atas atap bengkel yang bisa dibuka. |
| Skala | Satu petak dunia 16 piksel. Gambar kendaraan dan bengkel diekspor 4×. Bangunan 288 × 288 disesuaikan ke lahan dengan batas aman jalan dan rel. |
| Lingkup | Hanya tema Refined. Berkas penyimpanan, simulasi, lalu lintas, dan luas tanah yang dapat dibangun tetap sama. |

## Melihat hasil

Pilih **Pengaturan → Tema grafis → Refined**. Perkecil tampilan sampai stasiun dan depo terlihat bersamaan. Dari jalan di sebelah timur stasiun, ikuti sungai ke barat sampai jembatan kayu. Saat menjelang malam, amati lampu rumah dan perahu dari tepi air.

[![Tampilan seluruh kawasan di level 2 pada zoom 0,65×](tema-grafis/refined-2.png)](tema-grafis/refined-2.png)

| Kampung dan jembatan · 1× | Bengkel dan menara air · 1,25× |
|---|---|
| [![Tepi sungai](tema-grafis/refined-2-kampung.png)](tema-grafis/refined-2-kampung.png) | [![Depo](tema-grafis/refined-2-depo.png)](tema-grafis/refined-2-depo.png) |

## Empat belas tahap

| Tahap | Perubahan yang bisa diperiksa |
|---|---|
| 1. Acuan | Gerbong dan stasiun berjam menjadi patokan bentuk, warna dan detail. |
| 2. Perspektif | Potongan tiap gambar mengikuti orientasi rel, kontur dan titik pijak yang sama. |
| 3. Bengkel dan depo | Atap lepas, enam bangunan penunjang, jendela dan posisi asap cerobong mengikuti gambar baru. |
| 4. Rumah | Variasi rumah dan gedung bertingkat mengikuti perkembangan stasiun. |
| 5. Toko | Warung, kios buah, kedai kopi, penjual bunga, kios koran dan toko roti memiliki etalase berbeda. |
| 6. Tanaman | Rumpun mangga, kelapa, pisang, bunga dan semak memiliki ukuran dan jarak bervariasi. |
| 7. Tanah | Corak rumput, tanah terbuka, jalan masuk dan kerikil menyambung dari stasiun ke depo. |
| 8. Sawah | Petak padi muda dan matang, saluran irigasi serta saung disusun terpisah. |
| 9. Sungai | Dua tepian berlekuk, gelagah, dermaga, perahu dan jembatan berlampu. |
| 10. Jalan | Kendaraan di jalan utama terlihat dari samping atas. Kendaraan yang berbelok di perlintasan memakai gambar atap. |
| 11. Industri | Area bongkar muat memiliki tangki, pikap servis, kabel, bantalan dan peti kemas. |
| 12. Tata kawasan | Pagar, halaman, jalan ke pendopo, halte dan gerobak mengikuti ruang kosong di antara bangunan. |
| 13. Pencahayaan | Bayangan mengikuti matahari. Jam lampu rumah dan toko berbeda. Hujan menimbulkan riak dan percikan roda. |
| 14. Audit | Tepi peta tertutup padang rumput saat kamera menjauh. Uji otomatis memeriksa bentuk bangunan, batas lahan, perahu, jam lampu, dan perubahan tema. |

## Pemeriksaan ulang

- Jalankan `npm test` dan `npm run build`. Langkah ekspor seni hanya diperlukan saat mengubah gambar sumber. Lihat [panduan ekspor](TEMA-GRAFIS.md#membuat-aset).
- Gunakan salinan simpanan dengan depo. Periksa masing-masing level 1–6 pada 0,5× saat fajar, 0,65× untuk seluruh kawasan, 1× di kampung, 1,25× di depo, 1,5× saat senja, 2× di jembatan malam hari, 3× dengan bengkel terbuka dan 4× di perlintasan saat hujan.
- Periksa ulang batas rel dengan satu, dua dan tiga jalur. Pastikan pola sawah tidak menghalangi jalur dan kereta tetap terlihat di depan bangunan industri.
- Coba juga tampilan sempit dengan Classic dan Refined. Tema bawaan tetap Classic. Lahan di luar batas kamera hanya menjadi latar.
