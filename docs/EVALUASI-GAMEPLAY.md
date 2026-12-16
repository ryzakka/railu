# Evaluasi gameplay Rail U

## Keberangkatan pertama

Pada stasiun baru, loket kini berada di dekat pintu masuk. Pegawai memulai giliran di pos masing-masing dan bangku berada di sisi lorong. Memuat simpanan lama tetap memakai tata letak dan posisi pegawainya sendiri.

| Uji kontrak pengumpan pada pukul 06.00 | Tiba | Berhenti | Naik | Tertinggal | Menit kekurangan petugas |
| --- | --- | --- | --- | --- | --- |
| Stasiun lama di komit a180287 | 06.30 | 10 menit | 0 | 3 | 18 |
| Stasiun baru dengan jadwal lama | 06.30 | 10 menit | 3 | 0 | 0 |
| Stasiun baru dengan jadwal usulan | 06.40 | 15 menit | 9 | 0 | 0 |

Ketiga penumpang yang tertinggal di tata letak lama sudah memegang tiket saat kereta berangkat. Memindahkan loket mempersingkat jalan mereka ke peron. Pada jadwal usulan, waktu tambahan sebelum kereta tiba memberi kesempatan kepada lebih banyak penumpang untuk datang. Pemain tetap bisa mengatur jam tiba dan lama berhenti.

Kartu misi menunjukkan tiga kelompok penumpang untuk satu keberangkatan. Jumlahnya berubah saat mereka membeli tiket dan naik kereta. Setelah kereta berangkat, Bayu menyampaikan hasil perjalanan dan Nisa memberi saran sesuai penyebab terbanyak penumpang tertinggal.

[Lihat tampilan desktop](perjalanan-pertama/peron.png) · [Lihat tampilan ponsel](perjalanan-pertama/ponsel.png) · [Lihat tampilan mendatar](perjalanan-pertama/mendatar.png)

Ulangi pengujian dengan `node --experimental-strip-types --test tests/opening-service.test.ts` dan `node --experimental-strip-types scripts/playthrough.mjs`. Dalam simulasi dua kontrak pada 1× selama 30 menit, 145 penumpang naik atau turun dan renovasi berlangsung pada menit ke-25. Hasil ini bergantung pada jadwal, penagihan hadiah dan keputusan renovasi dalam skrip.

## Evaluasi sebelumnya

Evaluasi dimulai dari main setelah PR #25 (bdf99cc). Pengamatan mencakup alur dari layar awal ke kontrak, penjadwalan, keberangkatan pertama, bab kedua dan klaim hadiah di Chromium. Simulasi melengkapi pengamatan dengan angka yang dapat diulang. Ini belum merupakan riset pemain manusia atau pengukuran retensi.

## Tiga puluh menit pertama

Jalankan `node --experimental-strip-types scripts/playthrough.mjs` di Node 24. Simulasi menggunakan 1.800 langkah masing-masing satu detik, tanpa waktu membaca menu atau jeda dialog. Kontrak pertama dipasang dengan waktu yang disarankan. Strategi dua kontrak menerima tawaran harian kedua sesudah perjalanan pertama. Pemain aktif menagih semua hadiah tiap 30 detik dan merenovasi begitu syaratnya terpenuhi. Pemain diam tidak menagih apa pun. Semua strategi tanpa pengisian stok, pinjaman, atau penghasilan acara pilihan.

| Kecepatan | Kontrak | Perjalanan selesai | Naik + turun | Jeda terpanjang antarpenyelesaian | Saldo awal evaluasi | Saldo setelah perubahan |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| 1× | 0 | 0 | 0 | — | 11.815 | 11.815 |
| 1× | 1 | 3 | 44 | 12 mnt | 15.023 | 15.023 |
| 1× | 2 | 6 | 93 | 10 mnt 15 dtk | 16.253 | 16.253 |
| 5× | 0 | 0 | 0 | — | 8.739 | 8.739 |
| 5× | 1 | 13 | 217 | 2 mnt 24 dtk | −42 | 408 |
| 5× | 2 | 26 | 466 | 2 mnt 3 dtk | 7.123 | 7.573 |

Saldo 5× untuk pemain aktif sudah dikurangi biaya renovasi 18.000. Pada skenario satu kontrak renovasi terjadi setelah 19 menit 30 detik dan pada skenario dua kontrak setelah 7 menit 30 detik. Hasil akhir positif tidak menjamin saldo aman di setiap menit. Kenaikan 450 berasal dari klaim bantuan upah selama tiga hari operasi. Perjalanan pertama diselesaikan pada detik ke-29 di 1× atau detik ke-6 di 5× setelah jadwal aktif. Di kedua skenario 1× pemain masih berada di bab kedua pada menit ke-30. Strategi dua kontrak baru mencapai 93 dari 100 aktivitas penumpang untuk bantuan renovasi.

## Keputusan desain

| Aspek | Temuan | Tanggapan dalam gim |
| --- | --- | --- |
| Arah bermain | Setelah kereta pertama, pemain dapat melihat progres bab, tetapi pilihan aktivitas di sela perjalanan kurang jelas. | Undangan warga muncul di tujuan aktif, Surat, dan Agenda. Tugas yang diterima bisa disematkan. |
| Menunggu | Percepatan berbasis kejadian berada di balik jam. Satu hari di 1× memakan 720 detik. | Akses langsung ke keberangkatan dan awal acara dari kartu tujuan. Simulasi 30× menjadikan satu hari setara 24 detik waktu simulasi. Pemain dapat menghentikan percepatan. |
| Rasa memiliki | Renovasi sudah mengubah tema. Pencapaian kecil belum banyak meninggalkan jejak di peta. | Hiasan teras dan peron, lampu, taman, cap acara dan lokomotif dengan pelat khusus. |
| Beban antarmuka | Lima tab buku sudah cukup padat di layar kecil. | Percakapan ada di Surat → Sahabat dan koleksi di Medali → Koleksi. Acara memakai Agenda. Tidak ada menu utama keenam atau dialog wajib baru. |
| Alasan kembali | Permintaan warga selesai setelah satu klaim. Kontrak acara lama dapat menutup kesempatan tahun berikutnya. | Tiga bagian cerita per karakter mengikuti hari gim, hubungan tersimpan, hasil acara dirangkum dan kesempatan berulang. |
| Ekonomi | Gaji terus dibayar saat stok menipis. Semua skenario 5× berhenti di 84 produk terjual tanpa pasokan baru. | Perkiraan sisa kas, gaji per hari, bantuan upah sekali selama transisi tingkat 2, serta pilihan toko yang membuka pembelian stok. |

## Batas dan pemeriksaan lanjutan

- Simulasi awal 30 hari dengan pasokan berkala dan perpanjangan otomatis dari skrip mencapai renovasi pertama pada hari ke-8 dan bab bisnis menjelang hari ke-31. Skrip ini terpisah dari uji 30 menit.
- Simulasi ekonomi 30 hari memakai stasiun contoh `fresh()`. Strategi ekspansif mencatat 2.309 penumpang tertinggal, strategi seimbang 989 dan konservatif 1.491. Angka ini belum mengisolasi penyebab antrean, distribusi penumpang, atau pemilihan jalur. Biaya armada dan kapasitas penumpang tetap dipertahankan.
- Acara menggunakan waktu gim. Tawaran bisa dilewatkan tanpa penalti. Perkembangan hubungan, cap, dan bantuan gaji tersimpan di slot permainan. Percakapan tidak memerlukan masuk setiap hari di dunia nyata.
- Uji berikutnya dengan pemain baru perlu mengukur waktu menemukan kontrak kedua, jumlah pemain yang melihat saldo sebelum renovasi, serta berapa orang yang menemukan sendiri jalur persediaan dan sahabat.

## Skenario untuk mencoba fitur

1. Mulai permainan, pilih kontrak pengumpan, aktifkan saran jadwal, lalu percepat ke kedatangan pertama. Setelah keberangkatan, tutup dialog Bu Ratri untuk melihat kartu tujuan.
2. Buka undangan festival. Periksa kota dan perubahan permintaan di **Tanya lebih lanjut**. Pilih kereta untuk menyelesaikan dua perjalanan tepat waktu atau toko untuk menjual delapan produk. Stok dapat disiapkan sebelum festival. Penghitung dimulai saat acara berlangsung.
3. Gunakan **Ke awal acara**. Periksa lampion dan waktu yang dijeda. Gunakan **Ke keberangkatan** untuk melanjutkan simulasi. Bila Nisa menawarkan bantuan loket, jawab dialognya dahulu.
4. Buka **Tugas → Surat → Sahabat**. Sapa Ayu dan penuhi permintaan bangku. Satu sapaan dan satu permintaan yang sudah diklaim memberi tiga hati. Percakapan berikutnya tersedia pada hari gim berikutnya.
5. Lihat **Tugas → Medali → Koleksi**. Cap pertama membuka umbul-umbul dan dua sahabat membuka taman. Tiga jenis cap dan dua sahabat membuka pesanan Si Embun seharga 2.800 koin. Siapkan ruang di depo sebelum memesan.
6. Sebelum renovasi, bandingkan sisa dana dan gaji. Periksa bantuan di **Tugas → Hadiah** setelah menyelesaikan perjalanan tepat waktu di tingkat dua.
