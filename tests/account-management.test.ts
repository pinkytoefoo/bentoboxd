import assert from "node:assert/strict";
import { test } from "node:test";
import { accountLink, emailTransport } from "../lib/auth/account-email";
import { loginReturnTo } from "../lib/auth/paths";
test("local outbox cannot be enabled in production or a public development host", () => {
  assert.throws(() =>
    emailTransport({
      NODE_ENV: "production",
      ACCOUNT_EMAIL_TRANSPORT: "outbox",
      BETTER_AUTH_URL: "http://localhost:3000",
    })
  );
  assert.throws(() =>
    emailTransport({
      NODE_ENV: "development",
      ACCOUNT_EMAIL_TRANSPORT: "outbox",
      BETTER_AUTH_URL: "https://example.com",
    })
  );
  assert.equal(
    emailTransport({
      NODE_ENV: "test",
      BETTER_AUTH_URL: "http://localhost:3000",
    }).mode,
    "outbox"
  );
  assert.throws(() => emailTransport({ NODE_ENV: "production" }));
  assert.throws(() =>
    emailTransport({
      NODE_ENV: "production",
      SMTP_HOST: "mail.test",
      SMTP_FROM: "a@example.test",
      SMTP_USER: "user",
    })
  );
});
test("account emails use the configured origin and deletion is a confirmation page", () => {
  for (const kind of ["verify", "reset", "delete"] as const) {
    const url = new URL(accountLink(kind, "test-token", "https://manga.test"));
    assert.equal(url.origin, "https://manga.test");
    assert.equal(url.searchParams.get("token"), "test-token");
  }
  assert.equal(
    new URL(accountLink("delete", "x", "https://manga.test")).pathname,
    "/account/delete"
  );
});
test("login return paths cannot redirect to third-party sites", () => {
  for (const input of [
    "https://evil.test",
    "//evil.test",
    "/\\evil.test",
    "/manga?next=https://evil.test",
    ["/account"],
  ])
    assert.equal(loginReturnTo(input), "/manga");
  assert.equal(loginReturnTo("/account"), "/account");
  assert.equal(
    loginReturnTo("/manga/mangabaka-3397#rating"),
    "/manga/mangabaka-3397#rating"
  );
  assert.equal(
    loginReturnTo("/manga/anilist-42#rating"),
    "/manga/anilist-42#rating"
  );
  assert.equal(loginReturnTo("/manga/42#reviews"), "/manga/42#reviews");
  assert.equal(
    loginReturnTo("/manga/42?next=https://example.com#elsewhere"),
    "/manga/42"
  );
  assert.equal(
    loginReturnTo(`/account/delete?token=${"a".repeat(32)}`),
    `/account/delete?token=${"a".repeat(32)}`
  );
});
