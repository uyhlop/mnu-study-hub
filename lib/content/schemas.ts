import { z } from 'zod'

export const CONTENT_STATUSES = ['draft', 'reviewed', 'published', 'archived'] as const

const commaSeparatedTags = z
  .string()
  .trim()
  .transform((value) =>
    value
      .split(',')
      .map((tag) => tag.trim())
      .filter(Boolean)
  )

export const questionImportRowSchema = z.object({
  external_id: z.string().trim().min(1),
  source_title: z.string().trim().min(1),
  source_type: z.enum(['original', 'rewritten', 'faculty-created', 'public-domain', 'other']).default('original'),
  status: z.enum(CONTENT_STATUSES).default('draft'),
  program: z.string().trim().min(1),
  course: z.string().trim().min(1),
  subject: z.string().trim().min(1),
  topic: z.string().trim().min(1),
  subtopic: z.string().trim().optional().default(''),
  difficulty: z.enum(['easy', 'medium', 'hard']).default('medium'),
  cognitive_level: z.enum(['recall', 'application', 'analysis', 'prioritization']).default('application'),
  stem: z.string().trim().min(10),
  option_a: z.string().trim().min(1),
  option_b: z.string().trim().min(1),
  option_c: z.string().trim().min(1),
  option_d: z.string().trim().min(1),
  correct_option: z.enum(['A', 'B', 'C', 'D']),
  rationale: z.string().trim().min(10),
  learning_objective: z.string().trim().optional().default(''),
  nursing_tip: z.string().trim().optional().default(''),
  safety_alert: z.string().trim().optional().default(''),
  tags: commaSeparatedTags.default([]),
  provenance_notes: z.string().trim().optional().default(''),
})

export const conceptSummaryImportRowSchema = z.object({
  external_id: z.string().trim().min(1),
  source_title: z.string().trim().min(1),
  status: z.enum(CONTENT_STATUSES).default('draft'),
  program: z.string().trim().min(1),
  course: z.string().trim().min(1),
  subject: z.string().trim().min(1),
  topic: z.string().trim().min(1),
  title: z.string().trim().min(1),
  summary: z.string().trim().min(20),
  must_know_points: commaSeparatedTags.default([]),
  common_traps: z.string().trim().optional().default(''),
  clinical_connection: z.string().trim().optional().default(''),
  tags: commaSeparatedTags.default([]),
  provenance_notes: z.string().trim().optional().default(''),
})

export const drugCardImportRowSchema = z.object({
  external_id: z.string().trim().min(1),
  source_title: z.string().trim().min(1),
  status: z.enum(CONTENT_STATUSES).default('draft'),
  generic_name: z.string().trim().min(1),
  brand_name: z.string().trim().optional().default(''),
  pharmacologic_class: z.string().trim().min(1),
  therapeutic_class: z.string().trim().optional().default(''),
  indications: z.string().trim().min(5),
  mechanism_of_action: z.string().trim().min(10),
  adverse_effects: z.string().trim().min(5),
  contraindications: z.string().trim().optional().default(''),
  nursing_considerations: z.string().trim().min(10),
  patient_teaching: z.string().trim().optional().default(''),
  black_box_warning: z.string().trim().optional().default(''),
  tags: commaSeparatedTags.default([]),
  provenance_notes: z.string().trim().optional().default(''),
})

export type QuestionImportRow = z.infer<typeof questionImportRowSchema>
export type ConceptSummaryImportRow = z.infer<typeof conceptSummaryImportRowSchema>
export type DrugCardImportRow = z.infer<typeof drugCardImportRowSchema>
