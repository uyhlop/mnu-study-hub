// Runs after `next build` (static export to out/).
// 1. Adds a per-page CSP <meta> that allows only the exact inline scripts on that page (SHA-256 hashes).
// 2. Writes out/_headers with the site-wide security headers Netlify serves.
// 3. Test builds: adds noindex headers and a disallow-all robots.txt. Demo-only test builds fail if
//    any real course page is in out/.
//    Production builds: fails if any demo/test-only data or passcode gate leaked into out/.
// 4. Writes out/build-info.json (mode, dataset, gate, commit) so a deploy can prove which commit and
//    which build it is. _headers uses the format both Netlify and Cloudflare Pages read.
import { execFileSync } from 'node:child_process'
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'

const OUT = path.join(process.cwd(), 'out')
const TEST = process.env.NEXT_PUBLIC_TEST_BUILD === '1'
const DATASET = !TEST ? 'production' : process.env.TEST_DATASET === 'full' ? 'full' : 'demo'
const GATE = TEST && process.env.TEST_GATE !== 'off' ? 'passcode' : 'none'

if (!fs.existsSync(OUT)) throw new Error('out/ not found. Run next build first.')

const files = []
const walk = (d) => {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name)
    if (e.isDirectory()) walk(p)
    else files.push(p)
  }
}
walk(OUT)

const INLINE = /<script(?![^>]*\ssrc=)([^>]*)>([\s\S]*?)<\/script>/gi
let pages = 0
let hashes = 0
for (const f of files.filter((p) => p.endsWith('.html'))) {
  let html = fs.readFileSync(f, 'utf8')
  if (html.includes('http-equiv="Content-Security-Policy"')) continue
  const set = new Set()
  for (const m of html.matchAll(INLINE)) {
    const type = /\stype=["']?([^"'\s>]+)/i.exec(m[1])?.[1]?.toLowerCase()
    if (type && type !== 'text/javascript' && type !== 'module') continue // JSON data blocks never execute
    set.add(`'sha256-${crypto.createHash('sha256').update(m[2], 'utf8').digest('base64')}'`)
  }
  const policy = `script-src 'self' ${[...set].join(' ')}; object-src 'none'; base-uri 'self'`
  if (!/<head>/i.test(html)) throw new Error(`No <head> in ${f}`)
  html = html.replace(/<head>/i, `<head><meta http-equiv="Content-Security-Policy" content="${policy}"/>`)
  fs.writeFileSync(f, html)
  pages++
  hashes += set.size
}

const csp = [
  "default-src 'self'",
  // Inline scripts are further limited to exact hashes by each page's CSP meta tag.
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com",
  "img-src 'self' data:",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  'upgrade-insecure-requests',
].join('; ')

const headers = [
  '/*',
  `  Content-Security-Policy: ${csp}`,
  '  X-Frame-Options: DENY',
  '  X-Content-Type-Options: nosniff',
  '  Referrer-Policy: strict-origin-when-cross-origin',
  '  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=()',
  '  Cross-Origin-Opener-Policy: same-origin',
  '  Strict-Transport-Security: max-age=31536000',
]
if (TEST) headers.push('  X-Robots-Tag: noindex, nofollow, noarchive', '  Cache-Control: no-store')
fs.writeFileSync(path.join(OUT, '_headers'), headers.join('\n') + '\n')

if (TEST) {
  fs.writeFileSync(path.join(OUT, 'robots.txt'), 'User-agent: *\nDisallow: /\n')
  if (DATASET === 'demo') {
    const classesDir = path.join(OUT, 'classes')
    const extra = fs.existsSync(classesDir) ? fs.readdirSync(classesDir).filter((d) => d !== 'demo-course') : []
    if (extra.length) throw new Error(`Demo-only test build contains real course pages: ${extra.join(', ')}`)
  }
} else {
  const leaks = ['demo-course', 'DEMO-MCQ', 'DEMO-FC', 'test-gate', 'mnu-test-unlock', 'Private test build',
    'sample-early-signs', 'sample-recovery', 'sample-speech', 'sample-headache', 'AI-assisted educational demo']
  const found = []
  for (const f of files) {
    if (!/\.(html|txt|js|json|css)$/.test(f)) continue
    const text = fs.readFileSync(f, 'utf8')
    for (const needle of leaks) if (text.includes(needle)) found.push(`${path.relative(OUT, f)}: ${needle}`)
  }
  if (found.length) throw new Error(`Test-only data found in production build:\n${found.join('\n')}`)
}

const git = (...a) => {
  try {
    return execFileSync('git', a, { encoding: 'utf8' }).trim()
  } catch {
    return null
  }
}
const commit = process.env.VERCEL_GIT_COMMIT_SHA || process.env.CF_PAGES_COMMIT_SHA || process.env.COMMIT_REF || git('rev-parse', 'HEAD')
const dirty = git('status', '--porcelain', '--untracked-files=no')
const info = { mode: TEST ? 'test' : 'production', dataset: DATASET, gate: GATE, commit, dirty: dirty === null ? null : dirty.length > 0 }
fs.writeFileSync(path.join(OUT, 'build-info.json'), JSON.stringify(info, null, 2) + '\n')

console.log(`postbuild: ${TEST ? 'TEST' : 'production'} build, CSP meta on ${pages} pages (${hashes} inline script hashes), _headers written${TEST ? ', robots.txt disallow-all' : ', no test-only data found'}.`)
