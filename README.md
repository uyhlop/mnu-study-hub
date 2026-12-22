# MNU Nursing Study Hub

Free practice exams and flashcards for MNU nursing classes. No accounts, no paywall, no server calls.

Student-made study tool, not affiliated with or endorsed by MidAmerica Nazarene University.

## NCLEX-RN study mode

The MNU / NCLEX switch opens a separate [NCLEX workspace](docs/NCLEX.md) with study planning, spaced recall, tutor and exam flows, unfolding cases, concept review and local progress. The demo bank is for review only. Production serves AI-written questions that no clinician or editor has reviewed, and labels each one. It never substitutes the demo set. See the [architecture decision](docs/NCLEX-architecture.md).

## Routes

- `/` home with the exam date tracker (nearest first, last studied, best score, Tackle first)
- `/classes/<class>/` one page per class
- `/classes/<class>/<exam>/practice/` practice exam player (Practice, Match, Missed, Unseen, Results)
- `/classes/<class>/<exam>/terms/` flashcard and terms quiz player
- `/about/` disclaimer and how progress is stored
- `/nclex/` study dashboard, practice, simulation, review, flashcards, plan, library and progress

## How it works

- `next build` exports a fully static site to `out/` (`output: 'export'`).
- Content comes from `content/hub/catalog.json` and `content/hub/<class>/<exam>.exam.json` / `.terms.json`.
  `fixtures/hub/` holds the OB Exam 3 bank so the players work before that content lands. A `content/hub` entry
  overrides a fixture with the same class and exam slug.
- The players in `public/players/` are the published OB Exam 3 engine (obexam3practice / obexam3terms) with small
  hub patches: header text from `bank.hub`, hub links, the not-updated notice, bowtie items and the
  `mnu-hub-progress` localStorage bridge the home tracker reads.
- Theme is shared across hub and players through the `me3-theme` localStorage key.

## Commands

- `npm run build` static export
- `npm run lint`
- `npm run typecheck` strict TypeScript
- `npm test` MNU and NCLEX regression tests
- `npm run content:validate` legacy checks and the NCLEX publication gate used by CI
- `npm run build:test` static demo for private preview
- `npm run test:browser` Playwright regression and accessibility checks against the last export

## Deploys

`main` is production. Do not deploy or push to `main` without Ray's approval. Hub work lands on `mnu-study-hub`.
