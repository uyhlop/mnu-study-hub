import fs from 'node:fs'
import path from 'node:path'
import { validateBank, validateUnreviewed, type Bank } from './schema'
import demo from '../../fixtures/nclex/standalone'

const load = (name: string) => JSON.parse(fs.readFileSync(path.join(process.cwd(),'content/nclex',name),'utf8'))
let production: Bank | undefined

/** Production serves signed-off items plus drafts that stay marked as drafts. Test builds serve the demo set. */
export function loadBank(preview: boolean) {
  if (preview) return validateBank(demo,false)
  if (!production) {
    const signed = validateBank(load('published.json'))
    const drafts = validateUnreviewed(load('unreviewed.json'))
    // Checks IDs and stems across both files, so a signed-off item must leave the draft file.
    production = validateBank({ version: 1, items: [...signed.items,...drafts.items], cases: [...signed.cases,...drafts.cases], videos: signed.videos },false)
  }
  return production
}

// The browser loads the bank in ordered parts. Joining them restores the order that cases depend on.
export const parts = 8
export function bankPart(preview: boolean, n: number): Bank {
  const b = loadBank(preview)
  const size = Math.ceil(b.items.length/parts)
  return { version: 1, items: b.items.slice(n*size,(n+1)*size), cases: n ? [] : b.cases, videos: n ? [] : b.videos }
}
