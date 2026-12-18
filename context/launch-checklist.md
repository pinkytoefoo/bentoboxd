# Remaining MVP and production work

Snapshot: 2026-12-16. A noncommercial private pilot and a public production release have different gates. The core vertical slice already exists: normalized MangaBaka discovery/details, accounts, persistent profiles and favorites, library statuses, half-star ratings and aggregates, manga comments/replies/spoilers/reports, and an admin moderation page. This list describes remaining work, not newly implemented features.

## Finish before a public MVP

1. **Account lifecycle deployment.** Verification, password recovery, private account settings, and email-confirmed deletion are implemented; see [accounts.md](accounts.md). Configure SMTP credentials and test real delivery in staging. Make suspension support/appeals reachable, finalize retained moderation-evidence policy, and verify a real Discord round trip. Email changes and broader linking controls can follow the pilot.
2. **Community controls and policies.** Configure the real admin allowlist. Add block/mute, publish concise community/spoiler rules, and establish a small report/flag-review routine, support contact, and retention policy. Local text flagging, manual reports, and admin actions are implemented. Decide audience/age and mature-content handling.
3. **Finish the core browsing experience.** Full library management with status filters and pagination is implemented and tested; see [library.md](library.md). Validate search/detail fallbacks, provider outages, missing covers, and remaining empty/error states. Decide and accurately label public/private defaults rather than showing nonfunctional privacy controls. Remove or disable unfinished navigation. Add a small set of verified official reading/buying destinations if keeping that in the initial product slice.
4. **Production infrastructure and release process.** Set up separate development/production databases, secrets and OAuth callback URLs; apply all migrations in order; configure domain/HTTPS, connection pooling and request limits. Add database backups with a tested restore, operational error logging/alerts, and a reproducible deploy/rollback process. Confirm catalog caching/attribution and permitted public use for the launch mode. Paid provider subscriptions and affiliate revenue are not prerequisites for a noncommercial pilot.
5. **Production acceptance and a small pilot.** Run a production build and end-to-end staging checks for signup/recovery, rating writes and averages, profiles/avatars/pins, comments/spoilers/reports, admin authorization, and suspension. Check mobile layouts, keyboard/accessibility, multi-user behavior, realistic query latency, provider errors, and upload/request bounds. Resolve pilot feedback before opening registration widely.

## Before monetization

Confirm the applicable commercial provider/image terms and affiliate program eligibility, supported regions, verified official destinations, and clear affiliate disclosures. Terms, privacy information, support and deletion behavior must match what the app actually does. Current terms/privacy links have no corresponding pages.

## Can wait

Written reviews have now been implemented; see [reviews.md](reviews.md). Real-time channels, DMs, curated lists, recommendations, catalog aggregation from multiple APIs, and elaborate admin roles/analytics are expansions. Moving avatars to object storage remains deferred by the owner; current uploads are bounded, and storage can be revisited as usage grows. Affiliate integration can follow validation of the noncommercial MVP.

Recommended next implementation step: block/mute and community/support policies, then staging/operations, including SMTP configuration and inbox delivery checks. Local Obscenity, duplicate-text, and link-count flagging is implemented; tune false positives during the pilot.
