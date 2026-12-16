# SL EventHub

- Kerja aplikasi pada branch development atau branch ciri berasaskan development. Asingkan deployment dan data staging daripada production.
- Skop sumber ialah SL EventHub. Jangan ubah UPKK, Generasi Sunnah atau data program mereka.
- Gunakan data sintetik. Simpan konfigurasi pelayan dalam Script Properties dan elakkan memasukkan ID storan peribadi, data peserta atau secrets dalam Git.
- Mock payment ialah satu-satunya provider staging. Kekalkan status simulasi dan label SIM pada dokumen. Tiada transaksi atau notifikasi sebenar.
- Validasi peranan, pemilikan dan program di pelayan untuk setiap tindakan. Tambah keputusan kepada Decision Log.
- Sebelum push, jalankan npm test dan npm run bundle:gas. Bump versi cache PWA apabila aset shell berubah.
