DROP TABLE speed;

CREATE TABLE speed (
  id TEXT PRIMARY KEY,
  characters TEXT NOT NULL DEFAULT '[]',
  name TEXT,
  owner TEXT,
  distance REAL,
  velocity REAL,
  max_velocity REAL,
  "offset" REAL,
  notes TEXT,
  video TEXT,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
