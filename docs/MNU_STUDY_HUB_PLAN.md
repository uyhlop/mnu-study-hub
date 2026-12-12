---
title: MNU Study Hub plan
description: Plan for turning the GitHub audit exams and flashcards into one uniform, free MNU nursing study hub in the thinkrn repo
aliases: [MNU Study Hub, thinkrn revamp, study hub, exam uniform format, OB Exam 3 template]
created: 2026-11-22
---

# MNU Study Hub plan

Ray's goal (2026-11-22): every practice exam and flashcard set saved in the GitHub audit gets the same look and features as the OB Exam 3 sites. Exams that match a scraped Moodle course get an update against that course's objectives. Exams for courses that weren't scraped keep their questions and show a disclaimer. Everything ships as a revamped `uyhlop/thinkrn`: a free MNU nursing student study hub with no paid tier or login, and exam date trackers.

This is an **update, not a rebuild**. Keep existing questions unless they are wrong.

## Sources
- Exams and flashcards: the private repo `uyhlop/codepen-audit`.
  - `pens/<class>/` holds the CodePen exports.
  - `netlify-sites/<class>/` holds 17 live Netlify site copies.
- Template:
  - Practice exam: https://obexam3practice.netlify.app. Source is in `codepen-audit/netlify-sites/Maternal Health/Exam 3 practice exam/` (index.html, common.js, practice.js, styles.css).
  - Flashcards: https://obexam3terms.netlify.app. Source is in `.../Exam 3 flashcards/` (index.html, common.js, terms.js, styles.css).
- Course materials:
  - Full set including slides: `C:\Users\Rayko\OneDrive\Desktop\Nursing files\MNU Practice exam storage`, one folder per Moodle course with `00 Syllabus`, `01 Exam schedule`, `Exam N - <topic>/Objectives|Slides|Review`, `Unsorted` and `index.md`.
  - Text copies (objectives, indexes, courses.md) are in this vault under [[Course sources]] (`03 Projects/MNU Study Hub/Course sources/`).
  - Slides and other binaries stay in OneDrive. Don't copy them into the vault.
- Source policy: [[Nursing exam source policy]]. Objectives are learning targets. Slides are the evidence.

## Which classes get content updates

| Audit class | Moodle source scraped | Treatment |
|---|---|---|
| Health Restoration 1 | NURS-3068 HR I (4 exams) | Align to objectives |
| Health Restoration 2 | NURS-3177 HR II (4 exams) | Align to objectives |
| Maternal Health | NURS-4113 (3 exams) | Align, except OB Exam 3 stays as is because it's the template and already final |
| Mental Health | NURS-3502 (3 exams) | Align to objectives |
| Pharmacology | NURS-3913 (6 exams) | Align to objectives |
| Dosage Calculations, Fundamentals, Gerontology, Health Assessment, Pathophysiology, Uncategorized | Not found or enrollment blocked | UI and performance only, plus a disclaimer |

Disclaimer text for the classes that weren't scraped: "Built from this course's class materials. These questions have not been updated against current course objectives."

Population Based Health has no exams in the audit, so it gets no hub exam for now.

## Fixes to the original ask
1. **One player instead of 80 copies.** Every bank is converted once into a single JSON format, and one exam player plus one flashcard player built from the OB Exam 3 design renders them all. Old CodePen and Netlify copies stay as an archive and are not edited.
2. **Version picking.** When a class has several versions of the same exam (for example "revised", "better" or "pt.1/pt.2"), merge them into one bank per exam and dedupe identical questions. List the merged versions in the inventory.
3. **Live sites stay up.** The 17 Netlify sites are not changed or redeployed. Nothing ships to the public URL until Ray approves.
4. **Slides stay private.** The hub hosts questions, rationales and terms only, never raw slides or course files.
5. **Name.** "MNU Nursing Study Hub", with a footer reading "Student-made study tool, not affiliated with or endorsed by MidAmerica Nazarene University."
6. **Date tracker.**
   - Each exam gets an `examDate` taken from that course's `01 Exam schedule` when one exists. Past courses get `null` and show as "Review anytime".
   - The home page sorts exams by nearest upcoming date and shows a countdown ("in 6 days").
   - It also shows each student's own last studied date and best score, saved in the browser.
   - A "Tackle first" list puts the soonest exams with the lowest scores on top.

## Uniform features (from OB Exam 3)
Practice exam:
- Practice, Match, Missed and Unseen modes, plus Results
- Immediate feedback with rationales, and Space for next
- Missed Questions Review
- Bowtie and SATA questions kept where they exist
- Answer options of equal length, with correct answers spread about 25% per letter
- Light and dark theme, progress saved in the browser

Flashcards: a terms deck with flip cards plus a graded quiz with the same keyboard and review behaviour.

## Content update rules (aligned classes)
- Tag every question with the objective codes it tests, from `objectives.txt` in the course folder.
- Fix any question or rationale the slides contradict, and log each change with its reason.
- Add new questions only for objectives with zero coverage, using slides as evidence. Add at most 10 per exam.
- Don't delete working questions. Don't invent clinical facts.
- Output, per exam: the updated bank plus a short change log (questions kept, fixed and added, and objectives still uncovered).

## Hub (thinkrn)
- Work happens on the `mnu-study-hub` branch of `uyhlop/thinkrn`. `main` is production on Vercel, so nothing gets merged or deployed without Ray's OK.
- Remove the following:
  - Supabase auth, the login and signup pages and middleware gating
  - Paid, Pro, Patreon, investor, pitch, apply and admin/ops pages
  - Resend, tRPC and Grok wiring that only served those pages
- The result is a static, free site.
- Pages:
  - Home, with the date tracker and Tackle first list
  - A page for each class
  - An exam player and a flashcard player
  - About, with the disclaimer
- Content lives in `content/hub/<class-slug>/<exam-slug>.exam.json` and `.terms.json`, plus `content/hub/catalog.json` (class, exam, examDate, status `aligned` or `not-updated`, source list).

## Phases and owners
| Phase | Owner | Output |
|---|---|---|
| 0. Plan, vault copy of sources | dusk bot | This note. 128 text files under Course sources. |
| 1. Inventory and normalize every audit bank to JSON | Experimental | `content/hub/` JSON plus `docs/hub-inventory.md` |
| 2. Hub app with OB Exam 3 players, auth and paid removal, date tracker | Project Assistant | App on `mnu-study-hub`. Builds and passes lint. |
| 3. Objective alignment for HR1, HR2, Maternal, Mental Health, Pharm | Exam Bot | Updated JSON plus per-exam change logs |
| 4. Independent QA of players, every bank and the tracker | Study QA | QA report with pass/fail and fixes routed back |
| 5. Deploy | Ray approves, then Netlify Drop Bot or Vercel | Live hub URL |

Phases 1 and 2 run in parallel. Phase 2 starts with the OB Exam 3 bank as a test fixture. Phase 3 starts once Phase 1 has normalized a class. The [[Blocker recovery protocol]] applies, with up to 3 attempts per blocker.

## Models
Bots run on Claude Opus 5.5 until Claude's usage runs out, then switch to GPT-6.2 Sol (Codex). They switch back to Claude at a safe checkpoint after the reset. OpenCode free models are overflow only.
