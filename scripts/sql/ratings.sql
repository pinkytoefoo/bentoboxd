CREATE TABLE IF NOT EXISTS manga_rating (
  user_id text NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  manga_id integer NOT NULL REFERENCES manga(id),
  score integer NOT NULL CONSTRAINT manga_rating_score_range CHECK (score BETWEEN 1 AND 10),
  created_at timestamp NOT NULL DEFAULT now(), updated_at timestamp NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, manga_id)
);
CREATE INDEX IF NOT EXISTS manga_rating_profile_idx ON manga_rating(user_id, updated_at DESC, manga_id DESC);
CREATE INDEX IF NOT EXISTS manga_rating_manga_idx ON manga_rating(manga_id);
CREATE TABLE IF NOT EXISTS manga_rating_stats (
  manga_id integer PRIMARY KEY REFERENCES manga(id), rating_sum bigint NOT NULL DEFAULT 0,
  rating_count bigint NOT NULL DEFAULT 0,
  buckets bigint[] NOT NULL DEFAULT ARRAY[0,0,0,0,0,0,0,0,0,0]::bigint[],
  CONSTRAINT manga_rating_stats_valid CHECK (rating_count >= 0 AND rating_sum >= rating_count
    AND rating_sum <= 10 * rating_count AND cardinality(buckets) = 10 AND 0 <= ALL(buckets))
);
CREATE TABLE IF NOT EXISTS rating_write_limit (
  user_id text PRIMARY KEY REFERENCES "user"(id) ON DELETE CASCADE,
  window_start timestamptz NOT NULL DEFAULT now(), requests integer NOT NULL DEFAULT 1
);
LOCK TABLE manga_entry, manga_rating, manga_rating_stats IN ACCESS EXCLUSIVE MODE;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM manga_entry WHERE rating IS NOT NULL AND rating NOT BETWEEN 1 AND 10) THEN
    RAISE EXCEPTION 'Legacy ratings must be reviewed: scores outside 1-10 exist';
  END IF;
END $$;
DROP TRIGGER IF EXISTS manga_rating_aggregate ON manga_rating;
DROP TRIGGER IF EXISTS manga_rating_guard ON manga_rating;
CREATE TABLE IF NOT EXISTS app_data_migration (name text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now());
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM app_data_migration WHERE name = 'independent-ratings-v1') THEN
    INSERT INTO manga_rating(user_id, manga_id, score, created_at, updated_at)
      SELECT user_id, manga_id, rating, created_at, updated_at FROM manga_entry WHERE rating IS NOT NULL
      ON CONFLICT DO NOTHING;
    INSERT INTO app_data_migration(name) VALUES ('independent-ratings-v1');
  END IF;
END $$;
-- Rebuild derived data. Ratings remain the source of truth.
DELETE FROM manga_rating_stats;
INSERT INTO manga_rating_stats(manga_id, rating_sum, rating_count, buckets)
SELECT r.manga_id, sum(r.score), count(*),
  ARRAY(SELECT (SELECT count(*) FROM manga_rating b WHERE b.manga_id = r.manga_id AND b.score = bucket)
    FROM generate_series(1,10) bucket)
FROM manga_rating r GROUP BY r.manga_id;

CREATE OR REPLACE FUNCTION guard_manga_rating() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN
  IF NEW.user_id IS DISTINCT FROM OLD.user_id OR NEW.manga_id IS DISTINCT FROM OLD.manga_id THEN
    RAISE EXCEPTION 'Rating identity is immutable';
  END IF;
  NEW.created_at := OLD.created_at;
  NEW.updated_at := CASE WHEN NEW.score = OLD.score THEN OLD.updated_at ELSE clock_timestamp() END;
  RETURN NEW;
END $$;
CREATE TRIGGER manga_rating_guard BEFORE UPDATE ON manga_rating FOR EACH ROW EXECUTE FUNCTION guard_manga_rating();

CREATE OR REPLACE FUNCTION aggregate_manga_rating() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE delta_sum bigint; delta_count integer; old_score integer; new_score integer; target_id integer;
BEGIN
  IF TG_OP = 'UPDATE' AND NEW.score = OLD.score THEN RETURN NEW; END IF;
  IF TG_OP = 'INSERT' THEN
    INSERT INTO manga_rating_stats(manga_id, rating_sum, rating_count, buckets)
      VALUES (NEW.manga_id, NEW.score, 1, ARRAY(SELECT CASE WHEN i = NEW.score THEN 1::bigint ELSE 0::bigint END FROM generate_series(1,10) i))
      ON CONFLICT(manga_id) DO UPDATE SET
        rating_sum = manga_rating_stats.rating_sum + NEW.score,
        rating_count = manga_rating_stats.rating_count + 1,
        buckets = ARRAY(SELECT manga_rating_stats.buckets[i] + CASE WHEN i = NEW.score THEN 1 ELSE 0 END FROM generate_series(1,10) i);
    RETURN NEW;
  END IF;
  old_score := OLD.score; target_id := OLD.manga_id;
  IF TG_OP = 'DELETE' THEN delta_sum := -OLD.score; delta_count := -1;
  ELSE new_score := NEW.score; delta_sum := NEW.score - OLD.score; delta_count := 0;
  END IF;
  UPDATE manga_rating_stats SET rating_sum = rating_sum + delta_sum, rating_count = rating_count + delta_count,
    buckets = ARRAY(SELECT buckets[i] - CASE WHEN i = old_score THEN 1 ELSE 0 END
      + CASE WHEN i = new_score THEN 1 ELSE 0 END FROM generate_series(1,10) i)
    WHERE manga_id = target_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Missing aggregate row; rebuild rating statistics'; END IF;
  RETURN CASE WHEN TG_OP = 'DELETE' THEN OLD ELSE NEW END;
END $$;
CREATE TRIGGER manga_rating_aggregate AFTER INSERT OR UPDATE OR DELETE ON manga_rating
  FOR EACH ROW EXECUTE FUNCTION aggregate_manga_rating();
