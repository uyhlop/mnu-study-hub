import { keys } from './blueprint'
import { topics } from './topics'
import type { Item } from './schema'

const common = new Set('the and for with that this from what which should nurse client clients does are was has have not who when how after before into their they your you his her its about'.split(' '))
function terms(q: Item) {
  const keyed = q.groups.flatMap(g => g.key.map(n => g.options[n].text))
  const words = [q.stem,...keyed].join(' ').toLowerCase().match(/[a-z0-9]{3,}/g) ?? []
  return new Set(words.filter(w => !common.has(w)))
}
function overlap(a: Set<string>, b: Set<string>) {
  let shared = 0
  for (const w of a) if (b.has(w)) shared++
  return shared/(a.size+b.size-shared || 1)
}
export const similarity = (a: Item, b: Item) => overlap(terms(a),terms(b))

export function audit(items: Item[], threshold = 0.5) {
  const words = items.map(terms)
  const pairs: { a: string, b: string, score: number }[] = []
  for (let i=0;i<items.length;i++) for (let j=i+1;j<items.length;j++) {
    const score = overlap(words[i],words[j])
    if (score >= threshold) pairs.push({ a:items[i].id, b:items[j].id, score })
  }
  const singles = items.filter(q => q.type==='single')
  const positions: number[] = []
  let longest = 0
  for (const { groups:[g] } of singles) {
    positions[g.key[0]] = (positions[g.key[0]] ?? 0)+1
    if (g.options.every((o,i) => i===g.key[0] || o.text.length < g.options[g.key[0]].text.length)) longest++
  }
  return {
    topics: keys.flatMap(domain => topics[domain].map(topic => ({ domain, topic, count:items.filter(q => q.domain===domain && q.subcategory===topic).length }))),
    unmapped: items.filter(q => !topics[q.domain].includes(q.subcategory)).map(q => q.id),
    pairs: pairs.sort((a,b) => b.score-a.score), positions: Array.from(positions,n => n ?? 0), longest,
  }
}
