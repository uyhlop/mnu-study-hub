# MNU Nursing Study Hub

Free practice exams and flashcards for MNU nursing classes, plus a separate NCLEX-RN workspace at `/nclex/`. Student-made by Ray and not affiliated with or endorsed by MidAmerica Nazarene University. No accounts, no paywall, no server calls. ThinkRN is retired, so ignore any older ThinkRN notes in `docs/`.

## How it is built

- Next.js 15 App Router, React 19 and strict TypeScript, exported as a static site to `out/`.
- Class content lives in `content/hub/`. The players are in `public/players/`.
- NCLEX code is in `lib/nclex/` and `components/nclex/`. Signed-off questions go in `content/nclex/published.json`.
- Study progress stays in the browser. Do not change existing localStorage keys.

## Checks

Run `npm test`, `npm run typecheck`, `npm run lint` and `npm run content:validate` after a change. Run `npm run build:test`, then `npm run test:browser`, for interface changes.

## Rules

- Work on `mnu-study-hub`. `main` is production, so never push or merge to it without Ray's approval.
- Read `docs/NCLEX.md` before touching NCLEX content, and `docs/NCLEX-coverage.md` for topics and targets.
- This repository is public. Keep unreviewed NCLEX drafts and answer keys outside it.
- Publish an NCLEX question only after a qualified clinician and a second editor sign off. AI drafting is not approval.
- Write questions fresh. Never copy or paraphrase commercial banks or recalled exam items.
- Do not show a readiness score or pass prediction unless it has been validated.
- Never commit student records, client data or secrets.
