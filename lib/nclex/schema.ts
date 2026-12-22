import { z } from 'zod'
import { keys, steps, formatKeys } from './blueprint'
import { topics } from './topics'

const text = z.string().trim().min(2)
const id = z.string().regex(/^[a-z][a-z0-9-]+$/)
const date = z.iso.date()
const source = z.strictObject({
  label: text, url: z.url({ protocol: /^https$/, hostname: /(^|\.)(gov|ncsbn\.org|nclex\.com|heart\.org|acog\.org|aap\.org|uspreventiveservicestaskforce\.org)$/i }),
  publishedAt: date.nullable(), checkedAt: date,
})
const statuses = ['draft','clinical-review','editorial-review','approved','published','revision-due','retired'] as const
const review = {
  status: z.enum(statuses), author: text, clinicalReviewer: text.nullable(), editorialReviewer: text.nullable(),
  lastClinicalReviewAt: date.nullable(), reviewDue: date, createdAt: date, updatedAt: date, retiredAt: date.nullable(),
}
type Review = { [K in keyof typeof review]: z.infer<(typeof review)[K]> }
export function checkApproval(r: Review, now: string) {
  const clinical = r.clinicalReviewer?.trim().toLowerCase()
  const editorial = r.editorialReviewer?.trim().toLowerCase()
  if (r.status !== 'published' || !clinical || !editorial || clinical === editorial ||
      [clinical, editorial].some(x => x === r.author.toLowerCase() || /^(ai|none|pending|tbd|unknown|unreviewed|n\/a)$/.test(x)) ||
      !r.lastClinicalReviewAt || r.lastClinicalReviewAt > now || r.lastClinicalReviewAt < r.updatedAt ||
      r.reviewDue <= now || r.retiredAt) throw Error('Publication needs current independent clinical and editorial review')
}

const unique = <T,>(a: T[]) => new Set(a).size === a.length
const group = z.strictObject({
  prompt: text, options: z.array(z.strictObject({ text, why: text.min(12) })).min(2),
  key: z.array(z.int().nonnegative()).min(1), count: z.int().positive().optional(),
}).refine(g => unique(g.key) && g.key.every(n => n < g.options.length) &&
  unique(g.options.map(o => o.text.toLowerCase())) && (!g.count || g.count === g.key.length), 'Invalid option or answer key')
const obs = z.strictObject({
  step: z.int().min(0).max(5), time: text, kind: z.enum(['Notes','Vitals','Labs','MAR','Orders','History','Assessment','Diagnostics']), text,
})
const chart = z.strictObject({ id, title: text, entries: z.array(obs).min(2) })
const question = z.strictObject({
  id, version: z.int().positive(), title: text, ...review, domain: z.enum(keys), subcategory: text,
  step: z.enum(steps).nullable(), caseId: id.nullable(), system: text, population: text, setting: text,
  cognitiveLevel: z.enum(['Apply','Analyze','Evaluate']), type: z.enum(formatKeys),
  stem: text.min(15), groups: z.array(group).min(1),
  policy: z.enum(['exact','plus-minus','zero-one','rationale']),
  rationale: text.min(24), pearl: text.min(12), recall: text.min(10), concept: id,
  sources: z.array(source).min(1), difficulty: z.enum(['Introductory','Intermediate','Advanced']).nullable(),
  tags: z.array(text).min(1),
}).superRefine((q, ctx) => {
  const fail = (message: string) => ctx.addIssue({ code: 'custom', message })
  const g = q.groups[0]
  if (!g) return
  if (q.createdAt > q.updatedAt || q.updatedAt >= q.reviewDue || (q.status === 'retired') !== !!q.retiredAt) fail('Invalid lifecycle dates')
  if (q.caseId && !q.step) fail('Missing judgment step')
  if (['order','multiple','single','trend','highlight'].includes(q.type) && q.groups.length !== 1) fail('Expected one group')
  if (q.type === 'order' && (g.key.length !== g.options.length || q.policy !== 'exact')) fail('Expected an exact permutation')
  if (['matrix','match'].includes(q.type) && q.groups.length < 2) fail('Missing rows')
  if (['single','trend','matrix','cloze','match'].includes(q.type) && q.groups.some(x => x.key.length !== 1)) fail('One answer per row')
  if (q.type === 'bowtie' && (q.groups.map(x => x.count).join() !== '1,2,2' || q.policy !== 'rationale')) fail('Expected condition, two actions and two checks')
  if (q.policy === 'plus-minus' && !['multiple','highlight'].includes(q.type)) fail('Invalid plus/minus interaction')
  if (q.policy === 'rationale' && (q.groups.length < 2 || g.key.length !== 1)) fail('Expected a primary decision and supporting responses')
  if (q.policy === 'zero-one' && q.groups.some(x => x.key.length !== 1 && !x.count)) fail('Unlimited guesses')
  if (q.groups.some(x => x.key.length === x.options.length) && q.type !== 'order') fail('Missing alternatives')
})
const video = z.strictObject({
  id: z.string().regex(/^[a-zA-Z0-9_-]{11}$/), creator: text, title: text, publishedAt: date,
  concept: id, domain: z.enum(keys), step: z.enum(steps), seconds: z.int().nonnegative(), note: text,
  ...review,
})
const schema = z.strictObject({ version: z.literal(1), items: z.array(question), cases: z.array(chart), videos: z.array(video) })
export type Bank = z.infer<typeof schema>
export type Item = Bank['items'][number]
export type Group = Item['groups'][number]
export type Chart = Bank['cases'][number]
export type Video = Bank['videos'][number]
export const versionId = (q: Pick<Item,'id'|'version'>) => q.id + '@' + q.version
export function validateBank(input: unknown, production = true, now = new Date().toISOString().slice(0,10)) {
  const b = schema.parse(input)
  for (const list of [b.items,b.cases,b.videos]) if (!unique(list.map(x => x.id))) throw Error('Duplicate ID')
  if (!unique(b.items.map(x => x.stem.toLowerCase().replace(/[^a-z0-9]/g,'')))) throw Error('Duplicate question')
  for (const q of b.items) {
    if (production) checkApproval(q,now)
    if (production && !topics[q.domain].includes(q.subcategory)) throw Error('Unknown test plan topic '+q.id)
    if (q.caseId && !b.cases.some(x => x.id === q.caseId)) throw Error('Missing chart')
    if (q.sources.some(s => s.checkedAt > now || (s.publishedAt && s.publishedAt > s.checkedAt))) throw Error('Invalid evidence dates')
  }
  for (const c of b.cases) {
    const seq = b.items.filter(x => x.caseId === c.id)
    if (seq.length !== 6 || seq.some((x,i) => x.step !== steps[i]) || c.entries[0].step !== 0 ||
      c.entries.some((x,i) => i && x.step < c.entries[i-1].step) || !c.entries.some(e => e.step > 0)) throw Error('Invalid unfolding case '+c.id)
  }
  for (const v of b.videos) {
    if (production) checkApproval(v,now)
    if (!b.items.some(x => x.concept === v.concept)) throw Error('Video needs a retrieval question')
  }
  return b
}
/** Drafts that Ray chose to release without sign-off. They must never look reviewed. */
export function validateUnreviewed(input: unknown, now?: string) {
  const b = validateBank(input,false,now)
  if (b.videos.length) throw Error('Unreviewed videos are not allowed')
  for (const q of b.items) {
    if (q.status !== 'draft' || q.clinicalReviewer || q.editorialReviewer || q.lastClinicalReviewAt) throw Error('Unreviewed file holds a reviewed item '+q.id)
    if (!topics[q.domain].includes(q.subcategory)) throw Error('Unknown test plan topic '+q.id)
  }
  return b
}
