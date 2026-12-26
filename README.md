# bentoboxd

## VPS deployment

Docker Compose runs Postgres, applies the baseline Drizzle migration and all application migrations, then starts the production Next.js server.

```sh
cp .env.production.example .env.production
# Edit .env.production. Set strong secrets, real domain, SMTP, and Discord values.
docker compose up -d --build
docker compose ps
docker compose logs -f app
```

Put an HTTPS reverse proxy in front of `127.0.0.1:3000`. Set `BETTER_AUTH_URL` to the public HTTPS URL. Set Discord OAuth callback URL to `https://your-domain.example/api/auth/callback/discord`. Back up the `postgres_data` volume before upgrades.

Deploy updates with `docker compose up -d --build`. The `migrate` service must complete before `app` starts. Never expose Postgres publicly.

## Library

Signed-in users can manage all saved manga at `/library`, filter by reading status, change status or remove entries, and navigate 24 entries per page. Removing a save preserves ratings and favorites. Run `npm run db:migrate:library` for each database. Tests: `npm run test:library` and `npm run test:library:db`. See [library behavior and validation](context/library.md).

## Account management

Email verification, password reset, and email-confirmed account deletion are implemented. Account settings are at `/account`. Run `npm run db:migrate:accounts` after the existing migrations. Configure SMTP credentials before production; local development uses a private, gitignored `.dev-mail/` outbox. See [SMTP setup and account behavior](context/accounts.md).

Tests: `npm run test:accounts` and `npm run test:accounts:e2e` (set `TEST_DATABASE_URL` to a separate, disposable, migrated database).

## Admin moderation

Set server-only `ADMIN_USER_IDS` to a comma-separated allowlist of account IDs and restart/redeploy. Authorized users can open `/admin/moderation` from the profile menu to review/dismiss reports, remove comments, suspend/restore users, and inspect recent actions. No account is promoted automatically.

Run `npm run db:migrate:moderation` after the comments migration on each database. Tests: `npm run test:moderation` and `npm run test:moderation:db`. See [admin setup and filtering recommendations](context/moderation.md) and [remaining MVP work](context/launch-checklist.md).

Comment posts and edits run local Obscenity, duplicate-text, and excessive-link checks in flag-only mode. Review them under **Flagged comments** in moderation; they stay public until manually removed. Run `npm run db:migrate:comment-flags` after the moderation migration. Tests: `npm run test:comment-flags` and `npm run test:comment-flags:db`.

## Written reviews

Users can publish one active review per manga, edit/delete it, conceal spoilers, and report other reviews. Reviews appear on manga pages and public/private profiles, alongside the author's current rating when available. They use the existing moderation and local flagging queues. Run `npm run db:migrate:reviews` after the rating/comment/moderation migrations on each database. Tests: `npm run test:reviews:db`. See [review behavior and validation](context/reviews.md).

## Manga comments

Manga pages support signed-in comments, one level of replies, owner editing/deletion, concealed spoilers, and reporting. Discussions are public and paginated. Reports enter a developer moderation queue.

Run `npm run db:migrate:comments` after the catalog/profile migrations. Run `npm run test:comments` and `npm run test:comments:db` for validation and isolated database checks. Use `npm run comments:moderate -- list` to review reports; see [comment implementation and moderation](context/comments.md) for available actions.

## Profile customization

Users can edit their display name, avatar and bio at `/profile`, and search for up to four ordered manga to pin publicly. Changes persist independently of ratings and bookmarks.

Run `npm run db:migrate:profiles` for each deployment database. Run `npm run test:profiles` for validation tests and `npm run test:profiles:db` for isolated database checks. See [profile implementation notes](context/profiles.md).

## Ratings

Five-star ratings with half-star increments are independent of bookmarks. Manga pages show personal controls and community averages/distributions; profiles show rated manga.

Run `npm run db:migrate:ratings` before deploying the rating feature (after the catalog migration). This installs the database triggers required for aggregates, backfills legacy scores once, and can safely rebuild totals on rerun. Drizzle schema push alone does not install the triggers.

Run `npm run test:ratings` and, with a development database configured, `npm run test:ratings:db`. Database tests use and remove an isolated temporary schema. See [rating implementation notes](context/ratings.md).

## Catalog

The MVP uses MangaBaka's stable v1 API through `lib/catalog`. No catalog API key is required. Browse, trending, title search, details, and stash metadata consume the same normalized contract. External scores are separate from future bentoboxd ratings.

For an existing database, run `npm run db:migrate:catalog` once before deploying this change. It preserves manga and stash IDs, records their legacy AniList mappings, and enables generated internal IDs. The script is transactional and safe to rerun. It requires `DATABASE_URL` in `.env`. Fresh databases can use the Drizzle schema.

Run `npm run test:catalog` for provider tests and `npm run typecheck` for TypeScript validation.

See [context/catalog-provider.md](context/catalog-provider.md) for the contract and ID rules, and [context/README.md](context/README.md) for product direction.
