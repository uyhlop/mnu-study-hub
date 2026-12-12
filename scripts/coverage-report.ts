/**
 * Curriculum coverage report.
 *
 *   npm run content:coverage
 *
 * Walks content/courses.json in curriculum order and, for each course, aggregates
 * its exam questions and deck cards (linked by the `course` field), counting
 * distinct topics (category) and flagging thin coverage:
 *   STUB  - fewer than STUB_MAX questions (placeholder / example content only)
 *   THIN  - below THIN_FILL of summed targetQuestions
 *   OK    - otherwise
 * Also lists "thin topics": categories with fewer than THIN_TOPIC questions.
 */

import { readdir, readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const STUB_MAX = 40
const THIN_FILL = 0.6
const THIN_TOPIC = 5

type Course = { slug: string; name: string }
type Curriculum = { years: Array<{ year: number; label: string; semesters: Array<{ semester: string; label: string; courses: Course[] }> }> }

async function loadAll(dir: string, key: 'questions' | 'cards') {
  const out: Array<{ course: string; targetQuestions: number; items: Array<{ category?: string }> }> = []
  let files: string[] = []
  try {
    files = (await readdir(dir)).filter((f) => f.endsWith('.json'))
  } catch {
    return out
  }
  for (const f of files) {
    const d = JSON.parse(await readFile(path.join(dir, f), 'utf8'))
    out.push({ course: d.course ?? '<none>', targetQuestions: d.targetQuestions ?? 0, items: Array.isArray(d[key]) ? d[key] : [] })
  }
  return out
}

function pad(s: string | number, n: number) {
  return String(s).padEnd(n)
}

async function main() {
  const curriculum: Curriculum = JSON.parse(await readFile(path.join(ROOT, 'content', 'courses.json'), 'utf8'))
  const exams = await loadAll(path.join(ROOT, 'content', 'exams'), 'questions')
  const decks = await loadAll(path.join(ROOT, 'content', 'decks'), 'cards')

  const summary: Record<string, string[]> = { STUB: [], THIN: [], OK: [] }

  for (const year of curriculum.years) {
    console.log(`\n${'='.repeat(72)}\n${year.label}\n${'='.repeat(72)}`)
    for (const sem of year.semesters) {
      console.log(`\n-- ${sem.label} --`)
      for (const course of sem.courses) {
        const cx = exams.filter((e) => e.course === course.slug)
        const cd = decks.filter((e) => e.course === course.slug)
        const questions = cx.flatMap((e) => e.items)
        const cards = cd.flatMap((e) => e.items)
        const target = cx.reduce((a, e) => a + e.targetQuestions, 0)

        const catCount = new Map<string, number>()
        for (const q of questions) {
          const c = q.category?.trim()
          if (c) catCount.set(c, (catCount.get(c) ?? 0) + 1)
        }
        const thinTopics = [...catCount.entries()].filter(([, n]) => n < THIN_TOPIC).map(([c]) => c)

        let status: 'STUB' | 'THIN' | 'OK'
        if (questions.length < STUB_MAX) status = 'STUB'
        else if (target > 0 && questions.length < target * THIN_FILL) status = 'THIN'
        else status = 'OK'
        summary[status].push(course.slug)

        console.log(
          `  [${pad(status, 4)}] ${pad(course.name, 42)} exams=${pad(cx.length, 2)} q=${pad(questions.length + (target ? '/' + target : ''), 8)} decks=${pad(cd.length, 2)} cards=${pad(cards.length, 4)} topics=${catCount.size}`,
        )
        if (thinTopics.length) {
          console.log(`         thin topics (<${THIN_TOPIC} q): ${thinTopics.slice(0, 12).join(', ')}${thinTopics.length > 12 ? ` (+${thinTopics.length - 12} more)` : ''}`)
        }
      }
    }
  }

  console.log(`\n${'='.repeat(72)}\nSUMMARY\n${'='.repeat(72)}`)
  console.log(`  STUB (< ${STUB_MAX} questions): ${summary.STUB.length ? summary.STUB.join(', ') : 'none'}`)
  console.log(`  THIN (< ${THIN_FILL * 100}% of target): ${summary.THIN.length ? summary.THIN.join(', ') : 'none'}`)
  console.log(`  OK: ${summary.OK.length ? summary.OK.join(', ') : 'none'}`)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
