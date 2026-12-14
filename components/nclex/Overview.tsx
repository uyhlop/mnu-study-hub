import { useState } from 'react'
import { domains, keys, blueprintURL } from '@/lib/nclex/blueprint'
import { summarize, workload, dayKey } from '@/lib/nclex/metrics'
import { select } from '@/lib/nclex/select'
import { remember } from '@/lib/nclex/state'
import type { Video } from '@/lib/nclex/schema'
import { useRoom, Empty } from './context'
import { Icon } from './Navigation'
import { DomainPicker } from './Builder'

function Ring({ count,total }: {count:number,total:number}) {
  return <div className="ring" aria-label={count+' of '+total+' questions answered'}>
    <svg viewBox="0 0 160 160" aria-hidden="true">
      <circle className="track" cx="80" cy="80" r="65" />
      <circle className="arc" cx="80" cy="80" r="65" pathLength="100" strokeDasharray={100*count/Math.max(total,1)+' 100'}/>
      {Array.from({length:48},(_,i) => <path key={i} d={i%4 ? 'M80 3v3' : 'M80 1v6'} transform={'rotate('+i*7.5+' 80 80)'}/>)}
    </svg>
    <div><strong>{count}<small> / {total}</small></strong><span>Answered</span></div>
  </div>
}

export function Dashboard() {
  const { s,bank,now,launch,links,go } = useRoom()
  const items = bank.items
  const m = summarize(s,items,now), plan = workload(s,items,now)
  const alone = items.filter(x => !x.caseId)
  const untried = bank.cases.find(c => !s.attempts.some(a => a.caseId === c.id))
  const nextCase = untried ?? bank.cases.find(c => !s.attempts.some(t => t.caseId === c.id && s.attempts.filter(x => x.session === t.session && x.caseId === c.id).length===6))
  const useCase = plan.caseDue && nextCase
  const n = Math.min(alone.length,plan.left || 5)
  const startRound = () => useCase ? launch(items.filter(q => q.caseId === nextCase.id)) :
    launch(select(items,s,n,Date.now(),true,now),'Tutor',0,true)
  const title = m.due ? 'Review your cards' : useCase ? 'Work through a case' : plan.active && !plan.left ? 'Daily goal reached' :
    m.dueNeeds.length ? 'Revisit a missed concept' : 'Start a mixed round'
  const neglected = [...m.areas].filter(x => x.total && x.unique === 0).sort((a,b) => b.target-a.target)
  return <>
    {items.length ? <section className="hero-rn">
      <div className="stack"><p className="kicker">{plan.active ? 'Today’s plan' : 'Optional practice'}</p>
        <h2>{title}</h2>
        <p>{m.due ? m.due+' cards due now. Try to recall each answer before revealing it.' :
          useCase ? nextCase.title+' · Six decisions, one evolving patient record.' :
          m.dueNeeds.length ? 'Start with '+m.dueNeeds[0].concept.replaceAll('-',' ')+'. Review the rationale, then test yourself.' :
          n+' questions with feedback after each answer. '+(plan.active ? m.today+' of '+plan.goal+' planned questions done.' : 'Go at your own pace.')}</p>
        {!s.active && <div className="row">
          <button className="primary" onClick={() => m.due ? go('cards') : useCase ? startRound() : m.dueNeeds.length ? go('review') : startRound()}>
            {m.due ? 'Review cards' : useCase ? 'Start case' : m.dueNeeds.length ? 'Open review' : 'Start practice'} <span aria-hidden="true">→</span></button>
          <a href="#practice">Customize</a></div>}
      </div>
      <Ring count={m.unique} total={items.length}/>
    </section> : <Empty/>}
    <div className="quick-grid">
      {([['cards','Cards due',m.due],['review','Open concepts',m.open.length],['progress','Cases completed',m.complete+' / '+m.caseCount]] as const).map(([k,label,count]) =>
        <a className="quick" key={k} href={'#'+k}><Icon name={k}/><strong>{count}</strong><span>{label}</span></a>)}
    </div>
    <div className="two">
      <section className="panel stack">
        <div className="between"><h2>Where to focus</h2><a href="#progress">All areas</a></div>
        {m.weak.length ? <ul className="lined">{m.weak.map(w => <li key={w.key}>{w.label} <b>{w.score.label} pts</b></li>)}</ul> :
          <p>{m.answered ? 'No missed points so far. Try an area you haven’t seen.' : 'Your lowest point scores will appear after you practice.'}</p>}
        {neglected.length > 0 && <p className="sub">Untried · {neglected.slice(0,2).map(x => x.label).join(' and ')}</p>}
        <a className="inline" href="#practice">Build a practice set →</a>
      </section>
      <section className="panel stack">
        <div className="between"><h2>Recent practice</h2><a href="#plan">Study plan</a></div>
        {m.answered ? <><p className="large">{m.recent.label} <small>points</small></p>
          <p>Last {Math.min(m.answered,20)} answers{m.answered>20 ? ' · Previous '+Math.min(m.answered-20,20)+' earned '+m.prior.label : ''}</p></> :
          <p>See the points you earn over your last 20 answers and compare them with the previous 20.</p>}
        <p className="sub">{m.streak ? m.streak+' day streak · ' : ''}{s.plan.date ? 'Target '+s.plan.date : 'No exam date set'}</p>
        <p className="sub">Question coverage · {m.unique} of {items.length}</p>
      </section>
    </div>
    {links.length > 0 && <section className="panel stack">
      <h2>From your MNU practice</h2>
      <p>These course questions had a missed attempt on this device. Suggestions only. Course scores stay separate.</p>
      {links.map(x => {
        const pool = items.filter(q => !q.caseId && q.concept === x.concept)
        return <div className="between" key={x.item}><span>{x.topic} · {domains[x.domain][0]}</span>
          {pool.length && !s.active ? <button onClick={() => launch(pool)}>Practice topic</button> :
            <a href={'/classes/'+x.exam+'/practice/'}>Revisit MNU</a>}</div>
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
      <h2>{w.active ? 'Today’s workload' : 'A lighter day'}</h2>
      <p>{w.active ? w.minutes+' minutes available · '+m.today+' of '+w.goal+' planned questions answered.' : 'No scheduled questions today. Your next session will adjust to your available time.'}</p>
      <p>{m.due} cards due · {m.dueNeeds.length} concepts ready to revisit{w.caseDue ? ' · Try a six-step case today.' : ''}</p>
      {w.priority.length > 0 && <p>Suggested focus · {w.priority.slice(0,2).map(k => domains[k][0]).join(' and ')}</p>}
      {w.upcoming.length > 0 ? <div className="row">{w.upcoming.map(d => <span className="pill" key={d}>{new Date(d+'T12:00:00').toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric'})}</span>)}</div> :
        <p>Choose another date to schedule more study days.</p>}
      <p className="sub">The plan recalculates from time available, unanswered items, due reviews and recent misses. Missed days never create a double workload.</p>
    </section>
    <form className="panel stack" onSubmit={e => {e.preventDefault(); save({...s,plan:p}); message('Study plan saved on this device.')}}>
      <h2>Your schedule</h2>
      <div className="two">
        <label>NCLEX date (optional)<input type="date" value={p.date} min={dayKey(now)} onChange={e => edit({...p,date:e.target.value})}/></label>
        <label>Study pace<select value={p.pace} onChange={e => edit({...p,pace:e.target.value as typeof p.pace})}>
          {['Light','Regular','Intensive'].map(x => <option key={x}>{x}</option>)}</select></label>
        {(['weekday','weekend'] as const).map(k => <label key={k}>Minutes per {k==='weekday'?'weekday':'weekend day'}
          <input required type="number" min="5" max="240" value={p[k]||''} onChange={e => edit({...p,[k]:Number(e.target.value)})}/></label>)}
      </div>
      <fieldset><legend>Available days</legend><div className="row">
        {[1,2,3,4,5,6,0].map(day => <button type="button" aria-pressed={p.days.includes(day)} key={day}
          onClick={() => edit({...p,days:p.days.includes(day) ? p.days.filter(n => n !== day) : [...p.days,day]})}>
          {['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][day]}</button>)}</div></fieldset>
      {!p.days.length && <p role="alert">Choose at least one study day.</p>}
      <details><summary>Preferred focus areas · {p.focus.length || 'All'}</summary><DomainPicker value={p.focus} onChange={focus => edit({...p,focus})}/></details>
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
    <section className="panel stack"><p className="kicker">Official reference</p><h2>2026 NCLEX-RN Test Plan</h2>
      <p>See the eight Client Needs areas, examples of entry-level nursing activities and the six clinical judgment steps.</p>
      <a href={blueprintURL} target="_blank" rel="noreferrer">Read the NCSBN test plan (PDF) ↗</a>
    </section>
    {bank.videos.length ? bank.videos.map(v => <Resource v={v} key={v.id}/>) : <p>Video segments will appear after clinical and editorial review.</p>}
    <div className="panel stack"><h2>Blueprint targets</h2>{keys.map(k =>
      <div className="between" key={k}><span>{domains[k][0]}</span><b>{domains[k][1]-3}–{domains[k][1]+3}%</b></div>)}</div>
  </>
}
