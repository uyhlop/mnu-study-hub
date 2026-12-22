import { z } from 'zod'
import { keys, steps, formatKeys, modes } from './blueprint'
import { grades } from './fsrs'
import { fresh, ref, type Study } from './state'
import { score } from './scoring'
import type { Item } from './schema'

export const storageKey = (demo: boolean) => demo ? 'nursing:nclex:preview:v1' : 'nursing:nclex:personal:v1'
const str = z.string().min(1)
const n = z.int().nonnegative()
const bool = z.boolean()
const answer = z.array(z.array(n))
const mode = z.enum(modes)
const presentation = z.strictObject({
  id: str, version: n.positive(), domain: z.enum(keys), step: z.enum(steps).nullable(), format: z.enum(formatKeys),
  caseId: str.nullable(), concept: str, session: str, index: n, mode, mixed: bool, presented: n, firstExposure: bool,
})
const memory = { stability: z.number().nonnegative(), difficulty: z.number().min(0).max(10), dueAt: n }
const stored = z.strictObject({
  version: z.literal(1), views: z.array(presentation),
  attempts: z.array(presentation.extend({ submitted: n, ms: n, answer, earned: n, max: n.positive(), firstAttempt: bool })
    .refine(x => x.earned <= x.max && x.presented <= x.submitted)),
  reports: z.array(z.strictObject({ id: str, mode, started: n, ended: n, length: n, adaptive: bool.optional(), reason: z.enum(['Finished','Time up','Ended early']) })),
  marked: z.array(str),
  needs: z.array(z.strictObject({ concept: str, question: str, at: n, until: n, resolved: bool, reason: z.enum(['Missed','Confusing','Saved']) })),
  cards: z.array(z.strictObject({
    ...memory, id: str, question: str.nullable(), concept: str.nullable(), front: str, back: str,
    state: z.enum(['new','learning','relearning','review']), suspended: bool, lastReviewedAt: n.nullable(), lapses: n,
    history: z.array(z.strictObject({ ...memory, at: n, grade: z.enum(grades), elapsed: n })),
  })),
  plan: z.strictObject({ date: z.union([z.literal(''),z.iso.date()]), days: z.array(n.max(6)).min(1),
    weekday: n.min(5).max(240), weekend: n.min(5).max(240), focus: z.array(z.enum(keys)), pace: z.enum(['Light','Regular','Intensive']) }),
  active: z.strictObject({
    id: str, mode, mixed: bool, order: z.array(str).min(1), index: n, started: n, deadline: n.nullable(),
    feedback: bool, breakAt: n.nullable(), breakMs: n, draft: answer, target: n.positive().optional(),
  }).nullable(),
}).refine(s => !s.active || (s.active.index < s.active.order.length && s.active.order.length <= (s.active.target ?? Infinity) && s.views.at(-1)?.session === s.active.id &&
  s.views.at(-1)?.index === s.active.index && (!s.active.feedback || s.attempts.at(-1)?.session === s.active.id)))

export function read(raw: string | null): Study {
  if (raw === null) return fresh()
  const data = JSON.parse(raw)
  if (data?.version === 0 && Object.keys(data).every(k => ['version','marked'].includes(k))) {
    return stored.parse({ ...fresh(), marked: data.marked })
  }
  return stored.parse(data)
}

export function backup(s:Study, preview:boolean) {
  return JSON.stringify({ format:storageKey(preview), study:s })
}

export function restore(raw:string, preview:boolean, bank:Item[]) {
  const envelope = z.strictObject({ format:z.literal(storageKey(preview)), study:stored }).parse(JSON.parse(raw))
  const s = envelope.study
  const items = new Map(bank.map(q => [ref(q),q]))
  const ids = new Set<string>()
  for (const t of s.attempts) {
    const k = t.session+'/'+t.index
    if (ids.has(k)) throw Error('Duplicate submission')
    ids.add(k)
    const q = items.get(ref(t))
    if (!q) continue
    const result = score(q,t.answer)
    if (t.max!==result.max || t.earned!==result.earned || t.domain!==q.domain || t.concept!==q.concept) throw Error('Score mismatch')
  }
  const a = s.active
  if (a) {
    const q = items.get(a.order[a.index])
    const last = s.views.at(-1)!
    if (!q || ref(last)!==ref(q) || a.order.some(k => !items.has(k)) || a.draft.length!==q.groups.length ||
        a.draft.some((group,i) => group.some(n => n>=q.groups[i].options.length)) ||
        a.feedback!==ids.has(a.id+'/'+a.index)) throw Error('Incompatible active round')
  }
  if (new Set(s.cards.map(c => c.id)).size!==s.cards.length) throw Error('Repeated card')
  return s
}
