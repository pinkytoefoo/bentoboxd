CREATE TABLE IF NOT EXISTS catalog_request_budget (
  provider text PRIMARY KEY,
  next_request_at timestamptz NOT NULL,
  retry_after timestamptz
);
