CREATE TABLE IF NOT EXISTS manga_comment (
  id uuid PRIMARY KEY, manga_id integer NOT NULL REFERENCES manga(id),
  author_id text REFERENCES "user"(id) ON DELETE SET NULL,
  parent_id uuid REFERENCES manga_comment(id), body text NOT NULL, is_spoiler boolean NOT NULL DEFAULT false,
  created_at timestamptz(3) NOT NULL DEFAULT now(), updated_at timestamptz(3) NOT NULL DEFAULT now(),
  deleted_at timestamptz(3), hidden_at timestamptz(3),
  CONSTRAINT manga_comment_body_valid CHECK (
    ((deleted_at IS NOT NULL OR hidden_at IS NOT NULL) AND body = '') OR
    (deleted_at IS NULL AND hidden_at IS NULL AND char_length(trim(body)) BETWEEN 1 AND 3000))
);
CREATE INDEX IF NOT EXISTS manga_comment_roots_idx ON manga_comment(manga_id,created_at DESC,id DESC) WHERE parent_id IS NULL;
CREATE INDEX IF NOT EXISTS manga_comment_replies_idx ON manga_comment(parent_id,created_at,id);
CREATE INDEX IF NOT EXISTS manga_comment_author_idx ON manga_comment(author_id);
CREATE TABLE IF NOT EXISTS comment_report (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), comment_id uuid NOT NULL REFERENCES manga_comment(id) ON DELETE CASCADE,
  reporter_id text REFERENCES "user"(id) ON DELETE SET NULL,
  reason text NOT NULL CHECK(reason IN ('spam','harassment','spoilers','other')),
  details text NOT NULL DEFAULT '' CHECK(char_length(details) <= 500), reported_body text NOT NULL,
  status text NOT NULL DEFAULT 'open' CHECK(status IN ('open','resolved','dismissed')),
  created_at timestamptz(3) NOT NULL DEFAULT now(), CONSTRAINT comment_report_once UNIQUE(comment_id,reporter_id)
);
CREATE INDEX IF NOT EXISTS comment_report_queue_idx ON comment_report(status,created_at);
CREATE TABLE IF NOT EXISTS comment_request_limit (
  user_id text NOT NULL REFERENCES "user"(id) ON DELETE CASCADE, scope text NOT NULL,
  window_start timestamptz NOT NULL DEFAULT now(), requests integer NOT NULL DEFAULT 1, PRIMARY KEY(user_id,scope)
);
CREATE TABLE IF NOT EXISTS comment_suspension (
  user_id text PRIMARY KEY REFERENCES "user"(id) ON DELETE CASCADE, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE OR REPLACE FUNCTION guard_manga_comment() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE parent manga_comment;
BEGIN
  IF TG_OP = 'UPDATE' THEN
    IF NEW.parent_id IS DISTINCT FROM OLD.parent_id OR NEW.manga_id <> OLD.manga_id
      OR NEW.id <> OLD.id OR (NEW.author_id IS DISTINCT FROM OLD.author_id AND NEW.author_id IS NOT NULL) THEN
      RAISE EXCEPTION 'Comment identity is immutable';
    END IF;
    RETURN NEW;
  END IF;
  IF NEW.parent_id IS NOT NULL THEN
    SELECT * INTO parent FROM manga_comment WHERE id=NEW.parent_id FOR SHARE;
    IF NOT FOUND OR parent.parent_id IS NOT NULL OR parent.manga_id <> NEW.manga_id
      OR parent.deleted_at IS NOT NULL OR parent.hidden_at IS NOT NULL THEN
      RAISE EXCEPTION 'Replies require an active top-level comment on the same manga';
    END IF;
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS manga_comment_guard ON manga_comment;
CREATE TRIGGER manga_comment_guard BEFORE INSERT OR UPDATE ON manga_comment FOR EACH ROW EXECUTE FUNCTION guard_manga_comment();
