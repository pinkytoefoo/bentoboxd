CREATE INDEX IF NOT EXISTS manga_entry_recent_idx ON manga_entry(user_id,updated_at DESC,manga_id DESC);
CREATE INDEX IF NOT EXISTS manga_entry_status_recent_idx ON manga_entry(user_id,status,updated_at DESC,manga_id DESC);
CREATE TABLE IF NOT EXISTS library_write_limit (
  user_id text PRIMARY KEY REFERENCES "user"(id) ON DELETE CASCADE,
  window_start timestamptz NOT NULL DEFAULT now(),requests integer NOT NULL DEFAULT 1
);
