import "dotenv/config";
import assert from "node:assert/strict";
import { test } from "node:test";
import { randomUUID } from "node:crypto";
import { readdir, readFile, unlink } from "node:fs/promises";
import path from "node:path";
import { Pool } from "pg";

function databaseTarget(connectionString) {
  const url = new URL(connectionString);
  const host = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)
    ? "loopback"
    : url.hostname;
  return [host, url.port || "5432", decodeURIComponent(url.pathname)];
}

test(
  "signup/verification, reset, single-use/expired links and confirmed deletion",
  { timeout: 120000 },
  async () => {
    const testDatabaseUrl = process.env.TEST_DATABASE_URL;
    assert.ok(testDatabaseUrl, "TEST_DATABASE_URL must point to a disposable database");
    if (process.env.DATABASE_URL) {
      assert.notDeepEqual(
        databaseTarget(testDatabaseUrl),
        databaseTarget(process.env.DATABASE_URL),
        "Account E2E requires a separate database from the application"
      );
    }
    process.env.DATABASE_URL = testDatabaseUrl;
    process.env.NODE_ENV = "test";
    process.env.ACCOUNT_EMAIL_TRANSPORT = "outbox";
    process.env.BETTER_AUTH_URL = "http://localhost:3099";
    process.env.BETTER_AUTH_SECRET = randomUUID() + randomUUID();
    const { auth } = await import("../lib/auth/auth.ts");
    const { db } = await import("../drizzle/db.ts");
    const { createEmailVerificationToken } = await import("better-auth/api");
    const pool = new Pool({
      connectionString: testDatabaseUrl,
      connectionTimeoutMillis: 15000,
    });
    const suffix = randomUUID().slice(0, 8);
    const name = `acctqa_${suffix}`,
      email = `${name}@example.test`,
      secondEmail = `${name}_other@example.test`;
    const password = `Only-test-${randomUUID()}!`,
      newPassword = `New-test-${randomUUID()}!`;
    let ip = 1;
    const ids = [];
    const comment = randomUUID(),
      reply = randomUUID();
    const guardSchema = `codex_account_guard_${randomUUID().replaceAll("-", "")}`;
    assert.match(guardSchema, /^codex_account_guard_[a-f0-9]{32}$/);
    let guardCreated = false;
    let manga;
    const mails = async (to = email, kind) => {
      const found = [];
      for (const file of await readdir(".dev-mail").catch(() => [])) {
        if (!/^[a-f0-9-]{36}\.json$/.test(file)) continue;
        const mail = JSON.parse(
          await readFile(path.join(".dev-mail", file), "utf8")
        );
        if (mail.to === to && (!kind || mail.kind === kind))
          found.push({ ...mail, file });
      }
      return found;
    };
    async function call(route, body, cookies = "", fixedIp) {
      const response = await auth.handler(
        new Request(`http://localhost:3099/api/auth/${route}`, {
          method: body === undefined ? "GET" : "POST",
          headers: {
            origin: "http://localhost:3099",
            "content-type": "application/json",
            "x-forwarded-for":
              fixedIp ??
              `2001:db8:${suffix.slice(0, 4)}:${(parseInt(suffix.slice(4),16)^ip++).toString(16)}::1`,
            ...(cookies ? { cookie: cookies } : {}),
          },
          ...(body === undefined ? {} : { body: JSON.stringify(body) }),
        })
      );
      let result;
      try {
        result = await response.clone().json();
      } catch {
        result = null;
      }
      return {
        response,
        result,
        cookies: response.headers
          .getSetCookie()
          .map((value) => value.split(";")[0])
          .join("; "),
      };
    }
    async function latest(kind) {
      const found = await mails(email, kind);
      assert.ok(found.length, `${kind} email delivered to local outbox`);
      return found.at(-1);
    }
    async function signup(username, to) {
      const signed = await call("sign-up/email", {
        email: to,
        password,
        username,
        name: username,
        image: "https://example.test/avatar.png",
      });
      assert.equal(signed.response.status, 200, JSON.stringify(signed.result));
      const user = (
        await pool.query(
          'select id,email_verified,image from "user" where email=$1',
          [to]
        )
      ).rows[0];
      ids.push(user.id);
      assert.equal(user.email_verified, false);
      assert.equal(user.image, null);
      return user.id;
    }
    try {
      const userId = await signup(name, email);
      assert.equal(
        (await call("sign-in/username", { username: name, password })).response
          .status,
        403
      );
      const before = (await mails(email, "verify")).length;
      await call("send-verification-email", { email });
      assert.equal(
        (await mails(email, "verify")).length,
        before,
        "recipient cooldown suppresses repeated emails"
      );
      const expired = await createEmailVerificationToken(
        process.env.BETTER_AUTH_SECRET,
        email,
        undefined,
        -1
      );
      assert.equal(
        (await call(`verify-email?token=${expired}`)).response.status,
        401
      );
      const verify = new URL((await latest("verify")).url);
      assert.equal(
        (await call(`verify-email?${verify.searchParams}`)).response.status,
        302
      );
      assert.equal(
        (
          await pool.query('select email_verified from "user" where id=$1', [
            userId,
          ])
        ).rows[0].email_verified,
        true
      );
      let login = await call("sign-in/username", { username: name, password });
      assert.equal(login.response.status, 200);
      const oldCookies = login.cookies;
      await call("request-password-reset", { email });
      const reset = new URL((await latest("reset")).url).searchParams.get(
        "token"
      );
      const unknown = await call("request-password-reset", {
        email: `missing_${suffix}@example.test`,
      });
      assert.equal(unknown.response.status, 200);
      assert.equal(
        (await call("reset-password", { token: reset, newPassword: "tiny" }))
          .response.status,
        400
      );
      assert.equal(
        (await call("reset-password", { token: reset, newPassword })).response
          .status,
        200
      );
      assert.equal(
        (await call("reset-password", { token: reset, newPassword })).response
          .status,
        400
      );
      assert.equal(
        (await call("get-session", undefined, oldCookies)).result,
        null
      );
      assert.equal(
        (await call("sign-in/username", { username: name, password })).response
          .status,
        401
      );
      login = await call("sign-in/username", {
        username: name,
        password: newPassword,
      });
      assert.equal(login.response.status, 200);
      await pool.query(
        "update account_email_limit set sent_at=now()-interval '2 minutes' where user_id=$1 and kind='reset'",
        [userId]
      );
      await call("request-password-reset", { email });
      const resets = await mails(email, "reset");
      const expiring = resets.find(
        (mail) => new URL(mail.url).searchParams.get("token") !== reset
      );
      assert.ok(expiring);
      const expiredReset = new URL(expiring.url).searchParams.get("token");
      await pool.query(
        "update verification set expires_at=now()-interval '1 minute' where identifier=$1 and value=$2",
        [`reset-password:${expiredReset}`, userId]
      );
      assert.equal(
        (await call("reset-password", { token: expiredReset, newPassword }))
          .response.status,
        400
      );
      const otherId = await signup(`${name}_other`, secondEmail);
      const otherVerify = (await mails(secondEmail, "verify"))[0];
      const otherUrl = new URL(otherVerify.url);
      await call(`verify-email?${otherUrl.searchParams}`);
      const otherLogin = await call("sign-in/username", {
        username: `${name}_other`,
        password,
      });
      assert.equal(otherLogin.response.status, 200);
      // A social-only account can request the same email-confirmed deletion flow.
      await pool.query("delete from account where user_id=$1", [otherId]);
      await pool.query(
        "insert into account(id,account_id,provider_id,user_id,created_at,updated_at) values($1,$2,'discord',$3,now(),now())",
        [randomUUID(), `fake-discord-${suffix}`, otherId]
      );
      assert.equal(
        (await call("delete-user", {}, otherLogin.cookies)).response.status,
        200
      );
      const socialDeletion = await mails(secondEmail, "delete");
      assert.equal(socialDeletion.length, 1);
      const socialToken = new URL(socialDeletion[0].url).searchParams.get(
        "token"
      );
      await pool.query(
        "update verification set expires_at=now()-interval '1 minute' where identifier=$1 and value=$2",
        [`delete-account-${socialToken}`, otherId]
      );
      assert.equal(
        (await call("delete-user", { token: socialToken }, otherLogin.cookies))
          .response.status,
        404
      );
      assert.equal(
        (await pool.query('select id from "user" where id=$1', [otherId]))
          .rowCount,
        1,
        "expired deletion link cannot delete"
      );
      manga = (
        await pool.query(
          "insert into manga(title,cover) values($1,$2) returning id",
          [`Account E2E fixture ${suffix}`, "/placeholder-manga.svg"]
        )
      ).rows[0].id;
      await pool.query(
        "insert into user_profile(user_id,display_name,bio) values($1,'QA profile','Disposable profile')",
        [userId]
      );
      await pool.query(
        "insert into profile_pin(user_id,slot,manga_id) values($1,0,$2)",
        [userId, manga]
      );
      await pool.query(
        "insert into manga_entry(user_id,manga_id,status) values($1,$2,'planned')",
        [userId, manga]
      );
      await pool.query(
        "insert into manga_rating(user_id,manga_id,score) values($1,$2,7)",
        [userId, manga]
      );
      await pool.query(
        "insert into manga_comment(id,manga_id,author_id,body) values($1,$2,$3,'Disposable authored comment')",
        [comment, manga, userId]
      );
      await pool.query(
        "insert into manga_comment(id,manga_id,author_id,parent_id,body) values($1,$2,$3,$4,'Reply stays visible')",
        [reply, manga, otherId, comment]
      );
      assert.equal(
        (await call("delete-user", {}, login.cookies)).response.status,
        200
      );
      assert.equal(
        (await pool.query('select id from "user" where id=$1', [userId]))
          .rowCount,
        1,
        "request does not delete"
      );
      const token = new URL((await latest("delete")).url).searchParams.get(
        "token"
      );
      assert.equal(
        (await call("update-user", { image: "https://example.test/avatar.png" }, login.cookies))
          .response.status,
        404
      );
      assert.notEqual(
        (await call("delete-user", { token }, otherLogin.cookies)).response
          .status,
        200
      );
      assert.equal(
        (await pool.query('select id from "user" where id=$1', [userId]))
          .rowCount,
        1,
        "wrong account cannot delete"
      );
      await pool.query(
        "update account_email_limit set sent_at=now()-interval '2 minutes' where user_id=$1 and kind='delete'",
        [userId]
      );
      await call("delete-user", {}, login.cookies);
      const deletionMails = await mails(email, "delete");
      const valid = deletionMails.find(
        (mail) => new URL(mail.url).searchParams.get("token") !== token
      );
      assert.ok(valid);
      const validToken = new URL(valid.url).searchParams.get("token");
      await pool.query(`CREATE SCHEMA "${guardSchema}"`);
      guardCreated = true;
      await pool.query(
        `CREATE TABLE "${guardSchema}".deletion_guard(user_id text REFERENCES public."user"(id))`
      );
      await pool.query(
        `INSERT INTO "${guardSchema}".deletion_guard VALUES($1)`,
        [userId]
      );
      assert.equal(
        (await call("delete-user", { token: validToken }, login.cookies))
          .response.status,
        500
      );
      assert.equal(
        (await pool.query("select 1 from account where user_id=$1", [userId]))
          .rowCount,
        1,
        "failed deletion keeps credentials"
      );
      assert.equal(
        (
          await pool.query("select body from manga_comment where id=$1", [
            comment,
          ])
        ).rows[0].body,
        "Disposable authored comment"
      );
      assert.ok(
        (await call("get-session", undefined, login.cookies)).result,
        "failed deletion keeps sessions"
      );
      await pool.query(`DROP SCHEMA "${guardSchema}" CASCADE`);
      guardCreated = false;
      await pool.query(
        "update account_email_limit set sent_at=now()-interval '2 minutes' where user_id=$1 and kind='delete'",
        [userId]
      );
      await call("delete-user", {}, login.cookies);
      const retry = (await mails(email, "delete")).find(
        (mail) =>
          ![token, validToken].includes(
            new URL(mail.url).searchParams.get("token")
          )
      );
      assert.ok(retry);
      const retryToken = new URL(retry.url).searchParams.get("token");
      assert.equal(
        (await call(`delete-user/callback?token=${retryToken}`, undefined, login.cookies))
          .response.status,
        404
      );
      assert.equal(
        (await call("delete-user", { token: retryToken }, login.cookies))
          .response.status,
        200
      );
      for (const table of [
        '"user"',
        "account",
        "session",
        "user_profile",
        "profile_pin",
        "manga_entry",
        "manga_rating",
        "account_email_limit",
      ]) {
        const key = table === '"user"' ? "id" : "user_id";
        assert.equal(
          (await pool.query(`select 1 from ${table} where ${key}=$1`, [userId]))
            .rowCount,
          0,
          `${table} cleared`
        );
      }
      const removed = (
        await pool.query(
          "select body,author_id,deleted_at from manga_comment where id=$1",
          [comment]
        )
      ).rows[0];
      assert.equal(removed.body, "");
      assert.equal(removed.author_id, null);
      assert.ok(removed.deleted_at);
      assert.equal(
        (
          await pool.query("select body from manga_comment where id=$1", [
            reply,
          ])
        ).rows[0].body,
        "Reply stays visible"
      );
      assert.equal(
        (await call("get-session", undefined, login.cookies)).result,
        null
      );
      const stats = (
        await pool.query(
          "select coalesce((select rating_count from manga_rating_stats where manga_id=$1),0) as rating_count,(select count(*) from manga_rating where manga_id=$1) as actual",
          [manga]
        )
      ).rows[0];
      assert.equal(Number(stats.rating_count), Number(stats.actual));
      let limited;
      for (let i = 0; i < 4; i++) {
        limited = await call(
          "request-password-reset",
          { email: `missing_${suffix}@example.test` },
          "",
          `2001:db8:${suffix.slice(0, 4)}:${suffix.slice(4)}::250`
        );
        if (i < 3) assert.equal(limited.response.status, 200);
      }
      assert.equal(limited.response.status, 429);
    } finally {
      if (guardCreated)
        await pool.query(`DROP SCHEMA "${guardSchema}" CASCADE`);
      await pool.query("delete from manga_comment where id=$1 or id=$2", [
        reply,
        comment,
      ]);
      for (const id of ids)
        await pool.query(
          'delete from "user" where id=$1 and email in ($2,$3)',
          [id, email, secondEmail]
        );
      if (manga !== undefined) {
        await pool.query("delete from manga_rating_stats where manga_id=$1", [manga]);
        await pool.query("delete from manga where id=$1", [manga]);
      }
      for (const to of [email, secondEmail])
        for (const mail of await mails(to))
          await unlink(path.join(".dev-mail", mail.file));
      await pool.end();
      await db.$client.end();
    }
  }
);
