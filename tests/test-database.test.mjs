import assert from "node:assert/strict";
import { test } from "node:test";
import { testDatabaseUrl } from "./test-database.mjs";

test("database suites require an explicitly configured test target", () => {
  assert.throws(
    () => testDatabaseUrl({ DATABASE_URL: "postgres://localhost/app" }),
    /TEST_DATABASE_URL must point to a disposable database/
  );
  assert.throws(
    () => testDatabaseUrl({ TEST_DATABASE_URL: "postgres://localhost/" }),
    /explicit PostgreSQL host and database/
  );
});

test("database suites reject the application database across connection settings", () => {
  for (const TEST_DATABASE_URL of [
    "postgres://different@127.0.0.1/app",
    "postgres://placeholder/app?host=localhost&port=5432",
  ]) {
    assert.throws(
      () =>
        testDatabaseUrl({
          DATABASE_URL: "postgres://owner@localhost:5432/app",
          TEST_DATABASE_URL,
        }),
      /separate database from the application/
    );
  }
  const TEST_DATABASE_URL = "postgres://localhost/app_test";
  assert.equal(
    testDatabaseUrl({
      DATABASE_URL: "postgres://localhost/app",
      TEST_DATABASE_URL,
    }),
    TEST_DATABASE_URL
  );
});
