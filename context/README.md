# bentoboxd context

Small, living product documentation for a solo developer and future contributors. Read this folder before planning substantial changes. Update the affected document when a product decision changes; do not create a specification for every small task.

## Documents

- [Product](product.md): audience, value proposition, scope, design direction, business model.
- [Features](features.md): intended behavior and completion criteria.
- [Architecture](architecture.md): current implementation, rating design, data boundaries.
- [Catalog research](catalog-research.md): provider comparison, commercial permission gaps, and future normalization.
- [MVP catalog provider](catalog-provider.md): selected provider, shared contract, ID migration and implementation status. This decision supersedes the research shortlist for MVP development.
- [Roadmap and decisions](roadmap.md): delivery order, launch gates, unresolved choices.

## Status conventions

Profile customization implementation and operations: [profiles.md](profiles.md).

Manga discussions and moderation: [comments.md](comments.md).

Admin access, moderation operations, and filter research: [moderation.md](moderation.md).

Remaining production work: [launch-checklist.md](launch-checklist.md).

Account verification, recovery, deletion, and SMTP setup: [accounts.md](accounts.md).

Complete saved-manga management and pagination: [library.md](library.md).

Rating implementation and operations: [ratings.md](ratings.md).

Written reviews and shared moderation: [reviews.md](reviews.md).

- **Confirmed**: explicitly requested or accepted by the owner.
- **Recommended**: proposed direction, subject to owner feedback.
- **Deferred**: intentionally outside the initial release.
- Documentation describes intent; it does not mean a feature is implemented.

No custom Codex skill is necessary at this stage. Product decisions belong here; repository working rules belong in AGENTS.md. Add a skill only when a repeated workflow needs reusable instructions or tools.

Catalog sources were checked on 2026-12-15; moderation filter research was checked on 2026-12-16. Recheck provider terms before launch. Implementation notes above distinguish shipped behavior from future plans.
