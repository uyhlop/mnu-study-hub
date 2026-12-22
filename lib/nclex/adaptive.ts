import { domains, keys } from './blueprint'
import { random } from './select'
import type { Item } from './schema'
import type { Attempt, Study } from './state'

// Question-by-question selection. Item levels are provisional labels, not calibrated difficulties,
// so the running estimate only steers the next question. Never show it as a score.
export const lengths = [15,25,50,85,100,150]
export const bands = ['Easier','Middle','Harder'] as const
const rated = { Introductory:-1, Intermediate:0, Advanced:1 }
const thinking = { Apply:-0.5, Analyze:0, Evaluate:0.5 }
const id = (q: Pick<Item,'id'|'version'>) => q.id+'@'+q.version

export function level(q: Item) {
  // Format is left out on purpose. Counting it would hide whole formats from a student who is struggling.
  return q.difficulty ? rated[q.difficulty] : thinking[q.cognitiveLevel]
}
export function band(q: Item) { const v = level(q); return bands[v < -0.25 ? 0 : v > 0.25 ? 2 : 1] }

/** Posterior mean on a coarse grid with a standard normal prior. Partial credit counts as a fraction. */
export function estimate(rows: { level: number, credit: number }[]) {
  let sum = 0, total = 0
  for (let i=-30;i<=30;i++) {
    const t = i/10
    let log = -t*t/2
    for (const r of rows) {
      const p = 1/(1+Math.exp(r.level-t))
      log += r.credit*Math.log(p)+(1-r.credit)*Math.log(1-p)
    }
    const w = Math.exp(log)
    sum += w*t
    total += w
  }
  return total ? sum/total : 0
}

const complete = (bank: Item[]) => [...new Set(bank.flatMap(q => q.caseId ? [q.caseId] : []))]
  .filter(c => bank.filter(q => q.caseId===c).length===6)
const caseCount = (bank: Item[], target: number) => Math.min(complete(bank).length,target>=85 ? 3 : target>=50 ? 1 : 0)
export function available(bank: Item[]) {
  const alone = bank.filter(q => !q.caseId).length
  return lengths.filter(n => alone+6*caseCount(bank,n) >= n)
}

/** Next item for an adaptive round, or null when the bank has nothing new to offer. */
export function nextItem(bank: Item[], s: Study, order: string[], session: string, target: number, seed: number): Item | null {
  const byRef = new Map(bank.map(q => [id(q),q]))
  const given = order.flatMap(k => byRef.get(k) ?? [])
  const rng = random(seed)
  const last = given.at(-1)
  // A case stays whole and in sequence.
  if (last?.caseId) {
    const block = bank.filter(q => q.caseId===last.caseId)
    const following = block[block.findIndex(q => q.id===last.id)+1]
    if (following) return following
  }
  const seen = new Set(s.views.map(v => v.id))
  const started = new Set(given.flatMap(q => q.caseId ? [q.caseId] : []))
  const planned = caseCount(bank,target)
  if (started.size<planned && target-order.length>=6 && order.length>=Math.round((started.size+1)*target/(planned+1))-3) {
    const open = complete(bank).filter(c => !started.has(c))
    const unseen = open.filter(c => !bank.some(q => q.caseId===c && seen.has(q.id)))
    const pool = unseen.length ? unseen : open
    const pick = pool[Math.floor(rng()*pool.length)]
    return bank.find(q => q.caseId===pick)!
  }
  const used = new Set(given.map(q => q.id))
  const concepts = new Set(given.map(q => q.concept))
  let pool = bank.filter(q => !q.caseId && !used.has(q.id))
  if (!pool.length) return null
  const gap = (k: typeof keys[number]) => (order.length+1)*domains[k][1]/100-given.filter(q => q.domain===k).length
  const area = keys.filter(k => pool.some(q => q.domain===k)).sort((a,b) => gap(b)-gap(a))[0]
  pool = pool.filter(q => q.domain===area)
  const fresh = pool.filter(q => !concepts.has(q.concept))
  if (fresh.length) pool = fresh
  const at = estimate(s.attempts.filter((a: Attempt) => a.session===session).flatMap(a => {
    const q = byRef.get(a.id+'@'+a.version)
    return q ? [{ level:level(q), credit:a.earned/a.max }] : []
  }))
  return pool.map(q => ({ q, rank:Math.abs(level(q)-at)+0.6*Number(seen.has(q.id))+rng()*0.5 }))
    .sort((a,b) => a.rank-b.rank)[0].q
}
