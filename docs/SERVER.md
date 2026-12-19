# Server tahap 1: akun dan sinkron perkara

Server bersifat **opsional**. Tanpa server, Kerja AI tetap berjalan penuh di browser (local-first).
Dengan server, pengguna bisa daftar dan masuk dengan email + kata sandi, lalu menyinkronkan perkara antar perangkat.

## Isi

| Bagian | Lokasi | Keterangan |
|---|---|---|
| API | `app/server/api.ts` | Router `/api/*`: daftar, masuk, ganti kata sandi, sesi cookie, sinkron perkara, hapus akun |
| Kata sandi | `app/server/password.ts` | PBKDF2-SHA256 lewat WebCrypto, 100.000 iterasi (batas Workers), salt acak 16 byte per pengguna |
| Pages Function | `app/functions/api/[[path]].ts` | Meneruskan semua `/api/*` ke `server/api.ts`. Aset statis tidak memanggil Function |
| Skema D1 | `app/migrations/0001_init.sql` | `users`, `login_attempts`, `sessions`, `case_snapshots` |
| Penyimpanan isi perkara | R2 | `u/{user_id}/c/{case_id}/{rev}.json` |
| Klien | `app/src/lib/sync.ts`, `app/src/lib/syncClient.ts`, `app/src/pages/Akun.tsx` | Halaman `#/akun` |

## Keamanan dan privasi

- Kata sandi tidak pernah disimpan; yang disimpan hanya hash PBKDF2 dan salt-nya. Perbandingan hash dilakukan dalam waktu tetap.
- Kata sandi minimal 8, maksimal 200 karakter.
- Email tak terdaftar dan kata sandi salah mendapat pesan yang sama ("Email atau kata sandi salah"); email tak terdaftar tetap diproses dengan hash tiruan agar waktu respons serupa.
- Batas percobaan: 5 gagal per email dan 30 gagal per IP dalam 15 menit (setelah itu 429, kata sandi benar pun ditolak sampai jendela lewat); 10 pendaftaran per IP per jam.
- Ganti kata sandi butuh kata sandi lama dan mengeluarkan sesi di perangkat lain.
- Token sesi disimpan sebagai hash SHA-256; token asli hanya ada di cookie.
- Cookie sesi `ka_session`: `HttpOnly; Secure; SameSite=Lax; Path=/api`, berlaku 30 hari.
- Permintaan yang mengubah data wajib membawa header `X-Kerja-AI: 1` dan Origin yang sama (perlindungan CSRF).
- Batas data: 200 perkara per akun; 5 MB per perkara.
- Setiap pengguna hanya bisa membaca perkaranya sendiri (semua kueri memakai `user_id` dari sesi).
- API key model **tidak pernah** dikirim ke server.
- Hapus akun (`DELETE /api/account`) menghapus email, sesi, dan semua salinan perkara di D1 dan R2.
- Isi perkara disimpan apa adanya (belum dienkripsi ujung ke ujung). Enkripsi E2E dengan frasa sandi bisa ditambahkan di tahap berikutnya.

### Belum ada (sengaja, tahap ini)

- **Lupa/reset kata sandi lewat email** belum ada karena belum ada layanan pengirim email. Pengguna yang lupa kata sandi tidak bisa masuk; data di perangkatnya tetap ada dan bisa diekspor. Bila perlu, admin bisa menghapus baris pengguna di D1 agar email itu bisa didaftarkan ulang (salinan perkaranya ikut hilang).
- **Verifikasi alamat email** belum ada; siapa pun bisa mendaftar dengan alamat apa pun. Ini aman untuk sinkron pribadi, tetapi perlu diperbaiki sebelum ada fitur berbagi antar pengguna.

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
4. Tidak ada variabel atau secret yang perlu diisi untuk tahap ini.
5. **Deploy ulang.** Folder `app/functions` ikut terunggah bila deploy dijalankan dari folder `app`
   (`npm run deploy`) atau bila Pages dibangun dari repo dengan root `app`.
6. **Cek**: buka `https://<alamat>/api/health`. Hasil `{"ok":true}` berarti server aktif; daftar akun dari halaman `#/akun`.

Tanpa langkah 1–4, halaman Akun menampilkan "Server Kerja AI belum aktif" dan aplikasi tetap berjalan lokal.

## Biaya

Dirancang muat di paket gratis Cloudflare (Workers, D1, R2) untuk pemakaian awal. Hanya permintaan `/api/*`
yang memanggil Function. Tidak memakai layanan pihak ketiga lain.

## Pengembangan lokal

```
cd app && npm run build
npx wrangler pages dev dist --d1 DB --r2 FILES
npx wrangler d1 execute DB --local --file=migrations/0001_init.sql
```

## Tes

`npm test` menjalankan `server/api.test.ts` (daftar, masuk, batas tebakan, ganti kata sandi, sesi kedaluwarsa, konflik, isolasi antar pengguna, hapus akun) dan
`server/sync-client.test.ts` (dua perangkat, satu akun, ujung ke ujung) dengan D1 tiruan berbasis SQLite bawaan Node.
