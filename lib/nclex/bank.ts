import fs from 'node:fs'
import path from 'node:path'
import { validateBank } from './schema'
import demo from '../../fixtures/nclex/standalone'

export function loadBank(preview: boolean) {
  const published = validateBank(JSON.parse(fs.readFileSync(path.join(process.cwd(),'content/nclex/published.json'),'utf8')))
  return preview ? validateBank(demo,false) : published
}
