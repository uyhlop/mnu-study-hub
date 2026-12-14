import { keys, domains, type Domain } from './blueprint'
import { due } from './fsrs'
import type { Attempt, Presentation, Study } from './state'
import type { Item } from './schema'

export function points(list: Pick<Attempt,'earned'|'max'>[]) {
  const earned = list.reduce((n,v) => n+v.earned,0)
  const max = list.reduce((n,v) => n+v.max,0)
  return { earned, max, ratio: max ? earned/max : null, label: max ? earned+'/'+max : 'No attempts' }
}
export function median(ns: number[]) {
  const a = [...ns].sort((a,b) => a-b)
  return a.length ? (a[Math.floor(a.length/2)]+a[Math.floor((a.length-1)/2)])/2 : null
}
export function dayKey(time: number) {
  const d = new Date(time)
  return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')
}
export function summarize(s: Study, items: Item[], at: number) {
  const a = s.attempts
  const seen = new Set(s.views.map(x => x.id))
  const used = new Set(a.map(x => x.id))
  const reviews = s.cards.flatMap(c => c.history)
  const delayed = reviews.filter(x => x.elapsed >= 1)
  const days = new Set([...a.map(x => dayKey(x.submitted)),...reviews.map(x => dayKey(x.at))])
  const today = dayKey(at)
  const d = new Date(at)
  if (!days.has(today)) d.setDate(d.getDate()-1)
  let streak = 0
  while (days.has(dayKey(+d))) { streak++; d.setDate(d.getDate()-1) }
  const areas = keys.map(key => {
    const pool = items.filter(q => q.domain === key)
    const rows = a.filter(t => t.domain === key)
    return { key, label: domains[key][0], target: domains[key][1], total: pool.length, count: rows.length,
      unique: pool.filter(q => used.has(q.id)).length, score: points(rows),
      gap: a.length*domains[key][1]/100-rows.length }
  })
  const weak = areas.filter(x => x.count && x.score.ratio! < 1).sort((x,y) => x.score.ratio!-y.score.ratio!).slice(0,3)
  const cases = Array.from(new Set(items.map(i => i.caseId).filter(Boolean)))
  const complete = cases.filter(id => a.some(t => t.caseId === id && a.filter(x => x.session === t.session && x.caseId === id).length === 6)).length
  const first = a.filter(t => t.firstAttempt)
  return { answered: a.length, seen: seen.size, unique: items.filter(q => used.has(q.id)).length,
    unused: items.filter(q => !seen.has(q.id)).length, score: points(a), areas, weak, complete, caseCount: cases.length,
    recent: points(a.slice(-20)), prior: points(a.slice(-40,-20)), mixed: points(a.filter(x => x.mixed).slice(-20)),
    cases: points(a.filter(t => t.caseId)), first: points(first), unseen: points(a.filter(t => t.firstExposure)),
    firstCorrect: first.filter(t => t.earned === t.max).length, firstCount: first.length,
    median: median(a.map(t => t.ms)), due: due(s.cards,at).length, days: days.size, streak,
    reviews: reviews.length, delayed: delayed.length, retained: delayed.filter(r => r.grade !== 'Again').length,
    open: s.needs.filter(n => !n.resolved), dueNeeds: s.needs.filter(n => !n.resolved && n.until <= at),
    today: a.filter(x => dayKey(x.submitted) === today).length,
    cardsToday: reviews.filter(x => dayKey(x.at) === today).length }
}

export function workload(s: Study, items: Item[], at: number) {
  const m = summarize(s,items,at)
  const p = s.plan
  const d = new Date(at)
  d.setHours(12,0,0,0)
  const today = dayKey(at)
  const active = p.days.includes(d.getDay()) && (!p.date || today < p.date)
  const minutes = [0,6].includes(d.getDay()) ? p.weekend : p.weekday
  let remaining = 0
  const upcoming: string[] = []
  for (let i=0; i<730 && (!p.date ? i<7 : dayKey(+d)<p.date); i++, d.setDate(d.getDate()+1)) {
    if (p.days.includes(d.getDay())) { remaining++; if (upcoming.length < 5) upcoming.push(dayKey(+d)) }
  }
  const cap = Math.max(1,Math.floor((minutes-Math.min(minutes/2,(m.due+m.cardsToday)/2))*({Light:0.6,Regular:0.8,Intensive:1}[p.pace])/2))
  const demand = Math.ceil((m.unused+m.dueNeeds.length)/Math.max(1,remaining))
  const goal = active ? Math.min(items.length,cap,Math.max(Math.min(5,cap),demand)) : 0
  const gaps = [...m.areas].sort((x,y) => y.gap-x.gap || y.target-x.target)
  const priority = [...new Set([...m.dueNeeds.map(n => items.find(q => q.concept === n.concept)?.domain),
    ...p.focus,...m.weak.map(w => w.key),...gaps.map(x => x.key)])].filter((k): k is Domain => !!k && items.some(i => i.domain === k))
  return { active, minutes, remaining, upcoming, goal, left: Math.max(0,goal-m.today), priority,
    caseDue: m.complete < m.caseCount && cap >= 6 && m.today === 0 && active && m.dueNeeds.length === 0 }
}

// Only an eligible aggregate can enter this function. The local app never pools learner records.
export interface Sample {
  version: number
  first: boolean
  fraction: number | null
  options: string[]
  ms: number
  rest: number
  learner: string
}
export function itemAnalysis(q: Item, rows: Sample[]) {
  const sample = rows.filter(x => x.version === q.version)
  const initial = [...new Map(sample.filter(x => x.first).map(r => [r.learner,r])).values()]
  const valid = initial.filter(x => x.fraction !== null)
  if (q.status !== 'published' || valid.length < 30) return null
  const counts: Record<string,number> = Object.create(null)
  for (const r of valid) for (const op of new Set(r.options)) counts[op] = (counts[op] ?? 0)+1
  const avg = (a: number[]) => a.reduce((s,n) => s+n,0)/a.length
  const mean = avg(valid.map(r => r.fraction!)), rest = avg(valid.map(r => r.rest))
  const dev = valid.map(x => x.fraction!-mean), other = valid.map(x => x.rest-rest)
  const scale = Math.sqrt(dev.reduce((n,x) => n+x*x,0)*other.reduce((n,x) => n+x*x,0))
  const repeated = sample.filter(r => !r.first && r.fraction !== null)
  const pairs = valid.map(x => {
    const again = repeated.find(r => r.learner === x.learner)
    return again ? again.fraction!-x.fraction! : null
  }).filter((v): v is number => v !== null)
  const times = valid.map(x => x.ms).sort((a,b) => a-b)
  return { version: q.version, learners: initial.length, scored: valid.length, responses: sample.length, mean,
    omissions: initial.length-valid.length, counts, median: median(times), p90: times[Math.ceil(times.length*0.9)-1],
    repeatChange: pairs.length >= 30 ? avg(pairs) : null, pairs: pairs.length,
    discrimination: valid.length >= 100 && scale ? dev.reduce((n,x,i) => n+x*other[i],0)/scale : null }
}
export const groupPoints = (a: Attempt[], field: keyof Pick<Presentation,'format'|'step'>, value: string) =>
  points(a.filter(x => x[field] === value))
