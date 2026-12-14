import type { Item, Chart, Group } from './schema'
import { steps } from './blueprint'

export type Response = number[][]
export function exhibits(chart: Chart, q: Item) {
  if (chart.id !== q.caseId || !q.step) return []
  return chart.entries.filter(e => e.step <= steps.indexOf(q.step!))
}
export function limit(q: Item, group: Group) {
  return group.count ?? (['multiple','highlight','order'].includes(q.type) ? group.options.length : 1)
}
export function ready(q: Item, answer: Response) {
  return answer.length === q.groups.length && q.groups.every((g,i) => {
    const a = answer[i]
    return Array.isArray(a) && a.length >= (q.type === 'order' ? g.options.length : g.count ?? 1) &&
      a.length <= limit(q,g) && new Set(a).size === a.length && a.every(n => Number.isInteger(n) && n >= 0 && n < g.options.length)
  })
}
export function score(q: Item, answer: Response) {
  if (!ready(q,answer)) throw Error('Invalid or incomplete answer')
  const hits = q.groups.map((g,i) => answer[i].filter(n => g.key.includes(n)).length)
  const exact = q.groups.map((g,i) => q.type === 'order' ? answer[i].join() === g.key.join() :
    hits[i] === g.key.length && answer[i].length === g.key.length)
  const sum = (v: number[]) => v.reduce((a,b) => a+b,0)
  const max = sum(q.groups.map(g => g.key.length))
  switch (q.policy) {
    case 'exact': return { earned: Number(exact.every(Boolean)), max: 1 }
    case 'plus-minus': return { earned: Math.max(0, 2*sum(hits)-sum(answer.map(a => a.length))), max }
    case 'zero-one': return { earned: sum(hits), max }
    case 'rationale': return { earned: exact[0] ? sum(hits.slice(1)) : 0, max: max-1 }
  }
}
