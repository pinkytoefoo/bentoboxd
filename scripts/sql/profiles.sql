CREATE TABLE IF NOT EXISTS user_profile (
  user_id text PRIMARY KEY REFERENCES "user"(id) ON DELETE CASCADE,
  display_name text NOT NULL CONSTRAINT user_profile_name_length CHECK (char_length(display_name) BETWEEN 1 AND 60),
  bio text NOT NULL DEFAULT '' CONSTRAINT user_profile_bio_length CHECK (char_length(bio) <= 500),
  avatar text CONSTRAINT user_profile_avatar_length CHECK (octet_length(avatar) <= 280000),
  avatar_override boolean NOT NULL DEFAULT false,
  updated_at timestamp NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS profile_pin (
  user_id text NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  slot integer NOT NULL CONSTRAINT profile_pin_slot_range CHECK (slot BETWEEN 0 AND 3),
  manga_id integer NOT NULL REFERENCES manga(id),
  PRIMARY KEY(user_id, slot), CONSTRAINT profile_pin_user_manga UNIQUE(user_id, manga_id)
);
CREATE INDEX IF NOT EXISTS profile_pin_manga_idx ON profile_pin(manga_id);
CREATE TABLE IF NOT EXISTS app_data_migration (name text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now());
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM app_data_migration WHERE name = 'profile-pins-v1') THEN
    INSERT INTO profile_pin(user_id,slot,manga_id)
      SELECT user_id, slot::integer, manga_id FROM (
        SELECT user_id, manga_id, row_number() OVER(PARTITION BY user_id ORDER BY updated_at DESC,manga_id DESC)-1 AS slot
        FROM manga_entry WHERE is_favorite = true
      ) ranked WHERE slot < 4 ON CONFLICT DO NOTHING;
    INSERT INTO app_data_migration(name) VALUES('profile-pins-v1');
  END IF;
END $$;
CREATE TABLE IF NOT EXISTS profile_request_limit (
  user_id text NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  scope text NOT NULL, window_start timestamptz NOT NULL DEFAULT now(), requests integer NOT NULL DEFAULT 1,
  PRIMARY KEY(user_id, scope)
);
