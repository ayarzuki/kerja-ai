# Server tahap 1: akun dan sinkron perkara

Server bersifat **opsional**. Tanpa server, Kerja AI tetap berjalan penuh di browser (local-first).
Dengan server, pengguna bisa masuk lewat tautan email dan menyinkronkan perkara antar perangkat.

## Isi

| Bagian | Lokasi | Keterangan |
|---|---|---|
| API | `app/server/api.ts` | Router `/api/*`: auth (tautan email, sesi cookie), sinkron perkara, hapus akun |
| Pages Function | `app/functions/api/[[path]].ts` | Meneruskan semua `/api/*` ke `server/api.ts`. Aset statis tidak memanggil Function |
| Skema D1 | `app/migrations/0001_init.sql` | `users`, `login_tokens`, `sessions`, `case_snapshots` |
| Penyimpanan isi perkara | R2 | `u/{user_id}/c/{case_id}/{rev}.json` |
| Pengirim email | `app/server/email.ts` | Resend bila `RESEND_API_KEY` + `EMAIL_FROM` diisi; selain itu login email nonaktif |
| Klien | `app/src/lib/sync.ts`, `app/src/lib/syncClient.ts`, `app/src/pages/Akun.tsx` | Halaman `#/akun` dan `#/masuk` |

## Keamanan dan privasi

- Token tautan masuk dan token sesi disimpan sebagai hash SHA-256; token asli hanya ada di email dan cookie.
- Tautan masuk berlaku 15 menit, sekali pakai, dan token diletakkan di fragmen URL (`#/masuk?token=…`) sehingga tidak masuk log server atau header Referer.
- Cookie sesi `ka_session`: `HttpOnly; Secure; SameSite=Lax; Path=/api`, berlaku 30 hari.
- Permintaan yang mengubah data wajib membawa header `X-Kerja-AI: 1` dan Origin yang sama (perlindungan CSRF).
- Batas: 5 permintaan tautan per email per jam, 20 per IP per jam; 200 perkara per akun; 5 MB per perkara.
- Setiap pengguna hanya bisa membaca perkaranya sendiri (semua kueri memakai `user_id` dari sesi).
- API key model **tidak pernah** dikirim ke server.
- Hapus akun (`DELETE /api/account`) menghapus email, sesi, dan semua salinan perkara di D1 dan R2.
- Isi perkara disimpan apa adanya (belum dienkripsi ujung ke ujung). Enkripsi E2E dengan frasa sandi bisa ditambahkan di tahap berikutnya.

## Langkah aktivasi (dikerjakan pemilik akun Cloudflare)

Jalankan dari folder repo. Perintah `wrangler` meminta login ke akun Cloudflare Anda.

1. **Buat database D1 dan pasang skema**
   ```
   npx wrangler d1 create kerja-ai
   npx wrangler d1 execute kerja-ai --remote --file=app/migrations/0001_init.sql
   ```
2. **Buat bucket R2**
   ```
   npx wrangler r2 bucket create kerja-ai-files
   ```
3. **Sambungkan ke proyek Pages `kerja-ai`** di dasbor Cloudflare: Workers & Pages → kerja-ai → Settings → Bindings.
   - D1 database: nama variabel `DB`, pilih `kerja-ai`.
   - R2 bucket: nama variabel `FILES`, pilih `kerja-ai-files`.
   - Lakukan untuk lingkungan Production (dan Preview bila dipakai).
4. **Variabel lingkungan** (Settings → Variables and Secrets):
   - `APP_URL` = alamat publik, mis. `https://kerja-ai.pages.dev` atau `https://kerja-ai.cv`.
   - Untuk login email (setelah layanan email dipilih): `EMAIL_FROM` (mis. `Kerja AI <masuk@kerja-ai.cv>`) dan secret `RESEND_API_KEY`.
   - Jangan isi `DEV_LOGIN_ECHO` di produksi.
5. **Deploy ulang.** Folder `app/functions` ikut terunggah bila deploy dijalankan dari folder `app`
   (`npm run deploy`) atau bila Pages dibangun dari repo dengan root `app`.
6. **Cek**: buka `https://<alamat>/api/health`. Hasil `{"ok":true,"email":false}` berarti server aktif tetapi login email belum dikonfigurasi.

Tanpa langkah 1–4, halaman Akun menampilkan "Server Kerja AI belum aktif" dan aplikasi tetap berjalan lokal.

## Biaya

Dirancang muat di paket gratis Cloudflare (Workers, D1, R2) untuk pemakaian awal. Hanya permintaan `/api/*`
yang memanggil Function. Layanan email belum dipilih; biayanya tergantung layanan yang dipilih.

## Pengembangan lokal

```
cd app && npm run build
npx wrangler pages dev dist --d1 DB --r2 FILES --binding DEV_LOGIN_ECHO=1
npx wrangler d1 execute DB --local --file=migrations/0001_init.sql
```
Dengan `DEV_LOGIN_ECHO=1`, tautan masuk ditampilkan di halaman Akun tanpa mengirim email.

## Tes

`npm test` menjalankan `server/api.test.ts` (auth, batas, konflik, isolasi antar pengguna, hapus akun) dan
`server/sync-client.test.ts` (dua perangkat, satu akun, ujung ke ujung) dengan D1 tiruan berbasis SQLite bawaan Node.
