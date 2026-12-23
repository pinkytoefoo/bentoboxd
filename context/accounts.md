# Account management

Implemented: email verification for password sign-in, password recovery, private account settings, and email-confirmed account deletion. The owner chose SMTP support and will configure provider credentials later. Development testing uses a private local outbox; real provider delivery is a deployment configuration step.

## Routes and behavior

- `/auth`: creates an unverified password account and sends a verification link. Signup does not create a session. The user goes to `/verify-email?sent=1`.
- `/verify-email`: requests/resends a link and shows verification success or invalid/expired guidance. Links expire after one hour; verifying does not automatically sign the visitor in. Existing unverified password accounts must verify before their next sign-in. Already verified accounts are unaffected.
- `/forgot-password`: requests a reset using the account email. Public request feedback does not confirm whether an account exists. `/reset-password?token=…` requires matching passwords of 8–128 characters. Reset tokens expire after 30 minutes and are consumed once. A successful reset revokes all previous sessions. The user signs in again. Social-only users can establish a password through proof of email ownership.
- `/account`: authenticated, private email/verification status, password-reset email, and deletion-request controls. It is linked from the profile menu's settings item and the private profile. Profile customization remains at `/profile#edit-profile`.
- Deletion requests email a 30-minute token to the session user's address. The custom link opens `/account/delete?token=…`; opening that page does not delete anything. The user must sign in to the same account, type DELETE, and submit confirmation. Returning from password or Discord sign-in preserves only validated local account paths. A token from another account cannot authorize deletion. Tokens are single use; request a new link after an expired token or failed deletion.
- Deletion emails point to the app's confirmation page. The framework accepts deletion tokens through its POST endpoint and the direct GET callback is disabled. Token-bearing pages use no-referrer metadata and are excluded from indexing. Client forms do not expose tokens in status messages or analytics.

## Deletion policy and integrity

Deletion removes the user, auth credentials/tokens, sessions, profile/inline avatar, pins, library entries, ratings, and account email-throttle rows. The existing rating aggregate trigger removes the votes from community totals. Authored comments have their body cleared and become anonymous placeholders; other users' replies retain their content. Private report/flag snapshots and moderation audit evidence remain, with account foreign keys detached where appropriate. A retention period for that evidence remains a public-launch policy decision.

After Better Auth checks the active session and email token, its `beforeDelete` hook performs one PostgreSQL user DELETE. Foreign keys and a `BEFORE DELETE` trigger perform the content cleanup atomically. Better Auth's subsequent session/account cleanup is idempotent. A failed DELETE rolls back comment cleanup and cascades, preserving credentials, sessions, ratings, and profile data. This avoids partially deleting login credentials before the user row can be removed.

## SMTP setup

Set these server-only environment values and restart/redeploy:

```dotenv
BETTER_AUTH_URL=https://your-app.example
ACCOUNT_EMAIL_TRANSPORT=smtp
SMTP_HOST=smtp.your-provider.example
SMTP_PORT=587
SMTP_SECURE=false
SMTP_FROM=bentoboxd <accounts@your-domain.example>
SMTP_USER=your-smtp-user
SMTP_PASS=your-smtp-password
```

Use `SMTP_PORT=465` and `SMTP_SECURE=true` for implicit TLS. Port 587 requires STARTTLS. Certificate verification stays enabled. Both authentication fields must be supplied together; providers without authentication may omit both. Use the sender/domain settings required by the chosen provider, then verify delivery to real inboxes and spam folders in staging. Do not put credentials in client environment variables or commit them.

In local development without an explicit transport, emails are written as private JSON files under `.dev-mail/` (gitignored, outside `public`, with no preview HTTP endpoint). Files include the recipient and live link and should be treated as credentials. `ACCOUNT_EMAIL_TRANSPORT=outbox` is rejected in production and for non-loopback development origins. Production defaults to SMTP and cannot silently fall back to the outbox. Delivery/configuration failures are logged without tokens or SMTP passwords; the provider must be configured before opening registration publicly.

## Operations

Run `npm run db:migrate:accounts` after the existing catalog/profile/rating/comment migrations on every database. It creates persistent Better Auth rate-limit storage, the email throttle, and the deletion-cleanup trigger. Drizzle schema push alone does not install the trigger. It has been applied to the development database and is repeatable.

Email sending has a one-minute cooldown per account and email kind. The throttle intentionally has no user FK because signup sends mail before the auth transaction commits; the deletion trigger clears it. Auth endpoints also use persistent IP/request limits (three signup/reset-email/verification-email/deletion requests per minute, five password resets, ten username sign-ins). Use the deployment's trusted proxy configuration for reliable client IPs. A cooldown does not invalidate an earlier emailed link.

Periodically prune expired Better Auth verification records, old rate-limit rows, obsolete email-throttle rows, and local outbox files through the deployment's maintenance process. Failed/rolled-back signups can leave throttle rows without a user; they contain account IDs and timestamps, not addresses or tokens. Define moderation-evidence and backup retention before public launch.

## Validation

- `npm run test:accounts`: outbox production/origin restrictions, SMTP configuration validation, generated link destinations, and safe sign-in return paths.
- `npm run test:accounts:e2e`: real Better Auth request handlers and a local outbox. Set `TEST_DATABASE_URL` to a separate, disposable, migrated database. Covers signup, unverified login rejection, email verification, expired verification/reset links, reset token reuse, password length, old-password rejection, session revocation, recipient cooldown, unknown-email response, request limiting, wrong-account deletion rejection, blocked GET deletion, social-only deletion requests, successful cascades/tombstones/aggregate cleanup, and rollback when a temporary test FK blocks deletion. The test creates and cleans up its own account, manga, comment, mail and schema fixtures.
- Browser checks cover verification requests and the actual emailed verification redirect, successful sign-in afterward, account menu/settings, reset/deletion email actions, reset and deletion confirmation screens, disabled deletion until confirmation, cancellation, expired-link guidance, and returning to the deletion page after sign-in. Password changes and destructive deletion were exercised through the disposable-account integration tests.

Live SMTP delivery and a real Discord OAuth round trip need deployment/provider configuration. The application-side social-only deletion path is covered without contacting Discord. Email changes and broader social-account linking controls are separate future work.
