/**
 * Normalize the `category` field across every exam and deck JSON file.
 *
 *   npm run content:normalize            # dry run (report only)
 *   npm run content:normalize -- --write # apply in place
 *
 * Dry run prints:
 *   1. the global raw -> normalized mapping (only entries that actually change),
 *   2. within-file collisions being merged (the real filtering win),
 *   3. bare-number categories that carry no topic label (flagged, left as-is).
 * Nothing is written without --write. Original 2-space indentation and each file's
 * trailing-newline convention are preserved so diffs stay category-only.
 */

import { readdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { normalizeCategory, categoryKey } from '../lib/content/normalize.ts'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const DIRS: Array<{ dir: string; itemKey: 'questions' | 'cards' }> = [
  { dir: path.join(ROOT, 'content', 'exams'), itemKey: 'questions' },
  { dir: path.join(ROOT, 'content', 'decks'), itemKey: 'cards' },
]

const WRITE = process.argv.includes('--write')

type Item = { category?: string }

async function jsonFiles(dir: string): Promise<string[]> {
  const entries = await readdir(dir)
  return entries.filter((f) => f.endsWith('.json')).map((f) => path.join(dir, f))
}

async function main() {
  const globalMap = new Map<string, string>()
  const collisions: Array<{ file: string; into: string; from: string[] }> = []
  const bareNumbers = new Set<string>()
  let filesChanged = 0
  let itemsChanged = 0

  for (const { dir, itemKey } of DIRS) {
    let files: string[]
    try {
      files = await jsonFiles(dir)
    } catch {
      continue
    }

    for (const file of files) {
      const rawText = await readFile(file, 'utf8')
      const hadTrailingNewline = rawText.endsWith('\n')
      const data = JSON.parse(rawText)
      const items: Item[] = Array.isArray(data[itemKey]) ? data[itemKey] : []

      const keyToRaws = new Map<string, Set<string>>()
      let fileChanged = false

      for (const item of items) {
        const current = item.category
        if (typeof current !== 'string') continue
        const next = normalizeCategory(current)
        if (/^[0-9]+$/.test(current.trim())) bareNumbers.add(current.trim())

        if (current !== next) {
          globalMap.set(current, next)
          item.category = next
          itemsChanged += 1
          fileChanged = true
        }

        const k = categoryKey(current)
        if (!keyToRaws.has(k)) keyToRaws.set(k, new Set())
        keyToRaws.get(k)!.add(current)
      }

      for (const [, raws] of keyToRaws) {
        if (raws.size > 1) {
          collisions.push({
            file: path.relative(ROOT, file),
            into: normalizeCategory([...raws][0]),
            from: [...raws],
          })
        }
      }

      if (fileChanged) {
        filesChanged += 1
        if (WRITE) {
          const out = JSON.stringify(data, null, 2) + (hadTrailingNewline ? '\n' : '')
          await writeFile(file, out, 'utf8')
        }
      }
    }
  }

  const sortedMap = [...globalMap.entries()].sort((a, b) => a[0].localeCompare(b[0]))
  console.log(`\n=== category mapping (${sortedMap.length} distinct raw values change) ===`)
  for (const [from, to] of sortedMap) {
    console.log(`  ${JSON.stringify(from)}  ->  ${JSON.stringify(to)}`)
  }

  console.log(`\n=== within-file collisions merged (${collisions.length}) ===`)
  for (const c of collisions) {
    console.log(`  ${c.file}: [${c.from.map((x) => JSON.stringify(x)).join(', ')}]  ->  ${JSON.stringify(c.into)}`)
  }

  if (bareNumbers.size) {
    console.log(`\n=== FLAG: bare-number categories (no topic label, left as-is) ===`)
    console.log(`  ${[...bareNumbers].sort((a, b) => Number(a) - Number(b)).join(', ')}`)
  }

  console.log(
    `\n${WRITE ? 'WROTE' : 'DRY RUN'}: ${itemsChanged} items across ${filesChanged} files ${WRITE ? 'changed' : 'would change'}.` +
      (WRITE ? '' : '  Re-run with --write to apply.'),
  )
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
