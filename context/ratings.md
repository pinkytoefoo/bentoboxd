# Ratings

## Implemented behavior

- One current series rating per user/manga. Integers 1–10 represent 0.5–5 stars. Absence of a row means unrated; zero is invalid.
- Manga pages provide five stars with ten selectable halves, native radio controls for keyboard use, sign-in prompts, save status/errors and explicit removal.
- New manga are checked through the catalog and given an internal ID before rating. Existing internal IDs can be rated/removed without another provider request. A rating does not create a stash entry.
- Community mean, count and ten score buckets come from manga_rating_stats. External MangaBaka scores remain separately labeled on their original ten-point scale.
- Public profiles and /profile show paginated rated manga (12 per page), individual stars, total rated and mean. Private profile queries use session.user.id, replacing the previous loading-only dashboard and unscoped first-user lookup.
- Every mutation derives ownership from the authenticated session, validates inputs and applies a database-backed limit of 30 rating requests per minute per account. No client-supplied user ID is accepted. Votes are unique through the composite primary key.
- Successful saves invalidate manga/profile pages. Selection responds immediately with a saving state, and errors roll back to the previous saved score. Controls retain keyboard focus and success feedback through refreshes; removal clears the star preview.

## Storage and aggregates

Drizzle definitions: drizzle/schemas/rating.ts. Trigger/migration source: scripts/sql/ratings.sql.

The insert/edit/delete trigger adjusts sum, count and bigint histogram slots in the same transaction as the vote. No-op writes do not churn aggregates or rating timestamps. Rating identity cannot be reassigned by UPDATE. User deletion cascades remove votes and update totals. Bookmark removal affects manga_entry only.

Totals are derived from source ratings and can be rebuilt by rerunning the migration, under write locks. Mean is sum / count / 2 for display in five-star units. Empty totals show “No ratings yet.” Profile means/counts are calculated over that user's indexed rating rows; they are not copied onto the user record. Shelves currently use bounded offset pagination; keyset pagination is a later improvement for very large libraries.

## Migration

Run `npm run db:migrate:ratings` for each deployment database, including fresh schemas created by Drizzle. Schema push alone does not install database triggers.

The transactional migration creates the tables/indexes/triggers, backfills legacy integer scores 1–10 once, and rebuilds aggregates. Invalid legacy scores abort migration for review. A migration marker prevents subsequent reruns from restoring ratings a user removed. The old manga_entry.rating column remains only for rollback and is not used by application reads or writes. Drop it in a later cleanup migration after deployment confidence.

Applied successfully to the configured database during implementation. Other environments need the same migration before running this code.

## Validation

- `npm run test:ratings`: input bounds, half-star encoding, removal and five-star averages.
- `npm run test:ratings:db`: temporary isolated schema in DATABASE_URL; tests migration/backfill/reruns, concurrent inserts and edits, unique/range/identity constraints, rollback, stash independence, account deletion and final zero totals. Fixtures and test functions are removed after the run; application data is untouched.
- TypeScript and targeted lint checks cover the changed application code. Browser verification is recorded below.

## Browser verification

Tested the running localhost app with a disposable database identity, then signed out and removed the identity and its test data. Existing user votes were preserved. Fixture setup/cleanup is available through `node scripts/rating-browser-fixture.mjs` and `node scripts/rating-browser-fixture.mjs --cleanup`; the generated temporary credential file is ignored by Git and removed on cleanup. Use only a development database.

| Check | Observed result |
| --- | --- |
| All ten values, 0.5–5 stars | Selected and saved each value through browser controls; vote count remained two while editing one vote. |
| Community averages | Against an existing 4.5-star vote, 0.5 produced 2.50, 3.5 produced 4.00, and 5 produced 4.75. Each value matched its expected average. |
| Mouse and keyboard | Left/right star halves select correctly; consecutive arrow-key changes keep focus after saving. |
| Reload | Personal scores, selected radios and community totals persisted. |
| Profiles | Public and private profiles showed the correct score, rated count and personal mean; removal cleared both shelves. Profile manga links resolved to the correct internal record. |
| First and last vote | An unrated title went from no ratings to a 0.50 mean, then returned to zero ratings and “No ratings yet” on removal. |
| Bookmark independence | Adding then removing a bookmark preserved the score and community count. |
| Failed save | Signed out in another tab, then attempted a change in the stale tab. Server rejected it, UI restored the previous score, and community totals remained unchanged. |
| Removal feedback | All stars clear, no radio stays selected, feedback remains visible, and focus returns to the first radio without a misleading half-star preview. |
| Anonymous state | Shows sign-in controls and the existing public community score; no personal score exposed. |

Browser findings fixed: score-dependent React keys and disabling the entire fieldset caused focus loss and disappearing feedback; autofocus after removal caused a false half-star preview. Star controls now retain component identity, guard pending interactions without disabling focused radios, use larger targets, and clear the removal preview explicitly.

Written reviews are now implemented as a separate feature; see [reviews.md](reviews.md). History, private ratings and best-rated rankings remain deferred. Ratings are public on profiles; existing provider art and metadata remain subject to the catalog adapter behavior.
