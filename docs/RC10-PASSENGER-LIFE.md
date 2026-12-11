# RC10.3 — Passenger Life & Station Services

Basis: RC10.2 Staff & Workforce. Format save tetap v8; field baru opsional. Tidak ada SQL atau perubahan aset. 

## Cara bermain
- Stasiun → Penumpang: Ringkasan, Penumpang, Analisis, Riwayat. Ketuk ringkasan untuk filter; ketuk NPC di peta untuk profil. Profil menampilkan perjalanan, kebutuhan, aktivitas, dan tombol Temukan di peta.
- Analisis: pilih Normal, Kepadatan, Kepuasan, atau Pelayanan. Tutup panel untuk melihat lapisan di peta. Buka menu lain atau pilih Normal untuk mematikannya. Overlay kepadatan adalah jumlah NPC saat ini per petak, bukan riwayat heatmap. Overlay pelayanan menggunakan panjang antrean, bukan indikator menyeluruh staff/stok.
- Penumpang berangkat membeli tiket di loket. Transit dapat sudah mempunyai tiket lanjutan atau membeli di loket; tiket lanjutan diterbitkan sekali dan mengikuti akuntansi tarif yang sama. Kedatangan dan pengunjung umum tidak perlu tiket baru.
- Kereta alternatif ke tujuan sama dipertimbangkan sebelum pembelian tiket (hingga 180 menit dari saat ini dan maksimal 90 menit setelah jadwal semula). Skor memperhitungkan waktu, tarif, ketersediaan, dan kapasitas; tidak memindahkan penumpang bertiket. Setelah ketinggalan, penumpang keluar kecewa.
- Delapan kepribadian memengaruhi preferensi kelas/harga, pemilihan rute dan toko. Pengaruh permintaan jadwal, jam sibuk, dan peristiwa regional RC9 tetap dipakai. Tidak semua kepribadian punya AI terpisah.
- Loket dipilih menggunakan panjang rute aktual, estimasi antrean dan produktivitas staff. Evaluasi normal setiap 12 menit simulasi; perpindahan jika perbaikan >8 menit estimasi dan >=25%. Loket hilang/tidak tersedia dievaluasi segera. Tidak berpindah jika sudah dalam pelayanan dan loket masih tersedia. Pindah masuk akhir antrean.
- Toko yang diperluas dapat melayani beberapa pelanggan bersamaan sesuai jumlah kasir siap dan titik akses. Satu kasir maksimal satu layanan per menit. FIFO tetap menggunakan roster stabil dalam satu tick. Kredit XP ditujukan pada kasir yang melayani. Produksi masih menggunakan antrean produksi RC10.2; posisi kasir visual memakai titik antrean yang ada, bukan aset counter baru.
- Penumpang kedatangan dapat menggunakan toko, toilet, fasilitas pelayanan, dan bangku sebelum keluar; anggaran aktivitas lokal maksimal 55 menit sejak turun (waktu berjalan keluar tambahan). Pilihan tergantung akses, kebutuhan, stok, anggaran, dan jam buka.
- Kepadatan 0–1, 2–3, 4–5, 6–7, >=8 NPC di petak tujuan menghasilkan interval gerak 1, 2, 3, 4, 5 menit. Ini abstraksi, bukan collision avoidance individual.
- Reputasi memakai jumlah kepuasan semua pengalaman yang selesai pada hari permainan saat ini dan enam hari sebelumnya, tertimbang per NPC. Save lama hanya menggunakan riwayat yang tersedia (maks. 60 entri lama), tanpa membuat riwayat palsu. Nilai default 80 jika belum ada data. Statistik seumur hidup tetap disimpan.
- Catatan aktivitas maksimal 16 per NPC. Termasuk tiket, alternatif, perpindahan antrean, pilihan toko, transaksi, stok habis, hujan, antrean panjang, keterlambatan, dan sebagian layanan. Efek lingkungan lama (mis. patroli dan kebersihan) masih mengubah kepuasan tanpa catatan penyebab individual lengkap.

## Pengujian dan batasan
- 251 tes lulus (242 lama + 9 baru) menggunakan Node 22.16.0.
- TypeScript strict untuk modul penumpang, logistik, UI penumpang, layanan dan dependensi lokal lulus.
- Build penuh tidak lulus karena dependensi Phaser dan Supabase belum terpasang. Browser, overlay aktual, kontrol sentuh, performa rendering dan cloud save belum diuji.
- Tidak ada aset baru; seluruh aset sebelumnya dipertahankan. Tidak menambahkan pembuatan jalur baru atau perubahan SQL.
- Saran playtest: dua loket dengan jarak berbeda; toko dua kasir dengan stok cukup; jadwal alternatif ke kota sama dengan tarif berbeda; kedatangan dengan stok siap jual; buka dan tutup overlay analisis; simpan ulang di tengah antrean. Cadangkan save lama.
