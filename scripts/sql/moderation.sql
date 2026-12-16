CREATE TABLE IF NOT EXISTS moderation_audit (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id text REFERENCES "user"(id) ON DELETE SET NULL,
  action text NOT NULL CHECK(action IN ('hide','dismiss','suspend','unsuspend')),
  target_id text NOT NULL,
  reason text NOT NULL CHECK(char_length(trim(reason)) BETWEEN 1 AND 500),
  created_at timestamptz(3) NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS moderation_audit_created_idx ON moderation_audit(created_at DESC,id DESC);
