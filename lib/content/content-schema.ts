/**
 * Runtime Zod schemas for the static exam/deck content under content/.
 *
 * This is distinct from lib/content/schemas.ts, which validates the flat CSV
 * *import rows* (option_a..d / correct_option). This file models the shipped JSON
 * shape actually read by app/exam and app/study: questions[] with an answer key
 * discriminated by `type`, and cards[] with term/definition.
 *
 * Field presence here was derived empirically from the current corpus
 * (3298 questions across 51 files, 3453 cards across 46 files), including the
 * long-tail question types (fill-blank / ordered / priority / hotspot).
 */

import { z } from 'zod'

export const DIFFICULTY = ['easy', 'medium', 'hard'] as const
export const QUESTION_TYPES = ['mcq', 'sata', 'fill-blank', 'ordered', 'priority', 'hotspot'] as const

const nonEmpty = z.string().trim().min(1)

const questionSchema = z
  .object({
    id: nonEmpty,
    category: nonEmpty,
    difficulty: z.enum(DIFFICULTY),
    stem: nonEmpty,
    rationale: nonEmpty,
    source: nonEmpty,
    // `type` absent is treated as legacy single-answer mcq.
    type: z.enum(QUESTION_TYPES).optional(),
    options: z.array(z.string().trim().min(1)).min(2).optional(),
    correctIndex: z.number().int().nonnegative().optional(),
    correctIndices: z.array(z.number().int().nonnegative()).min(1).optional(),
    correctOrder: z.array(z.number().int().nonnegative()).min(1).optional(),
    acceptedAnswers: z.array(nonEmpty).min(1).optional(),
  })
  .superRefine((q, ctx) => {
    const type = q.type ?? 'mcq'
    const optLen = q.options?.length ?? 0
    const inBounds = (i: number) => i >= 0 && i < optLen
    const needOptions = (msg: string) => {
      if (!q.options) ctx.addIssue({ code: z.ZodIssueCode.custom, message: msg, path: ['options'] })
    }

    switch (type) {
      case 'mcq':
      case 'hotspot': {
        needOptions(`${type} question requires an options array`)
        if (q.correctIndex === undefined) {
          ctx.addIssue({ code: z.ZodIssueCode.custom, message: `${type} requires correctIndex`, path: ['correctIndex'] })
        } else if (q.options && !inBounds(q.correctIndex)) {
          ctx.addIssue({ code: z.ZodIssueCode.custom, message: `correctIndex ${q.correctIndex} out of range 0..${optLen - 1}`, path: ['correctIndex'] })
        }
        break
      }
      case 'sata': {
        needOptions('sata question requires an options array')
        if (!q.correctIndices) {
          ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'sata requires correctIndices', path: ['correctIndices'] })
        } else if (q.options) {
          for (const i of q.correctIndices) {
            if (!inBounds(i)) ctx.addIssue({ code: z.ZodIssueCode.custom, message: `correctIndices entry ${i} out of range 0..${optLen - 1}`, path: ['correctIndices'] })
          }
        }
        break
      }
      case 'ordered':
      case 'priority': {
        needOptions(`${type} question requires an options array`)
        if (!q.correctOrder) {
          ctx.addIssue({ code: z.ZodIssueCode.custom, message: `${type} requires correctOrder`, path: ['correctOrder'] })
        } else if (q.options) {
          for (const i of q.correctOrder) {
            if (!inBounds(i)) ctx.addIssue({ code: z.ZodIssueCode.custom, message: `correctOrder entry ${i} out of range 0..${optLen - 1}`, path: ['correctOrder'] })
          }
        }
        break
      }
      case 'fill-blank': {
        // fill-blank legitimately has no options.
        if (!q.acceptedAnswers) {
          ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'fill-blank requires acceptedAnswers', path: ['acceptedAnswers'] })
        }
        break
      }
    }
  })

const cardSchema = z
  .object({
    term: nonEmpty,
    definition: nonEmpty,
    category: nonEmpty,
    source: nonEmpty,
    tip: z.string().optional(),
  })
  // strict: a card carrying options/correctIndex/rationale is a question that
  // leaked into a deck and must be rejected.
  .strict()

const courseMeta = {
  year: z.number().int().min(1).max(4),
  semester: nonEmpty,
  course: nonEmpty,
  courseLabel: nonEmpty,
  subject: nonEmpty,
  examDate: z.string().optional(),
  sourceUrl: z.string().url().optional(),
}

export const examFileSchema = z.object({
  ...courseMeta,
  examId: nonEmpty,
  examName: nonEmpty,
  targetQuestions: z.number().int().positive(),
  mergedFrom: z
    .array(
      z.object({
        examId: nonEmpty,
        examName: nonEmpty,
        sourceUrl: z.string().url().nullable().optional(),
        questionsAdded: z.number().int().nonnegative(),
      }),
    )
    .optional(),
  questions: z.array(questionSchema).min(1),
})

export const deckFileSchema = z.object({
  ...courseMeta,
  title: nonEmpty,
  weekLabel: z.string().optional(),
  cards: z.array(cardSchema).min(1),
})

export type ExamFile = z.infer<typeof examFileSchema>
export type DeckFile = z.infer<typeof deckFileSchema>
