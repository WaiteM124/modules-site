-- Migration 0001: entries table for projects and research notes.
CREATE TABLE IF NOT EXISTS entries (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  slug          TEXT    NOT NULL UNIQUE,
  code          TEXT    NOT NULL,
  section       TEXT    NOT NULL CHECK (section IN ('project', 'research')),
  title         TEXT    NOT NULL,
  summary       TEXT    NOT NULL DEFAULT '',
  media_url     TEXT    NOT NULL,
  poster_url    TEXT,
  aspect_ratio  TEXT    NOT NULL DEFAULT '16:9',
  instagram_url TEXT,
  specs_json    TEXT    NOT NULL DEFAULT '{}',
  sort_order    INTEGER NOT NULL DEFAULT 0,
  published_at  TEXT,
  created_at    TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_entries_section_order
  ON entries (section, sort_order, code);
