PRAGMA foreign_keys = ON;

-- Intentos de inicio de sesión. key_hash es SHA-256 de email|ip; no se guarda PII.
CREATE TABLE IF NOT EXISTS login_rate_limits (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    key_hash TEXT NOT NULL,
    attempted_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_login_rate_limits_key_time
ON login_rate_limits (key_hash, attempted_at);
