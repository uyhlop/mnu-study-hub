'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'

export const sections = {
  today: ['Home','M3 4h7v7H3zM14 4h7v4h-7zM3 15h7v5H3zM14 12h7v8h-7z'],
  practice: ['Start a test','M5 3h14v18H5zM9 8h6m-6 4h6m-6 4h3'],
  simulate: ['Practice exam','M9 2h6m-3 0v3m7 1 2-2M12 9v4l3 2M20 13a8 8 0 1 1-16 0 8 8 0 1 1 16 0'],
  review: ['Missed questions','M3 5v6h6M4 10a8 8 0 1 1 1 7m4-5 2 2 4-5'],
  cards: ['Flashcards','M5 8h15v12H5zM3 16V5h14M9 13h7m-7 3h4'],
  plan: ['Study plan','M4 5h16v16H4zM8 3v4m8-4v4M4 10h16m-12 4h2m4 0h2m-8 3h2'],
  library: ['About the NCLEX','M4 4v16M8 4v16m4-16v16m3-15 5 14'],
  labs: ['Lab values','M9 3h6M10 3v7l-5 9a1.5 1.5 0 0 0 1.3 2h11.4a1.5 1.5 0 0 0 1.3-2l-5-9V3M8 15h8'],
  progress: ['My progress','M4 4v16h17M8 15l4-5 3 2 5-7'],
} as const
export type Section = keyof typeof sections
/** The everyday pages. The rest sit under More. */
const main: Section[] = ['today','practice','simulate','review','cards','progress']
export const pages = Object.keys(sections) as Section[]
export function Icon({ name }: { name: Section }) {
  return <svg aria-hidden="true" width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" strokeLinecap="round"><path d={sections[name][1]} /></svg>
}
export function ModeSwitch({ nclex }: {nclex:boolean}) {
  return <div className="mode-switch" role="group" aria-label="Study mode">
    <Link href="/" prefetch={false} aria-current={!nclex ? 'true' : undefined}>MNU</Link>
    <Link href="/nclex/" prefetch={false} aria-current={nclex ? 'true' : undefined}>NCLEX</Link>
  </div>
}
export function useSection() {
  const [page,set] = useState<Section>('today')
  useEffect(() => {
    function sync() {
      const next = pages.find(k => '#'+k === location.hash)
      set(next ?? 'today')
    }
    sync()
    window.addEventListener('hashchange',sync)
    return () => window.removeEventListener('hashchange',sync)
  },[])
  return page
}
export function StudyNav() {
  const page = useSection()
  const [more,expand] = useState(false)
  useEffect(() => { if (!main.includes(page)) expand(true) },[page])
  const link = (k:Section) => <a className="side-link" href={'#'+k} key={k} aria-current={page===k?'page':undefined}>
    <Icon name={k}/><span>{sections[k][0]}</span></a>
  return <nav className="side-nav rn-nav" aria-label="NCLEX study">
    <ModeSwitch nclex />
    <div className="side-group">
      {main.map(link)}
    </div>
    <details className="more" open={more} onToggle={e => expand(e.currentTarget.open)}><summary>More</summary>
      <div className="side-group">{pages.filter(k => !main.includes(k)).map(link)}</div>
    </details>
    <a className="side-link side-end" href="/about/">About the hub</a>
  </nav>
}
