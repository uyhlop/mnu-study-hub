import { useState } from 'react'
import { domains, formats, formatKeys, steps } from '@/lib/nclex/blueprint'
import { groupPoints, points, summarize } from '@/lib/nclex/metrics'
import { useRoom, download } from './context'
import { Results } from './Session'
import { backup, restore } from '@/lib/nclex/storage'

export default function Progress() {
  const { s,bank,now,reset,save,preview } = useRoom()
  const [notice,notify] = useState('')
  const m = summarize(s,bank.items,now)
  const [selected,view] = useState<string>()
  const a = s.attempts
  if (selected) return <Results id={selected} done={() => view(undefined)}/>
  const rows = [
    ['Answers submitted',m.answered],['Unique items seen',m.seen],['Unused in this bank',m.unused],
    ['First attempts with full credit',m.firstCount ? m.firstCorrect+'/'+m.firstCount : 'No attempts'],
    ['First-attempt points',m.first.label],['First-exposure points',m.unseen.label],['Last 20 answers',m.recent.label],
    ['Recent mixed points',m.mixed.label],['Case points',m.cases.label],['Cases completed',m.complete+'/'+m.caseCount],
    ['Median answer time',m.median===null ? 'No attempts' : m.median<1000 ? 'Under 1 sec' : Math.round(m.median/1000)+' sec'],
    ['Study days',m.days],['Open concepts',m.open.length],['Cards due',m.due],['Card reviews',m.reviews],
    ['Delayed recalls',m.delayed?m.retained+'/'+m.delayed:'No delayed reviews'],
  ]
  return <>
    <section className="panel stack">
      <h2>Practice readiness</h2>
      <p>Use coverage, recent mixed practice and delayed recall to choose your next session. These measures do not predict a pass.</p>
      <div className="two">
        <div><p className="large">{m.score.label}</p><p className="sub">Points earned / possible</p></div>
        <div><p className="large">{m.unique} / {bank.items.length}</p><p className="sub">Current bank answered</p></div>
      </div>
      <dl className="stats">{rows.map(([label,value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
      <details><summary>How these are calculated</summary>
        <p>Points include partial credit and exclude unanswered items. First attempt uses the first submitted response for each ID. First exposure excludes items shown previously, even if skipped. Recent uses up to 20 responses. Mixed uses unrestricted rounds and simulations. Delayed recall counts Hard, Good or Easy after at least 24 hours. Time excludes explicit breaks, but includes time away from an open item.</p>
      </details>
    </section>
    <section className="panel stack">
      <h2>Blueprint coverage</h2><p className="sub">Bars show distinct questions answered in the current bank. Targets describe the practice mix.</p>
      {m.areas.map(x => <div key={x.key} className="stack compact">
        <div className="between"><b>{domains[x.key][0]}</b><span>{x.score.label}{x.count ? ' pts' : ''}</span></div>
        <progress aria-label={x.label+' coverage'} value={x.unique} max={x.total||1}/>
        <p className="sub">{x.unique} of {x.total} covered · {x.count} of {m.answered} answers · {x.target}% target</p>
      </div>)}
    </section>
    <section className="panel stack">
      <h2>Performance breakdown</h2>
      <details><summary>Clinical judgment · points</summary>
        {steps.map(x => <div className="between ruled" key={x}>{x}<b>{groupPoints(a,'step',x).label}</b></div>)}
      </details>
      <details><summary>Question format · points</summary>
        {formatKeys.map(k => <div className="between ruled" key={k}>{formats[k]}<b>{groupPoints(a,'format',k).label}</b></div>)}
      </details>
      <details><summary>Question statistics</summary><p>Insufficient data. This browser holds one local history. Repeated attempts do not count as independent learners.</p></details>
    </section>
    <section className="panel stack">
      <h2>Session history</h2>
      {!s.reports.length && <p>Results will appear here after a session ends.</p>}
      {s.reports.slice().reverse().map(r => <div className="between ruled" key={r.id}>
        <span>{r.mode} · {new Date(r.ended).toLocaleDateString()} · {points(a.filter(x => x.session===r.id)).label}</span>
        <button onClick={() => view(r.id)}>View report</button></div>)}
    </section>
    <section className="panel stack">
      <h2>Manage my data</h2>
      <p>Back up your plan, cards and history as a JSON file. Restoring a backup replaces this NCLEX record. Keep your file private.</p>
      <label>Restore a backup<input type="file" accept=".json,application/json" disabled={!!s.active} onChange={async e => {
        const file = e.target.files?.[0]
        e.target.value = ''
        if (!file) return
        try {
          if (file.size > 8*1024*1024) throw Error('Too large')
          const next = restore(await file.text(),preview,bank.items)
          if (confirm('Replace current NCLEX data with '+next.attempts.length+' answers and '+next.cards.length+' cards from this backup?')) {
            save(next)
            notify('Backup loaded.')
          }
        } catch { notify('Could not restore this file. Use an intact JSON backup from the same mode. Existing progress was kept.') }
      }}/></label>
      {s.active && <p>Finish the current round before restoring a backup.</p>}
      <p role="status">{notice}</p>
      <div className="row">
      <button onClick={() => download(backup(s,preview))}>Export NCLEX data</button>
      <button onClick={() => { if (confirm('Permanently clear all NCLEX history, plan and cards for this mode? MNU progress will stay.')) reset() }}>Clear NCLEX data</button>
      </div>
    </section>
  </>
}
