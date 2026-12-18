ALTER TABLE manga_comment ADD COLUMN IF NOT EXISTS moderation_fingerprint text;
CREATE INDEX IF NOT EXISTS manga_comment_duplicate_idx ON manga_comment(author_id,moderation_fingerprint,updated_at DESC)
  WHERE deleted_at IS NULL AND hidden_at IS NULL;
CREATE TABLE IF NOT EXISTS comment_flag (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  comment_id uuid NOT NULL REFERENCES manga_comment(id) ON DELETE CASCADE,
  content_hash text NOT NULL,
  flagged_body text NOT NULL,
  reasons text[] NOT NULL CHECK(cardinality(reasons)>0 AND reasons <@ ARRAY['profanity','duplicate','excessive_links']::text[]),
  status text NOT NULL DEFAULT 'open' CHECK(status IN ('open','resolved','dismissed','superseded')),
  created_at timestamptz(3) NOT NULL DEFAULT now(),
  CONSTRAINT comment_flag_revision_once UNIQUE(comment_id,content_hash)
);
CREATE INDEX IF NOT EXISTS comment_flag_queue_idx ON comment_flag(status,created_at,id);
ALTER TABLE moderation_audit DROP CONSTRAINT IF EXISTS moderation_audit_action_check;
ALTER TABLE moderation_audit ADD CONSTRAINT moderation_audit_action_check CHECK(action IN ('hide','dismiss','dismiss_flag','suspend','unsuspend'));
