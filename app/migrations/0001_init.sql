-- Kerja AI server tahap 1: akun (email + kata sandi) dan sinkron perkara.
-- Jalankan: npx wrangler d1 migrations apply kerja-ai --remote

-- Kata sandi disimpan sebagai PBKDF2-SHA256 (salt acak per pengguna). Kata sandi asli tidak pernah disimpan.
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  password_salt TEXT NOT NULL,
  password_iter INTEGER NOT NULL,
  created_at INTEGER NOT NULL
);

-- Percobaan masuk, untuk membatasi tebakan kata sandi.
CREATE TABLE IF NOT EXISTS login_attempts (
  email TEXT NOT NULL,
  ip TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL,
  ok INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_login_attempts_email ON login_attempts (email, created_at);
CREATE INDEX IF NOT EXISTS idx_login_attempts_ip ON login_attempts (ip, created_at);

-- Sesi. Cookie berisi token; tabel berisi hash-nya.
CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions (user_id);

-- Metadata salinan perkara. Isi perkara ada di R2: u/{user_id}/c/{case_id}/{rev}.json
CREATE TABLE IF NOT EXISTS case_snapshots (
  user_id TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  case_id TEXT NOT NULL,
  rev INTEGER NOT NULL,
  title TEXT NOT NULL DEFAULT '',
  size INTEGER NOT NULL DEFAULT 0,
  updated_at INTEGER NOT NULL,
  deleted INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, case_id)
);
