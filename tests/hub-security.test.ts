import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import vm from 'node:vm'
import test from 'node:test'
import { getCatalog, serializeBank } from '../lib/hub/catalog'

const window = {}
const runtime = vm.createContext({ window })
vm.runInContext('Object.defineProperty(globalThis, "ME3", { get: () => window.ME3 })', runtime)
vm.runInContext(fs.readFileSync('public/players/common.js', 'utf8'), runtime)
const engine = (window as { ME3?: any }).ME3

test('rationale HTML keeps only attribute-free formatting tags', () => {
  const payloads = [
    '<img src=x onerror=alert(1)>',
    '<script>alert(1)</script>',
    '<b onclick="alert(1)">x</b>',
    '<a href="javascript:alert(1)">x</a>',
    '<svg onload=alert(1)>',
    '<iframe src="https://example.com"></iframe>',
    '<p style="background:url(javascript:alert(1))">x</p>',
  ]
  for (const p of payloads) {
    const html = engine.rationaleHTML(p)
    assert.doesNotMatch(html, /<(?!\/?(?:b|strong|i|em|ul|ol|li|p|sub|sup)>|br\s*\/?>)[a-z]/i, p)
    assert.doesNotMatch(html, /<[^>]*\s(on\w+|href|src|style)=/i, p)
  }
  assert.equal(engine.rationaleHTML('<b>Bold</b> and <em>em</em><br>'), '<b>Bold</b> and <em>em</em><br>')
  assert.equal(engine.esc(`<"'&>`), '&lt;&quot;&#39;&amp;&gt;')
})

test('inline bank JSON cannot close its script tag', () => {
  const out = serializeBank({ text: '</script><script>alert(1)</script>', ls: '  ' })
  assert.ok(!out.includes('<'))
  assert.ok(!out.includes(' ') && !out.includes(' '))
  assert.deepEqual(JSON.parse(out), { text: '</script><script>alert(1)</script>', ls: '  ' })
})

test('the demo course is absent without the test flag', () => {
  assert.notEqual(process.env.NEXT_PUBLIC_TEST_BUILD, '1')
  assert.ok(!getCatalog().classes.some((c) => c.slug === 'demo-course'))
})

const testCatalog = (env: Record<string, string>) => {
  const code = "import('./lib/hub/catalog.ts').then(m => { const c = m.getCatalog().classes; const d = c.find(x => x.slug === 'demo-course'); const b = m.getPlayerBank('demo-course', 'demo-exam', 'exam'); const t = m.getPlayerBank('demo-course', 'demo-exam', 'terms'); console.log(JSON.stringify({ classes: c.length, slugs: c.map(x => x.slug), demo: d && d.exams.map(e => [e.hasExam, e.hasTerms]), items: b && Object.values(b.exam).flat().length, cards: t && t.flashcards.length })) })"
  const out = execFileSync(process.execPath, ['--import', 'tsx', '-e', code], {
    env: { ...process.env, ...env },
    encoding: 'utf8',
  })
  return JSON.parse(out.trim().split('\n').pop()!)
}

test('a test build shows only the demo course by default', () => {
  const r = testCatalog({ NEXT_PUBLIC_TEST_BUILD: '1' })
  assert.deepEqual(r.slugs, ['demo-course'])
  assert.deepEqual(r.demo, [[true, true]])
  assert.equal(r.items, 25)
  assert.equal(r.cards, 25)
})

test('TEST_DATASET=full adds the real hub content to a test build', () => {
  const r = testCatalog({ NEXT_PUBLIC_TEST_BUILD: '1', TEST_DATASET: 'full' })
  assert.equal(r.classes, 12)
  assert.deepEqual(r.demo, [[true, true]])
})

test('TEST_DATASET alone never adds the demo to a production build', () => {
  const r = testCatalog({ NEXT_PUBLIC_TEST_BUILD: '', TEST_DATASET: 'demo' })
  assert.equal(r.classes, 11)
  assert.ok(!r.slugs.includes('demo-course'))
})

test('demo exam spreads answers and keeps option lengths close', () => {
  const bank = JSON.parse(fs.readFileSync('fixtures/demo/demo-course/demo-exam.exam.json', 'utf8'))
  const { mcq, sata, bowtie } = bank.exam
  assert.equal(mcq.length + sata.length + bowtie.length, 25)
  assert.equal(bowtie.length, 1)
  const letters: Record<string, number> = {}
  for (const q of mcq) letters[q.displayLetter] = (letters[q.displayLetter] ?? 0) + 1
  for (const l of 'ABCD') assert.ok(letters[l] >= 4 && letters[l] <= 5, `${l}: ${letters[l]}`)
  for (const q of mcq) {
    const lens = q.options.map((o: { text: string }) => o.text.length)
    assert.ok(Math.max(...lens) - Math.min(...lens) <= 5, q.id)
  }
  const terms = JSON.parse(fs.readFileSync('fixtures/demo/demo-course/demo-exam.terms.json', 'utf8'))
  assert.equal(terms.flashcards.length, 25)
})
