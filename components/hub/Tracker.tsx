'use client'
import { useEffect, useState } from 'react'
import { PROGRESS_KEY, type HubProgress } from '@/lib/hub/types'
import {
  MONTH_KEY,
  MONTH_NAMES,
  bestScore,
  countdownText,
  daysUntil,
  formatStudied,
  monthQueue,
  parseMonth,
} from '@/lib/hub/tracker'

export interface TrackerExam {
  id: string
  title: string
  classTitle: string
  examDate: string | null
  notUpdated: boolean
  practiceHref: string | null
  termsHref: string | null
  classHref: string
}

function readProgress(): HubProgress {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY)
    const p = raw ? JSON.parse(raw) : {}
    return p && typeof p === 'object' ? p : {}
  } catch {
    return {}
  }
}

const fmtDate = (d: string) =>
  new Date(d + 'T12:00:00Z').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' })

function Actions({ e }: { e: TrackerExam }) {
  return (
    <div className="exam-actions">
      {e.practiceHref ? (
        <a className="btn btn-primary" href={e.practiceHref}>
          Practice
        </a>
      ) : null}
      {e.termsHref ? (
        <a className="btn" href={e.termsHref}>
          Terms
        </a>
      ) : null}
    </div>
  )
}

function Best({ p, id }: { p: HubProgress; id: string }) {
  const best = bestScore(p, id)
  return best !== null ? (
    <>
      {' · Best '}
      <span className="num">{best}%</span>
    </>
  ) : null
}

function readMonth(): number | null {
  try {
    return parseMonth(localStorage.getItem(MONTH_KEY))
  } catch {
    return null
  }
}

function Row({ e, p, now, byDate = false }: { e: TrackerExam; p: HubProgress; now: Date | null; byDate?: boolean }) {
  if (byDate) {
    const d = now ? daysUntil(e.examDate, now) : null
    const ahead = d !== null && d >= 0
    return (
      <li className={'exam-row' + (ahead && d! <= 7 ? ' soon' : '')}>
        <div className="exam-when">
          <span className="when-count">{e.examDate ? fmtDate(e.examDate) : 'Review anytime'}</span>
          <span className="when-date">{ahead ? countdownText(d) : e.examDate ? 'Syllabus date' : 'No date set'}</span>
        </div>
        <div className="exam-main">
          <a className="exam-class" href={e.classHref}>
            {e.classTitle}
          </a>
          <span className="exam-title">{e.title}</span>
          <span className="exam-meta">
            {now ? formatStudied(p[e.id]?.lastStudied, now) : 'Not started'}
            <Best p={p} id={e.id} />
            {e.notUpdated ? ' · Not updated' : ''}
          </span>
        </div>
        <Actions e={e} />
      </li>
    )
  }
  const days = now ? daysUntil(e.examDate, now) : null
  const upcoming = days !== null && days >= 0
  return (
    <li className={'exam-row' + (upcoming && days! <= 7 ? ' soon' : '')}>
      <div className="exam-when">
        <span className="when-count">{now ? countdownText(days) : e.examDate ? fmtDate(e.examDate) : 'Review anytime'}</span>
        {upcoming && e.examDate ? <span className="when-date">{fmtDate(e.examDate)}</span> : null}
      </div>
      <div className="exam-main">
        <a className="exam-class" href={e.classHref}>
          {e.classTitle}
        </a>
        <span className="exam-title">{e.title}</span>
        <span className="exam-meta">
          {now ? formatStudied(p[e.id]?.lastStudied, now) : 'Not started'}
          <Best p={p} id={e.id} />
          {e.notUpdated ? ' · Not updated' : ''}
        </span>
      </div>
      <Actions e={e} />
    </li>
  )
}

function SectionHead({ id, title, sub }: { id: string; title: string; sub: string }) {
  return (
    <div className="section-head">
      <h2 id={id}>{title}</h2>
      <p className="section-sub">{sub}</p>
    </div>
  )
}

function Recent({ list, p, now }: { list: TrackerExam[]; p: HubProgress; now: Date }) {
  return (
    <section className="hub-section" aria-labelledby="recent-h">
      <SectionHead id="recent-h" title="Continue studying" sub="Recently opened on this device" />
      {list.length ? (
        <ul className="exam-list">
          {list.map((e) => {
            const entry = p[e.id] ?? {}
            return (
              <li key={e.id} className="exam-row recent-row">
                <div className="exam-main">
                  <a className="exam-class" href={e.classHref}>
                    {e.classTitle}
                  </a>
                  <span className="exam-title">{e.title}</span>
                  <span className="exam-meta">{formatStudied(entry.lastStudied, now)}</span>
                </div>
                <dl className="recent-scores">
                  {typeof entry.practiceBest === 'number' ? (
                    <div>
                      <dt>Practice</dt>
                      <dd className="num">{Math.round(entry.practiceBest)}%</dd>
                    </div>
                  ) : null}
                  {typeof entry.termsBest === 'number' ? (
                    <div>
                      <dt>Terms</dt>
                      <dd className="num">{Math.round(entry.termsBest)}%</dd>
                    </div>
                  ) : null}
                </dl>
                <Actions e={e} />
              </li>
            )
          })}
        </ul>
      ) : (
        <p className="empty-note">
          Nothing studied on this device yet. Open a practice exam or a terms deck and it will show up here.
        </p>
      )}
    </section>
  )
}

function QueueList({ list, p, now }: { list: TrackerExam[]; p: HubProgress; now: Date | null }) {
  return (
    <ul className="exam-list">
      {list.map((e) => (
        <Row key={e.id} e={e} p={p} now={now} byDate />
      ))}
    </ul>
  )
}

function Fold({ title, list, p, now }: { title: string; list: TrackerExam[]; p: HubProgress; now: Date | null }) {
  if (!list.length) return null
  return (
    <details className="queue-fold">
      <summary>
        <span>{title}</span>
        <span className="num">{list.length}</span>
      </summary>
      <QueueList list={list} p={p} now={now} />
    </details>
  )
}

export default function Tracker({ exams }: { exams: TrackerExam[] }) {
  const [now, setNow] = useState<Date | null>(null)
  const [p, setP] = useState<HubProgress>({})
  const [month, setMonth] = useState<number | null>(null)
  useEffect(() => {
    const d = new Date()
    setNow(d)
    setP(readProgress())
    setMonth(readMonth() ?? d.getMonth() + 1)
    const onStorage = (ev: StorageEvent) => {
      if (ev.key === PROGRESS_KEY) setP(readProgress())
      if (ev.key === MONTH_KEY) {
        const m = readMonth()
        if (m) setMonth(m)
      }
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const pickMonth = (v: string) => {
    const m = parseMonth(v)
    if (!m) return
    setMonth(m)
    try {
      localStorage.setItem(MONTH_KEY, String(m))
    } catch {
      // Private browsing: the pick still applies for this visit.
    }
  }

  const q = monthQueue(exams, month ?? 1)
  const monthName = month ? MONTH_NAMES[month - 1] : ''
  const nextName = month ? MONTH_NAMES[month % 12] : ''
  const queued = [...q.thisMonth, ...q.nextMonth]
  const first = queued
    .map((e) => ({ e, s: bestScore(p, e.id) }))
    .filter((x): x is { e: TrackerExam; s: number } => x.s !== null && x.s < 90)
    .sort((a, b) => a.s - b.s)
    .slice(0, 3)
    .map((x) => x.e)
  const recent = exams
    .filter((e) => p[e.id]?.lastStudied)
    .sort((a, b) => String(p[b.id]!.lastStudied).localeCompare(String(p[a.id]!.lastStudied)))
    .slice(0, 4)

  return (
    <>
      <section className="hub-section" aria-labelledby="queue-h">
        <div className="section-head">
          <h2 id="queue-h">Your study queue</h2>
          <label className="month-pick">
            <span>Month you are in</span>
            <select value={month ?? ''} onChange={(ev) => pickMonth(ev.target.value)} disabled={!month}>
              {!month ? <option value="">Loading</option> : null}
              {MONTH_NAMES.map((n, i) => (
                <option key={n} value={i + 1}>
                  {n}
                </option>
              ))}
            </select>
          </label>
        </div>
        <p className="section-sub queue-note">
          Lined up by syllabus dates. Other courses are in the menu.
        </p>
        {month ? (
          <div aria-live="polite">
            <h3 className="queue-h">Exams in {monthName}</h3>
            {q.thisMonth.length ? (
              <QueueList list={q.thisMonth} p={p} now={now} />
            ) : (
              <p className="empty-note">No syllabus exams fall in {monthName}.</p>
            )}
            {q.nextMonth.length ? (
              <>
                <h3 className="queue-h">Coming up in {nextName}</h3>
                <QueueList list={q.nextMonth} p={p} now={now} />
              </>
            ) : null}
            {q.laterThisTerm.length || q.earlierThisTerm.length ? (
              <div className="queue-folds">
                <Fold title="Later this term" list={q.laterThisTerm} p={p} now={now} />
                <Fold title="Earlier this term, for review" list={q.earlierThisTerm} p={p} now={now} />
              </div>
            ) : null}
          </div>
        ) : null}
      </section>
      {month && first.length ? (
        <section className="hub-section" aria-labelledby="tackle-h">
          <SectionHead
            id="tackle-h"
            title="Tackle first"
            sub="Your lowest scores in this queue"
          />
          <ul className="exam-list">
            {first.map((e) => (
              <Row key={e.id} e={e} p={p} now={now} byDate />
            ))}
          </ul>
        </section>
      ) : null}
      {now && recent.length ? <Recent list={recent} p={p} now={now} /> : null}
    </>
  )
}
