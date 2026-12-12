import Link from 'next/link'
import type { ReactNode } from 'react'
import ThemeScript from '@/components/hub/ThemeScript'
import ThemeToggle from '@/components/hub/ThemeToggle'
import SideNav from '@/components/hub/SideNav'
import HubAnalytics from '@/components/hub/HubAnalytics'
import { classHref, getCatalog } from '@/lib/hub/catalog'
import { buildNav } from '@/lib/hub/program'
import { DISCLAIMER } from '@/lib/hub/types'
import { TestGateBody, TestGateHead } from '@/components/hub/TestGate'

export const metadata = {
  title: { default: 'Nursing Hub', template: '%s · Nursing Hub' },
  description: 'Free practice exams and flashcards for MNU nursing classes. ' + DISCLAIMER,
}

export const viewport = { width: 'device-width', initialScale: 1 }

export default function HubLayout({ children }: { children: ReactNode }) {
  const nav = buildNav(getCatalog().classes.map((c) => ({ slug: c.slug, href: classHref(c.slug), title: c.title, code: c.code })))
  // Second year runs Aug 2026 to May 2027. The year in progress starts open in the menu.
  const openYear = new Date() >= new Date('2026-08-01') ? 'year-2' : 'year-1'
  return (
    <html lang="en" data-theme="light" suppressHydrationWarning>
      <head>
        <ThemeScript />
        <TestGateHead />
        <link rel="preload" href="/fonts/Geist-Variable.woff2" as="font" type="font/woff2" crossOrigin="" />
        {/* eslint-disable-next-line @next/next/no-css-tags */}
        <link rel="stylesheet" href="/theme/tokens.css" />
        {/* eslint-disable-next-line @next/next/no-css-tags */}
        <link rel="stylesheet" href="/hub/hub.css" />
      </head>
      <body>
        <TestGateBody />
        <a className="skip" href="#content">
          Skip to content
        </a>
        <div className="shell">
          <aside className="sidebar" aria-label="Site">
            <Link className="brand" href="/">
              <span className="brand-mark" aria-hidden="true">
                NH
              </span>
              <span className="brand-text">
                <span className="brand-title">Nursing Hub</span>
                <span className="brand-sub">MNU TBSN</span>
              </span>
            </Link>
            <SideNav nav={nav} openYear={openYear} />
            <div className="sidebar-foot">
              <ThemeToggle />
            </div>
          </aside>
          <div className="main-col">
            <main id="content" className="wrap" tabIndex={-1}>
              {children}
            </main>
            <footer className="site-foot">
              <p>{DISCLAIMER}</p>
              <p>Study progress stays in your browser. This site uses Vercel Web Analytics to count visits and page views.</p>
            </footer>
          </div>
        </div>
        <HubAnalytics />
      </body>
    </html>
  )
}
