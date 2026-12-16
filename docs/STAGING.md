# Setup dan verifikasi staging

1. Guna folder Drive dan Sheet baharu khusus projek. Namakan tab `State` dan set `A1` kepada `SL_EVENTHUB_STAGING_V1`. Kosongkan `A2:J2` pada setup pertama sahaja. Semak sharing Sheet.
2. Jalankan `npm run bundle:gas`. Pasang `dist/gas/Code.gs` dan `appsscript.json` dalam projek Apps Script khusus staging.
3. Dalam Google Cloud khusus staging, setup Google Auth Platform dan Web OAuth Client. Masukkan origin Pages `https://shafielegacy.github.io` dan guna akaun ujian yang dibenarkan. Frontend menggunakan Google Identity Services dan hanya memerlukan public client ID. Client secret tidak digunakan.
4. Dalam Script Properties, set `ENVIRONMENT=staging`, `STAGING_SHEET_ID`, `GOOGLE_CLIENT_ID` dan `MASTER_ADMIN_SUB` (subjek Google pemilik). Subjek sendiri ditunjukkan dalam portal selepas log masuk. Jangan letak nilai konfigurasi peribadi dalam git. Deploy versi staging sebagai pemilik dengan akses web app yang membolehkan permintaan Pages kepada endpoint dan pengesahan ID token di backend. Sahkan `GET` pulangkan health check staging.
5. Pada Settings → Pages, guna GitHub Actions. Workflow deploy dari development sahaja. Tanpa kedua-dua variables, Pages menyediakan demo dalam memori. Untuk sambungan backend sebenar staging, set repository variables `STAGING_GAS_ENDPOINT` dan `STAGING_GOOGLE_CLIENT_ID` dan jalankan workflow pada development.
6. Smoke test menggunakan nama sintetik. Daftar, uji bayaran gagal dan berjaya, baca eResit, gunakan tiket pada Urusetia, uji QR replay dan semak eSijil. Uji dengan dua akaun Google untuk peranan dan akses silang. Semak Sheet selepas refresh dan audit daripada Master Admin. Uji login, expiry token, kamera QR pada peranti Chrome yang menyokong BarcodeDetector, fallback kod manual dan kemas kini PWA.
7. Dalam insiden staging, hentikan web deployment atau workflow mengikut komponen yang terjejas. Simpan snapshot untuk diagnosis secara peribadi.

Ketiadaan konfigurasi backend menyediakan demo memori yang jelas berlabel. Konfigurasi separa menghentikan workflow. Google Sheets ialah stor data staging bersepadu. Drive menyimpan sumber projek. Portal menghasilkan eResit/eSijil cetak HTML yang boleh disimpan sebagai PDF oleh pengguna.

## Keputusan pengesahan demo awal

- GitHub Pages development memaparkan label DEMO STAGING dan aliran hanya dalam memori.
- Chrome, 16 Disember 2026. Pendaftaran sintetik, mock gagal dan berjaya, eResit RM70, tiket QR, check-in melalui kod, penolakan check-in berulang, eSijil dan jejak audit Master Admin disahkan.
- Enam ujian domain lulus. Decoder ZXing berasingan membaca QR ujian dan memadankan token. Imbasan menggunakan kamera peranti sebenar masih dalam skop UAT.
- Google Sign-In dan mutasi Sheets menggunakan akaun ujian ialah pengesahan berasingan untuk staging tersambung.
