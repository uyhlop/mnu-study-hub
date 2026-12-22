'use client'
import { useCallback, useEffect, useRef, useState } from 'react'
import dynamic from 'next/dynamic'
import { expire, finish, fresh, ref, start, type Study } from '@/lib/nclex/state'
import { nextItem } from '@/lib/nclex/adaptive'
import type { Bank } from '@/lib/nclex/schema'
import { suggestions, type Link } from '@/lib/nclex/bridge'
import { Room, download, type Context } from './context'
import { sections, useSection } from './Navigation'
import { Dashboard, Planner, Resources } from './Overview'
import { Builder, Simulator } from './Builder'
import { SessionView, Results } from './Session'
import { Reviews, Cards } from './Review'
import { LabValues } from './Tools'

const Progress = dynamic(() => import('./Progress'),{ loading: () => <p role="status">Loading progress…</p> })
const screens = { today: Dashboard, practice: Builder, simulate: Simulator, review: Reviews, cards: Cards, plan: Planner, library: Resources, labs: LabValues, progress: Progress }
export default function Workspace({bank,preview,links}: {bank:Bank,preview:boolean,links:Link[]}) {
  const page = useSection()
  const [s,set] = useState<Study|null>(null)
  const [now,clock] = useState(0)
  const [status,message] = useState('')
  const [problem,warning] = useState('')
  const [course,related] = useState<Link[]>([])
  const [report,show] = useState<string|null>(null)
  const [reviewRaw,corrupt] = useState<string|null>(null)
  const previous = useRef<string|null>(null)
  const key = useRef('')
  const heading = useRef<HTMLHeadingElement>(null)
  const state = useRef<Study|null>(null)
  const save = useCallback((next:Study) => {
    if (state.current === next) return
    const ended = state.current?.active && !next.active
    try {
      if (localStorage.getItem(key.current) !== previous.current) {
        warning('Progress changed in another tab. Reload before continuing. Your other tab is safe.')
        return
      }
      const raw = JSON.stringify(next)
      localStorage.setItem(key.current,raw)
      previous.current = raw
      warning('')
    } catch { warning('Browser storage unavailable. Changes are temporary. Export your progress before closing.') }
    if (ended) show(next.reports.at(-1)?.id ?? null)
    state.current = next
    set(next)
    clock(Date.now())
  },[])
  useEffect(() => {
    let live = true
    import('@/lib/nclex/storage').then(({ read,storageKey }) => {
      if (!live) return
      key.current = storageKey(preview)
      related(suggestions(links,k => localStorage.getItem(k)))
      clock(Date.now())
      let raw: string|null = null
      try { raw = localStorage.getItem(key.current) }
      catch { warning('Storage is blocked. This session will only last until you leave.') }
      previous.current = raw
      let initial: Study
      try { initial = read(raw) }
      catch { corrupt(raw); return }
      set(initial)
      state.current = initial
      if (initial.active?.order.some(k => !bank.items.some(q => ref(q)===k))) {
        save(finish(initial,Date.now(),'Ended early'))
        message('An item version changed. Your previous answers are saved.')
      } else save(expire(initial,Date.now()))
    }).catch(() => warning('Could not load study tools. Reload this page to try again.'))
    return () => { live = false }
  },[bank,preview,links,save])
  useEffect(() => {
    const change = () => { message(''); show(null) }
    const sync = (event:StorageEvent) => {
      if (event.key === key.current || event.key === null) warning('Study data changed in another tab. Reload before continuing.')
    }
    window.addEventListener('hashchange',change)
    window.addEventListener('storage',sync)
    return () => { window.removeEventListener('hashchange',change); window.removeEventListener('storage',sync) }
  },[])
  useEffect(() => {
    const tick = () => {
      const time = Date.now()
      clock(time)
      if (state.current) save(expire(state.current,time))
    }
    const id = window.setInterval(tick,s?.active?.deadline ? 1000 : 15000)
    window.addEventListener('focus',tick)
    return () => { clearInterval(id); window.removeEventListener('focus',tick) }
  },[s?.active?.deadline,save])
  const [away,leave] = useState(false)
  useEffect(() => {
    const change = () => leave(true)
    window.addEventListener('hashchange',change)
    return () => window.removeEventListener('hashchange',change)
  },[])
  const drafts = bank.items.filter(q => q.status !== 'published').length
  const testing = s?.active && (!away || s.active.mode !== 'Tutor')
  const launch: Context['launch'] = (items,mode='Tutor',minutes=0,mixed=false) => {
    if (!s || state.current?.active || !items.length) return
    leave(false)
    show(null)
    message('')
    save(start(s,items,mode,mixed,minutes,Date.now(),crypto.randomUUID()))
  }
  const adapt: Context['adapt'] = (length,mode,minutes) => {
    if (!s || state.current?.active) return
    const time = Date.now()
    const id = crypto.randomUUID()
    const first = nextItem(bank.items,s,[],id,length,time)
    if (!first) return
    leave(false)
    show(null)
    message('')
    save(start(s,[first],mode,true,minutes,time,id,length))
  }
  const go: Context['go'] = p => { show(null); message(''); leave(true); location.hash = p }
  const reset = () => {
    try { localStorage.removeItem(key.current) } catch { warning('This browser could not remove stored progress.'); return }
    previous.current = null
    state.current = fresh()
    set(state.current)
    show(null)
    corrupt(null)
    message('NCLEX data cleared. Course progress is unchanged.')
  }
  const Screen = screens[page]
  const title = testing ? s.active!.target ? 'Adaptive practice' : s.active!.mode === 'Simulation' ? 'Simulation' : s.active!.mode+' practice' :
    report ? 'Session report' : page === 'today' ? 'Today’s study' : sections[page][0]
  const activeIndex = testing ? s.active!.index : -1
  useEffect(() => {
    if (!s || !heading.current) return
    if (location.hash || activeIndex >= 0 || report) {
      heading.current.focus({preventScroll:true})
      heading.current.scrollIntoView({block:'start'})
    }
  // Focus moves on navigation, never on answer edits.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[page,activeIndex,report,!!s])
  return <div className="rn">
    <header className="rn-heading">
      <div><p className="kicker">NCLEX-RN · 2026</p><h1 ref={heading} tabIndex={-1}>{title}</h1></div>
      {now > 0 && <span className="date">{new Date(now).toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric'})}</span>}
    </header>
    {preview && <p className="preview">Preview · {bank.items.length} original draft items. Clinical and editorial reviews pending.</p>}
    {!preview && drafts > 0 && !testing && <p className="notice"><b>Written by AI and not reviewed.</b> No nurse or editor has checked {drafts === bank.items.length ? 'these' : 'some of these'} {drafts.toLocaleString('en-US')} questions. Some answers may be wrong. Check your course materials or ask your instructor before you rely on one.</p>}
    {problem && <p role="alert" className="notice">{problem}</p>}
    {reviewRaw !== null ? <section className="panel stack"><h2>Saved data couldn’t be read</h2>
      <p>The original is untouched. Download a copy for recovery before clearing this NCLEX record.</p>
      <div className="row"><button onClick={() => download(reviewRaw)}>Download original</button>
      <button onClick={() => { if (confirm('Clear the unreadable NCLEX record from this browser?')) reset() }}>Clear NCLEX record</button></div>
    </section> : !s ? <p role="status">Opening your local study history…</p> :
      <Room.Provider value={{s,bank,links:course,save,now,go,launch,adapt,message,preview,reset}}>
        {s.active && !testing && <div className="panel between"><p>Round in progress · {s.active.index+1} of {s.active.target ?? s.active.order.length}</p>
          <button className="primary" onClick={() => leave(false)}>Continue session</button></div>}
        {testing ? <SessionView onLeave={() => { leave(true); go('today') }}/> :
          report ? <Results id={report} done={() => go('today')} /> : <Screen />}
      </Room.Provider>}
    <div className="toast" role="status" aria-live="polite">{status}</div>
    <p className="fine">For study only. Independent of NCSBN. No clinical advice or pass prediction. Progress stays in this browser profile.</p>
  </div>
}
