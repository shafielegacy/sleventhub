# Database Schema · staging v1

Sheet persendirian khusus SL EventHub. Tab `State`, `A1` mesti mengandungi `SL_EVENTHUB_STAGING_V1`. Baris `A2:J2` menyimpan satu snapshot JSON dikodkan sebagai Base64 web-safe UTF-8. Aplikasi memulakan state lalai apabila baris kosong. Setiap sel menyimpan maksimum 20,000 aksara dan jumlah encoded maksimum 200,000 aksara.

| Koleksi | Medan | Kontrak |
|---|---|---|
| programs | id, name, date, fee, open | ID unik, tarikh ISO MYT, harga integer sen |
| staff | subject, program | Pasangan unik, subject Google, akses program |
| registrations | id, owner, program, name, fee, simulatedAt, receipt, qr, attendedAt, certificate | Satu rekod per pemilik/program. Harga snapshot masa daftar. QR hanya selepas simulasi berjaya. Sijil selepas hadir. |
| audit | time, actor, event, program, record | 50 peristiwa terkini untuk dashboard. Rekod penuh ditambah ke tab `Audit` (append sahaja, dicipta automatik). Cap masa UTC. |

Aliran utama ialah `REGISTERED → SIMULATED → ATTENDED`. Simulasi gagal merekod audit dan membenarkan percubaan semula. `SIM-R-` menandakan resit dan `SIM-S-` menandakan sijil. Kod QR ialah token rawak 24 aksara heksadesimal, disemak dengan skop program dan akses urusetia.

Sesi dan OTP disimpan dalam CacheService Apps Script, bukan dalam snapshot. Medan `auth` lama dibuang pada permintaan pertama selepas v0.2.3, jadi semua pengguna perlu log masuk semula sekali.

Snapshot kecil membolehkan audit dan domain disimpan dalam satu operasi Sheets semasa staging. Pada had storan, mutasi ditolak. Skala, rekod sebenar dan reporting memerlukan stor transactional yang sesuai.
