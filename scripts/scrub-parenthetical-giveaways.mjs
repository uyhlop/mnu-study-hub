import { readdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'

const EXAMS_DIR = path.join(process.cwd(), 'content', 'exams')

// Regex to catch meta-annotation parentheticals appended to options
const PARENTHETICAL_REGEX = /\s*\((?:not|less|a less|does not|would|lower|unrelated|incorrect|is not|lower priority|not first-line|not the priority|not indicated)[^)]*\)$/i

async function main() {
  const files = await readdir(EXAMS_DIR)
  const jsonFiles = files.filter((f) => f.endsWith('.json'))

  let totalScrubbed = 0
  let filesModified = 0

  for (const file of jsonFiles) {
    const filePath = path.join(EXAMS_DIR, file)
    const raw = await readFile(filePath, 'utf8')
    let parsed
    try {
      parsed = JSON.parse(raw)
    } catch {
      console.error(`Skipping invalid JSON: ${file}`)
      continue
    }

    if (!Array.isArray(parsed.questions)) continue

    let fileScrubbed = 0

    for (const q of parsed.questions) {
      if (Array.isArray(q.options)) {
        q.options = q.options.map((opt) => {
          if (typeof opt === 'string' && PARENTHETICAL_REGEX.test(opt)) {
            const cleaned = opt.replace(PARENTHETICAL_REGEX, '').trim()
            fileScrubbed++
            return cleaned
          }
          return opt
        })
      }
    }

    if (fileScrubbed > 0) {
      await writeFile(filePath, JSON.stringify(parsed, null, 2) + '\n', 'utf8')
      console.log(`[CLEANED] ${file}: scrubbed ${fileScrubbed} option giveaways`)
      totalScrubbed += fileScrubbed
      filesModified++
    }
  }

  console.log(`\nDone! Cleaned ${totalScrubbed} giveaway parentheticals across ${filesModified} exam files.`)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
