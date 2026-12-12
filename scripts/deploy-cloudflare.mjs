// Builds and (only with --confirm) uploads the hub to Cloudflare Pages by Direct Upload.
//   node scripts/deploy-cloudflare.mjs preview      -> private preview (demo data, noindex, behind Cloudflare Access)
//   node scripts/deploy-cloudflare.mjs production   -> production build of the same commit
// Without --confirm it only builds, checks out/build-info.json and prints the upload command.
// Both targets must come from the same clean, pushed commit. See docs/hosting-runbook.md.
import { execFileSync, spawnSync } from 'node:child_process'
import fs from 'node:fs'

const target = process.argv[2]
const confirm = process.argv.includes('--confirm')
const project = process.env.CF_PAGES_PROJECT || 'mnu-study-hub'
if (target !== 'preview' && target !== 'production') {
  console.error('Usage: node scripts/deploy-cloudflare.mjs <preview|production> [--confirm]')
  process.exit(2)
}

const git = (...a) => execFileSync('git', a, { encoding: 'utf8' }).trim()
const fail = (msg) => {
  console.error(`Stopped: ${msg}`)
  process.exit(1)
}

if (git('status', '--porcelain', '--untracked-files=no')) fail('the working tree has uncommitted changes.')
const head = git('rev-parse', 'HEAD')
const branch = git('rev-parse', '--abbrev-ref', 'HEAD')
let pushed = false
try {
  pushed = git('branch', '-r', '--contains', head).length > 0
} catch {}
if (!pushed) fail(`commit ${head} is not on any remote branch. Push it first so both deploys share one release commit.`)

const run = (cmd) => {
  const r = spawnSync(cmd, { stdio: 'inherit', shell: true })
  if (r.status !== 0) fail(`"${cmd}" exited with ${r.status}.`)
}
run(target === 'preview' ? 'npm run build:test' : 'npm run build')

const info = JSON.parse(fs.readFileSync('out/build-info.json', 'utf8'))
const want = target === 'preview' ? { mode: 'test', dataset: 'demo' } : { mode: 'production', dataset: 'production' }
for (const [k, v] of Object.entries(want)) if (info[k] !== v) fail(`build-info ${k} is ${info[k]}, expected ${v}.`)
if (info.commit !== head) fail(`build-info commit ${info.commit} does not match HEAD ${head}.`)
if (info.dirty) fail('build-info says the tree was dirty during the build.')
if (target === 'preview' && !fs.readFileSync('out/robots.txt', 'utf8').includes('Disallow: /')) fail('preview robots.txt is missing.')

// Cloudflare: a deploy to the project's production branch (main) is production, any other branch is a
// preview with a stable alias URL: https://preview.<project>.pages.dev
const cfBranch = target === 'preview' ? 'preview' : 'main'
const cmd = `npx --yes wrangler@4 pages deploy out --project-name=${project} --branch=${cfBranch} --commit-hash=${head} --commit-dirty=false`
console.log(`\nBuilt ${target} from ${branch} @ ${head}: ${JSON.stringify(info)}`)
if (!confirm) {
  console.log(`Dry run. Nothing was uploaded. To upload, rerun with --confirm, which runs:\n  ${cmd}`)
  process.exit(0)
}
run(cmd)
