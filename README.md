# MNU Nursing Study Hub

Free practice exams and flashcards for MNU nursing classes. No accounts, no paywall, no server calls.

Student-made study tool, not affiliated with or endorsed by MidAmerica Nazarene University.

## Routes

- `/` home with the exam date tracker (nearest first, last studied, best score, Tackle first)
- `/classes/<class>/` one page per class
- `/classes/<class>/<exam>/practice/` practice exam player (Practice, Match, Missed, Unseen, Results)
- `/classes/<class>/<exam>/terms/` flashcard and terms quiz player
- `/about/` disclaimer and how progress is stored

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
- `npm test` tracker unit tests
- `npm run content:validate` legacy content checks used by CI

## Deploys

`main` is production. Do not deploy or push to `main` without Ray's approval. Hub work lands on `mnu-study-hub`.
