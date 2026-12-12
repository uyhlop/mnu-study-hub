/**
 * Validate every exam/deck JSON file against the runtime content schema.
 * Exits non-zero when a file is malformed so CI blocks the merge.
 *
 *   npm run content:validate
 *
 * ERROR (fails CI):  invalid JSON, schema violation, duplicate question id.
 * WARN  (informational): duplicate deck terms (two cards sharing a front).
 */

import { readdir, readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { z } from 'zod'
import { examFileSchema, deckFileSchema } from '../lib/content/content-schema.ts'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

type Finding = { file: string; detail: string }

function formatZodError(err: z.ZodError): string {
  return err.issues.map((i) => `    ${i.path.join('.') || '(root)'}: ${i.message}`).join('\n')
}

async function validateDir(
  dir: string,
  schema: z.ZodTypeAny,
  itemKey: 'questions' | 'cards',
  idField: 'id' | 'term',
): Promise<{ errors: Finding[]; warnings: Finding[] }> {
  const errors: Finding[] = []
  const warnings: Finding[] = []
  let files: string[]
  try {
    files = (await readdir(dir)).filter((f) => f.endsWith('.json'))
  } catch {
    return { errors, warnings }
  }

  for (const file of files) {
    const rel = path.relative(ROOT, path.join(dir, file))
    let data: unknown
    try {
      data = JSON.parse(await readFile(path.join(dir, file), 'utf8'))
    } catch (e) {
      errors.push({ file: rel, detail: `    invalid JSON: ${(e as Error).message}` })
      continue
    }

    const result = schema.safeParse(data)
    if (!result.success) {
      errors.push({ file: rel, detail: formatZodError(result.error) })
      continue
    }

    const items = (data as Record<string, unknown>)[itemKey] as Array<Record<string, unknown>>
    const values = items.map((it) => it[idField]).filter(Boolean) as string[]
    const dupes = [...new Set(values.filter((v, i) => values.indexOf(v) !== i))]
    if (dupes.length) {
      const finding = { file: rel, detail: `    duplicate ${idField}(s): ${dupes.join(', ')}` }
      // Unique question ids are load-bearing (localStorage keys); duplicate deck
      // terms are only a content-quality smell.
      if (idField === 'id') errors.push(finding)
      else warnings.push(finding)
    }
  }
  return { errors, warnings }
}

async function main() {
  const results = [
    await validateDir(path.join(ROOT, 'content', 'exams'), examFileSchema, 'questions', 'id'),
    await validateDir(path.join(ROOT, 'content', 'decks'), deckFileSchema, 'cards', 'term'),
  ]
  const errors = results.flatMap((r) => r.errors)
  const warnings = results.flatMap((r) => r.warnings)

  for (const w of warnings) {
    console.warn(`WARN  ${w.file}\n${w.detail}\n`)
  }

  if (errors.length === 0) {
    console.log(`content OK: all exam/deck files valid.${warnings.length ? ` (${warnings.length} warning(s))` : ''}`)
    return
  }

  console.error(`content validation FAILED (${errors.length} file(s)):\n`)
  for (const e of errors) {
    console.error(`  ${e.file}\n${e.detail}\n`)
  }
  process.exit(1)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
