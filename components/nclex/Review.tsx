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
    message('Saved to Missed questions.')
  }
  return <>
    <div className="row">
      <button disabled={added} onClick={() => review(false)}>{added ? 'Saved for later' : 'Save for later'}</button>
      <button disabled={exists} onClick={() => {
        const c = card(crypto.randomUUID(),q.recall,q.pearl,Date.now(),ref(q),q.concept)
        save({...s,cards:[...s.cards,c]})
        message('Added to your flashcards.')
      }}>{exists?'Flashcard made':'Make a flashcard'}</button>
      <button onClick={() => review(true)}>I still don’t get it</button>
    </div>
    {help && <div className="notice stack">
      <p>Try to answer this out loud before you look back.</p><b>{q.recall}</b>
      <details><summary>Show a hint</summary><p>{q.pearl}</p></details>
      <p>We saved this to Missed questions. Read the source above, or ask your instructor.</p>
    </div>}
    {bank.videos.some(v => v.concept===q.concept) && <details><summary>Related video</summary>
      {bank.videos.filter(v => v.concept===q.concept).map(v => <Resource key={v.id} v={v}/>)}
    </details>}
  </>
}

export function Reviews() {
  const {s,bank,now,launch,save} = useRoom()
  const [tab,change] = useState('To review')
  const list = s.needs.filter(n => (n.resolved ? 'Got it' : n.until>now ? 'Tomorrow' : 'To review') === tab)
  return <>
    <p>When you miss a question, it’s saved here. If you miss two on the same topic, you’ll see the newest one. Read the explanation, then try again.</p>
    <div className="row">{['To review','Tomorrow','Got it'].map(t => <button key={t} aria-pressed={tab===t} onClick={() => change(t)}>{t}</button>)}</div>
    {!list.length && <section className="panel stack"><h2>{tab==='To review' ? 'Nothing to review' : 'Nothing here yet'}</h2>
      <p>{tab==='To review' ? 'Questions you miss will show up here.' : tab==='Tomorrow' ? 'Questions you put off for a day will wait here.' : 'Questions you mark “Got it” move here.'}</p><a href="#practice">Start a test</a></section>}
    {list.map(n => {
      const q = bank.items.find(q => ref(q)===n.question)
      const attempt = s.attempts.filter(a => ref(a)===n.question && a.submitted<=n.at).at(-1)
      const related = bank.items.filter(x => !x.caseId && x.concept===n.concept && x.id!==q?.id)
      const alternative = related.find(x => !s.views.some(v => v.id===x.id)) ?? related[0]
      const update = (resolved:boolean,until:number) => save({...s,needs:s.needs.map(x => x===n ? {...n,resolved,until} : x)})
      return <article className="panel stack" key={n.concept}>
        <p className="kicker">{{Missed:'You missed this',Confusing:'You weren’t sure',Saved:'You saved this'}[n.reason]}</p>
        <h2 className="question">{q?.stem ?? 'This question has since changed'}</h2>
        {n.until>now && <p>Comes back {new Date(n.until).toLocaleString()}</p>}
        {q && <>
          {attempt && <details><summary>See the explanation</summary><div className="stack"><Explanation q={q} attempt={attempt}/></div></details>}
          <div className="row">
            <button className="primary" disabled={!!s.active} onClick={() => launch(q.caseId?bank.items.filter(x => x.caseId===q.caseId):[q])}>{q.caseId?'Try the case again':'Try it again'}</button>
            {alternative && <button disabled={!!s.active} onClick={() => launch([alternative])}>Try a similar one</button>}
          </div>
        </>}
        <div className="row">
          {tab==='To review' ? <><button onClick={() => update(true,now)}>Got it</button><button onClick={() => update(false,now+day)}>Ask me tomorrow</button></> :
            <button onClick={() => update(false,now)}>Move back to review</button>}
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
    <div className="between"><h2>{queue.length} to review now</h2><span className="sub">{s.cards.length} in all</span></div>
    {c ? <section className="panel stack flash" key={c.id} aria-live="polite">
      <p className="sub">Say the answer in your head, then check.</p>
      <h2>{c.front}</h2>
      {shown ? <>
        <p className="large">{c.back}</p>
        {source && <a href={source.sources[0].url} target="_blank" rel="noreferrer">{source.sources[0].label} ↗</a>}
        <p className="sub">How well did you know it? This sets when you see it again.</p><div className="ratings">{grades.map((g,i) => <button key={g} onClick={() => rate(g)}><b>{{Again:'Didn’t know',Hard:'Hard',Good:'Knew it',Easy:'Easy'}[g]}</b><span>{interval(schedule(c,g,now).dueAt-now)}</span></button>)}</div>
      </> : <div><button className="primary" onClick={() => flip(c.id)}>Show answer</button></div>}
      <p className="sub keys">Keyboard: Space shows the answer, 1 to 4 picks a rating.</p>
    </section> : <div className="panel stack"><h2>{next ? 'You’re caught up' : 'No flashcards yet'}</h2>
      <p>{next ? 'Next card '+new Date(next.dueAt).toLocaleString() : 'Make one below, or choose “Make a flashcard” after any question.'}</p></div>}
    <form className="panel stack" onSubmit={e => {
      e.preventDefault()
      const data = new FormData(e.currentTarget)
      const front = String(data.get('front')).trim(), back = String(data.get('back')).trim()
      if (!front || !back) { message('Fill in both sides.'); return }
      save({...s,cards:[...s.cards,card(crypto.randomUUID(),front,back,Date.now())]})
      e.currentTarget.reset()
      message('Card added.')
    }}>
      <h2>Make a flashcard</h2>
      <div className="two"><label>Front<textarea name="front" required maxLength={500} rows={3} /></label>
        <label>Back<textarea name="back" required maxLength={1200} rows={3}/></label></div>
      <p className="sub">Never put real patient information on a card.</p>
      <div><button>Add card</button></div>
    </form>
    {s.cards.length>0 && <details className="panel"><summary>All my cards ({s.cards.length})</summary>
      {s.cards.map(x => <div className="between ruled" key={x.id}><div><b>{x.front}</b>
        <p className="sub">{x.suspended ? 'Paused. ' : ''}Reviewed {x.history.length} {x.history.length===1 ? 'time' : 'times'}</p></div>
        <button onClick={() => {flip(''); save({...s,cards:s.cards.map(y => y===x ? {...y,suspended:!x.suspended} : y)})}}>{x.suspended ? 'Resume' : 'Pause'}</button>
      </div>)}</details>}
  </>
}
