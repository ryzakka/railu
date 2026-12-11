# RC10 Logistics Update — panduan penggunaan

## Alur pemain
1. Ketuk **Gudang** pada sisi kanan atas interior stasiun, atau buka **Bisnis → Gudang & distribusi**. Kisi menampilkan 14 jenis barang yang bisa dibeli (bahan baku dan barang siap jual), termasuk stok kosong. Jumlah unit, bukan slot, menentukan kapasitas. Kapasitas awal 300; peningkatan +100 mengikuti harga RC10 agar save/penelitian lama tetap konsisten.
2. **Pesan kebutuhan** menghitung kekurangan toko yang mencapai 30% target, dikurangi barang di gudang, reservasi distribusi, pesanan reguler, muatan di peron, serta pesanan pribadi. Jumlah bisa diedit. Jika keranjang terlalu besar, gunakan **Sesuaikan dengan dana & ruang**. Ini mengutamakan barang kosong dalam batas uang, kapasitas gudang, dan pemasok yang dipilih. Tidak ada pembelian tanpa konfirmasi.
3. Pilih pemasok reguler atau layanan kereta barang pribadi dari kota asal yang memiliki jadwal aktif. Konfirmasi pembelian. Kereta pemasok dijadwalkan mulai masuk pukul 06.00 berikutnya; waktu berhenti/bongkar bisa terlambat karena sinyal, mode manual, dispatcher, atau kapasitas peron. Muatan reguler maksimum 360 unit per perjalanan dan pesanan besar dibagi. Jika perjalanan gagal dialokasikan, pesanan ditunda ke slot 06.00 berikutnya tanpa pembayaran ulang. Kereta pribadi tetap menggunakan jadwal pemain, kapasitas 120 per gerbong, diskon pengadaan 15% terhadap harga Sentana yang dibulatkan; biaya operasi tetap berlaku.
4. Ketika kereta berhenti, peti muncul pada peron. Pegawai logistik berjalan ke peron, mengambil muatan, dan berjalan ke gudang dengan pose membawa. Stok fisik gudang hanya bertambah setelah tiba. Muatan di peron boleh menunggu setelah kereta berangkat. Pekerja tidak tersedia = barang menunggu.
5. Setiap jenis barang yang diterima toko mempunyai target berdasarkan kapasitas toko. Toko retail membagi kapasitas secara merata pada jenis input; toko produksi menyisakan sekitar 20% untuk produk jadi. Jika stok fisik <= floor(30% target), toko meminta stok hingga target dikurangi reservasi yang sudah dibuat. Stok kosong diprioritaskan sebelum stok rendah; beberapa SKU satu tujuan digabungkan dalam satu batch. Toko yang sengaja ditutup sepanjang hari (jam buka=tutup) tidak meminta barang baru. Toko yang tutup sementara tetap bisa dipasok.
6. Gudang otomatis mencadangkan barang yang tersedia; petugas berjalan menuju gudang lalu toko. Barang tidak dijual sebelum sampai. Jika toko dihapus, barang yang masih dicadangkan kembali ke gudang. Jika porter tidak lagi tersedia, reservasi tetap tercatat dan dapat dikerjakan ulang. Pengembalian peti ke titik asal saat penugasan terputus diabstraksikan; bukan simulasi benda fisik terpisah.
7. Buka **Bisnis → Gudang & distribusi → Peron barang** untuk menandai peron. Kereta barang mengutamakan peron barang bila aturan jadwal tidak menetapkan jalur lain. Peron biasa tetap bisa dipakai. Batch bongkar muat per perjalanan petugas 30 unit pada peron barang, 15 pada peron biasa. Peron barang bukan eksklusif. Peron yang memiliki muatan menunggu tidak dapat dipendekkan atau digeser.
8. Pusat informasi menampilkan jumlah jenis barang yang perlu dibeli; ketuk tombol Pesan kebutuhan. Toko dengan input kosong juga memiliki indikator di peta. Buka toko → Inventori untuk melihat status dan barang yang sedang diantar. 

## Kompatibilitas dan batasan
- Save schema 8 dipertahankan; properti opsional `unloads`, `trip`, `batch` dan `freight` menyimpan status baru. Pesanan lama yang belum tiba masuk alur baru. Jangan downgrade save dengan muatan aktif. Supabase dan audio tidak diubah.
- Gudang merupakan fasilitas tetap yang sudah ada (titik layanan x63/y10), bukan bangunan baru bebas ditempatkan. Tampilan prosedural dan peti mengikuti peningkatan dalam ruang yang tersedia; luas visual memiliki batas. Kapasitas tetap dapat ditingkatkan.
- Peti ditahapkan ke titik peron setelah berhenti. Gerakan membuka pintu kargo spesifik, animasi memindahkan peti dari masing-masing gerbong, dan alat bongkar muat belum dibuat. Pose membawa menggunakan sprite yang tersedia. Tidak ada pengiriman langsung instan ke gudang.
- Empat belas ikon barang 24×24 dibuat secara prosedural, ditambahkan ke aset UI tanpa mengubah aset lama. Keranjang menggunakan satu pemasok/kota per konfirmasi.
- 233/233 tes lulus (222 tes terdahulu, enam ekspektasi perilaku diperbarui; 11 tes logistik baru). Pemeriksaan tipe modul simulasi dan UI independen lulus. Build penuh gagal karena Phaser/Supabase tidak tersedia di lingkungan ini; belum dilakukan playtest visual/browser, FPS, atau cloud nyata.

## Checklist manual
- Buka gudang dan filter stok habis. Periksa item, kapasitas, dan upgrade.
- Buat keranjang kebutuhan, batalkan/ubah kuantitas, konfirmasi, periksa saldo sekali.
- Tunggu 06.00; lihat kereta pemasok masuk, peti menunggu, pekerja memindahkannya ke gudang.
- Pastikan toko otomatis meminta dan menerima barang; amati indikator hingga barang tiba.
- Coba tanpa petugas, jalur tertahan, alokasi manual, peron barang dan jadwal kereta pribadi.
- Simpan saat pesanan berjalan dan saat pembongkaran, muat ulang; cek jumlah barang dan saldo.
- Uji UI di desktop dan ponsel, termasuk akses gudang dengan mengetuk bangunan dan peringatan.
