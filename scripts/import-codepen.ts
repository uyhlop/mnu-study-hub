/**
 * Convert a CodePen source (the self-contained HTML in docs/briefs/, or a raw .js
 * export) into a schema-valid exam or deck JSON file.
 *
 *   npm run content:import -- --pen docs/briefs/codepen-mh2-full.html \
 *     --meta meta.json --out content/exams/foo.json [--type auto|exam|deck] [--dry-run]
 *
 * The pen embeds its content as JS arrays:
 *   QUESTIONS  = [{ cat, n, q, opts:['A. ...'], correct:<idx|idx[]>, rationale, why_wrong }]  -> exam
 *   FLASHCARDS / DATA = [{ id?, cat, q, a, tip }]                                              -> deck
 *
 * This formalizes the previously-manual transcription: it strips the "A. " option
 * prefixes, normalizes categories (lib/content/normalize), generates stable ids,
 * applies defaults (difficulty=medium, source=author-original), folds why_wrong
 * into the rationale, and VALIDATES the result against the content schema before
 * writing. Editorial polish (==highlight== emphasis, per-question difficulty) stays
 * a manual follow-up. Input pens are trusted local files authored by the team.
 *
 * --meta is a JSON file supplying the file-level fields, e.g.:
 *   { "examId": "...", "examName": "...", "year": 2, "semester": "fall",
 *     "course": "pediatrics", "courseLabel": "Pediatric Nursing",
 *     "subject": "Pediatric Nursing", "targetQuestions": 100,
 *     "sourceUrl": "https://codepen.io/Ray-Kosgei/pen/XXXX" }
 *   Decks use "title" instead of examId/examName/targetQuestions.
 */

import { readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { normalizeCategory } from '../lib/content/normalize.ts'
import { examFileSchema, deckFileSchema } from '../lib/content/content-schema.ts'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`)
  return i !== -1 ? process.argv[i + 1] : undefined
}
const DRY = process.argv.includes('--dry-run')

// Extract `const NAME = [ ... ]` from pen source and evaluate the JS array literal.
// Input is a trusted local file, so Function-based evaluation is acceptable and
// correctly handles unquoted keys, single quotes, and trailing commas.
function extractArray(source: string, name: string): unknown[] | null {
  const start = source.indexOf(`const ${name}`)
  if (start === -1) return null
  const open = source.indexOf('[', start)
  if (open === -1) return null
  let depth = 0
  let inStr: string | null = null
  let esc = false
  for (let i = open; i < source.length; i++) {
    const ch = source[i]
    if (inStr) {
      if (esc) esc = false
      else if (ch === '\\') esc = true
      else if (ch === inStr) inStr = null
    } else if (ch === '"' || ch === "'" || ch === '`') {
      inStr = ch
    } else if (ch === '[') {
      depth++
    } else if (ch === ']') {
      depth--
      if (depth === 0) {
        const literal = source.slice(open, i + 1)
        // eslint-disable-next-line @typescript-eslint/no-implied-eval
        return new Function(`return (${literal})`)() as unknown[]
      }
    }
  }
  return null
}

function stripOptionPrefix(opt: string): string {
  return opt.replace(/^\s*[A-Za-z][.)]\s+/, '').trim()
}

type Meta = Record<string, unknown>

function buildExam(rows: Array<Record<string, unknown>>, meta: Meta) {
  const slug = String(meta.examId ?? path.basename(String(arg('out')), '.json'))
  const questions = rows.map((r, i) => {
    const opts = Array.isArray(r.opts) ? (r.opts as string[]).map(stripOptionPrefix) : undefined
    const rationale = [r.rationale, r.why_wrong ? `Why the others are wrong: ${r.why_wrong}` : '']
      .filter(Boolean)
      .join(' ')
      .trim()
    const correct = r.correct
    const isSata = Array.isArray(correct)
    return {
      id: `${slug}-q${i + 1}`,
      type: isSata ? 'sata' : 'mcq',
      category: normalizeCategory(String(r.cat ?? r.category ?? 'Other')),
      difficulty: (r.difficulty as string) ?? 'medium',
      stem: String(r.q ?? r.stem ?? '').trim(),
      options: opts,
      ...(isSata ? { correctIndices: correct } : { correctIndex: correct }),
      rationale,
      source: 'author-original',
    }
  })
  return { ...meta, questions }
}

function buildDeck(rows: Array<Record<string, unknown>>, meta: Meta) {
  const cards = rows.map((r) => {
    const card: Record<string, unknown> = {
      term: String(r.q ?? r.front ?? r.term ?? '').trim(),
      definition: String(r.a ?? r.back ?? r.definition ?? r.def ?? '').trim(),
      category: normalizeCategory(String(r.cat ?? r.category ?? 'Other')),
      source: 'author-original',
    }
    if (r.tip) card.tip = String(r.tip).trim()
    return card
  })
  return { ...meta, cards }
}

async function main() {
  const penPath = arg('pen')
  const outPath = arg('out')
  const metaPath = arg('meta')
  const forceType = (arg('type') ?? 'auto') as 'auto' | 'exam' | 'deck'
  if (!penPath || !outPath) {
    console.error('usage: --pen <file> --out <file> [--meta <file>] [--type auto|exam|deck] [--dry-run]')
    process.exit(2)
  }

  const source = await readFile(path.resolve(ROOT, penPath), 'utf8')
  const meta: Meta = metaPath ? JSON.parse(await readFile(path.resolve(ROOT, metaPath), 'utf8')) : {}

  const questions = extractArray(source, 'QUESTIONS')
  const cards = extractArray(source, 'FLASHCARDS') ?? extractArray(source, 'DATA')

  let kind: 'exam' | 'deck'
  if (forceType !== 'auto') kind = forceType
  else if (questions && questions.length) kind = 'exam'
  else if (cards && cards.length) kind = 'deck'
  else {
    console.error('could not find a QUESTIONS, FLASHCARDS, or DATA array in the pen')
    process.exit(1)
  }

  const rows = (kind === 'exam' ? questions : cards) as Array<Record<string, unknown>>
  const built = kind === 'exam' ? buildExam(rows, meta) : buildDeck(rows, meta)
  const schema = kind === 'exam' ? examFileSchema : deckFileSchema

  const result = schema.safeParse(built)
  if (!result.success) {
    console.error(`generated ${kind} JSON does NOT satisfy the schema:\n`)
    for (const iss of result.error.issues.slice(0, 20)) {
      console.error(`  ${iss.path.join('.') || '(root)'}: ${iss.message}`)
    }
    console.error('\nFix --meta fields or the pen, then re-run. Nothing written.')
    process.exit(1)
  }

  const cats = new Set(rows.map((r) => normalizeCategory(String(r.cat ?? r.category ?? 'Other'))))
  console.log(`parsed ${rows.length} ${kind === 'exam' ? 'questions' : 'cards'}, ${cats.size} topics: ${[...cats].join(', ')}`)

  if (DRY) {
    console.log(`\n[dry-run] would write ${outPath}. Preview of item 1:\n`)
    console.log(JSON.stringify((kind === 'exam' ? (built as any).questions : (built as any).cards)[0], null, 2))
    return
  }

  await writeFile(path.resolve(ROOT, outPath), JSON.stringify(built, null, 2), 'utf8')
  console.log(`wrote ${outPath}`)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
