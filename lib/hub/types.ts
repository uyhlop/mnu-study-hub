export type ExamStatus = 'aligned' | 'aligned-pending' | 'not-updated'

export interface HubExam {
  id: string
  classSlug: string
  classTitle: string
  slug: string
  title: string
  shortTitle: string
  examDate: string | null
  status: ExamStatus
  hasExam: boolean
  hasTerms: boolean
  brandMark: string
  brandSub: string
  eyebrow: string
  termsTitle: string
  sourceText: string | null
  // Display only, from the content pipeline's counts. null when the catalog has no counts.
  questionCount: number | null
  cardCount: number | null
}

export interface HubClass {
  slug: string
  title: string
  code: string | null
  exams: HubExam[]
}

export interface HubCatalog {
  classes: HubClass[]
}

export interface HubProgressEntry {
  lastStudied?: string
  practiceBest?: number
  termsBest?: number
}

export type HubProgress = Record<string, HubProgressEntry>

export const NOT_UPDATED_NOTICE =
  "Built from this course's class materials. These questions have not been updated against current course objectives."

export const DISCLAIMER =
  'Student-made study tool, not affiliated with or endorsed by MidAmerica Nazarene University.'

export const PROGRESS_KEY = 'mnu-hub-progress'
