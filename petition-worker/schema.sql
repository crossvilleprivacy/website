-- One row per signature. No IP addresses or browser data are stored.
CREATE TABLE IF NOT EXISTS signatures (
  id         INTEGER PRIMARY KEY,
  name       TEXT NOT NULL,
  address    TEXT NOT NULL,
  zip        TEXT NOT NULL,
  area       TEXT NOT NULL CHECK (area IN ('city', 'county', 'other')),
  signed_at  TEXT NOT NULL,
  dedupe_key TEXT NOT NULL UNIQUE
);
