-- My Finance Tracker — schéma initial (Cloudflare D1 / SQLite)
-- Montants stockés en ENTIERS (centièmes d'unité) : jamais de float pour de l'argent.
-- Dates des transactions stockées en 'YYYY-MM-DD' (date calendaire, pas de fuseau horaire).

CREATE TABLE users (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  email           TEXT    NOT NULL UNIQUE COLLATE NOCASE,
  password_hash   TEXT    NOT NULL,
  name            TEXT    NOT NULL,
  country         TEXT    NOT NULL DEFAULT 'BJ',
  currency        TEXT    NOT NULL DEFAULT 'XOF',
  session_version INTEGER NOT NULL DEFAULT 1,
  created_at      TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  updated_at      TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

CREATE TABLE categories (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name       TEXT    NOT NULL COLLATE NOCASE,
  type       TEXT    NOT NULL CHECK (type IN ('INCOME', 'EXPENSE')),
  color      TEXT    NOT NULL DEFAULT '#6366f1',
  icon       TEXT    NOT NULL DEFAULT '💰',
  created_at TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  UNIQUE (user_id, type, name)
);

CREATE TABLE transactions (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id      INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  category_id  INTEGER NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
  amount_cents INTEGER NOT NULL CHECK (amount_cents > 0),
  description  TEXT    NOT NULL DEFAULT '',
  date         TEXT    NOT NULL CHECK (date GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
  created_at   TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  updated_at   TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

CREATE INDEX idx_categories_user ON categories(user_id);
CREATE INDEX idx_transactions_user_date ON transactions(user_id, date DESC, id DESC);
CREATE INDEX idx_transactions_category ON transactions(category_id);

-- Anti-bruteforce du login (fenêtre glissante par IP)
CREATE TABLE login_attempts (
  ip           TEXT    NOT NULL,
  attempted_at INTEGER NOT NULL
);
CREATE INDEX idx_login_attempts_ip ON login_attempts(ip, attempted_at);
