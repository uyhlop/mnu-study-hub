import { useState } from 'react'
import { formats, formatKeys, modeNames, steps } from '@/lib/nclex/blueprint'
import { groupPoints, summarize } from '@/lib/nclex/metrics'
import { useRoom, download } from './context'
import { Results } from './Session'
import { backup, restore } from '@/lib/nclex/storage'

export default function Progress() {
  const { s,bank,now,reset,save,preview } = useRoom()
  const [notice,notify] = useState('')
  const m = summarize(s,bank.items,now)
  const [selected,view] = useState<string>()
  const a = s.attempts
  const right = a.filter(x => x.earned===x.max).length
  if (selected) return <Results id={selected} done={() => view(undefined)}/>
  const rows = [
    ['Different questions seen',m.seen],['Questions you haven’t seen',m.unused],
    ['Fully right on the first try',m.firstCount ? m.firstCorrect+' of '+m.firstCount : 'None yet'],
    ['Points, all answers',m.score.label],['Points, last 20 answers',m.recent.label],['Points, case studies',m.cases.label],
    ['Case studies finished',m.complete+' of '+m.caseCount],
    ['Usual time per question',m.median===null ? 'None yet' : m.median<1000 ? 'Under 1 sec' : Math.round(m.median/1000)+' sec'],
    ['Days studied',m.days],['Missed questions to review',m.open.length],['Flashcards to review',m.due],['Flashcard reviews',m.reviews],
    ['Flashcards remembered after a day or more',m.delayed?m.retained+' of '+m.delayed:'None yet'],
  ]
  return <>
    <section className="panel stack">
      <h2>So far</h2>
      <dl className="facts">
        <div><dt>Questions answered</dt><dd>{m.answered.toLocaleString('en-US')}</dd></div>
        <div><dt>Fully right</dt><dd>{m.answered ? Math.round(100*right/m.answered)+'%' : '–'}</dd></div>
        <div><dt>Days in a row</dt><dd>{m.streak}</dd></div>
      </dl>
      <p>{m.answered ? 'Use this to decide what to study next. It can’t tell you if you would pass the NCLEX.' : 'Your results will show up here after your first test.'}</p>
      <details><summary>More numbers</summary>
        <dl className="stats">{rows.map(([label,value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
        <p className="sub">Some questions are worth more than one point, and a partly right answer earns some of them. Questions you skip don’t count. “Fully right” means you earned every point.</p>
        <h3>Points by thinking skill</h3>
        {steps.map(x => <div className="between ruled" key={x}>{x}<b>{groupPoints(a,'step',x).label}</b></div>)}
        <h3>Points by kind of question</h3>
        {formatKeys.map(k => <div className="between ruled" key={k}>{formats[k]}<b>{groupPoints(a,'format',k).label}</b></div>)}
      </details>
    </section>
    <section className="panel stack">
      <h2>By subject</h2><p className="sub">The bar shows how much of each subject you’ve tried.</p>
      {m.areas.map(x => { const list = a.filter(y => y.domain===x.key); return <div key={x.key} className="stack compact">
        <div className="between"><b>{x.label}</b><span>{list.length ? Math.round(100*list.filter(y => y.earned===y.max).length/list.length)+'% right' : 'Not started'}</span></div>
        <progress aria-label={x.label+', questions tried'} value={x.unique} max={x.total||1}/>
        <p className="sub">{x.unique} of {x.total} questions tried</p>
      </div> })}
    </section>
    <section className="panel stack">
      <h2>Past tests</h2>
      {!s.reports.length && <p>Your tests will be listed here.</p>}
      {s.reports.slice().reverse().map(r => <div className="between ruled" key={r.id}>
        <span className="pair">{r.adaptive ? 'Adaptive exam' : modeNames[r.mode]}, {new Date(r.ended).toLocaleDateString()}<small>{a.filter(x => x.session===r.id && x.earned===x.max).length} of {a.filter(x => x.session===r.id).length} right</small></span>
        <button onClick={() => view(r.id)}>See results</button></div>)}
    </section>
    <section className="panel stack">
      <h2>Save or move my progress</h2>
      <p>Your progress lives only in this browser. Save a copy to keep it safe or to move it to another device.</p>
      <label>Load a saved copy<input type="file" accept=".json,application/json" disabled={!!s.active} onChange={async e => {
        const file = e.target.files?.[0]
        e.target.value = ''
        if (!file) return
        try {
          if (file.size > 8*1024*1024) throw Error('Too large')
          const next = restore(await file.text(),preview,bank.items)
          if (confirm('Replace your NCLEX progress with this copy? It has '+next.attempts.length+' answers and '+next.cards.length+' flashcards.')) {
            save(next)
            notify('Your saved copy is loaded.')
          }
        } catch { notify('That file didn’t work. Choose a copy you saved from this page. Your progress here hasn’t changed.') }
      }}/></label>
      {s.active && <p>Finish your open test before you load a copy.</p>}
      <p role="status">{notice}</p>
      <div className="row">
      <button onClick={() => download(backup(s,preview))}>Save a copy</button>
      <button onClick={() => { if (confirm('Erase all your NCLEX answers, flashcards and study plan? You can’t undo this. Your MNU class progress will stay.')) reset() }}>Erase my NCLEX progress</button>
      </div>
    </section>
  </>
}
