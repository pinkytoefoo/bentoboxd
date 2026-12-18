# Admin moderation

Written reviews now share reporting, local flag checks, and removal/suspension flows. Queue rows distinguish Review from Comment and link to the appropriate manga section. Run the additive review migration after the existing moderation migrations; see [reviews.md](reviews.md).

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

## Local comment flagging — implemented

Research checked 2026-12-16:

- [Obscenity](https://github.com/jo3-l/obscenity): MIT-licensed Node.js profanity matcher with an English preset, configurable transformations for obfuscation, and allowlisting/word boundaries. Recommended for a first local, server-side flagging pass. No third-party request or per-comment API fee is required; ordinary app compute remains.
- [leo-profanity](https://github.com/jojoee/leo-profanity): MIT-licensed dictionary filter with English, French, and Russian dictionaries, custom words, and a whitelist. A simpler alternative if those dictionaries fit the launch audience.

Neither understands harassment, threats, criticism, quotations, or spoilers reliably from context. Ordinary profanity may be acceptable in manga discussion. Avoid automatic suspension/deletion or censoring every match.

The owner approved Obscenity in flag-only mode. The pinned package runs locally when comments or replies are created or edited, alongside these checks:

- **Profanity:** Obscenity's English dataset and recommended transformations. Matches are a review signal, not a content-policy verdict.
- **Repeated text:** another active comment/reply by the same account, across manga, with the same normalized text and updated within ten minutes. Unicode NFKC normalization, zero-width-character removal, case folding, and whitespace folding reduce trivial evasion. Text shorter than 20 normalized characters is exempt. Deleted/hidden comments and the comment being edited are excluded.
- **Excessive links:** four or more web links, including `http(s)`, `www`, and bare domains. Repeated links count separately; email addresses do not. This is a heuristic rather than a URL validator.

Comments remain published, scores are unaffected, and nobody is suspended automatically. The scanner sends no text to an external service. Existing content is not bulk-scanned; checks run on new posts/edits. Legacy comments without a fingerprint become eligible duplicate references when edited. The current short duplicate window naturally moves past legacy rows.

`comment_flag` is a private queue distinct from user reports. It stores comment ID, content hash, triggering reasons, exact text snapshot, creation time, and review status. One flag per exact text revision prevents duplicate queue entries on retries or spoiler-only edits. Dismissal of an unchanged revision is respected. A genuinely changed flagged revision receives a new flag. Editing away from an open flag moves it to **Changed** (`superseded`) while preserving its snapshot; returning to that unreviewed text reopens its flag. A clean edit does not erase evidence or affect user reports.

The admin page has a **Flagged comments** section with Open, Resolved, Dismissed, and Changed views, tuple-cursor pagination, reason labels, flagged/current text, removal, dismissal, and the existing suspension controls. Flag dismissal is audited. Moderator removal resolves all open system flags and user reports for the comment. Public comment/profile queries never include flags, hashes, or snapshots.

Comment text and flags save atomically. A database failure rolls back the save and leaves the draft for retry. Per-author transaction locks make simultaneous duplicate posts detectable; an indexed fingerprint lookup avoids scanning other users' content. Existing posting/editing limits remain in effect.

Run `npm run db:migrate:comment-flags` after the moderation migration on each deployment database. This installs the private queue, optional fingerprint column/index, and the new audit action. The migration is repeatable and was applied to the development database. Tests: `npm run test:comment-flags` and `npm run test:comment-flags:db`; the latter uses disposable schemas and the real write/moderation services, including concurrent posts, clean edits, dismissal history, ownership, and rollback. Written reviews can reuse the text checks when introduced.

## Verification

`npm run test:moderation` covers exact allowlist matching, fail-closed configuration, action validation, reason limits, and untrusted actor stripping. `npm run test:moderation:db` executes the real mutation service in a disposable schema, checking ordinary-user/admin protection, suspension/session revocation/restoration, dismissal, removal/report resolution, audit idempotency, and rollback on failed audit.

Browser checks use two disposable accounts: anonymous and ordinary-user access denial, queue pagination including timestamp ties, removal and preserved report evidence, dismissal, search, protected admin display, suspension preventing sign-in, restoration allowing sign-in, and audit history. Fixture accounts, comments, reports, and audit entries are removed afterward.

Flagging browser checks also verified all three signal labels, public visibility of flagged text, detection after edits, Changed history with the original snapshot and current clean text, dismissal, removal/resolution, and no private flag metadata in public HTML. These ran against a production build on a separate port while leaving the existing development server running.
