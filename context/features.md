# Feature behavior

All behavior below is recommended unless marked confirmed. These are delivery criteria, not claims about the current app.

## Profiles and account settings — MVP

- **Confirmed:** custom profiles and a minimal presentation.
- **Implemented:** persistent display name, uploaded/removable avatar, bio, and four ordered pinned manga. See [profiles.md](profiles.md).
- **Implemented:** email verification, password recovery with session revocation, private account settings, and email-confirmed deletion; see [accounts.md](accounts.md). SMTP credentials and live delivery checks remain deployment setup.
- Public profile: stable username URL, display name, avatar, bio, pinned favorites, rated manga, and library shelves.
- Public statistics derive from real data. Hide unsupported statistics instead of showing placeholder counts.
- Private settings: profile editing, supported account controls, visibility choices, and account deletion. Do not expose email or authentication details publicly.
- Anonymous visitors can browse public profiles; only the owner can edit them. Validate lengths and render user text safely.
- Visibility must be enforced by server queries, including feeds and direct URLs; a UI toggle alone is insufficient.
- Acceptance: edits persist, ownership is checked on the server, mobile layout works, and empty/error states are usable.

## Library — MVP

- **Implemented:** full private management view at `/library`, all/status filters with counts, 24-entry pagination, owner-only status changes and removal, and manga/profile synchronization. See [library.md](library.md).

- Reading, completed, planned, dropped; favorites remain independent of score.
- Saving is optional for rating. Removing a saved entry does not remove its rating.
- Shelves support pagination and basic filtering/sorting. Avoid fetching an entire lifetime library to show the first page.

## Ratings — MVP

- **Confirmed:** independent ratings, one current rating per user/manga, and cached sum/count aggregates; written reviews use separate records when introduced.
- **Confirmed and implemented:** five stars in half-star steps, stored as integers 1–10. Create/edit/remove controls, community totals/distribution, and public/private profile rating shelves are implemented; see [ratings.md](ratings.md).
- Signed-in readers can create, change, or remove a score. Unrated is absence of a rating, not zero.
- Readers may rate ongoing or dropped series; the rating means their current opinion. Completion is not required. Defer rating history and per-volume scores.
- Show community mean, rating count, and score distribution. A zero-count title shows “No ratings.” Keep imported provider scores explicitly separate from bentoboxd scores.
- Defer best-rated leaderboards until low sample sizes and manipulation have a defined treatment. A simple mean is descriptive, not a robust ranking algorithm.
- Server derives the user identity and validates score/manga input. Apply write limits and handle retries without duplicate votes.
- Acceptance: create/edit/remove work; simultaneous writes keep aggregates correct; bookmark removal preserves ratings; account deletion updates totals; failures do not leave optimistic UI showing a successful save.

## Catalog and official destinations — MVP

- Search, detail pages, alternate titles, covers, publication status, and readable descriptions.
- One rating target represents a manga series/work, not each retail edition or volume. Define treatment of one-shots, remakes, and adaptations during catalog selection.
- Public browsing does not require sign-in. Handle missing metadata and unavailable providers gracefully.
- Curate official links for an initial useful catalog slice. Hide missing offers rather than inventing availability. Store provenance and last verification dates.
- Acceptance: provider rights are resolved; community and external scores are distinguishable; links are official, accurate, and disclosed when monetized.

## Written reviews — implemented

- Optional written opinion with its own ID, spoiler flag, and edit/delete controls. Shown on manga pages and profiles; see [reviews.md](reviews.md).
- Begin with one current review per user/manga. Display the author's current rating with a clear label; do not duplicate another independent current score on the review.
- Publishing reviews requires reporting, owner moderation, posting limits, safe text rendering, and clear community rules.

## Manga-page discussion — implemented

- **Confirmed direction:** comments under each manga page before channels.
- **Implemented:** posting, one level of replies, owner editing/deletion, spoiler concealment, reports, write limits, and admin moderation with report review, removal, suspension/restoration, and audit history. See [comments.md](comments.md) and [moderation.md](moderation.md). Block/mute remains future work.
- Begin with top-level comments and one level of replies, chronological pagination, editing/deletion, and explicit spoiler concealment. No uploads initially.
- Spoilers are concealed in previews and notifications too. Consider a chapter marker later; do not imply that a generic flag guarantees chapter-safe browsing.
- Reporting, spam limits, a small moderation queue, and remove/suspend controls accompany comments. Add block/mute controls before a wider public launch. Blocking is a viewing/interaction control, not a promise to hide public content from anonymous visitors.
- Acceptance: permission checks cover replies and edits; moderation actions take effect; removed content does not reappear through alternate queries.

## Community channels — conditional

- Start only if manga discussions show repeat participation and users need an ongoing shared space.
- Pilot a few administrator-created text channels before servers or private channels. Persist messages and use pagination; choose polling, streaming, or sockets based on actual needs.
- Define moderation, retention, notifications, and operating cost before implementation. Reuse identity and moderation concepts; do not force comments and chat messages into one generic table.
