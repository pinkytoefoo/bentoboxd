# bentoboxd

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
