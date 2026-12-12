import { test } from 'node:test'
import assert from 'node:assert/strict'
import { bestScore, countdownText, daysUntil, formatStudied, sortByDate, tackleFirst } from '../lib/hub/tracker'

const now = new Date(2026, 10, 22, 15, 0)
const exams = [
  { id: 'a/past', title: 'Past', examDate: '2026-11-01' },
  { id: 'a/none', title: 'No date', examDate: null },
  { id: 'a/later', title: 'Later', examDate: '2026-12-10' },
  { id: 'a/soon', title: 'Soon', examDate: '2026-11-25' },
  { id: 'a/today', title: 'Today', examDate: '2026-11-22' },
]

test('countdown text', () => {
  assert.equal(countdownText(daysUntil('2026-11-22', now)), 'Today')
  assert.equal(countdownText(daysUntil('2026-11-23', now)), 'Tomorrow')
  assert.equal(countdownText(daysUntil('2026-11-28', now)), 'In 6 days')
  assert.equal(countdownText(daysUntil('2026-11-01', now)), 'Review anytime')
  assert.equal(countdownText(daysUntil(null, now)), 'Review anytime')
})

test('sorts nearest upcoming first, past and undated last', () => {
  assert.deepEqual(
    sortByDate(exams, now).map((e) => e.id),
    ['a/today', 'a/soon', 'a/later', 'a/none', 'a/past'],
  )
})

test('tackle first favors soon exams with low or no scores', () => {
  const p = { 'a/today': { practiceBest: 95 }, 'a/soon': { practiceBest: 40, termsBest: 55 } }
  assert.equal(bestScore(p, 'a/soon'), 55)
  assert.deepEqual(
    tackleFirst(exams, p, now).map((e) => e.id),
    ['a/soon', 'a/later'],
  )
})

test('last studied text', () => {
  assert.equal(formatStudied(undefined, now), 'Not started')
  assert.equal(formatStudied(new Date(2026, 10, 22, 8).toISOString(), now), 'Studied today')
  assert.equal(formatStudied(new Date(2026, 10, 19, 8).toISOString(), now), 'Studied 3 days ago')
})

test('month queue follows the syllabus month the student picks', async () => {
  const { monthQueue, termOfMonth, parseMonth, examMonth } = await import('../lib/hub/tracker')
  const list = [
    { title: 'Pharm 1', examDate: '2026-01-21' },
    { title: 'Pharm 2', examDate: '2026-02-02' },
    { title: 'HR1 1', examDate: '2026-02-02' },
    { title: 'MH 1', examDate: '2026-02-03' },
    { title: 'Pharm 3', examDate: '2026-02-18' },
    { title: 'HR1 2', examDate: '2026-02-25' },
    { title: 'MH 2', examDate: '2026-03-10' },
    { title: 'MH 3', examDate: '2026-04-21' },
    { title: 'HR2 1', examDate: '2026-09-16' },
    { title: 'Mat 3', examDate: '2026-11-30' },
    { title: 'Fund', examDate: null },
  ]
  const q = monthQueue(list, 2)
  const t = (a: { title: string }[]) => a.map((e) => e.title)
  assert.deepEqual(t(q.thisMonth), ['HR1 1', 'Pharm 2', 'MH 1', 'Pharm 3', 'HR1 2'])
  assert.deepEqual(t(q.nextMonth), ['MH 2'])
  assert.deepEqual(t(q.laterThisTerm), ['MH 3'])
  assert.deepEqual(t(q.earlierThisTerm), ['Pharm 1'])
  assert.deepEqual(t(q.otherTerms), ['HR2 1', 'Mat 3'])
  assert.deepEqual(t(q.undated), ['Fund'])
  // Fall: spring courses drop to other terms, starting with next January.
  const f = monthQueue(list, 11)
  assert.deepEqual(t(f.thisMonth), ['Mat 3'])
  assert.deepEqual(t(f.earlierThisTerm), ['HR2 1'])
  assert.equal(t(f.otherTerms)[0], 'Pharm 1')
  // December rolls into January.
  assert.deepEqual(t(monthQueue(list, 12).nextMonth), ['Pharm 1'])
  assert.equal(termOfMonth(5), 'spring')
  assert.equal(termOfMonth(7), 'summer')
  assert.equal(termOfMonth(8), 'fall')
  assert.equal(parseMonth('3'), 3)
  assert.equal(parseMonth('13'), null)
  assert.equal(parseMonth('<script>'), null)
  assert.equal(examMonth('bad'), null)
})
