CREATE TABLE IF NOT EXISTS rate_limit (
  id text PRIMARY KEY,key text NOT NULL UNIQUE,count integer NOT NULL,last_request bigint NOT NULL
);
CREATE TABLE IF NOT EXISTS account_email_limit (
  user_id text NOT NULL,kind text NOT NULL,
  sent_at timestamptz NOT NULL DEFAULT now(),PRIMARY KEY(user_id,kind)
);
CREATE INDEX IF NOT EXISTS account_email_limit_sent_idx ON account_email_limit(sent_at);
-- Signup email is dispatched before the auth transaction commits. The throttle
-- uses a separate connection, so a user FK would reject a legitimate signup.
ALTER TABLE account_email_limit DROP CONSTRAINT IF EXISTS account_email_limit_user_id_fkey;
CREATE OR REPLACE FUNCTION clear_deleted_account_content() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  UPDATE manga_comment SET body='',deleted_at=coalesce(deleted_at,now()),updated_at=now() WHERE author_id=OLD.id;
  DELETE FROM verification WHERE value=OLD.id;
  DELETE FROM account_email_limit WHERE user_id=OLD.id;
  RETURN OLD;
END $$;
DROP TRIGGER IF EXISTS user_content_cleanup ON "user";
CREATE TRIGGER user_content_cleanup BEFORE DELETE ON "user" FOR EACH ROW EXECUTE FUNCTION clear_deleted_account_content();
