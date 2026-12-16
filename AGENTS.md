# SL EventHub

- Kerja aplikasi pada branch development atau branch ciri berasaskan development. Asingkan deployment dan data staging daripada production.
- Skop sumber ialah SL EventHub. Jangan ubah UPKK, Generasi Sunnah atau data program mereka.
- Gunakan data sintetik. Simpan konfigurasi pelayan dalam Script Properties dan elakkan memasukkan ID storan peribadi, data peserta atau secrets dalam Git.
- Mock payment ialah satu-satunya provider staging. Kekalkan status simulasi dan label SIM pada dokumen. Tiada transaksi atau notifikasi sebenar.
- Validasi peranan, pemilikan dan program di pelayan untuk setiap tindakan. Tambah keputusan kepada Decision Log.
- Sebelum push, jalankan npm test dan npm run bundle:gas. Bump versi cache PWA apabila aset shell berubah.
- Guna nama paparan rasmi SL EventHub, SL EventHub Database dan SL EventHub Backend. Kekalkan ID sumber, kontrak penanda data dan variables sedia ada. Semak dan backup sebelum sebarang pemadaman.
- Admin Google sahaja, dengan allowlist e-mel dan pin Subject ID pada pelayan. Peserta Google atau OTP. OTP ialah satu-satunya e-mel yang boleh dihantar dan hanya atas permintaan pengguna. Semak audit dan skop sesi pada setiap perubahan auth.
