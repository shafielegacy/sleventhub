# Operasi SL EventHub

| Sumber | Nama rasmi |
| --- | --- |
| GitHub | `shafielegacy/sleventhub` |
| Drive | SL EventHub |
| Google Sheets | SL EventHub Database |
| Apps Script | SL EventHub Backend |
| Google OAuth | SL EventHub |
| Portal | [GitHub Pages](https://shafielegacy.github.io/sleventhub/) |

Guna sumber sedia ada. Nama paparan boleh dikemas kini sambil mengekalkan ID. Branch `development`, nama variables sedia ada dan penanda `SL_EVENTHUB_STAGING_V1` ialah kontrak dalaman. Kekalkan nilai `State!A1` dan snapshot `State!A2:J2`.

## Sambungkan portal

1. Semak akses editor folder dan Sheet. Simpan backup tab `State` secara peribadi di folder rasmi dan catat versi deployment sebelum mengubah backend. Backup mengandungi metadata autentikasi.
2. Jalankan `npm test` dan `npm run bundle:gas`. Pasang `dist/gas/Code.gs` serta `appsscript.json` pada SL EventHub Backend. Sahkan dan benarkan skop Sheets, panggilan Google dan penghantaran e-mel OTP.
3. Gunakan klien Web OAuth projek sedia ada dengan origin `https://shafielegacy.github.io`. Kekalkan audience Google dalam mod Testing sepanjang pembangunan. Klien menggunakan ID awam dengan Google Identity Services dan aliran popup.
4. Set Script Properties `ENVIRONMENT=staging`, `STAGING_SHEET_ID`, `GOOGLE_CLIENT_ID` dan `AUTH_HMAC_KEY` (32 bait rawak daripada CSPRNG, sebagai 64 aksara heksadesimal). Simpan kunci secara peribadi. Ia menentukan ID pemilik, jadi putaran kunci memerlukan migrasi pemilik. Log masuk sebagai peserta dengan akaun rasmi dan salin Google Subject ID daripada paparan akaun sendiri ke `MASTER_ADMIN_SUB`. Portal Admin kekal terkunci sebelum pin itu diset. Sahkan akaun rasmi boleh masuk dan akaun kedua ditolak.
5. Terbitkan versi web app pada deployment SL EventHub yang sama jika sudah ada. Pages memerlukan endpoint boleh dicapai tanpa sesi Google Apps Script dan mengesahkan setiap tindakan melalui backend. Sahkan health check mengembalikan `mode: simulation`. Set kedua-dua repository variables `STAGING_GAS_ENDPOINT` dan `STAGING_GOOGLE_CLIENT_ID` bersama. Tanpa kedua-duanya Pages memaparkan demo sintetik dalam memori.
6. Buat semakan terus di Pages menggunakan akaun ujian dan nama sintetik. Semak Google Peserta, OTP, Google Admin, daftar tanggungan, bayaran simulasi, resit SIM, dan check-in. Akses kamera pada peranti sebenar ialah semakan berasingan.

## Backup dan rollback

GitHub menyimpan sejarah kod. Rollback Pages melalui revert commit pada `development`. Rollback backend melalui versi deployment terdahulu bersama konfigurasi padanan. Versi sebelum v0.2.0 menggunakan subjek Google sebagai pemilik. Pulihkan snapshot yang sepadan jika kembali ke versi tersebut dan semak mutasi selepas waktu backup sebelum restore. Hentikan konfigurasi sambungan Pages jika perlu mengasingkan portal daripada backend. Simpan semua backup peribadi. Snapshot semasa dan backup mengandungi data simulasi sahaja.

Aliran demo awal disahkan pada 16 Disember 2026 melalui pendaftaran sintetik, kedua-dua keputusan bayaran simulasi, eResit, tiket QR, penolakan check-in berulang, eSijil dan audit. Ujian API yang menyentuh Google, e-mel dan Sheets memerlukan konfigurasi sambungan di atas.
