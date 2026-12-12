// Vercel build entry. Production deploys build the real course content; every other
// deployment (previews) builds the demo-only test site. Same commit, same codebase.
import { spawnSync } from 'node:child_process'

const target = process.env.VERCEL_ENV === 'production' ? 'build' : 'build:test'
console.log(`vercel-build: VERCEL_ENV=${process.env.VERCEL_ENV ?? 'unset'}, running npm run ${target}`)
const r = spawnSync('npm', ['run', target], { stdio: 'inherit', shell: process.platform === 'win32' })
process.exit(r.status ?? 1)
