# Security Policy

Laporkan isu melalui GitHub Private Vulnerability Reporting jika tersedia atau hubungi pemilik secara peribadi. Elakkan token, OTP, e-mel peserta, QR dan ID storan dalam issue awam.

## Autentikasi dan autorisasi

- Apps Script menyemak Google ID token melalui Google tokeninfo, termasuk issuer, audience, expiry, subjek dan status e-mel. Admin memerlukan padanan e-mel rasmi dan `MASTER_ADMIN_SUB`. Admin dan peserta menggunakan sesi berasingan.
- Peserta Gmail atau Google Workspace dipadankan kepada pemilik sedia ada menggunakan identiti e-mel yang disahkan. Akaun Google dengan alamat luaran perlu menggunakan OTP jika Google bukan autoriti untuk alamat itu. OTP memberikan akses peserta sahaja. Akses urusetia memerlukan Google dan peruntukan program.
- OTP enam digit sah lima minit, satu penggunaan dan maksimum lima percubaan. Cooldown 60 saat. Had e-mel ialah tiga penghantaran dan had keseluruhan ialah 25 dalam 15 minit. OTP disimpan sebagai HMAC bersalt. E-mel penghantaran mengandungi kod sementara.
- Token sesi dalam memori klien dan disimpan sebagai HMAC dalam CacheService Apps Script, bersama rekod OTP. Cache boleh dibuang lebih awal oleh Google, jadi pengguna mungkin perlu log masuk semula. Had masa tanpa tindakan pada API ialah 30 minit untuk admin dan 60 minit untuk peserta. Logout membatalkan sesi di pelayan apabila sambungan tersedia.
- Backend menyaring rekod berdasarkan pemilik dan peranan. Tindakan serta permintaan admin yang disahkan diaudit. Lock melindungi snapshot, kiraan cubaan dan penggunaan OTP sekali sahaja. Akses Editor Sheet boleh mengubah snapshot dan tab `Audit`.
- Senarai peserta (`roster`) hanya untuk admin dan urusetia program, tanpa ID pemilik dan kod QR. CSV dan tab `Audit` meneutralkan nilai yang bermula dengan `= + - @`.
- PWA cache aset shell sahaja. Konfigurasi sambungan, autentikasi dan transaksi API berada di luar cache.

## Mod simulasi

Backend hanya memproses mock settlement, memilih harga daripada program dan menjana resit, tiket serta sijil simulasi. Simpan rekod pembangunan dalam partisi simulasi `State` sehingga stor data produksi dengan skema berasingan diluluskan. Sebelum production, perlu semak kuota OTP, stor transaksional, pengesahan JWT dengan kunci Google, perlindungan ingress dan audit append-only. Integrasi Maybank memerlukan keputusan pemilik dan bank.
