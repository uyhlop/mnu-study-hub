import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
import test from 'node:test'
import { getCatalog, getPlayerBank, serializeBank } from '../lib/hub/catalog'
import { countdownText, daysUntil } from '../lib/hub/tracker'

const window = {}
const runtime = vm.createContext({ window })
vm.runInContext('Object.defineProperty(globalThis, "ME3", { get: () => window.ME3 })', runtime)
vm.runInContext(fs.readFileSync('public/players/common.js', 'utf8'), runtime)
const engine = (window as {ME3?: any}).ME3
const source = JSON.parse(fs.readFileSync('content/hub/catalog.json', 'utf8'))

test('the catalog exposes every real entry and bank, with dates and notices', () => {
  const classes = getCatalog().classes
  const exams = classes.flatMap(c => c.exams)
  assert.equal(classes.length, 11)
  assert.equal(exams.length, 45)
  for (const entry of source) {
    const exam = exams.find(e => e.id === entry.classSlug + '/' + entry.examSlug)
    assert.ok(exam)
    assert.equal(exam.title, entry.exam)
    assert.equal(exam.examDate, entry.examDate)
    assert.equal(exam.status, entry.status)
    assert.equal(exam.hasExam, !!entry.files.exam)
    assert.equal(exam.hasTerms, !!entry.files.terms)
    for (const kind of ['exam', 'terms'] as const) {
      if (!entry.files[kind]) continue
      const bank: any = getPlayerBank(entry.classSlug, entry.examSlug, kind)
      const original = JSON.parse(fs.readFileSync(entry.files[kind], 'utf8'))
      assert.equal(bank.hub.notice, entry.disclaimer)
      assert.deepEqual(bank[kind === 'exam' ? 'exam' : 'quiz'], original[kind === 'exam' ? 'exam' : 'quiz'])
      assert.deepEqual(bank.flashcards, original.flashcards)
      assert.deepEqual(bank.matching, original.matching)
    }
  }
  const maternal = exams.find(e => e.id === 'maternal-health/exam-3')!
  assert.equal(countdownText(daysUntil(maternal.examDate, new Date(2026, 10, 23))), 'In 7 days')
})

test('every real question can be graded and its answer and score survive export', () => {
  const types = new Set()
  for (const entry of source) {
    for (const kind of ['exam', 'terms'] as const) {
      if (!entry.files[kind]) continue
      const bank = engine.hubPrepare(getPlayerBank(entry.classSlug, entry.examSlug, kind))
      const mode = kind === 'exam' ? 'exam' : 'quiz'
      const items = engine.flatten(bank)
      if (!items.length) continue
      const state = engine.freshState(bank)
      state.activeMode = mode
      state.sessions[mode] = engine.newSession(mode, items.map((item: any) => item.id))
      for (const item of items) {
        types.add(item.type)
        const answer = item.type === 'NUMERIC' ? [String(item.answer)]
          : item.type === 'FILL' ? [item.acceptedAnswers[0].toUpperCase()]
          : item.type === 'MATCH' ? item.premises.map((p: any) => p.correctOptionId)
          : item.correctOptionIds ?? [item.correctOptionId]
        assert.equal(engine.commit(state, item, answer, mode === 'quiz' ? 'quizActiveMissed' : 'activeMissed').outcome, true, item.id)
        assert.match(engine.feedbackHTML(item, true, answer), /Correct/)
      }
      const restored = engine.importState(bank, engine.exportState(bank, state))
      assert.equal(engine.scoreSession(restored, mode).pctFull, 100)
    }
  }
  assert.deepEqual([...types].sort(), ['BOWTIE', 'FILL', 'MATCH', 'MCQ', 'NUMERIC', 'SATA'])
})

test('written and positional grading reject unsupported answers', () => {
  assert.equal(engine.grade({ type: 'NUMERIC', answer: 1 }, ['1.0']), true)
  for (const wrong of ['1.01', '1e0', '0x1', '1 mg', '']) {
    assert.equal(engine.grade({ type: 'NUMERIC', answer: 1 }, [wrong]), false)
  }
  assert.equal(engine.grade({ type: 'FILL', acceptedAnswers: ['Two words'] }, ['  TWO   WORDS ']), true)
  const match = { type: 'MATCH', premises: [{ correctOptionId: 'a' }, { correctOptionId: 'b' }] }
  assert.equal(engine.grade(match, ['b', 'a']), false)
})

test('rationales retain basic formatting while escaping active markup', () => {
  const input = '<strong>Read</strong><img src=x onerror=x><a href="javascript:x">more</a></script>'
  const html = engine.rationaleHTML(input)
  assert.match(html, /<strong>Read<\/strong>/)
  assert.doesNotMatch(html, /<img|<a href|<\/script/)
  assert.ok(!serializeBank({ rationale: input }).includes('<'))
})

test('matching order cannot reveal the full key and survives progress export', () => {
  for (const [classSlug, examSlug, ids] of [
    ['mental-health', 'exam-2', ['MH-EXAM-2-MATCH-001', 'MH-EXAM-2-MATCH-002']],
    ['health-restoration-1', 'exam-3', ['HR1-EXAM-3-MATCH-003']],
  ] as const) {
    const bank = engine.hubPrepare(getPlayerBank(classSlug, examSlug, 'exam'))
    const state = engine.freshState(bank)
    state.sessions.exam = engine.newSession('exam', ids)
    for (const id of ids) {
      const session = state.sessions.exam
      const item = engine.indexById(bank)[id]
      const diagonal = item.options.map((option: any) => option.id)
      assert.equal(engine.grade(item, diagonal.slice(0, item.premises.length)), true)
      session.matchChoices = { ...session.matchChoices, [id]: diagonal }
      const shuffle = engine.shuffle
      let order
      try {
        engine.shuffle = (options: string[]) => options.slice()
        order = engine.matchChoiceOrder(session, item)
      } finally {
        engine.shuffle = shuffle
      }
      assert.deepEqual(Array.from(order).sort(), diagonal.slice().sort())
      assert.equal(engine.grade(item, order.slice(0, item.premises.length)), false)
      const resumed = engine.importState(bank, engine.exportState(bank, state))
      assert.deepEqual(Array.from(engine.matchChoiceOrder(resumed.sessions.exam, item)), Array.from(order))
      assert.equal(engine.commit(state, item, diagonal.slice(0, item.premises.length)).outcome, true)
    }
  }
})

test('written and partial matching drafts survive without being graded', () => {
  const bank = engine.hubPrepare(getPlayerBank('mental-health', 'exam-2', 'exam'))
  const index = engine.indexById(bank)
  const fill = index['MH-EXAM-2-FILL-001']
  const match = index['MH-EXAM-2-MATCH-002']
  const state = engine.freshState(bank)
  const session = state.sessions.exam = engine.newSession('exam', [fill.id, match.id])
  const partial = match.premises.map((_: unknown, i: number) => i === 1 ? match.options[0].id : '')
  session.responses[fill.id] = ['  Unsubmitted text  ']
  session.responses[match.id] = partial
  assert.equal(engine.commit(state, match, partial).ok, false)
  const resumed = engine.importState(bank, engine.exportState(bank, state))
  assert.deepEqual(Array.from(resumed.sessions.exam.responses[fill.id]), ['  Unsubmitted text  '])
  assert.deepEqual(Array.from(resumed.sessions.exam.responses[match.id]), partial)
  assert.equal(engine.scoreSession(resumed, 'exam').graded, 0)
  assert.equal(Object.keys(resumed.performance).length, 0)
})

test('card quizzes restore order, selected answers and current index from deck progress', () => {
  const bank = engine.hubPrepare(getPlayerBank('maternal-health', 'exam-3', 'terms'))
  const state = engine.freshState(bank)
  const [first, second, distractor] = bank.flashcards.map((card: { id: string }) => card.id)
  delete state.cardQuizzes
  const saved = () => engine.importState(bank, engine.exportState(bank, state))
  assert.equal(saved().cardQuizzes.def, null)
  state.cardQuizzes = { def: {
    kind: 'def', order: [first, second], index: 1,
    options: { [first]: [first, distractor], [second]: [distractor, second] },
    answers: { [second]: { picked: distractor, ok: true } },
  } }
  const quiz = saved().cardQuizzes.def
  assert.equal(quiz.index, 1)
  assert.deepEqual(Array.from(quiz.order), [first, second])
  assert.deepEqual(Array.from(quiz.options[second]), [distractor, second])
  assert.equal(quiz.answers[second].picked, distractor)
  assert.equal(quiz.answers[second].ok, false)
  state.cardQuizzes.def.order[0] = 'removed-card'
  state.flash.index = 1
  const recovered = saved()
  assert.equal(recovered.cardQuizzes.def, null)
  assert.equal(recovered.flash.index, 1)
  assert.equal(engine.freshState(bank).cardQuizzes.def, null)
})
