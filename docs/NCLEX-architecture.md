# ADR 001 · Separate NCLEX practice on the static Hub

## Baseline and decision

Inspected public uyhlop/mnu-study-hub at 17d980d on December 11, 2026. GitHub listed only main. The README names main for production and mnu-study-hub for development. The older ThinkRN service inventory in AGENTS.md and CLAUDE.md does not describe this tree. Verify the actual Vercel project linkage before any release.

Next 15.5.29, React 19.3.1, TypeScript 5.9.3 and Zod 4.6.7. The App Router exports trailing-slash HTML into out/. The (hub) server layout reads the catalog and loads Geist and Bone & Onyx. SideNav, Tracker and theme controls are interactive. Home, About and class pages share this shell. The separate (practice) and (terms) layouts export per-exam HTML with inline bank JSON, not a remote service. Public players use common.js for scoring and persistence. Both players also implement navigation, answer submission, results, matching or quizzes and backup operations. Do not fork either legacy player for partial credit.

Production has 11 classes, 45 catalog entries, 43 exam banks and 35 terms banks. The actual loader ignores the older hub fixtures when a real catalog exists. Test builds use the demo catalog unless TEST_DATASET=full. The legacy content validator checks decks and exams separately. Hub tests exercise real banks, persistence, dates, escaping and test-build isolation. Postbuild hashes inline scripts, writes headers and checks for demo leakage. The Vercel build wrapper selects a demo build outside production if configured. Netlify runs the production build by default. No account API or database exists here.

| Option | Fit today | Cost and limitations |
| --- | --- | --- |
| A. Local browser only | Chosen now. Same static export, immediate use and no credentials. Separate device profiles can study independently. | Shared profiles share records. Clearing site data loses progress. No cross-device identity or cohort statistics. |
| B. Local plus opt-in sync | Recommended next after separate approval. Keep guest mode and connect a small authenticated service on demand. | Requires identity, merge rules, deletion and consent. Static files remain inspectable. |
| C. Cloud required | Appropriate if assessment secrecy and centralized editorial control become requirements. | Requires a service for each attempt, offline handling, operations and account recovery. Changes the free guest workflow. |

For B, derive the owner from a server-verified session and enforce owner isolation at the database and API. Never authorize from a submitted owner ID. Separate editor roles and audit publication. Use immutable event IDs with idempotent writes, schema migrations and per-device cursors. Offer machine-readable export and account deletion including derived records. Define and disclose backup expiry and retention before inviting users. Suppress small aggregates and never send peer histories to a client. No account work is authorized in this phase.

## Implementation plan

1. Keep all MNU routes, per-bank storageKey values (including pass-through overrides), me3-theme, mnu-hub-month and mnu-hub-progress. Add a mode switch and only explicit, read-only concept suggestions from mapped course items.
2. Give /nclex/ its own server-side publication gate, browser state and React interactions. Keep score policies, blueprint allocation, sequential chart reveal and reviews independent of rendering.
3. Add original, deliberately public *demo* exercises for review in test builds only. Ship only signed-off material in production. Check both exports, the original flows and the new interactions.
4. Check keyboard, narrow and wide viewports, dark mode, real empty states and storage errors before publishing the development branch.

## Content visibility

The MNU answer keys are readable in page source. NCLEX keys for any delivered items are inspectable in static HTML or route payloads, even with hidden feedback or a passcode. A sequential interface prevents accidental disclosure within a session only. CSP, robots directives and client-side locks cannot protect exam secrets. Never commit confidential drafts, learner records or protected banks to this public repository. For secure assessment use private authoring storage and authenticated, server-scored, one-item delivery. Do not include future exhibits or answer keys in the browser payload in that model.
