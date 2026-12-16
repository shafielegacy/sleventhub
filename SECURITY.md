# Security Policy

Laporkan isu melalui GitHub Private Vulnerability Reporting jika tersedia, atau hubungi pemilik secara peribadi. Nyatakan komponen, kesan dan mitigasi. Elakkan log token, nama peserta, QR atau ID storage di issue awam.

## Kawalan staging

- Google ID token dalam memori klien. Backend semak `aud`, `iss`, `exp`, subjek dan status e-mel disahkan menggunakan Google tokeninfo untuk staging.
- Backend menentukan Master Admin melalui subjek Google yang dipinkan dalam Script Properties. Urusetia diberi akses mengikut program. Rekod peserta terhad kepada subjek pemiliknya.
- Backend memilih harga daripada program, menghasilkan ID tiket legap dan menyekat tindakan selain yang dilaksanakan oleh domain.
- Script lock meliputi baca, validasi dan tulis. Mutasi berjaya dan peristiwa audit dikomit bersama. Ulangan tindakan daftar, settlement dan check-in mengembalikan rekod sedia ada.
- Gunakan Sheet khusus dengan akses editor terhad kepada pemilik. Audit staging boleh dibaca oleh Master Admin dan boleh diubah oleh editor Sheet.
- Shell PWA cache aset statik sahaja. OAuth dan transaksi API kekal di luar cache. Klien membina UI melalui textContent.
- Backend tiada panggilan bank, WhatsApp atau e-mel. Kekalkan dokumen dan tiket sebagai rekod simulasi.

## Sebelum production

Ganti tokeninfo dengan pengesahan JWT berasaskan kunci Google yang disokong untuk production. Tambah had kadar ingress, stor transactional dan audit append-only luar stor operasi. Tetapkan backup, data retention, perjanjian privasi, pemantauan dan pengasingan penuh OAuth, Drive serta deploy. Sahkan polisi resit, eSijil dan settlement dengan owner dan bank sebelum mengaktifkan pembayaran sebenar.
