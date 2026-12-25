import assert from "node:assert/strict";
import { Client } from "pg";

function databaseTarget(connectionString) {
  const url = new URL(connectionString);
  assert.ok(
    ["postgres:", "postgresql:"].includes(url.protocol) &&
      url.hostname &&
      url.pathname.length > 1,
    "Supply an explicit PostgreSQL host and database"
  );
  const { host, port, database } = new Client({ connectionString })
    .connectionParameters;
  const normalizedHost = ["localhost", "127.0.0.1", "::1", "[::1]"].includes(host)
    ? "loopback"
    : host.toLowerCase();
  return [normalizedHost, port, database];
}

export function testDatabaseUrl(env = process.env) {
  const url = env.TEST_DATABASE_URL;
  assert.ok(url, "TEST_DATABASE_URL must point to a disposable database");
  const target = databaseTarget(url);
  if (env.DATABASE_URL) {
    assert.notDeepEqual(
      target,
      databaseTarget(env.DATABASE_URL),
      "Integration tests require a separate database from the application"
    );
  }
  return url;
}
