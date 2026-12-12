# ThinkRN content ingestion foundation

This document defines the first content pipeline for ThinkRN so nursing material can move from raw notes into structured product data.

## Core goals

1. Keep raw source provenance for every item.
2. Separate learner facing content from raw notes and source packs.
3. Support questions, concept summaries, and drug cards first.
4. Make imports simple enough to start with CSV and evolve later to JSON or admin UI uploads.
5. Protect quality by giving every record a status: `draft`, `reviewed`, `published`, or `archived`.

## Initial object types

### 1. Question items
Use for MCQs and exam style practice.

Required fields:
- external_id
- source_title
- program
- course
- subject
- topic
- stem
- 4 answer choices
- correct option
- rationale

Helpful metadata:
- difficulty
- cognitive_level
- learning_objective
- nursing_tip
- safety_alert
- tags
- provenance_notes

### 2. Concept summaries
Use for short explanations that support spaced repetition, review pages, and remediation.

Required fields:
- external_id
- source_title
- program
- course
- subject
- topic
- title
- summary

Helpful metadata:
- must_know_points
- common_traps
- clinical_connection
- tags
- provenance_notes

### 3. Drug cards
Use for pharmacology review and future flashcard experiences.

Required fields:
- external_id
- source_title
- generic_name
- pharmacologic_class
- indications
- mechanism_of_action
- adverse_effects
- nursing_considerations

Helpful metadata:
- brand_name
- therapeutic_class
- contraindications
- patient_teaching
- black_box_warning
- tags
- provenance_notes

## Source of truth rules

- Only import material you have rights to use.
- Prefer original content or heavily rewritten material derived from your own notes.
- Every row should identify where it came from using `source_title` and `provenance_notes`.
- If material is adapted from a lecture, textbook, or prior study guide, note that in `provenance_notes` before publishing.

## Recommended workflow

1. Start with the CSV templates in `public/templates`.
2. Fill them with cleaned nursing content.
3. Validate rows in code using `lib/content/schemas.ts`.
4. Import into Supabase using the migration tables in `supabase/migrations/20260416_content_foundation.sql`.
5. Mark items as `draft` on first import.
6. Review for originality, clarity, and answer correctness.
7. Promote to `reviewed` or `published`.

## Suggested review checklist

### Questions
- Is the stem clear and realistic?
- Is there exactly one best answer?
- Does the rationale explain why the correct answer is best?
- Are distractors fair and not obvious throwaways?
- Does the item test understanding rather than trivia?

### Concept summaries
- Is the explanation short, accurate, and exam relevant?
- Does it include the clinical angle students actually need?
- Does it avoid copyrighted phrasing copied from a source?

### Drug cards
- Is the MOA simplified enough for students?
- Are adverse effects and nursing considerations clinically useful?
- Are high risk warnings easy to spot?

## Next build steps after this foundation

1. Add an authenticated admin upload page that parses CSVs with PapaParse.
2. Validate client side and server side with Zod.
3. Insert records into staging tables first.
4. Add review actions to promote content to published.
5. Wire question delivery into quiz sessions and mastery tracking.
