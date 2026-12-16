# Decision Log

| ID | Keputusan | Sebab |
|---|---|---|
| DEC-001 | Branch development ialah branch bootstrap dan staging | Kekalkan repo kosong tanpa branch production |
| DEC-002 | Apps Script + Sheet khusus dan folder Drive staging | Gunakan akaun pemilik sambil mengasingkan sumber program lain |
| DEC-003 | Snapshot UTF-8 dalam satu range dengan lock | Simpan mutasi dan audit bersama bagi volum pilot |
| DEC-004 | Harga dalam sen dan snapshot pada pendaftaran | Elakkan ralat perpuluhan dan perubahan yuran retroaktif |
| DEC-005 | Satu mock provider, resit simulasi dan tiada notifikasi | Benarkan ujian penuh semasa kelulusan Maybank pending |
| DEC-006 | Identiti Google subjek, skop staff per program | Elakkan peranan yang ditetapkan oleh klien dan padankan staff dengan program |
| DEC-007 | Portal satu halaman, simpan dokumen melalui cetak PDF, QR tempatan | Aliran staging ringkas tanpa menghantar nama atau tiket ke penjana pihak ketiga |
| DEC-008 | Demo dalam memori dan berlabel jelas, backend dikonfig melalui Pages variables | Uji seluruh aliran sintetik sebelum sambungan Google lengkap |
| DEC-009 | Cache shell sahaja dan workflow Pages terikat branch development | Asingkan API/data daripada PWA dan hentikan deploy jika ujian gagal |
| DEC-010 | Satu akaun satu daftar bagi setiap program | Skop MVP, perlu keputusan owner untuk akaun penjaga atau daftar berkumpulan |
