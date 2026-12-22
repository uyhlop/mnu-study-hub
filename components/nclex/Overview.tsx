import { useState } from 'react'
import { about, domains, keys, blueprintURL } from '@/lib/nclex/blueprint'
import { summarize, workload, dayKey } from '@/lib/nclex/metrics'
import { select } from '@/lib/nclex/select'
import { remember } from '@/lib/nclex/state'
import type { Video } from '@/lib/nclex/schema'
import { useRoom, Empty } from './context'
import { Icon } from './Navigation'
import { DomainPicker } from './Builder'

export function Dashboard() {
  const { s,bank,now,launch,links } = useRoom()
  const items = bank.items
  const m = summarize(s,items,now), plan = workload(s,items,now)
  const alone = items.filter(x => !x.caseId)
  const right = s.attempts.filter(x => x.earned===x.max).length
  const n = Math.min(alone.length,10)
  const tiles = [
    ['practice','Choose your own test','Pick the subjects, the number of questions and a timer.'],
    ['simulate','Take a practice exam','A longer test that works more like the real NCLEX.'],
    ['review','Missed questions',m.open.length ? m.open.length+' to go over again.' : 'Questions you miss are saved here.'],
    ['cards','Flashcards',m.due ? m.due+(m.due===1 ? ' card is' : ' cards are')+' ready to review.' : 'Make cards from any question.'],
  ] as const
  return <>
    {!items.length ? <Empty/> : !s.active && <section className="hero-rn">
      <div className="stack"><h2>{m.answered ? 'Ready for more?' : 'Start with '+n+' questions'}</h2>
        <p>Answer a question, then see right away if you got it and why. There’s no timer, and you can stop whenever you like.</p>
        <div><button className="primary" onClick={() => launch(select(items,s,n,Date.now(),true,now),'Tutor',0,true)}>Start {n} questions</button></div>
        {s.plan.date && plan.active && <p>Today’s goal: {m.today} of {plan.goal} questions done.</p>}
      </div>
    </section>}
    {items.length>0 && <div className="tiles">{tiles.map(([k,label,text]) =>
      <a className="quick" key={k} href={'#'+k}><Icon name={k}/><span><strong>{label}</strong><small>{text}</small></span></a>)}</div>}
    {m.answered>0 && <section className="panel stack">
      <div className="between"><h2>How you’re doing</h2><a href="#progress">See all progress</a></div>
      <dl className="facts">
        <div><dt>Questions answered</dt><dd>{m.answered.toLocaleString('en-US')}</dd></div>
        <div><dt>Fully right</dt><dd>{Math.round(100*right/m.answered)}%</dd></div>
        <div><dt>Days in a row</dt><dd>{m.streak}</dd></div>
      </dl>
      {m.weak.length>0 && <p>Work on next: <b>{m.weak[0].label}</b></p>}
    </section>}
    {links.length > 0 && <section className="panel stack">
      <h2>From your MNU classes</h2>
      <p>You missed questions on these topics in your class practice. Your class scores stay separate.</p>
      {links.map(x => {
        const pool = items.filter(q => !q.caseId && q.concept === x.concept)
        return <div className="between" key={x.item}><span>{x.topic} · {domains[x.domain][0]}</span>
          {pool.length && !s.active ? <button onClick={() => launch(pool)}>Practice topic</button> :
            <a href={'/classes/'+x.exam+'/practice/'}>Go back to class practice</a>}</div>
      })}
    </section>}
  </>
}

export function Planner() {
  const { s,save,now,bank,message } = useRoom()
  const [p,edit] = useState(s.plan)
  const w = workload({...s,plan:p},bank.items,now)
  const m = summarize(s,bank.items,now)
  return <>
    <section className="panel stack">
      <h2>{w.active ? 'Today' : 'No study planned today'}</h2>
      <p>{w.active ? m.today+' of '+w.goal+' questions done. That’s about '+w.minutes+' minutes of study.' : 'Pick your study days below, or practice anyway.'}</p>
      <p>{m.due} flashcards and {m.dueNeeds.length} missed questions to go over{w.caseDue ? '. Try a case study today.' : '.'}</p>
      {w.priority.length > 0 && <p>Work on: {w.priority.slice(0,2).map(k => domains[k][0]).join(' and ')}</p>}
      {w.upcoming.length > 0 ? <div className="row">{w.upcoming.map(d => <span className="pill" key={d}>{new Date(d+'T12:00:00').toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric'})}</span>)}</div> :
        <p>Choose another date to schedule more study days.</p>}
      <p className="sub">Your plan updates by itself as you study. If you miss a day, it won’t pile up.</p>
    </section>
    <form className="panel stack" onSubmit={e => {e.preventDefault(); save({...s,plan:p}); message('Study plan saved on this device.')}}>
      <h2>Your schedule</h2>
      <div className="two">
        <label>Your NCLEX date (optional)<input type="date" value={p.date} min={dayKey(now)} onChange={e => edit({...p,date:e.target.value})}/></label>
        <label>Study pace<select value={p.pace} onChange={e => edit({...p,pace:e.target.value as typeof p.pace})}>
          {['Light','Regular','Intensive'].map(x => <option key={x}>{x}</option>)}</select></label>
        {(['weekday','weekend'] as const).map(k => <label key={k}>Minutes per {k==='weekday'?'weekday':'weekend day'}
          <input required type="number" min="5" max="240" value={p[k]||''} onChange={e => edit({...p,[k]:Number(e.target.value)})}/></label>)}
      </div>
      <fieldset><legend>Which days can you study?</legend><div className="row">
        {[1,2,3,4,5,6,0].map(day => <button type="button" aria-pressed={p.days.includes(day)} key={day}
          onClick={() => edit({...p,days:p.days.includes(day) ? p.days.filter(n => n !== day) : [...p.days,day]})}>
          {['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][day]}</button>)}</div></fieldset>
      {!p.days.length && <p role="alert">Choose at least one study day.</p>}
      <details><summary>Subjects to focus on: {p.focus.length || 'All'}</summary><DomainPicker value={p.focus} onChange={focus => edit({...p,focus})}/></details>
      <div><button className="primary" disabled={!p.days.length}>Save plan</button></div>
    </form>
  </>
}

export function Resource({v}: {v:Video}) {
  const { s,bank,launch,message,save,now } = useRoom()
  const pool = bank.items.filter(x => x.concept === v.concept && !x.caseId)
  const q = pool.find(x => !s.views.some(t => t.id===x.id)) ?? pool[0]
  return <article className="panel stack">
    <p className="kicker">{v.creator} · {v.publishedAt}{v.status !== 'published' ? ' · Pending review' : ''}</p>
    <h3>{v.title}</h3><p>{v.note}</p>
    <div className="row"><a href={'https://www.youtube.com/watch?v='+v.id+'&t='+v.seconds+'s'} target="_blank" rel="noreferrer">
      Open video at {Math.floor(v.seconds/60)}:{String(v.seconds%60).padStart(2,'0')} ↗</a>
      {q && <><button disabled={!!s.active} onClick={() => launch([q])}>Test recall</button>
        <button disabled={s.needs.some(n => n.concept===q.concept && !n.resolved)} onClick={() => { save(remember(s,q,now,'Saved')); message('Concept added to Review.') }}>Save concept</button></>}
    </div>
    {q && <a href={q.sources[0].url} target="_blank" rel="noreferrer">{q.sources[0].label} ↗</a>}
  </article>
}
export function Resources() {
  const { bank } = useRoom()
  return <>
    <section className="panel stack"><h2>The official test plan</h2>
      <p>NCSBN writes the NCLEX. Its 2026 test plan lists what the exam can ask.</p>
      <a href={blueprintURL} target="_blank" rel="noreferrer">Read the test plan (PDF) ↗</a>
    </section>
    {bank.videos.length ? bank.videos.map(v => <Resource v={v} key={v.id}/>) : null}
    <div className="panel stack"><h2>What’s on the exam</h2><p>The exam covers eight subjects. This is how much of it each one makes up.</p>{keys.map(k =>
      <div className="between ruled" key={k}><span className="pair">{domains[k][0]}<small>{about[k]}</small></span><b>{domains[k][1]-3}–{domains[k][1]+3}%</b></div>)}</div>
  </>
}
