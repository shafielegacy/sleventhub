# Master Development Plan

## Matlamat

Satu platform untuk mengurus beberapa program Syafie Legacy dari pendaftaran hingga sijil. Pilot staging menggunakan Legasi Akhir 2027 pada 23 Januari 2027 dengan yuran RM70.

| Fasa | Skop | Kriteria penerimaan |
|---|---|---|
| 1. Foundation | Branch development, docs, schema, akaun dan stor khusus | Repo dan sumber staging disahkan milik projek |
| 2. Aliran pilot | Master Admin, Participant Portal, Urusetia, eDaftar, ePay mock, eResit, QR, eSijil | Satu rekod sintetik melengkapkan seluruh aliran; akses silang ditolak |
| 3. Staging integration | Apps Script, Sheets, OAuth staging, Pages dan PWA | Google Sign-In dan mutasi Sheet diuji pada URL staging; cache aset dan CI disahkan |
| 4. UAT | Ujian pada mudah alih, kamera, bayaran gagal, replay, logout dan pertukaran program | Owner sahkan keputusan; semua rekod simulasi |
| 5. Production readiness | Maybank, database production, privasi dan operasi | Keputusan bank, kontrak integrasi dan kebenaran owner direkod dahulu |

Master Admin mengurus ketersediaan program dan akses urusetia. Urusetia menyemak masuk peserta bagi program yang dibenarkan. Peserta mengurus pendaftaran dan dokumen sendiri.

Venue dan jadual berpandukan poster rasmi. Kapasiti, format dokumen rasmi dan polisi pembatalan menunggu owner. Akaun peserta menyokong pendaftaran sendiri dan tanggungan.
