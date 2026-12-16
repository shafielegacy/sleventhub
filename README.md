# SL EventHub

Platform pengurusan pelbagai program Syafie Legacy. Program pertama ialah **Legasi Akhir 2027**, 23 Januari 2027, RM70.00.

[Buka portal SL EventHub](https://shafielegacy.github.io/sleventhub/). Pendaftaran semasa menyokong simulasi bayaran. Semua resit, tiket dan sijil simulasi dilabel. Transaksi Maybank memerlukan kelulusan berasingan.

```sh
npm test
npm run bundle:gas
```

## Runbook

- [Master Development Plan](docs/MASTER_DEVELOPMENT_PLAN.md)
- [Persediaan staging](docs/STAGING.md)
- [Database Schema](docs/DATABASE_SCHEMA.md)
- [Decision Log](docs/DECISION_LOG.md)
- [Security Policy](SECURITY.md)
- [Panduan contributor](AGENTS.md)

## Akses portal

Peserta menggunakan Google Sign-In atau OTP e-mel. Akaun peserta yang sama boleh mendaftar untuk diri sendiri dan tanggungan. Admin menggunakan Google Sign-In melalui portal berasingan. Backend menghadkan admin kepada akaun rasmi yang dipinkan dengan Google Subject ID. Akses urusetia diberikan mengikut program melalui identiti Google.

Semua rekod semasa ialah simulasi. Sumber rasmi digunakan sepanjang pembangunan dan aliran bank menunggu kelulusan Maybank. Rujuk runbook untuk konfigurasi, backup dan rollback.
