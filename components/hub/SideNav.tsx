'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import { ModeSwitch, StudyNav } from '../nclex/Navigation'
import type { NavCourse, NavTree } from '@/lib/hub/program'

const norm = (p: string) => (p.endsWith('/') ? p : p + '/')

function CourseLink({ c, cur, label }: { c: NavCourse; cur: (h: string) => 'page' | undefined; label?: string }) {
  return (
    <a className="side-link" href={c.href} aria-current={cur(c.href)}>
      <span className="side-title">{label ?? c.title}</span>
    </a>
  )
}

export default function SideNav({ nav, openYear }: { nav: NavTree; openYear: string | null }) {
  const path = norm(usePathname() || '/')
  const inside = (href: string) => path.startsWith(norm(href))
  const cur = (href: string) => (inside(href) ? 'page' : undefined)
  const home = path === '/' ? 'page' : undefined
  const activeYear = nav.years.find((y) => y.semesters.some((s) => s.courses.some((c) => inside(c.href))))?.id
  const [open, setOpen] = useState<string | null>(activeYear ?? openYear)
  useEffect(() => {
    // Narrow screens show the years as dropdown chips, so start them closed there.
    if (window.matchMedia('(max-width: 900px)').matches) setOpen(null)
  }, [path])
  if (inside('/nclex/')) return <StudyNav />
  return (
    <nav className="side-nav" aria-label="Main">
      <ModeSwitch nclex={false} />
      <div className="side-group">
        <Link className="side-link" href="/" aria-current={home}>
          <span className="side-title">Home</span>
        </Link>
        {nav.standalone.map((c) => (
          <CourseLink key={c.href} c={c} cur={cur} label={c.label} />
        ))}
      </div>
      {nav.years.map((y) => (
        <details
          key={y.id}
          className="side-year"
          open={open === y.id}
          onToggle={(ev) => {
            const isOpen = (ev.currentTarget as HTMLDetailsElement).open
            if (isOpen) setOpen(y.id)
            else if (open === y.id) setOpen(null)
          }}
        >
          <summary className="side-year-btn">
            <span>{y.label}</span>
            <svg className="side-chev" width="14" height="14" viewBox="0 0 16 16" aria-hidden="true">
              <path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </summary>
          <div className="side-year-body">
            {y.semesters.map((s) => (
              <div key={s.label} className="side-sem">
                <p className="side-label">
                  {s.label} <span className="side-term">{s.term}</span>
                </p>
                {s.courses.map((c) => (
                  <CourseLink key={c.href} c={c} cur={cur} />
                ))}
              </div>
            ))}
          </div>
        </details>
      ))}
      {nav.more.length ? (
        <div className="side-group">
          <p className="side-label">More practice</p>
          {nav.more.map((c) => (
            <CourseLink key={c.href} c={c} cur={cur} />
          ))}
        </div>
      ) : null}
      <div className="side-group side-end">
        <a className="side-link" href="/about/" aria-current={cur('/about/')}>
          <span className="side-title">About</span>
        </a>
      </div>
    </nav>
  )
}
