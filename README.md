# SL EventHub

Platform pengurusan pelbagai program Syafie Legacy. Program pertama ialah **Legasi Akhir 2027**, 23 Januari 2027, RM70.00.

Build awal pada branch `development` ialah staging simulasi. Gunakan nama test sahaja. Semua resit, tiket dan sijil berlabel simulasi. Transaksi sebenar, notifikasi peserta dan integrasi Maybank tidak tersedia.

## Jalankan demo

```sh
npm test
npm run bundle:gas
python3 -m http.server 8080 -d site
```

Buka `http://localhost:8080/`. Pilih Peserta demo, daftar dan simulasikan bayaran. Buka eResit atau Tiket QR. Pilih Urusetia demo dan gunakan kod tiket pada program yang sama. Kembali ke Peserta demo untuk eSijil. Master Admin demo boleh cipta program, buka/tutup pendaftaran, urus akses urusetia dan lihat jejak audit. Data demo berada dalam memori tab dan hilang apabila halaman dimuat semula.

## Runbook

- [Master Development Plan](docs/MASTER_DEVELOPMENT_PLAN.md)
- [Persediaan staging](docs/STAGING.md)
- [Database Schema](docs/DATABASE_SCHEMA.md)
- [Decision Log](docs/DECISION_LOG.md)
- [Security Policy](SECURITY.md)
- [Panduan contributor](AGENTS.md)
