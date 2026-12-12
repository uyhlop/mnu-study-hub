// Where each course sits in the TBSN program, for the side menu.
// Term codes from Moodle: 202650 = Spring 2026, 202720 = Fall 2026. Semester 1 (Fall 2025) is inferred
// from the four-semester Class of 2027 cohort. Courses not listed here show under "More practice".

export interface ProgramSemester {
  label: string
  term: string
  slugs: string[]
}

export interface ProgramYear {
  id: string
  label: string
  semesters: ProgramSemester[]
}

// Courses with no semester get their own top-level tab.
export const STANDALONE: { slug: string; label: string }[] = [{ slug: 'dosage-calculations', label: 'Dosage Calc' }]

export const PROGRAM: ProgramYear[] = [
  {
    id: 'year-1',
    label: 'First year',
    semesters: [
      { label: 'Semester 1', term: 'Fall 2025', slugs: ['fundamentals', 'health-assessment', 'gerontology', 'pathophysiology'] },
      { label: 'Semester 2', term: 'Spring 2026', slugs: ['health-restoration-1', 'mental-health', 'pharmacology'] },
    ],
  },
  {
    id: 'year-2',
    label: 'Second year',
    semesters: [
      { label: 'Semester 3', term: 'Fall 2026', slugs: ['health-restoration-2', 'maternal-health', 'population-based-health'] },
      { label: 'Semester 4', term: 'Spring 2027', slugs: [] },
    ],
  },
]

// Friendlier names for catch-all folders.
export const TITLE_OVERRIDES: Record<string, string> = { uncategorized: 'Extra quizzes' }

export interface NavCourse {
  slug: string
  href: string
  title: string
  code: string | null
}

export interface NavSemester {
  label: string
  term: string
  courses: NavCourse[]
}

export interface NavYear {
  id: string
  label: string
  semesters: NavSemester[]
}

export interface NavTree {
  standalone: (NavCourse & { label: string })[]
  years: NavYear[]
  more: NavCourse[]
}

export function buildNav(courses: NavCourse[]): NavTree {
  const bySlug = new Map(courses.map((c) => [c.slug, { ...c, title: TITLE_OVERRIDES[c.slug] ?? c.title }]))
  const used = new Set<string>()
  const take = (slug: string) => {
    const c = bySlug.get(slug)
    if (c) used.add(slug)
    return c
  }
  const standalone = STANDALONE.flatMap((s) => {
    const c = take(s.slug)
    return c ? [{ ...c, label: s.label }] : []
  })
  const years = PROGRAM.map((y) => ({
    id: y.id,
    label: y.label,
    semesters: y.semesters
      .map((s) => ({ label: s.label, term: s.term, courses: s.slugs.flatMap((slug) => take(slug) ?? []) }))
      .filter((s) => s.courses.length),
  })).filter((y) => y.semesters.length)
  const more = courses.filter((c) => !used.has(c.slug)).map((c) => bySlug.get(c.slug)!)
  return { standalone, years, more }
}
