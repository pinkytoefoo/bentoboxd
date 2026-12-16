# Admin moderation

Implemented at `/admin/moderation`. Authorized accounts see a moderation link in the profile menu. The page shows open, resolved, and dismissed reports, current and reported comment text, username search, suspended users, and the latest 20 audit events. Reports use timestamp/UUID cursors (20 per page); suspended users use account-ID cursors (25 per page). Search returns up to 25 matching usernames.

## One-time administrator setup

Set a **server-only** environment variable, locally in `.env` and separately on the deployment:

```dotenv
ADMIN_USER_IDS=your-account-id
```

Multiple IDs are comma-separated. Use immutable `user.id` values, not usernames or email addresses. In the database console, look up your own ID with:

```sql
SELECT id, username FROM "user" WHERE username = 'your_username';
```

Restart/redeploy after changing the allowlist. Missing/empty configuration grants nobody access. There is no first-user promotion or self-service admin assignment. Browser testing used a disposable administrator supplied only to the test server process; no real account was granted privileges automatically.

Run `npm run db:migrate:moderation` after the existing comment migration on every database. This adds `moderation_audit` and is repeatable. It was applied to the configured development database during implementation.

## Access and actions

- Every page read and every action checks an authenticated session against the allowlist and suspension table. Admin authorization ignores the former cookie session cache. Unauthorized users receive a 404 with no moderation data; actions reject unauthorized calls independently of the UI.
- Removal clears comment text, leaves replies intact, and resolves all its open reports. The original report snapshot remains private to moderation. Dismissal handles one report without removing the comment.
- Suspension uses the existing `comment_suspension` table, now enforced for the account across the app: existing sessions are revoked, new session creation is blocked for password and social sign-in, and profile, library, rating, and comment mutations check suspension. Public browsing and existing public content remain available. It does not automatically remove an account's old ratings/comments. Requests already in flight may finish.
- Restoration permits a fresh sign-in; it does not restore deleted sessions or removed comment text. Accounts in the admin allowlist cannot be suspended or restored through this page. Database access is the recovery path for an admin previously suspended through the legacy CLI.
- Each changed action requires a short reason and writes actor, action, target, reason, and time in the same transaction. Audit failure rolls back the action. Repeat actions return an already-handled result without duplicate audit entries. Keep moderation evidence and audit data out of public APIs.
- Better Auth cookie session caching is disabled so revoked sessions are checked against the database on subsequent requests, including auth endpoints. This trades a session-store read for prompt revocation. Reintroduce caching only with an explicit invalidation design.

The legacy CLI remains a development/recovery tool. Its direct database operations bypass the web audit service; prefer the page for routine moderation. The web history contains actions taken through the app, not a full database access log.

## Low-cost filtering — recommended, not installed

Research checked 2026-12-16:

- [Obscenity](https://github.com/jo3-l/obscenity): MIT-licensed Node.js profanity matcher with an English preset, configurable transformations for obfuscation, and allowlisting/word boundaries. Recommended for a first local, server-side flagging pass. No third-party request or per-comment API fee is required; ordinary app compute remains.
- [leo-profanity](https://github.com/jojoee/leo-profanity): MIT-licensed dictionary filter with English, French, and Russian dictionaries, custom words, and a whitelist. A simpler alternative if those dictionaries fit the launch audience.

Neither understands harassment, threats, criticism, quotations, or spoilers reliably from context. Ordinary profanity may be acceptable in manga discussion. Avoid automatic suspension/deletion or censoring every match.

If approved next: run matching on create **and edit**, add a system-flag queue distinct from user reports, save a reason and text revision/snapshot, and let admins dismiss or remove. Keep the first version in flag-only mode; tune allowlists from actual false positives. Add simple duplicate-post and excessive-link heuristics alongside the existing rate limits. Written reviews can reuse the same text check when implemented. No package or automatic filtering was installed in this change.

## Verification

`npm run test:moderation` covers exact allowlist matching, fail-closed configuration, action validation, reason limits, and untrusted actor stripping. `npm run test:moderation:db` executes the real mutation service in a disposable schema, checking ordinary-user/admin protection, suspension/session revocation/restoration, dismissal, removal/report resolution, audit idempotency, and rollback on failed audit.

Browser checks use two disposable accounts: anonymous and ordinary-user access denial, queue pagination including timestamp ties, removal and preserved report evidence, dismissal, search, protected admin display, suspension preventing sign-in, restoration allowing sign-in, and audit history. Fixture accounts, comments, reports, and audit entries are removed afterward.
