# NCLEX-RN study mode

Use the MNU / NCLEX switch in the sidebar or mobile header. The new route is /nclex/. Hash links open Today, Practice, Simulate, Review, Flashcards, Study plan, High-yield library and Progress. See [the architecture decision](NCLEX-architecture.md) for the original app, privacy tradeoffs and storage options.

## Build and check

Run from the repository with Node 22 or 24 and npm ci. The app is a static export. Serve out/ over HTTPS or localhost. The Next development server is useful for local iteration, while the exported site is the regression target.

| Command | Result |
| --- | --- |
| npm test | Existing MNU checks plus scoring, schedules, migration, isolation, reports, filters, cases and selection |
| npm run typecheck | TypeScript in strict mode |
| npm run lint | Existing Next lint command |
| npm run content:validate | Legacy validator plus NCLEX publication gate and fixture checks |
| npm run build | Production MNU courses, signed-off NCLEX items and labelled unreviewed drafts |
| npm run build:test | Existing 25-question MNU demo plus 35 public review exercises, excluded from indexing |
| npm run test:browser | Playwright and axe against the last static export using an isolated local origin |
| npm run nclex -- inspect demo sample-rescue | Inspect the answer, scoring, explanation, evidence and metadata |
| npm run nclex -- coverage demo | Counts by domain and format, warnings for stale reviews |
| npm run nclex -- topics FILE | Counts for all 82 test plan topics against targets, possible near duplicates and answer position or length cues |

Use npx playwright install chromium once or set CHROME_CHANNEL to chrome for installed Chrome, or CHROME_PATH to a Chromium binary. Set QA_SHOTS to a local scratch directory to inspect layouts. The test intercepts browser requests and reads out/ directly. It checks actual browser behavior and page CSP. Inspect the host headers and domain separately. This does not certify WCAG conformance. Repeat with VoiceOver and TalkBack and on physical devices before a class rollout.

The Vercel configuration specifies the existing build:vercel wrapper and out/ directory. A production build rejects the explicit test flag. A Vercel preview uses the demo dataset. Never use preview data to represent actual course progress. Verify the host's access controls. A robots rule and the optional passcode do not secure a static bundle.

## Evidence and limits

The [NCSBN 2026 RN plan](https://www.nclex.com/files/2026_rn_test-plan.pdf) and [official plan dates](https://www.nclex.com/test-plans.page) define the categories and the clinical judgment sequence. The 2026 plan is effective April 1, 2026 through March 31, 2029. The [candidate bulletin](https://www.nclex.com/files/NCLEX_Examination_Candidate_Bulletin_April_2026.pdf) describes the actual five-hour 85–150 item examination.

| Client Needs area | Target | Range |
| --- | --- | --- |
| Management of Care | 18% | 15–21% |
| Safety and Infection Prevention and Control | 13% | 10–16% |
| Health Promotion and Maintenance | 9% | 6–12% |
| Psychosocial Integrity | 9% | 6–12% |
| Basic Care and Comfort | 9% | 6–12% |
| Pharmacological and Parenteral Therapies | 16% | 13–19% |
| Reduction of Risk Potential | 12% | 9–15% |
| Physiological Adaptation | 14% | 11–17% |

Selection is educational. A seeded shuffle breaks ties. Stand-alone practice gives twice the current blueprint count deficit, up to 0.35 random variation and 0.8 for freshness. Adaptive practice adds up to 1.2 times a smoothed error fraction, 1 for a due concept, 0.45 for a recent miss, 0.55 for a preferred area and up to 0.45 for past underexposure. It selects without replacement at the start of each round. Cases remain atomic. There are no calibrated difficulty parameters. History filters use the last submitted answer and distinguish that from open remediation.

The simulator holds three six-question cases intact. Each case progresses through recognition, analysis, prioritization, solutions, action and evaluation. The chart renderer includes only entries available through the current step. Cases reserve seats in their domains, then the largest unmet domain quota gets the next seat. After mandatory clinical judgment items, the selector targets approximately 10% of total items as stand-alone judgment tasks. Exhausted pools may prevent a match. The final report shows the observed mix. The current preview has 17 stand-alone questions plus 18 case questions, so it uses a 35-item, 70-minute round. With a sufficient bank, the builder offers 85–150 items and a five-hour clock. No fabricated pretest items, official stopping rules, pass/fail decision, psychometric equivalence or affiliation. Time runs during breaks. Each submitted answer is locked, and incomplete questions stay outside the score denominator.

### Adaptive rounds, calculator and lab values

An adaptive round (lib/nclex/adaptive.ts) picks one question at a time. It takes the area furthest behind its blueprint target, then the question whose level is closest to a running estimate from this round's answers, with a preference for unseen items and new concepts. Rounds run 15 to 150 questions, up to what the bank can fill. Rounds of 50 or more include one whole case, and rounds of 85 or more include three. Levels come from the reviewer's difficulty rating, or from the cognitive level when there is none. They are not calibrated, so the app never shows the estimate. There is no stopping rule and no pass prediction. The active session stores an optional target length and the report an optional adaptive flag. The storage keys and record version are unchanged.

The calculator is available in every round. It works left to right and is not a copy of the official tool. The lab table (lib/nclex/labs.ts) links each range to MedlinePlus or Open RN on NCBI. It appears in instant-feedback rounds and on its own page, never in a round that holds feedback to the end. A production build hides the table until labReview records a clinician, a different editor and a review date on or after the check date.

### Scoring and review

Keys are zero-based option indices. Exact scoring checks the complete set or the full sequence. Plus/minus awards one per correct selection and subtracts one per incorrect selection with a zero floor. Zero/one gives independent credit for correct row responses. Linked decisions require the first answer before credit for the supporting selections. These practice policies, including the bow-tie dependency rule, belong to this app. Duplicate, incomplete and out-of-range responses are rejected. Feedback follows submission in tutor mode or the session end in exam mode. Space advances tutor feedback when focus is outside a control. Matching uses plain menus.

A miss or partial score opens a concept. Repeated misses update its most recent evidence. Success on a retry never resolves it automatically. Snooze postpones it 24 hours. Use the rationale to make a new card or mark the concept understood. Remediation uses original prompts. No commercial rationales, copied transcripts or live exam recollections are allowed.

The [published FSRS-6 model](https://github.com/open-spaced-repetition/awesome-fsrs/wiki/The-Algorithm#fsrs-6) is implemented locally in lib/nclex/fsrs.ts with the 21 published default weights. The different initial ratings set stability and difficulty. Retrievability declines with elapsed whole days using the power curve normalized so recall at one stability interval equals 0.90. A same-day review uses the short-term update. Later reviews use recall and forgetting equations with difficulty damping and mean reversion. The app targets 90% retention and rounds stability to days. Again retries after one minute and learning Hard after six minutes. Reviews store elapsed days, difficulty, stability, rating and due times. There is no Anki sync, personalized parameter training or inferred mastery. Space reveals a card and keys 1–4 rate it.

### Traceable metrics and retention

NCLEX uses localStorage keys nursing:nclex:preview:v1 and nursing:nclex:personal:v1. Each record is local to its browser profile and origin. Existing MNU data is never migrated. A narrow version-zero marked-list migration is tested. Invalid records are retained for recovery. NCLEX backups are unencrypted JSON, require the same mode and are validated before confirmed replacement. Keep them private. Storage is retained until cleared or evicted by the browser. There is no background account sync or student identifier. The existing Vercel page-view analytics receive no study events from this feature.

* A presentation stores time, mode, session, index, item ID, version, domain, format, case, concept, step and first exposure. A submission adds the response, time, points, first-attempt flag and wall time less explicit breaks. Closing the tab without choosing a break still consumes elapsed time. The timer uses the device clock.
* Overall points sum earned and possible points across submissions. Coverage counts distinct current bank IDs with submissions. Seen counts distinct presented IDs. Unused counts current IDs never presented. First exposure excludes prior views. First attempt counts the first submission per ID across versions. Reports keep the original version. Historical answers never use a changed key to reconstruct their result.
* The last 20 answers and previous 20 are separate windows. Recent mixed includes unrestricted rounds and simulations. Median time averages the middle pair when needed. Domain, format, case and judgment scores show points and denominators. Weak areas are the three lowest observed point fractions under full credit. Small samples are descriptive only.
* Active days require a submission or card rating in local time. A streak may end today or yesterday. Delayed recall counts Hard, Good and Easy on reviews at least 24 hours apart. It is self-reported. Readiness is a set of measures only. No predicted exam outcome or weighted score is computed.
* The plan recalculates on use. It reserves up to half of available time for due and completed reviews at half a minute per card, budgets two minutes per question and applies 60%, 80% or 100% of remaining capacity. It spreads unused work and current remediation over available days before the target date, or a rolling week. The planning horizon is capped at 730 days. It suggests a case when there is room and cases remain incomplete. Lost days cannot double a session beyond its capacity.
* MNU suggestions read six specific item IDs checked against actual question topics. They do not infer understanding from filenames, class averages or the automated objective map. These provisional links need faculty review. A course attempt never changes a licensure score.

### Item analytics policy

The browser always reports insufficient independent data for cohort statistics. There is no cross-student data collection. The offline calculation in metrics.ts is preparatory and receives a single published item and version-specific samples. Only after 30 distinct scored first responses does it compute mean fractional credit (proportion correct for dichotomous items), selection counts, missing responses, median and 90th percentile times. Matched changes require 30 first/repeat pairs. Corrected item–rest correlation requires 100 scored first responses and nonzero variance. Thresholds are conservative product rules, not validated guarantees. Any future shared output needs authenticated server-side aggregation, small-cell suppression, participant and response counts and a privacy review. Never treat repeated local attempts as a cohort.

## Content workflow

Production serves two files. content/nclex/published.json holds signed-off items and is still empty. content/nclex/unreviewed.json holds AI-written drafts that Ray released on 2026-12-22 without clinical or editorial review. Those items keep the status draft and no reviewer, and validation fails if they claim one. The app shows a warning above the workspace and a label on every draft question. The check-source tag marks a draft whose cited page does not support every detail, and the app says so after the answer. A signed-off item moves to published.json and leaves unreviewed.json, since an ID or stem in both files fails validation. The publicly readable fixtures are fictional review examples, not a confidential bank. Their three timestamped Level Up RN links use public chapter metadata for [hypoglycemia](https://www.youtube.com/watch?v=NXd0uSeIV6c&t=50s), [stroke](https://www.youtube.com/watch?v=xPDtaEXHuiM&t=103s) and [maternal warning signs](https://www.youtube.com/watch?v=1B17eRAQ0lM&t=156s). No clinical approval of those recordings is implied. Watch each segment before approval, check its current accuracy against primary sources and document the reviewer, dates, scope and a retrieval task. Link out, do not copy transcripts or use mnemonics as evidence.

1. Draft privately in the versioned bank shape. Set a stable ID, concept, human-readable label, setting, domain, cognitive level, prompt, keys, feedback for every choice, original recall cue and source records. Keep unknown difficulty and publication dates null. Use primary sources such as [CDC](https://www.cdc.gov/), [MedlinePlus](https://medlineplus.gov/), [AHRQ](https://www.ahrq.gov/) and [NIMH](https://www.nimh.nih.gov/). Item records contain exact URLs and check dates. Add specialist guideline hosts to the allowlist only after review. Avoid real patient data and recalled or proprietary questions.
2. Work on private files outside this repository. Set subcategory to the exact topic name in lib/nclex/topics.ts, which publication requires. Run npm run nclex -- coverage FILE, npm run nclex -- topics FILE and npm run nclex -- inspect FILE ID. Review the key, maximum credit, all distractors, assumptions, timestamps, accessibility and cited recommendation. The demo browser covers all nine interactions. Automated validation cannot judge clinical truth.
3. Run npm run nclex -- status FILE ID clinical-review. Each change writes a new sibling ending in .next.json without overwriting the original. Use the new file for the next step. A qualified clinician must verify the evidence, clinical reasoning and key. Record the reviewer and review date before editorial-review. A different editor checks wording and ambiguity before approved and published. AI drafting alone is never approval. Review identities must be verifiable outside this self-attested file. Use public-safe reviewer IDs.
4. Only signed-off records and complete case groups go into the published file. The steps above still apply to it in full. The content CI command and production build reject missing evidence, unsigned items, overdue reviews, repeated normalized stems, incomplete cases and invalid keys. Source age warnings require a human decision. The topics command flags pairs with heavy word overlap. It cannot see two questions that test the same idea in different words, so run a separate editorial similarity check. Withhold all six case items if any one is removed. Use revision-due or retired to remove stale items from the published set and retain the private history. Use npm run nclex -- version FILE ID for a new draft with cleared sign-offs.
5. Test both exports after every change. Aim for no more than 110 kB initial JS on Home and 140 kB on NCLEX in the Next build report. Check separately loaded validation and progress chunks and compressed route data. The 35-item preview HTML was about 19 kB gzipped. The bank is not in the page. The browser loads it from /nclex-data/0.json to /nclex-data/7.json, about 1 MB compressed for 2,800 items, and opens nothing until every part has arrived. Split it further before it grows much larger. The static bank is visible to anyone with the URL.

See [privacy and assessment security](NCLEX-architecture.md). For expansion, prioritize independently reviewed items in underrepresented domains, more authentic distractors, physical-device testing and only then optional account sync.

## Interface

Write for a student who has never used a question bank. Use plain words on screen: Practice for Tutor mode, Test for Exam mode and Practice exam for Simulation. The names stored in saved progress have not changed. Home offers one main action, and extra filters stay under More options. A test fills the screen, with the question numbers on the left, tools on top and the next step at the bottom right. In Practice, students can go back to finished questions. In a Test or Practice exam, answers lock and nothing shows until the end. Every unreviewed question keeps its label before and after it is answered.
