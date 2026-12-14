import { domains, keys, type Domain } from './blueprint'
import { summarize } from './metrics'
import { due } from './fsrs'
import type { Item } from './schema'
import type { Study } from './state'

export const historyOptions = ['Mixed','Unused','Missed','Marked','Previously correct'] as const
export type Filters = { domains: Domain[], system: string, population: string, format: string, difficulty: string, history: typeof historyOptions[number] }
export const all: Filters = { domains: [], system: '', population: '', format: '', difficulty: '', history: 'Mixed' }
export function filter(items: Item[], s: Study, f: Filters) {
  const last = new Map(s.attempts.map(x => [x.id,x]))
  const seen = new Set(s.views.map(x => x.id))
  return items.filter(q => {
    if ((f.domains.length && !f.domains.includes(q.domain)) || (f.system && f.system !== q.system) ||
      (f.population && f.population !== q.population) || (f.format && q.type !== f.format) ||
      (f.difficulty && q.difficulty !== f.difficulty)) return false
    const row = last.get(q.id)
    switch (f.history) {
      case 'Unused': return !seen.has(q.id)
      case 'Marked': return s.marked.includes(q.id)
      case 'Missed': return !!row && row.earned < row.max
      case 'Previously correct': return !!row && row.earned === row.max
      default: return true
    }
  })
}

export function random(seed: number) {
  let x = seed >>> 0
  return () => { x = (Math.imul(x,1664525)+1013904223) >>> 0; return x/4294967296 }
}

export function select(items: Item[], s: Study, n: number, seed: number, adaptive: boolean, now: number) {
  const rng = random(seed)
  const m = summarize(s,items,now)
  const needs = new Set([...due(s.cards,now).map(x => x.concept), ...m.dueNeeds.map(x => x.concept)])
  const seen = new Set(s.views.map(x => x.id))
  const recent = new Set(s.attempts.slice(-12).filter(x => x.earned < x.max).map(x => x.concept))
  const candidates = items.filter(x => !x.caseId).map(q => {
    const area = m.areas.find(x => x.key === q.domain)!
    const weakness = (area.score.max-area.score.earned+1)/(area.score.max+2)
    const priority = weakness*1.2 + Number(needs.has(q.concept)) + 0.45*Number(recent.has(q.concept)) +
      0.55*Number(s.plan.focus.includes(q.domain)) + Math.min(0.45,Math.max(0,area.gap/10))
    return { q, weight: rng()*0.35+Number(!seen.has(q.id))*0.8 + (adaptive ? priority : 0) }
  })
  const taken: Item[] = []
  const counts = new Map(keys.map(k => [k,0]))
  while (taken.length < n && candidates.length) {
    const value = ({q,weight}: typeof candidates[number]) =>
      ((taken.length+1)*domains[q.domain][1]/100-counts.get(q.domain)!)*2 + weight
    const best = candidates.reduce((j,c,i) => value(c)>value(candidates[j]) ? i : j,0)
    const { q } = candidates.splice(best,1)[0]
    counts.set(q.domain,counts.get(q.domain)!+1)
    taken.push(q)
  }
  return taken
}

export function simulate(items: Item[], s: Study, n: number, seed: number, now: number) {
  const cases = [...new Set(items.flatMap(x => x.caseId ? [x.caseId] : []))]
  const rng = random(seed)
  const blocks: Item[][] = []
  while (cases.length && blocks.length < 3) {
    const id = cases.splice(Math.floor(rng()*cases.length),1)[0]
    const block = items.filter(x => x.caseId === id)
    if (block.length === 6) blocks.push(block)
  }
  if (blocks.length !== 3 || n < 18 || n > 150) return []
  // Reserve domain seats first. A domain with only judgment items must consume those seats
  // before we distribute optional judgment slots across the remaining domains.
  const seen = new Set(s.views.map(v => v.id))
  const seats = keys.map(k => {
    const pool = items.filter(q => !q.caseId && q.domain===k)
      .map(q => ({q,rank:Number(seen.has(q.id))+rng()})).sort((a,b) => a.rank-b.rank).map(x => x.q)
    return { gap:n*domains[k][1]/100-blocks.flat().filter(q => q.domain===k).length,
      count:0, cj:pool.filter(q => q.step), other:pool.filter(q => !q.step), quota:0 }
  })
  for (let i=0;i<n-18;i++) {
    const slot = seats.filter(x => x.count<x.cj.length+x.other.length).sort((a,b) => b.gap-a.gap)[0]
    if (!slot) return []
    slot.count++
    slot.gap--
  }
  for (const x of seats) x.quota=Math.max(0,x.count-x.other.length)
  let needed=Math.round(n/10)-seats.reduce((v,x) => v+x.quota,0)
  while (needed-- > 0) {
    const choice=seats.filter(x => x.quota<Math.min(x.cj.length,x.count))
      .sort((a,b) => (b.count*0.1-b.quota)-(a.count*0.1-a.quota))[0]
    if (!choice) break
    choice.quota++
  }
  const alone=seats.flatMap(x => [...x.cj.slice(0,x.quota),...x.other.slice(0,x.count-x.quota)])
  for (let i=alone.length-1;i>0;i--) {
    const j=Math.floor(rng()*(i+1))
    const tmp=alone[i]
    alone[i]=alone[j]
    alone[j]=tmp
  }
  const result: Item[] = []
  let used = 0
  for (const [i,b] of blocks.entries()) {
    const until = Math.round((i+1)*alone.length/4)
    result.push(...alone.slice(used,until),...b)
    used = until
  }
  return result.concat(alone.slice(used))
}
