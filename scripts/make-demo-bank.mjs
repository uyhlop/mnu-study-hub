import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

// The checked-in fixtures are the source of truth. Keep demo:generate as a read-only check.
const root = new URL('../fixtures/demo/', import.meta.url)
const read = (name) => JSON.parse(readFileSync(new URL(name, root), 'utf8'))
const { classes } = read('catalog.json')
assert.equal(classes.length, 1, 'Expected one demo course')
const [course] = classes
assert.equal(course.slug, 'demo-course')
assert.equal(course.exams.length, 1, 'Expected one demo exam')
const [entry] = course.exams
assert.equal(entry.slug, 'demo-exam')
const stem = course.slug + '/' + entry.slug
const exam = read(stem + '.exam.json')
const terms = read(stem + '.terms.json')
assert.equal(exam.id, stem)
assert.equal(terms.id, stem)
assert.equal(exam.schema, 'mnu-hub/exam@1')
assert.equal(terms.schema, 'mnu-hub/terms@1')
const { mcq, sata, bowtie } = exam.exam
const questions = Object.values(exam.exam).flat()
assert.equal(questions.length, 25)
assert.equal(mcq.length, 18)
assert.equal(sata.length, 6)
assert.equal(bowtie.length, 1)
assert.equal(terms.flashcards.length, 25)

const items = [...questions, ...terms.flashcards]
assert.equal(new Set(items.map((item) => item.id)).size, items.length, 'Duplicate demo item ID')
for (const [bank, bankItems] of [[exam, questions], [terms, terms.flashcards]]) {
  for (const item of bankItems) {
    assert.ok(item.sourceRefs?.length && item.sourceRefs.every((source) => bank.sources.includes(source)),
      'Missing or unregistered source for ' + item.id)
  }
}
console.log('Verified 25 nursing questions (18 MCQ, 6 SATA, 1 bowtie) and 25 flashcards. Fixtures left untouched.')
