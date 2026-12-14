import { useEffect, useState } from 'react'
import { card, day, due, grades, schedule, type Grade } from '@/lib/nclex/fsrs'
import { ref, remember } from '@/lib/nclex/state'
import type { Item } from '@/lib/nclex/schema'
import { useRoom } from './context'
import { Explanation } from './Session'
import { Resource } from './Overview'

export function Actions({q}:{q:Item}) {
  const {s,bank,save,message} = useRoom()
  const exists = s.cards.some(c => c.question === ref(q))
  const added = s.needs.some(n => !n.resolved && n.concept === q.concept)
  const [help,show] = useState(false)
  function review(confusing:boolean) {
    save(remember(s,q,Date.now(),confusing?'Confusing':'Saved'))
    if (confusing) show(true)
    message('Added to Review · '+q.title)
  }
  return <>
    <div className="row">
      <button disabled={added} onClick={() => review(false)}>{added ? 'In review' : 'Add concept to review'}</button>
      <button disabled={exists} onClick={() => {
        const c = card(crypto.randomUUID(),q.recall,q.pearl,Date.now(),ref(q),q.concept)
        save({...s,cards:[...s.cards,c]})
        message('Card added to Flashcards. It’s due now.')
      }}>{exists?'Card added':'Make flashcard'}</button>
      <button onClick={() => review(true)}>I still don’t understand</button>
    </div>
    {help && <div className="notice stack">
      <p>Try saying this aloud before looking back at the explanation.</p><b>{q.recall}</b>
      <details><summary>Show a hint</summary><p>{q.pearl}</p></details>
      <p>Saved for follow-up. Check the source above or take this question to your instructor.</p>
    </div>}
    {bank.videos.some(v => v.concept===q.concept) && <details><summary>Related video and recall</summary>
      {bank.videos.filter(v => v.concept===q.concept).map(v => <Resource key={v.id} v={v}/>)}
    </details>}
  </>
}

export function Reviews() {
  const {s,bank,now,launch,save} = useRoom()
  const [tab,change] = useState('Ready')
  const list = s.needs.filter(n => (n.resolved ? 'Understood' : n.until>now ? 'Snoozed' : 'Ready') === tab)
  return <>
    <p>Each missed or partial answer adds a concept here. Decide when you understand it after reviewing or testing again.</p>
    <div className="row">{['Ready','Snoozed','Understood'].map(t => <button key={t} aria-pressed={tab===t} onClick={() => change(t)}>{t}</button>)}</div>
    {!list.length && <section className="panel stack"><h2>{tab==='Ready' ? 'Nothing waiting' : 'No concepts here yet'}</h2>
      <p>Save a concept from any rationale to revisit it later.</p><a href="#practice">Go to practice →</a></section>}
    {list.map(n => {
      const q = bank.items.find(q => ref(q)===n.question)
      const attempt = s.attempts.filter(a => ref(a)===n.question && a.submitted<=n.at).at(-1)
      const related = bank.items.filter(x => !x.caseId && x.concept===n.concept && x.id!==q?.id)
      const alternative = related.find(x => !s.views.some(v => v.id===x.id)) ?? related[0]
      const update = (resolved:boolean,until:number) => save({...s,needs:s.needs.map(x => x===n ? {...n,resolved,until} : x)})
      return <article className="panel stack" key={n.concept}>
        <p className="kicker">{n.reason} · {n.concept.replaceAll('-',' ')}</p>
        <h2>{q?.title ?? 'Earlier question version'}</h2>
        {n.until>now && <p>Returns {new Date(n.until).toLocaleString()}</p>}
        {q && <>
          {attempt && <details><summary>Review rationale</summary><div className="stack"><h3>{q.stem}</h3><Explanation q={q} attempt={attempt}/></div></details>}
          <div className="row">
            {alternative && <button className="primary" disabled={!!s.active} onClick={() => launch([alternative])}>Try related question</button>}
            <button disabled={!!s.active} onClick={() => launch(q.caseId?bank.items.filter(x => x.caseId===q.caseId):[q])}>{q.caseId?'Retry full case':'Retest'}</button>
          </div>
        </>}
        <div className="row">
          {tab==='Ready' ? <><button onClick={() => update(true,now)}>Mark understood</button><button onClick={() => update(false,now+day)}>Snooze 24 hours</button></> :
            <button onClick={() => update(false,now)}>Return to review</button>}
        </div>
      </article>
    })}
  </>
}

const interval = (ms:number) => ms < day ? Math.round(ms/60000)+' min' : Math.round(ms/day)+' d'
export function Cards() {
  const {s,bank,now,save,message} = useRoom()
  const [revealed,flip] = useState('')
  const queue = due(s.cards,now), c = queue[0]
  const shown = c && c.id===revealed
  const next = s.cards.filter(x => !x.suspended).sort((a,b) => a.dueAt-b.dueAt)[0]
  const source = c?.question && bank.items.find(q => ref(q)===c.question)
  function rate(grade: Grade) {
    if (!shown) return
    const at = Date.now()
    const updated = schedule(c,grade,at)
    save({...s,cards:s.cards.map(x => x===c ? updated : x)})
    flip('')
    message('Next review in '+interval(updated.dueAt-at)+'.')
  }
  useEffect(() => {
    const press = (e:KeyboardEvent) => {
      if (!c || e.repeat || e.altKey || e.ctrlKey || e.metaKey || (e.target as HTMLElement)?.closest('input,textarea,select,summary,[contenteditable]')) return
      if (e.code === 'Space' && !shown && !(e.target as HTMLElement)?.closest('button,a')) { e.preventDefault(); flip(c.id) }
      if (shown && /^[1-4]$/.test(e.key)) { e.preventDefault(); rate(grades[Number(e.key)-1]) }
    }
    window.addEventListener('keydown',press)
    return () => window.removeEventListener('keydown',press)
  })
  return <>
    <div className="between"><h2>Due now · {queue.length}</h2><span className="sub">{s.cards.length} total cards</span></div>
    {c ? <section className="panel stack flash" key={c.id} aria-live="polite">
      <p className="kicker">{c.state} · Recall before revealing</p>
      <h2>{c.front}</h2>
      {shown ? <>
        <p className="large">{c.back}</p>
        {source && <a href={source.sources[0].url} target="_blank" rel="noreferrer">{source.sources[0].label} ↗</a>}
        <div className="ratings">{grades.map((g,i) => <button key={g} onClick={() => rate(g)}><b>{i+1} · {g}</b><span>{interval(schedule(c,g,now).dueAt-now)}</span></button>)}</div>
      </> : <div><button className="primary" onClick={() => flip(c.id)}>Reveal answer</button></div>}
      <p className="sub">Space reveals · 1–4 rate recall</p>
    </section> : <div className="panel stack"><h2>{next ? 'You’re caught up' : 'Make your first recall prompt'}</h2>
      <p>{next ? 'Next review '+new Date(next.dueAt).toLocaleString() : 'Write one focused question below or save a card from a rationale.'}</p></div>}
    <form className="panel stack" onSubmit={e => {
      e.preventDefault()
      const data = new FormData(e.currentTarget)
      const front = String(data.get('front')).trim(), back = String(data.get('back')).trim()
      if (!front || !back) { message('Add a question and an answer.'); return }
      save({...s,cards:[...s.cards,card(crypto.randomUUID(),front,back,Date.now())]})
      e.currentTarget.reset()
      message('Your new card is due now.')
    }}>
      <h2>Create a flashcard</h2>
      <div className="two"><label>Prompt<textarea name="front" required maxLength={500} rows={3} /></label>
        <label>Answer<textarea name="back" required maxLength={1200} rows={3}/></label></div>
      <p className="sub">Use fictional examples only. Leave out patient identifiers.</p>
      <div><button>Add card</button></div>
    </form>
    {s.cards.length>0 && <details className="panel"><summary>Manage cards · {s.cards.length}</summary>
      {s.cards.map(x => <div className="between ruled" key={x.id}><div><b>{x.front}</b>
        <p className="sub">{x.suspended?'Suspended':x.state} · {x.history.length} reviews · {x.lapses} lapses</p></div>
        <button onClick={() => {flip(''); save({...s,cards:s.cards.map(y => y===x ? {...y,suspended:!x.suspended} : y)})}}>{x.suspended ? 'Resume' : 'Suspend'}</button>
      </div>)}</details>}
  </>
}
