# Rail U RC10.6 — Business & Economic Balance

Pembaruan kumulatif RC10.5, save format 8, tidak ada migrasi SQL atau aset audio baru.

## Cara menggunakan
- Bisnis → Toko → pilih toko → Produk: lihat harga pokok per unit dan harga rekomendasi. Tombol isi rekomendasi hanya mengisi input; tekan Terapkan harga untuk menyimpan. Rekomendasi awal adalah maksimum harga katalog atau biaya × 1,65 dibulatkan ke atas.
- Toko → Keuangan: periode 1, 7, 30 hari; omzet tercatat, harga pokok/kehilangan stok, gaji dan utilitas teralokasi, estimasi pajak, kontribusi langsung, produk terlaris.
- Bisnis → Keuangan: Laba-rugi, Arus kas, Aset & utang, Prakiraan. Catatan manajer mengarahkan ke toko/kebutuhan stok/prakiraan. Arus kas memakai ledger kas yang ada; investasi dan pembiayaan tidak masuk hasil operasional. Belum ada pemisahan semua transaksi kapital dan pembiayaan per kategori; aset hanya mencakup kas dan persediaan, bukan neraca lengkap.
- Kereta → Armada → Keuangan 7 hari: kontribusi perjalanan setelah estimasi pajak. Gaji masinis dan biaya bersama belum dialokasikan per rangkaian.
- Kembangkan → Keuangan: limit pinjaman 10.000 pada level 1, +5.000 per level hingga 35.000 pada level 6. Satu pinjaman aktif; angsuran dibatasi kas yang tersedia. Saldo negatif akibat operasional tidak mengakhiri permainan, pembelian berbayar ditolak sampai kas cukup. Pajak 5% tetap.
- Prakiraan: tujuh hari setelah hari ini, berdasarkan jadwal, jam sibuk, tarif, persaingan dan demand regional saat ini; kontrak kedaluwarsa dikecualikan. Bukan jaminan jumlah penumpang aktual.

## Akuntansi persediaan
Nilai per unit rata-rata tertimbang dihitung terpisah di gudang dan masing-masing toko. Biaya dibawa bersama kiriman, termasuk pesanan kereta pribadi, pembongkaran, reservasi pengantaran, produksi langsung dan batch. Biaya resep diwariskan kepada produk; penjualan mengakui HPP ketika terjadi transaksi. Penghancuran toko menghapus nilai stok fisik/produksi; reservasi yang belum diterima kembali ke gudang bersama nilainya. Nilai persediaan mencakup pesanan prabayar, barang dalam perjalanan dan produksi. Biaya lama yang tidak tersimpan diperkirakan dengan harga katalog; bukan rekonstruksi riwayat pembelian. Biaya tercatat sebelum pembaruan tetap tersedia sebagai estimasi standar. Tidak ada penyusutan, biaya parkir, atau kerusakan baru.

Gaji toko dibebankan berdasarkan penugasan utama saat biaya dicatat, utilitas berdasarkan unit fasilitas/modul. Staff tanpa penugasan tetap dan biaya umum tidak dialokasikan ke toko. Pajak per toko/rangkaian hanya estimasi 5% omzet, pajak stasiun mengikuti ledger aktual. Laporan toko rinci dimulai pada pembaruan. Laporan operasional stasiun dan laporan arus kas bukan laporan akuntansi lengkap. Pembelian yang sudah terjadi tidak dihitung lagi sebagai biaya kas saat barang disalurkan.

## Uji simulasi ekonomi
`npm run sim:economy` menjalankan 30 hari permainan dari save baru dalam masing-masing skenario, tanpa browser. Konservatif tidak membeli persediaan, seimbang membeli kebutuhan secara berkala, ekspansif menambah satu jalur dan satu armada pribadi serta membeli persediaan. Bukan pemain optimal, bukan jaminan hasil. Tidak dilakukan perubahan global harga/pendapatan yang belum teruji. Ekspansi menunjukkan kendala kapasitas pelayanan, bukan alasan menaikkan semua pendapatan.

| Strategi | Saldo akhir | Saldo minimum sampel harian | Omzet toko | Hasil operasional tercatat | Naik | Tertinggal |
|---|---:|---:|---:|---:|---:|---:|
| Konservatif | 36.471 | 12.000 | 0 | 23.103 | 2.638 | 904 |
| Seimbang | 40.562 | 12.000 | 10.090 | 27.424 | 2.693 | 849 |
| Ekspansif | 38.963 | 5.680 | 9.412 | 32.013 | 1.881 | 1.929 |

## QA
- npm test: 280 tes, termasuk 9 tes tambahan; 271 tes lama tanpa perubahan ekspektasi.
- Pemeriksaan TypeScript terarah modul state, finance, commercial-ui, progression-ui, rail-ui lulus.
- Build penuh belum lulus: modul Phaser dan Supabase tidak terpasang di lingkungan ini; browser, cloud save, tampilan mobile dan FPS belum diuji. Jangan tandai v1.0 final sebelum playtest.
- Playtest: buka toko, atur harga, beli stok dari dua pemasok, periksa nilai selama kirim/produksi/penjualan, tutup dan buka save, buka keuangan dari toko/armada, cek pinjaman tiap level dan prakiraan. Coba layar ponsel potret/landscape dan desktop.
