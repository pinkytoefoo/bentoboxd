# Manga comments

Implemented: public manga discussions with signed-in posting, one level of replies, owner-only editing/deletion, whole-comment spoiler flags, and reporting. Comments are independent of ratings and bookmarks. The interface uses plain text and compact inline controls; there are no uploads, reactions, chat, or notifications.

New comments and edits also run local flag-only profanity, duplicate-text, and link-count checks. They remain public pending human review. See [moderation.md](moderation.md) for thresholds, the private flag queue, and the required `db:migrate:comment-flags` migration.

## Data and reads

- `manga_comment` has its own UUID, internal manga ID, author ID, optional top-level parent, text, spoiler flag, timestamps, and deletion/moderation timestamps. The server derives identity from the session. A database trigger rejects cross-manga replies, nested replies, and replies to removed parents; comment identity cannot be reassigned.
- Deleted or moderated comments have their body cleared and render as a placeholder, preserving existing replies. Account deletion now clears the author's comment bodies and detaches authorship while preserving other people's replies and private moderation evidence; see [accounts.md](accounts.md).
- Top-level comments load newest first, ten per page. Replies load oldest first, three per thread. Tuple cursors use timestamp plus UUID, including ties. A bounded lateral query loads initial replies for all visible threads without one query per thread.
- Spoiler bodies are omitted from initial HTML and pagination payloads. Explicit reveal fetches the current active body. Replies inherit their parent's spoiler concealment. Editing an owned spoiler fetches its text after an ownership check. Spoiler flags are browsing aids, not access restrictions.
- Posting uses a client-generated UUID for retry deduplication. Text is trimmed, limited to 3,000 characters, and rendered as escaped plain text. Failed submissions retain the draft. Write limits persist per account: ten posts and ten reports per minute, twenty edits and twenty deletions per minute, each as a separate limit.

## Reporting and moderation

Signed-in readers can report another user's active comment for spam, harassment, unmarked spoilers, or other reasons, with up to 500 characters of detail. One report per reader/comment is stored; the UI shows “Reported.” Reports snapshot the text so subsequent edits/deletion do not erase the moderation evidence. Snapshots are private moderation data, never included in public comment queries.

The queue is available at `/admin/moderation` to explicitly configured administrators, with report filters, comment removal, suspension/restoration, user search, and action history. See [moderation.md](moderation.md) for access setup and operations. The developer CLI remains available for recovery:

```sh
npm run comments:moderate -- list
npm run comments:moderate -- hide <comment-uuid>
npm run comments:moderate -- dismiss <report-uuid>
npm run comments:moderate -- suspend <user-id>
npm run comments:moderate -- unsuspend <user-id>
```

`list` shows the oldest 30 open reports. Hiding clears the body and resolves its open reports. Dismissal retains the report history. Suspensions now apply across the app: the admin page revokes sessions, new sign-in is blocked, and mutations check suspension. Public browsing remains available. Reload a manga page after CLI moderation. Block/mute controls, appeals, retention policy, and explicit community rules remain future work before a wider public launch.

## Operations and validation

Run `npm run db:migrate:comments` after the catalog/profile migrations on each deployment database. The additive migration is transactional and repeatable. Schema push alone does not install the reply guard trigger.

- `npm run test:comments`: input limits, identity stripping, spoiler flags, report reasons, and cursor validation.
- `npm run test:comments:db`: isolated temporary-schema checks for reply boundaries, ownership predicates, report deduplication/snapshots, deletion, rollback, and account deletion. Application comments are untouched.
- Browser checks with disposable accounts cover posting, editing, deletion with preserved replies, inherited spoiler redaction/reveal/hide, guest view, ownership controls, persistent reports, and tied-timestamp pagination for both comments and replies.

For a repeatable browser fixture, `node scripts/rating-browser-fixture.mjs` creates a disposable reader; `--secondary` creates another. `--comments` seeds pagination data for the primary fixture on the cached MangaBaka 69746 title. Clean up with `--secondary --cleanup` first, then `--cleanup`. Never use real accounts for this workflow.
