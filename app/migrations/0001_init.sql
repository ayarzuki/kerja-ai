-- Kerja AI server tahap 1: akun (login lewat tautan email) dan sinkron perkara.
-- Jalankan: npx wrangler d1 migrations apply kerja-ai --remote

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  created_at INTEGER NOT NULL
);

-- Token tautan masuk. Hanya hash SHA-256 yang disimpan; token asli hanya ada di email.
CREATE TABLE IF NOT EXISTS login_tokens (
  token_hash TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  ip TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,
  used_at INTEGER
);
CREATE INDEX IF NOT EXISTS idx_login_tokens_email ON login_tokens (email, created_at);
CREATE INDEX IF NOT EXISTS idx_login_tokens_ip ON login_tokens (ip, created_at);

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
