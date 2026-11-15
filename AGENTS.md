# Project rules
- Keep birth-town lookup bundled and lazy-loaded with GeoNames attribution, so the birth chart works offline without exposing personal birth details to a search API.
- Split the town directory into independently imported chunks below Workbox's default 2 MiB precache limit, so production offline builds do not depend on a raised size ceiling.
- Resolve birth-local time with IANA historical time-zone rules before astronomical math; reject ambiguous DST times rather than silently guessing.
- Compute Rising from UTC sidereal time and geographic coordinates; preserve a clearly labelled approximate fallback only for legacy callers without a location.
- Use bundled Cormorant Garamond and Cinzel fonts rather than remote font imports to preserve offline reading typography.
- Keep the public-demo access switch centralized in the trial module and use it for both access and monetization prompts, so expired saved trials cannot block demo visitors.
- Generate card detail links through cardRoutes and resolve legacy title-less slugs there, so all entry points share the same interpretation identifiers.
- Readings default to the 22 Major Arcana; an opt-in full 78-card deck lives in data/fullDeck (Minor ids start at 100) so the Major-only experience stays the untouched backup.
- Preserve the warm-parchment deck in Git revision 9aab88e and the existing full-deck review archive; original artwork is recoverable from 794777a's parent, so either visual edition can be restored without regeneration.