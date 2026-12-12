# MNU Study Hub content schema

One JSON format for every practice exam and flashcard bank, so a single player can render all of them. The reference is the OB Exam 3 bank (obexam3practice and obexam3terms), which passes through this schema unchanged.

## Layout

```
content/hub/
  catalog.json                      list of every hub exam
  schema.md                         this file
  <class-slug>/<exam-slug>.exam.json    practice exam (questions)
  <class-slug>/<exam-slug>.terms.json   flashcards and term quiz
```

An exam may have only an exam file, only a terms file, or both. `catalog.json` says which.

## Shared header (both file kinds)

| Field | Type | Notes |
|---|---|---|
| `schema` | string | `mnu-hub/exam@1` or `mnu-hub/terms@1` |
| `id` | string | `<classSlug>/<examSlug>` |
| `class` | string | Display name, for example `Maternal Health` |
| `classSlug` | string | Folder name, for example `maternal-health` |
| `examTitle` | string | For example `Exam 2` |
| `examSlug` | string | For example `exam-2` |
| `title` | string | Full display title |
| `status` | string | `aligned-pending` or `not-updated` |
| `disclaimer` | string or null | Required when status is `not-updated`: "Built from this course's class materials. These questions have not been updated against current course objectives." |
| `sources` | string[] | Audit folders merged into this file |
| `passThrough` | boolean, optional | `true` only for OB Exam 3, which is stored verbatim |
| `meta` | object, optional | Pass-through only: the original bank's other top-level fields |

## Exam file

```json
{
  "...header": "",
  "exam": { "mcq": [], "sata": [], "bowtie": [], "match": [], "fill": [], "numeric": [] },
  "matching": { "pairs": [ { "id": "", "term": "", "definition": "", "origin": {} } ] }
}
```

All six arrays are always present, empty when unused. `matching.pairs` holds term to definition pairs for a matching game.

### Question IDs

`<ABBR>-<EXAMSLUG>-<TYPE>-<NNN>`, for example `PHARM-EXAM-4-MCQ-001`. Option IDs append `-O1`, `-O2` and so on. Bowtie parts append `-P1` before the option suffix. ABBR is one of DOSE, FUND, GERO, HA, HR1, HR2, MAT, MH, PATHO, PHARM, MISC. OB Exam 3 keeps its original IDs.

### MCQ

| Field | Required | Notes |
|---|---|---|
| `id`, `type` | yes | `type` is `MCQ` |
| `stem` | yes | Question text, exact wording from the source |
| `options` | yes | At least 2. Each `{id, letter, text, correct, why?}` |
| `correctOptionId` | yes | ID of the one correct option |
| `correctIndex` | yes | Zero-based index of that option |
| `displayLetter` | no | Letter shown for the correct answer |
| `rationale` | yes, may be null | Explanation. May contain HTML copied from the source |
| `scenario`, `exhibit`, `format`, `topic`, `objectives` | no | Context and tagging |
| `hint`, `mnemonic`, `studyTip`, `memoryTip`, `takeaway`, `note`, `jeopardy`, `incorrectRationale`, `trap`, `sourceNote` | no | Study aids carried over when the source had them |
| `origin` | yes | `{source, sourceId, mergedFrom?}`. `mergedFrom` lists other sources that had the identical question |

Exactly one option has `correct: true`, and it matches `correctOptionId` and `correctIndex`.

### SATA

Same as MCQ, with `type: "SATA"` and `correctOptionIds` (array) instead of `correctOptionId` and `correctIndex`. `correctOptionIds` lists every option with `correct: true`, in option order.

### BOWTIE

`{id, type: "BOWTIE", stem, parts: [{id, label, prompt, options, correctOptionIds}], rationale, origin}`. Each part has its own options and at least one correct option.

### MATCH

`{id, type: "MATCH", stem, options: [{id, text}], premises: [{id, text, correctOptionId}], rationale, origin}`. Every premise points at one option.

### FILL

`{id, type: "FILL", stem, acceptedAnswers: [string], rationale, origin}`.

### NUMERIC

`{id, type: "NUMERIC", stem, query, answer, unit, rounding, format, data}`. `answer` is a number. `data` holds the order, have and volume values the calculation uses.

## Terms file

```json
{
  "...header": "",
  "flashcards": [ { "id": "", "front": "", "back": "", "origin": {} } ],
  "quiz": { "mcq": [], "sata": [] }
}
```

Flashcard fields: `id`, `front`, `back` (required, non-empty), and optional `hint`, `topic`, `subtopic`, `details`, `rationale`, `explanation`, `model`, `note`, `objectives`, `highYield`, `cardType`, `origin`. Card IDs are `<ABBR>-<EXAMSLUG>-FC-<NNN>`. `quiz` holds term quiz questions in the MCQ and SATA shapes above, with IDs `...-TQ-MCQ-<NNN>` and `...-TQ-SATA-<NNN>`.

Drug cards are written as flashcards: `front` is the drug name, `back` is built from the source's labeled fields (class, action, uses, side effects, nursing points).

## catalog.json

An array, one entry per hub exam:

| Field | Notes |
|---|---|
| `class`, `classSlug`, `exam`, `examSlug` | `exam` is the exam title |
| `examDate` | `YYYY-MM-DD` or null when no schedule exists |
| `examDateSource` | Where the date came from, or null |
| `status`, `disclaimer` | Same as the file header |
| `files` | `{exam?, terms?}` repo-relative paths |
| `counts` | mcq, sata, bowtie, match, fill, numeric, matchingPairs, flashcards, termQuiz |
| `sources` | Audit folders merged into this exam |

## Merging and dedupe

Versions of the same exam merge into one bank. A question is a duplicate when its scenario plus stem and its sorted option texts match after whitespace and case normalization. A card is a duplicate when front and back match. The first copy is kept and later sources are added to its `origin.mergedFrom`. Near duplicates with different wording are kept.

## Validation

The build validator (kept with the extraction scripts, outside this repo) checks headers, statuses and disclaimers, unique IDs, option counts, answer keys for every type, non-empty cards and pairs, and that every catalog entry and file agree.

## Objective maps

`content/hub/objective-map/<classSlug>/<examSlug>.map.json` maps every exam and terms item to the course objective it serves. Banks are not changed by these files.

| Field | Notes |
|---|---|
| `method` | `automated-lexical`, `coverage-crosswalk` (OB Exam 3), `existing-provisional-tags` (Maternal Exam 2) or `none` (not-updated courses) |
| `objectives` | `{code, text, source, detail?, heading?, provisional?, itemCount}`. Codes are `<ABBR>-E<N>-O<NN>` except OB Exam 3 (PP, PC, NA, NC) and Maternal Exam 2 (L, C) |
| `uncoveredObjectives` | Objective codes with no item |
| `files.<exam or terms>` | `{items, mapped, unmapped, unmappedIds, map}`. Each map row is `{id, kind, objectives, method, score?, confidence?, legacyTags?}` |

Automated lexical rows are not human verified. `confidence` is high (score 0.45 or more), medium (0.30 to 0.44) or low (under 0.30).
