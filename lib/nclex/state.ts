import { nextItem } from './adaptive'
import type { Domain, Format, modes, steps } from './blueprint'
import type { Card } from './fsrs'
import type { Item } from './schema'
import { score, type Response } from './scoring'
export type Mode = typeof modes[number]
export type StudyPlan = { date: string, days: number[], weekday: number, weekend: number, focus: Domain[], pace: 'Light'|'Regular'|'Intensive' }
export type Need = { concept: string, question: string, at: number, until: number, resolved: boolean, reason: 'Missed'|'Confusing'|'Saved' }
export interface Presentation {
  id: string
  version: number
  domain: Domain
  step: typeof steps[number] | null
  format: Format
  caseId: string | null
  concept: string
  session: string
  index: number
  mode: Mode
  mixed: boolean
  presented: number
  firstExposure: boolean
}
export interface Attempt extends Presentation {
  submitted: number
  ms: number
  answer: Response
  earned: number
  max: number
  firstAttempt: boolean
}
export interface Session {
  id: string
  mode: Mode
  mixed: boolean
  order: string[]
  index: number
  started: number
  deadline: number | null
  feedback: boolean
  breakAt: number | null
  breakMs: number
  draft: Response
  /** Planned length of an adaptive round. Its order grows by one item at a time. */
  target?: number
}
export type Report = Pick<Session,'id'|'mode'|'started'> & { ended: number, length: number, adaptive?: boolean, reason: 'Finished'|'Time up'|'Ended early' }
export interface Study {
  version: 1
  views: Presentation[]
  attempts: Attempt[]
  reports: Report[]
  needs: Need[]
  marked: string[]
  cards: Card[]
  plan: StudyPlan
  active: Session | null
}
export const fresh = (): Study => ({
  version: 1, views: [], attempts: [], reports: [], needs: [], marked: [], cards: [], active: null,
  plan: { date: '', days: [1,2,3,4,5,6,0], weekday: 25, weekend: 40, focus: [], pace: 'Regular' },
})
export const ref = (q: {id:string,version:number}) => q.id+'@'+q.version
export function remember(s: Study, q: Item, at: number, reason: Need['reason']): Study {
  const next = { concept: q.concept, question: ref(q), at, until: at, resolved: false, reason }
  return { ...s, needs: [next,...s.needs.filter(n => n.concept !== q.concept)] }
}

function present(s: Study, session: Session, q: Item, at: number): Study {
  if (!q || session.order[session.index] !== ref(q)) throw Error('Item version unavailable')
  const v: Presentation = {
    session: session.id, index: session.index, mode: session.mode, mixed: session.mixed, id: q.id, version: q.version,
    domain: q.domain, format: q.type, step: q.step, caseId: q.caseId, concept: q.concept, presented: at,
    firstExposure: !s.views.some(x => x.id === q.id),
  }
  return { ...s, views: [...s.views, v], active: { ...session, feedback: false, draft: q.groups.map(() => []), breakMs: 0 } }
}

export function start(s: Study, order: Item[], mode: Mode, mixed: boolean, minutes: number, at: number, id: string, target?: number): Study {
  if (target !== undefined && (order.length !== 1 || !Number.isInteger(target) || target < 1)) throw Error('Invalid adaptive round')
  if (s.active || !order.length || new Set(order.map(q => q.id)).size !== order.length || s.reports.some(r => r.id === id)) throw Error('Invalid session')
  return present(s, { id, order: order.map(ref), index: 0, mode, mixed, started: at, deadline: minutes ? at+minutes*60000 : null,
    breakAt: null, breakMs: 0, feedback: false, draft: [], ...(target ? { target } : {}) }, order[0], at)
}

export function finish(s: Study, at: number, reason: Report['reason']): Study {
  const a = s.active
  if (!a) return s
  const length = reason === 'Finished' ? a.order.length : a.target ?? a.order.length
  return { ...s, active: null, reports: [...s.reports, { id: a.id, started: a.started, ended: at, length, mode: a.mode, reason, ...(a.target ? { adaptive: true } : {}) }] }
}
export function expire(s: Study, at: number) {
  return s.active?.deadline && at >= s.active.deadline ? finish(s,s.active.deadline,'Time up') : s
}
export function advance(s: Study, bank: Item[], at: number): Study {
  const a = s.active
  if (!a || !a.feedback || a.breakAt !== null) return s
  const index = a.index+1
  if (index === (a.target ?? a.order.length)) return finish(s,at,'Finished')
  if (index === a.order.length) {
    const q = nextItem(bank,s,a.order,a.id,a.target!,at)
    return q ? present(s,{ ...a, index, order: [...a.order,ref(q)] },q,at) : finish(s,at,'Finished')
  }
  const q = bank.find(x => ref(x) === a.order[index])
  if (!q) return finish(s,at,'Ended early')
  return present(s,{ ...a, index },q,at)
}
export function submit(s: Study, bank: Item[], at: number): Study {
  const a = s.active
  const v = s.views[s.views.length-1]
  if (!a || a.feedback || a.breakAt !== null || !v || v.session !== a.id || v.index !== a.index) return s
  if (a.deadline && at >= a.deadline) return expire(s,at)
  const q = bank.find(x => ref(x) === a.order[a.index])
  if (!q || ref(v) !== ref(q)) throw Error('Item changed')
  const points = score(q, a.draft)
  const attempt = { ...v, ...points, submitted: at, ms: Math.max(0,at-v.presented-a.breakMs), answer: a.draft,
    firstAttempt: !s.attempts.some(t => t.id === v.id) }
  const updated = points.earned < points.max ? remember(s,q,at,'Missed') : s
  const next = { ...updated, attempts: [...s.attempts,attempt], active: { ...a, feedback: true } }
  return a.mode === 'Tutor' ? next : advance(next,bank,at)
}
export function toggleBreak(s: Study, now: number): Study {
  const a = s.active
  if (!a) return s
  if (a.breakAt === null) return { ...s, active: { ...a, breakAt: now } }
  return { ...s, active: { ...a, breakAt: null, breakMs: a.breakMs+Math.max(0,now-a.breakAt) } }
}
