export const day = 86400000
export const grades = ['Again', 'Hard', 'Good', 'Easy'] as const
export type Grade = typeof grades[number]
type Review = { at: number, grade: Grade, elapsed: number, dueAt: number, stability: number, difficulty: number }
export interface Card {
  id: string
  question: string | null
  concept: string | null
  front: string
  back: string
  state: 'new' | 'learning' | 'review' | 'relearning'
  suspended: boolean
  stability: number
  difficulty: number
  dueAt: number
  lastReviewedAt: number | null
  lapses: number
  history: Review[]
}

export function card(id: string, front: string, back: string, at: number, question: string | null = null, concept: string | null = null): Card {
  return { id, question, concept, front, back, dueAt: at, difficulty: 0, stability: 0, lastReviewedAt: null, suspended: false, state: 'new', lapses: 0, history: [] }
}

// Published FSRS-6 defaults. The review interval at target retention 0.90 equals stability in days.
const w = [0.212,1.2931,2.3065,8.2956,6.4133,0.8334,3.0194,0.001,1.8722,0.1666,0.796,1.4835,0.0614,0.2629,1.6483,0.6014,1.8729,0.5425,0.0912,0.0658,0.1542]
const initialD = (g: number) => w[4] - Math.exp(w[5]*(g-1)) + 1
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi,v))
export const recall = (days: number, s: number) => s <= 0 ? 0 : (1 + (0.9 ** (-1/w[20])-1)*Math.max(days,0)/s) ** -w[20]

export function schedule(c: Card, grade: Grade, at: number): Card {
  if (c.suspended || at < c.dueAt || !grades.includes(grade)) throw Error('Card is not due or invalid rating')
  const g = grades.indexOf(grade)+1
  const elapsed = c.lastReviewedAt === null ? 0 : Math.floor((at-c.lastReviewedAt)/day)
  const { stability: s, difficulty: d } = c
  const r = recall(elapsed,s)
  let stability = w[g-1]
  let difficulty = initialD(g)
  if (c.state !== 'new') {
    difficulty = w[7]*initialD(4) + (1-w[7])*(d-w[6]*(g-3)*(10-d)/9)
    if (!elapsed) {
      stability = s * Math.max(g >= 2 ? 1 : 0, Math.exp(w[17]*(g-3+w[18]))*s**-w[19])
    } else if (g === 1) {
      stability = Math.min(s/Math.exp(w[17]*w[18]), w[11]*d**-w[12]*((s+1)**w[13]-1)*Math.exp(w[14]*(1-r)))
    } else {
      const bonus = g === 2 ? w[15] : g === 4 ? w[16] : 1
      stability = s*(1+Math.exp(w[8])*(11-d)*s**-w[9]*Math.expm1(w[10]*(1-r))*bonus)
    }
  }
  stability = clamp(stability,0.001,36500)
  difficulty = clamp(difficulty,1,10)
  const lapse = g === 1 && c.state === 'review'
  const short = g === 1 || (g === 2 && c.state !== 'review')
  const state = !short ? 'review' : (lapse || c.state === 'relearning') ? 'relearning' : 'learning'
  const dueAt = at + (short ? (g === 1 ? 1 : 6)*60000 : Math.max(1,Math.round(stability))*day)
  const history = [...c.history, { at, grade, elapsed, stability, difficulty, dueAt }]
  return { ...c, history, lastReviewedAt: at, stability, difficulty, state, dueAt, lapses: c.lapses+Number(lapse) }
}
export const due = (cards: Card[], now: number) => cards.filter(c => !c.suspended && c.dueAt <= now).sort((a,b) => a.dueAt-b.dueAt)
