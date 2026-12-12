# ThinkRN — Content Tooling & Audit Handoff

Session summary. Everything below labeled **SHIPPED** is committed to the working tree as real diffs; everything labeled **DECISION** needs your call before I touch it.

---

## ⚠️ Before you commit anything

Your working tree was **already dirty when this session started** — hundreds of modified files across `app/`, `docs/`, `lib/`, `supabase/`, `package.json`, `courses.json`, `imported-drug-cards.csv`, etc. None of that is mine. My changes are confined to:

- `content/exams/*.json`, `content/decks/*.json` — category values only
- `lib/content/normalize.ts`, `lib/content/content-schema.ts` — new
- `scripts/*.ts` — new (4 scripts)
- `.github/workflows/content-validation.yml` — new
- `package.json`, `package-lock.json`, `tsconfig.json` — tooling wiring

Recommend staging my paths deliberately rather than `git add -A`. Also: 7 deck files show as fully-changed in `git diff` — that's a **pre-existing CRLF vs LF** difference in your working tree, not my edits (I write LF; they were already CRLF).

---

## SHIPPED

### 1. Category normalization (`lib/content/normalize.ts`, `scripts/normalize-categories.ts`)
- Normalized **4,380 category values across 47 files** to consistent Title Case. Deterministic, mechanical (casing + separators only) — no semantic merging.
- Preserves domain acronyms (GI, IV, CNS, HIPAA, HR1…), intentional hyphens (`Anti-Infective` stays hyphenated; `mental-health` → `Mental Health`), and bare chapter numbers.
- **Finding:** zero *within-file* pill collisions — every file was internally consistent. The inconsistency was cross-file, so the real payoff is the **cross-exam weak-topics aggregation** (commit 9a5ce7c), where `respiratory` vs `Respiratory` previously counted as two topics.
- Filtering still works with no code change: pills and the `?category=` filter both read the same normalized JSON. Run `npm run content:normalize` (dry-run) / `-- --write`.

### 2. CodePen importer (`scripts/import-codepen.ts`)
- Formalizes the manual pen→JSON conversion. Parses the pen's `QUESTIONS` / `FLASHCARDS` / `DATA` arrays, strips `A. `/`B. ` option prefixes, normalizes categories, generates ids (`${examId}-q${n}`), folds `why_wrong` into the rationale, applies defaults (difficulty=medium, source=author-original), and **validates its own output against the schema before writing**.
- Tested against `docs/briefs/codepen-mh2-full.html` (20 questions) and `codepen-mental-health-exam-2.html` (18 cards) — both produce schema-valid output. Editorial polish (`==highlight==`, difficulty tuning) stays manual.
- `npm run content:import -- --pen <file> --meta <meta.json> --out <path> [--type auto|exam|deck] [--dry-run]`

### 3. Content schema validator + CI (`lib/content/content-schema.ts`, `scripts/validate-content.ts`, `.github/workflows/content-validation.yml`)
- Zod schema modeling the real runtime shape, including the long-tail answer keys: `mcq`→correctIndex, `sata`→correctIndices, `fill-blank`→acceptedAnswers (no options, legit), `ordered`/`priority`→correctOrder, `hotspot`→correctIndex, and absent-type→legacy mcq.
- Splits **hard errors** (invalid JSON, schema violation, duplicate question id → fails CI) from **warnings** (duplicate deck terms).
- CI runs `npm run content:validate` on PRs touching content. `npm ci` works — `tsx` added to devDeps and `package-lock.json` regenerated.
- **It already caught 4 real issues** (see DECISION items 2 & 3).

### 4. Coverage report (`scripts/coverage-report.ts`)
- Cross-references `courses.json` against actual question/card counts per course, flags STUB / THIN / OK, and lists thin topics. `npm run content:coverage`. Headline:
  - **OK:** fundamentals, health-assessment, pathophysiology, pharmacology, gerontology, mental-health-nursing
  - **THIN:** health-restoration (395/735 questions, only 118 cards)
  - **STUB:** ethics-quality-safety (**15 q — a Year 1 course still a stub**) + all 6 Year 2 courses (20–25 q vs 100 target)
  - Clean linkage: all 14 curriculum courses have content, zero orphaned `course` values.

---

## AUDIT FINDINGS

### Year 2 courses (task: audit stubs)
6 courses, each 1 exam (20–25 q) + 1 deck (20–30 cards), all `author-original`, **no CodePen `sourceUrl`** → nothing to cross-reference (the pen pass is N/A for Year 2). Schema-valid and properly difficulty-tiered; all mcq-only. Only blemish: the `leadership` deck's contaminated card.

### Datadog consent (task: end-to-end gate)
- **More than UI-level:** both callers (`ExamClient` L459, `StudyDeckClient` L124) gate the `fetch` on `consent === true` and default to off until explicit grant — so when consent isn't granted, nothing reaches Datadog *or* Supabase.
- **But not enforced end-to-end:** `/api/track/session` has **no server-side consent check** and the payload carries no consent signal. The guarantee rests entirely on every client caller remembering the guard. Two do today; a direct POST or a future un-guarded caller writes freely. See DECISION 4.
- Note: the same toggle also gates the Supabase writes (exam_sessions, category_performance), not just Datadog. The `investor-interest` route has a separate Datadog write not covered by this toggle.

### Pill-shape (task: grep radius violations)
Soft card radii (`rounded-2xl`, `rounded-card`) are fine. Genuine violations = **interactive elements using `rounded-md`/`rounded-lg` instead of pill `rounded-full`**:
- User-facing: `study/drugs` (copy + filter buttons, L143/154), `support` (CTA, L200/205), `patreon` (copy, L254), `academy` badges.
- Internal: `command` (L328), `verify` (textareas, L96/107/117), `admin`, `ExamMetrics` badges.
- Several of these also use raw `bg-gray-*`/`bg-blue-*`/`border-gray-300` instead of theme tokens — separate brand-token drift. See DECISION 3.

### Outreach cross-contamination (task: payment CTAs on cohort pages)
- **Cohort-facing pages clean:** `/cohort` and `/links` have no payment CTAs; global nav (Study/Apply/Cohort/Updates/Demo) and footer don't expose `/patreon` or `/academy`.
- `/demo` has a "sliding scale $5–30/month" model *explanation* (prose, no CTA) — investor/advisor-facing, acceptable.
- **Flag:** `/academy` and `/patreon` are full Patreon monetization pages, contradicting AGENTS.md's "Patreon mentioned **only** on `/invest`." Either the rule is stale or these drift from it. See DECISION 5.
- Minor: footer "Invest" link renders on all pages incl. `/cohort` (navigation, not a payment CTA).

---

## DECISIONS (need your call)

1. **Semantic category merges** — normalization did *not* merge differently-worded topics. Candidates you may want merged: `Cardiac`/`Cardiology`/`Cardiovascular`/`Cardiac Assessment`; `Neuro`/`Neurologic`/`Neurological`/`CNS`; `Infection`/`Infections`/`Infectious`/`Infection Control`; `Pain`/`Pain Assessment`/`Pain Management`; `GI`/`Gastrointestinal`. Want a mapping applied?
2. **Content bug — `leadership.json` card 11**: a question (options/correctIndex/rationale, no definition) sitting in a deck. Remove, or convert to a real card? (Clinical content — AGENTS.md gate #4, so I didn't touch it.)
3. **Content bug — `moral-distress.json` card 14**: valid card with a vestigial stray `options` array. Safe to just delete that key? (Would make CI green.)
4. **Consent hardening**: add a server-side gate — require an explicit `consent` flag in the `/api/track/session` body and no-op writes without it — so a forgotten client guard can't leak. Want it?
5. **Pill + token fixes**: apply `rounded-full` to the interactive violations (and swap raw grays for theme tokens on user-facing pages)?
6. **Patreon rule**: reconcile AGENTS.md ("Patreon only on /invest") with the live `/academy` + `/patreon` funnel — update the doc, or pull Patreon back?

---

## REMAINING WORK (tasks 9–11)
- **26-pen CodePen QA** (Claude-in-Chrome): verify question counts vs the pen badges + spot-check transcription drift. Long-running; needs the Chrome extension connected.
- **"What to study this week"** dashboard surface (EXAM_SCHEDULE_SHEET_URL + weak topics).
- **Mobile responsiveness** pass on exam/deck pages.

---

## PEN QA RESULTS (all 48 pens, Claude-in-Chrome)

Method: extracted each pen's data array from the CodePen editor source (CodeMirror) — no login needed — and reconciled counts against shipped JSON (adjusting for `mergedFrom`). Note: 48 distinct pens back the content, not 26.

- **Decks: 23/23 exact.** Zero drift. Transcription spot-check (ByjPazg) matched term + definition verbatim; only categories differ (intentional normalization).
- **Exams: 22/31 reconcile** (18 exact + 4 merged-base-match). **9 exams are curated-down subsets** of larger pen banks — pen count > shipped, never the reverse (nothing fabricated). Pen variables are literally named `rawQuestions`/`allQuestionsRaw`, consistent with the c6b4445 "eliminate answer-guessing exploits" pass.

Curated-down exams (pen → shipped, delta): OPRmrOx 125→115 (−10), yyepYNx 60→45 (−15), wBMXbYN 100→96 (−4), yyeabRv 66→61 (−5), GgjOrbP 100→85 (−15), YPwNxbe 85→61 (−24), yyeEJpX 75→73 (−2), raxxBWg 50→41 (−9), QwjVVpR 25→24 (−1). Total 85 questions dropped between pen and ship.

**DECISION 7:** confirm the 9 curated-down exams were intentional trims (vs accidental drops). The naming + commit history strongly suggest intentional, but worth a spot-confirm on the two biggest (YPwNxbe −24, yyepYNx −15). Also: a few deck pens carry a small extra `nclexQuizData` array that was never imported as an exam (e.g. QwjVVpR has 162 uncaptured flashcards) — possible untapped content if you want it.

---

## TASKS 10 & 11 (shipped)

### 10. "What to study this week" surface
- `lib/study-plan.ts` + `components/academics/StudyThisWeek.tsx`, wired into `/analytics`.
- Joins the exam schedule (EXAM_SCHEDULE_SHEET_URL) with cohort weak topics: for each upcoming exam (next 14 days), resolves deckSlug → course → that course's weak topics → a targeted practice link (`/exam/<slug>?category=<topic>`). Normalization makes the weak-topic aggregation correct.
- Degrades gracefully: no schedule → hidden; schedule but no weak-topic data → "Practice now" CTA; both → weak-spot practice pills. Logic unit-tested; all touched files parse clean.

### 11. Mobile responsiveness pass (exam/deck)
- Finding: the exam and deck surfaces are already largely responsive — MCQ/SATA/ordering options stack vertically (`space-y-2.5`), deck cards are single-column, the category filter wraps (`flex-wrap`), and containers use `max-w-* px-4`. No major breakage.
- Two targeted tightens applied to `ExamClient.tsx`: hotspot options now stack on mobile (`grid-cols-1 sm:grid-cols-2`), and the results stat grid uses a smaller gap on mobile (`gap-2 sm:gap-4`) so the three cards aren't cramped at 390px.
- Note: production (`thinkrn-zeta.vercel.app`) currently returns 404 DEPLOYMENT_NOT_FOUND — couldn't do a live visual pass; audit was code-based.

## ALL 11 TASKS COMPLETE
Content validator passes (exit 0) after the two content-bug fixes. Remaining open items are the DECISION points above (semantic merges, curated-exam confirmation, pill/token sweep, Patreon rule) — your calls, not blockers.
