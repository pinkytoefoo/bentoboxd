# Roadmap and decisions

## Delivery order

1. **Catalog foundation (implemented):** AniList behind a common provider contract; search/browse/details and internal identity mappings. Owner chose a noncommercial MVP before affiliate monetization. Confirm applicable AniList terms before public launch. See [implementation](catalog-provider.md).
2. **Ratings (implemented):** five stars with half-star increments; separate ratings, triggers/backfill, authenticated controls, community averages/distributions and paginated profile shelves. Database tests cover concurrency, rollback and deletion; see [ratings.md](ratings.md).
3. **Profiles and library:** customization and four ordered favorites are implemented and browser-verified; see [profiles.md](profiles.md). Profile rating shelves and summaries use real data. Full saved-manga management, status filtering, and pagination are implemented; see [library.md](library.md). Email verification, recovery, private account controls, and deletion are implemented; see [accounts.md](accounts.md). Additional visibility settings remain future work.
4. **Private MVP pilot:** complete discovery/detail flow, selected official destinations, disclosures, usable empty/error states, backups, and account controls. Gather feedback on return visits and profile sharing.
5. **Asynchronous social features:** manga comments and written reviews are implemented with spoilers, reports, and moderation; see [comments.md](comments.md) and [reviews.md](reviews.md). Curated lists remain a recommended candidate for pilot feedback.
6. **Channels:** evaluate only after repeated discussion activity and evidence that threads are insufficient. No deadline or automatic commitment.

Do not treat affiliate income or a paid provider plan as prerequisites for the noncommercial MVP. Revisit commercial terms when adding monetization.

The admin moderation dashboard and local flag-only checks for profanity, duplicate text, and excessive links are implemented. See [launch-checklist.md](launch-checklist.md) for remaining account lifecycle, community controls, production operations, and release verification work, and [moderation.md](moderation.md) for flagging behavior.

## Confirmed decisions

- Long-term catalog direction: combine permitted manga metadata sources into an internal normalized database after MVP. Provider selection remains open; see [catalog research](catalog-research.md).

- Manga rating and communication platform; affiliate links are the intended revenue model.
- Initial MVP emphasizes custom profiles and a fleshed-out rating system.
- Comments precede any channel subsystem.
- Minimal profile design; plain labels and restrained visuals.
- Ratings independent of stash entries; separate written reviews; cached sum/count aggregates.

## Recommended decisions

- Five-star UI with half-star increments, stored 1–10.
- One current series rating; ongoing/dropped series are eligible.
- Avatar, bio, and pinned favorites for initial customization.
- Curated official links; no chapter hosting or unofficial reading destinations.
- Modular monolith; database-triggered aggregates; small living documents rather than a large project-management hierarchy.

## Open choices

- Primary catalog source selected: AniList. The previous MangaBaka selection is superseded; additional providers and commercial rollout remain future decisions.
- Rating scale is confirmed and implemented: five stars with half-star increments. Initial catalog scope/languages remain a launch choice.
- Confirm library visibility defaults and interaction with public ratings. Avoid promising rating privacy without excluding private votes from public counts, feeds, and profile queries consistently.
- Choose initial supported regions and affiliate programs; validate each program's requirements and link behavior.
- Before public registration: decide audience/age policy, content boundaries, privacy/deletion behavior, and support contact.

## Solo development workflow

These documents replace a large collection of tickets/specs until the work needs it. Keep a short active checklist in the implementation chat or issue. Update confirmed decisions here when approved. Record a separate architecture decision only for a consequential choice with real alternatives.

Use feature acceptance criteria to finish a vertical slice rather than building every table or screen upfront. Tests should focus on integrity, authorization, and behavior that can regress; avoid implementation-mirroring tests for cosmetic edits.
