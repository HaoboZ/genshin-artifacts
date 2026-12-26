CREATE TABLE IF NOT EXISTS speed (
  id TEXT PRIMARY KEY,
  characters TEXT NOT NULL DEFAULT '[]',
  name TEXT NOT NULL,
  owner TEXT,
  distance REAL,
  velocity REAL,
  max_velocity REAL,
  notes TEXT,
  video TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
