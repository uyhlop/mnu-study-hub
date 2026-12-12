import fs from 'node:fs'
import path from 'node:path'
import { TITLE_OVERRIDES } from './program'
import { NOT_UPDATED_NOTICE, type ExamStatus, type HubCatalog, type HubClass, type HubExam } from './types'

// content/hub is written by the content pipeline. fixtures/hub holds the OB Exam 3 bank so the
// players work before that content lands. A content/hub entry wins over a fixture with the same slugs.
const ROOTS = [path.join(process.cwd(), 'content', 'hub'), path.join(process.cwd(), 'fixtures', 'hub')]

// Test-only demo course. Read only when NEXT_PUBLIC_TEST_BUILD=1, so a production build never sees it.
const DEMO_ROOT = path.join(process.cwd(), 'fixtures', 'demo')
export const isTestBuild = () => process.env.NEXT_PUBLIC_TEST_BUILD === '1'
// Test builds show only the demo course by default. TEST_DATASET=full adds the real hub content too.
export const testDataset = (): 'production' | 'demo' | 'full' =>
  !isTestBuild() ? 'production' : process.env.TEST_DATASET === 'full' ? 'full' : 'demo'
const bankRoots = () => ({ production: ROOTS, full: [...ROOTS, DEMO_ROOT], demo: [DEMO_ROOT] })[testDataset()]

type Raw = Record<string, unknown>

const str = (v: unknown): string | null => (typeof v === 'string' && v.trim() ? v.trim() : null)
const titleCase = (slug: string) => slug.split('-').map((w) => (w ? w[0].toUpperCase() + w.slice(1) : w)).join(' ')
const isDate = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v)

function readJson(file: string): unknown {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'))
  } catch {
    return null
  }
}

function bankFile(root: string, classSlug: string, examSlug: string, kind: 'exam' | 'terms') {
  const f = path.join(root, classSlug, `${examSlug}.${kind}.json`)
  return fs.existsSync(f) ? f : null
}

function findBankFile(classSlug: string, examSlug: string, kind: 'exam' | 'terms') {
  for (const root of bankRoots()) {
    const f = bankFile(root, classSlug, examSlug, kind)
    if (f) return f
  }
  return null
}

function toExam(classSlug: string, classTitle: string, e: Raw): HubExam | null {
  const slug = str(e.slug) ?? str(e.examSlug)
  if (!slug) return null
  const title = str(e.title) ?? str(e.examTitle) ?? str(e.exam) ?? titleCase(slug)
  const status: ExamStatus = e.status === 'aligned' || e.status === 'aligned-pending' ? e.status : 'not-updated'
  const hasExam = !!findBankFile(classSlug, slug, 'exam')
  const hasTerms = !!findBankFile(classSlug, slug, 'terms')
  const shortTitle = str(e.shortTitle) ?? title
  return {
    id: `${classSlug}/${slug}`,
    classSlug,
    classTitle,
    slug,
    title,
    shortTitle,
    examDate: isDate(e.examDate) ? e.examDate : null,
    status,
    hasExam,
    hasTerms,
    brandMark: str(e.brandMark) ?? initials(classTitle, shortTitle),
    brandSub: str(e.brandSub) ?? `${classTitle} · ${shortTitle}`,
    eyebrow: str(e.eyebrow) ?? `${classTitle} · ${shortTitle} / Practice`,
    termsTitle: str(e.termsTitle) ?? `${title} Terms`,
    sourceText: str(e.sourceText),
    ...counts(e.counts),
  }
}

function counts(raw: unknown): { questionCount: number | null; cardCount: number | null } {
  if (!raw || typeof raw !== 'object') return { questionCount: null, cardCount: null }
  const r = raw as Record<string, unknown>
  const n = (k: string) => (typeof r[k] === 'number' && Number.isFinite(r[k]) ? (r[k] as number) : 0)
  return {
    questionCount: ['mcq', 'sata', 'bowtie', 'match', 'fill', 'numeric'].reduce((s, k) => s + n(k), 0),
    cardCount: n('flashcards'),
  }
}

function initials(classTitle: string, shortTitle: string) {
  const c = classTitle.replace(/[^A-Za-z ]/g, '').split(/\s+/).filter(Boolean).map((w) => w[0]).join('').slice(0, 2).toUpperCase()
  const n = shortTitle.match(/\d+/)?.[0] ?? ''
  return (c + n).slice(0, 3) || 'MNU'
}

function normalizeCatalog(raw: unknown): HubClass[] {
  if (!raw || typeof raw !== 'object') return []
  const r = raw as Raw
  const out = new Map<string, HubClass>()
  const ensure = (slug: string, title: string | null, code: string | null) => {
    let c = out.get(slug)
    if (!c) {
      c = { slug, title: title ?? titleCase(slug), code, exams: [] }
      out.set(slug, c)
    }
    return c
  }
  if (Array.isArray(r.classes)) {
    for (const cRaw of r.classes as Raw[]) {
      const slug = str(cRaw?.slug) ?? str(cRaw?.classSlug)
      if (!slug) continue
      const c = ensure(slug, str(cRaw.title) ?? str(cRaw.classTitle), str(cRaw.code))
      for (const e of (Array.isArray(cRaw.exams) ? cRaw.exams : []) as Raw[]) {
        const ex = toExam(slug, c.title, e)
        if (ex) c.exams.push(ex)
      }
    }
  }
  const entries = Array.isArray(raw) ? raw : r.exams
  if (Array.isArray(entries)) {
    for (const e of entries as Raw[]) {
      const slug = str(e?.classSlug)
      if (!slug) continue
      const c = ensure(slug, str(e.classTitle) ?? str(e.class), str(e.classCode) ?? str(e.code))
      const ex = toExam(slug, c.title, e)
      if (ex) c.exams.push(ex)
    }
  }
  return Array.from(out.values())
}

function scanRoot(root: string): HubClass[] {
  if (!fs.existsSync(root)) return []
  const classes: HubClass[] = []
  for (const d of fs.readdirSync(root, { withFileTypes: true })) {
    if (!d.isDirectory()) continue
    const slugs = new Set<string>()
    for (const f of fs.readdirSync(path.join(root, d.name))) {
      const m = f.match(/^(.+)\.(exam|terms)\.json$/)
      if (m) slugs.add(m[1])
    }
    if (!slugs.size) continue
    const title = titleCase(d.name)
    classes.push({
      slug: d.name,
      title,
      code: null,
      exams: Array.from(slugs).map((s) => toExam(d.name, title, { slug: s })!).filter(Boolean),
    })
  }
  return classes
}

let cached: HubCatalog | null = null

// Numbered exams first (Exam 1 to the last), then the final, then everything else A to Z.
const examRank = (title: string): [number, number] => {
  const t = title.trim()
  const m = /^exam\s+(\d+)\b/i.exec(t)
  if (m) return [0, Number(m[1])]
  if (/^final\b/i.test(t)) return [1, 0]
  return [2, 0]
}

function byExamOrder(a: { title: string }, b: { title: string }) {
  const [ga, na] = examRank(a.title)
  const [gb, nb] = examRank(b.title)
  return ga - gb || na - nb || a.title.localeCompare(b.title, undefined, { numeric: true })
}

export function getCatalog(): HubCatalog {
  if (cached) return cached
  const merged = new Map<string, HubClass>()
  const realCatalog = normalizeCatalog(readJson(path.join(ROOTS[0], 'catalog.json')))
  const roots = testDataset() === 'demo' ? [] : realCatalog.length ? ROOTS.slice(0, 1) : ROOTS.slice().reverse()
  if (isTestBuild()) roots.push(DEMO_ROOT)
  for (const root of roots) {
    const listed = normalizeCatalog(readJson(path.join(root, 'catalog.json')))
    const scanned = scanRoot(root)
    for (const c of [...scanned, ...listed]) {
      const prev = merged.get(c.slug)
      if (!prev) {
        merged.set(c.slug, { ...c, exams: [...c.exams] })
        continue
      }
      prev.title = c.title
      prev.code = c.code ?? prev.code
      for (const e of c.exams) {
        const i = prev.exams.findIndex((x) => x.slug === e.slug)
        if (i >= 0) prev.exams[i] = e
        else prev.exams.push(e)
      }
    }
  }
  const classes = Array.from(merged.values())
    .map((c) => ({ ...c, title: TITLE_OVERRIDES[c.slug] ?? c.title }))
    .map((c) => ({ ...c, exams: c.exams.filter((e) => e.hasExam || e.hasTerms).map((e) => ({ ...e, classTitle: c.title })) }))
    .filter((c) => c.exams.length)
    .sort((a, b) => a.title.localeCompare(b.title))
  for (const c of classes) c.exams.sort(byExamOrder)
  cached = { classes }
  return cached
}

export function getClass(slug: string) {
  return getCatalog().classes.find((c) => c.slug === slug) ?? null
}

export function getExam(classSlug: string, examSlug: string) {
  return getClass(classSlug)?.exams.find((e) => e.slug === examSlug) ?? null
}

export const examHref = (e: Pick<HubExam, 'classSlug' | 'slug'>, kind: 'practice' | 'terms') =>
  `/classes/${e.classSlug}/${e.slug}/${kind}/`

export const classHref = (slug: string) => `/classes/${slug}/`

// Builds the JSON the players read from <script id="bank-inline">.
export function getPlayerBank(classSlug: string, examSlug: string, kind: 'exam' | 'terms') {
  const exam = getExam(classSlug, examSlug)
  const file = findBankFile(classSlug, examSlug, kind)
  if (!exam || !file) return null
  const bank = readJson(file) as Raw | null
  if (!bank) return null
  const suffix = kind === 'exam' ? 'practice' : 'terms'
  const meta = bank.passThrough ? (bank.meta as Raw | undefined) : undefined
  for (const key of ['deckId', 'storageKey', 'keyTerms', 'sourceText']) {
    if (bank[key] == null && meta?.[key] != null) bank[key] = meta[key]
  }
  if (!str(bank.deckId)) bank.deckId = `mnu-hub-${classSlug}-${examSlug}-${suffix}`
  if (!str(bank.storageKey)) bank.storageKey = `mnu-hub-${classSlug}-${examSlug}-${suffix}-state`
  if (kind === 'exam') {
    const ex = (bank.exam ?? {}) as Raw
    bank.exam = { mcq: [], sata: [], bowtie: [], match: [], fill: [], numeric: [], ...ex }
  } else {
    const q = (bank.quiz ?? {}) as Raw
    bank.quiz = { mcq: q.mcq ?? [], sata: q.sata ?? [] }
    bank.flashcards = bank.flashcards ?? []
  }
  bank.hub = {
    id: exam.id,
    kind,
    classSlug,
    examSlug,
    classTitle: exam.classTitle,
    examTitle: exam.title,
    brandMark: exam.brandMark,
    brandSub: exam.brandSub,
    eyebrow: exam.eyebrow,
    termsTitle: exam.termsTitle,
    sourceText: exam.sourceText ?? 'Class materials',
    notice: bank.status === 'not-updated' || exam.status === 'not-updated' ? str(bank.disclaimer) ?? NOT_UPDATED_NOTICE : null,
    homeHref: '/',
    classHref: classHref(classSlug),
    practiceHref: exam.hasExam ? examHref(exam, 'practice') : null,
    termsHref: exam.hasTerms ? examHref(exam, 'terms') : null,
  }
  return bank
}

const BS = String.fromCharCode(92)

export function serializeBank(bank: unknown) {
  return JSON.stringify(bank)
    .split('<').join(BS + 'u003c')
    .split(String.fromCharCode(0x2028)).join(BS + 'u2028')
    .split(String.fromCharCode(0x2029)).join(BS + 'u2029')
}
