import type { HubExam, HubProgress } from './types'

const DAY = 86_400_000

export function daysUntil(examDate: string | null, now: Date): number | null {
  if (!examDate) return null
  const [y, m, d] = examDate.split('-').map(Number)
  const target = Date.UTC(y, m - 1, d)
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())
  return Math.round((target - today) / DAY)
}

export function countdownText(days: number | null): string {
  if (days === null || days < 0) return 'Review anytime'
  if (days === 0) return 'Today'
  if (days === 1) return 'Tomorrow'
  return `In ${days} days`
}

export function bestScore(p: HubProgress, id: string): number | null {
  const e = p[id]
  if (!e) return null
  const s = [e.practiceBest, e.termsBest].filter((n): n is number => typeof n === 'number')
  return s.length ? Math.max(...s) : null
}

export function sortByDate<T extends Pick<HubExam, 'examDate' | 'title'>>(exams: T[], now: Date): T[] {
  return exams.slice().sort((a, b) => {
    const da = daysUntil(a.examDate, now)
    const db = daysUntil(b.examDate, now)
    const ua = da !== null && da >= 0
    const ub = db !== null && db >= 0
    if (ua && ub) return da! - db!
    if (ua) return -1
    if (ub) return 1
    return a.title.localeCompare(b.title, undefined, { numeric: true })
  })
}

// Upcoming exams, soonest first, with weak or unattempted scores ahead of strong ones within the same week.
export function tackleFirst<T extends Pick<HubExam, 'id' | 'examDate' | 'title'>>(
  exams: T[],
  p: HubProgress,
  now: Date,
  limit = 3,
): T[] {
  return exams
    .map((e) => ({ e, d: daysUntil(e.examDate, now), s: bestScore(p, e.id) ?? 0 }))
    .filter((x) => x.d !== null && x.d >= 0 && x.s < 90)
    .sort((a, b) => Math.floor(a.d! / 7) - Math.floor(b.d! / 7) || a.s - b.s || a.d! - b.d!)
    .slice(0, limit)
    .map((x) => x.e)
}

export function formatStudied(iso: string | undefined, now: Date): string {
  if (!iso) return 'Not started'
  const t = new Date(iso)
  if (Number.isNaN(t.getTime())) return 'Not started'
  const d = Math.round(
    (Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) - Date.UTC(t.getFullYear(), t.getMonth(), t.getDate())) / DAY,
  )
  if (d <= 0) return 'Studied today'
  if (d === 1) return 'Studied yesterday'
  return `Studied ${d} days ago`
}

// Month queue: the student picks the month they are in and exams are queued by syllabus month.
// Courses repeat every year, so only the month and day of a syllabus date matter here.
export const MONTH_KEY = 'mnu-hub-month'
export const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
] as const

export type Term = 'spring' | 'summer' | 'fall'

export function termOfMonth(month: number): Term {
  if (month <= 5) return 'spring'
  if (month <= 7) return 'summer'
  return 'fall'
}

export function examMonth(examDate: string | null): number | null {
  if (!examDate || !/^\d{4}-\d{2}-\d{2}$/.test(examDate)) return null
  const m = Number(examDate.slice(5, 7))
  return m >= 1 && m <= 12 ? m : null
}

export function parseMonth(v: unknown): number | null {
  const n = typeof v === 'string' ? Number(v) : v
  return typeof n === 'number' && Number.isInteger(n) && n >= 1 && n <= 12 ? n : null
}

export interface MonthQueue<T> {
  thisMonth: T[]
  nextMonth: T[]
  laterThisTerm: T[]
  earlierThisTerm: T[]
  otherTerms: T[]
  undated: T[]
}

const byMonthDay = <T extends Pick<HubExam, 'examDate' | 'title'>>(a: T, b: T) =>
  String(a.examDate).slice(5).localeCompare(String(b.examDate).slice(5)) ||
  a.title.localeCompare(b.title, undefined, { numeric: true })

export function monthQueue<T extends Pick<HubExam, 'examDate' | 'title'>>(exams: T[], month: number): MonthQueue<T> {
  const next = (month % 12) + 1
  const term = termOfMonth(month)
  const q: MonthQueue<T> = { thisMonth: [], nextMonth: [], laterThisTerm: [], earlierThisTerm: [], otherTerms: [], undated: [] }
  for (const e of exams) {
    const m = examMonth(e.examDate)
    if (m === null) q.undated.push(e)
    else if (m === month) q.thisMonth.push(e)
    else if (m === next) q.nextMonth.push(e)
    else if (termOfMonth(m) === term && m > month) q.laterThisTerm.push(e)
    else if (termOfMonth(m) === term && m < month) q.earlierThisTerm.push(e)
    else q.otherTerms.push(e)
  }
  for (const k of Object.keys(q) as (keyof MonthQueue<T>)[]) {
    q[k].sort(k === 'undated' ? (a, b) => a.title.localeCompare(b.title, undefined, { numeric: true }) : byMonthDay)
  }
  // Other terms read in calendar order starting from the picked month.
  q.otherTerms.sort(
    (a, b) =>
      ((examMonth(a.examDate)! - month + 12) % 12) - ((examMonth(b.examDate)! - month + 12) % 12) || byMonthDay(a, b),
  )
  return q
}
