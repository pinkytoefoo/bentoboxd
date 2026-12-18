-- Reviews share the moderated text store, reports, and flags with comments.
-- Ratings remain independent in manga_rating; no duplicated scores or averages.
ALTER TABLE manga_comment ADD COLUMN IF NOT EXISTS kind text NOT NULL DEFAULT 'comment';
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='manga_comment'::regclass AND conname='manga_comment_kind_valid') THEN
    ALTER TABLE manga_comment ADD CONSTRAINT manga_comment_kind_valid CHECK(kind IN ('comment','review') AND (kind='comment' OR parent_id IS NULL));
  END IF;
END $$;
CREATE UNIQUE INDEX IF NOT EXISTS manga_review_author_once ON manga_comment(author_id,manga_id) WHERE kind='review' AND deleted_at IS NULL AND hidden_at IS NULL;
CREATE INDEX IF NOT EXISTS manga_review_profile_idx ON manga_comment(author_id,created_at DESC,id DESC) WHERE kind='review' AND deleted_at IS NULL AND hidden_at IS NULL;
CREATE INDEX IF NOT EXISTS manga_review_manga_idx ON manga_comment(manga_id,created_at DESC,id DESC) WHERE kind='review' AND deleted_at IS NULL AND hidden_at IS NULL;
CREATE OR REPLACE FUNCTION guard_manga_comment() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE parent manga_comment;
BEGIN
  IF TG_OP = 'UPDATE' THEN
    IF NEW.parent_id IS DISTINCT FROM OLD.parent_id OR NEW.manga_id <> OLD.manga_id OR NEW.kind <> OLD.kind
      OR NEW.id <> OLD.id OR (NEW.author_id IS DISTINCT FROM OLD.author_id AND NEW.author_id IS NOT NULL) THEN
      RAISE EXCEPTION 'Content identity is immutable';
    END IF;
    RETURN NEW;
  END IF;
  IF NEW.parent_id IS NOT NULL THEN
    SELECT * INTO parent FROM manga_comment WHERE id=NEW.parent_id FOR SHARE;
    IF NOT FOUND OR parent.kind <> 'comment' OR parent.parent_id IS NOT NULL OR parent.manga_id <> NEW.manga_id
      OR parent.deleted_at IS NOT NULL OR parent.hidden_at IS NOT NULL THEN
      RAISE EXCEPTION 'Replies require an active top-level comment on the same manga';
    END IF;
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS manga_comment_guard ON manga_comment;
CREATE TRIGGER manga_comment_guard BEFORE INSERT OR UPDATE ON manga_comment FOR EACH ROW EXECUTE FUNCTION guard_manga_comment();
