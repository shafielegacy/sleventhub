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
| DEC-008 | Backend dikonfig melalui Pages variables | Sediakan endpoint dan klien awam semasa deploy |
| DEC-009 | Cache shell sahaja dan workflow Pages terikat branch development | Asingkan API/data daripada PWA dan hentikan deploy jika ujian gagal |
| DEC-010 | Satu daftar utama bagi setiap akaun dan program | Diperluas dengan tanggungan melalui DEC-013 |
| DEC-011 | Satu set sumber bernama rasmi dan Pages pada URL sedia ada | Kekalkan semua ID, mod simulasi dalaman, sejarah Git dan rollback |
| DEC-012 | 3D Clay Premium berdasarkan poster rasmi dengan shell PWA dengan versi aset shell | Paparan program dan tema dikongsi semua portal |
| DEC-013 | Google atau OTP untuk peserta, pendaftaran tanggungan di bawah pemilik yang sama | Akaun berasaskan identiti e-mel disahkan dan tindakan tertakluk kepada pemilikan |
| DEC-014 | Admin Google sahaja dengan e-mel yang dibenarkan dan pin subjek | Sesi admin 30 minit, sesi peserta 60 minit dan audit permintaan admin |
| DEC-015 | Pages memerlukan login rasmi dengan backend bersambung | Buang akaun demo dan kekalkan simulasi bayaran sehingga kelulusan bank |
| DEC-016 | Sesi dan OTP dalam CacheService, audit penuh dalam tab `Audit`, snapshot simpan 50 audit terkini | Bacaan tidak menulis semula Sheet dan audit tidak memenuhkan had 200,000 aksara |
| DEC-017 | Senarai peserta dan CSV untuk admin dan urusetia program | Urusetia perlu senarai kehadiran; pemilik dan kod QR tidak didedahkan |
