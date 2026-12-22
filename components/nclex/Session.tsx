import { useEffect, useRef, useState } from 'react'
import { domains, formats, keys, steps } from '@/lib/nclex/blueprint'
import { points } from '@/lib/nclex/metrics'
import { advance, finish, ref, submit, toggleBreak, type Attempt } from '@/lib/nclex/state'
import { ready, exhibits, limit, type Response } from '@/lib/nclex/scoring'
import type { Item } from '@/lib/nclex/schema'
import { useRoom } from './context'
import { Actions } from './Review'
import { SessionTools } from './Tools'
import { band, bands } from '@/lib/nclex/adaptive'

function Patient({q}:{q:Item}) {
  const {bank} = useRoom()
  const chart = bank.cases.find(c => c.id === q.caseId)
  if (!chart) return null
  const entries = exhibits(chart,q)
  return <details className="patient" open>
    <summary>Patient chart · {chart.title}</summary>
    <dl>{entries.map((e,i) => <div key={i}>
      <dt>{e.time} · {e.kind}{steps[e.step]===q.step && <span> · New</span>}</dt><dd>{e.text}</dd>
    </div>)}</dl>
  </details>
}

function Fields({q,answer,pick}:{q:Item,answer:Response,pick:(v:Response)=>void}) {
  function update(i:number,a:number[]) { pick(answer.map((v,j) => i===j ? a : v)) }
  if (q.type === 'order') {
    const g = q.groups[0], chosen=answer[0]
    return <fieldset className="stack"><legend>{g.prompt}. Select a numbered step to undo it.</legend>
      <ol aria-live="polite" className="order">{chosen.map((n,i) => <li key={n}><button onClick={() => update(0,chosen.filter(v => v!==n))}>
        {i+1}. {g.options[n].text} · Remove</button></li>)}</ol>
      {g.options.map((o,i) => !chosen.includes(i) && <button key={i} className="option" onClick={() => update(0,[...chosen,i])}>{o.text}</button>)}
    </fieldset>
  }
  if (q.type === 'matrix') return <table className="matrix">
    <caption>Choose one answer per row</caption>
    <thead><tr><th scope="col">Finding</th>{q.groups[0].options.map((o,i) => <th key={i} scope="col">{o.text}</th>)}</tr></thead>
    <tbody>{q.groups.map((g,i) => <tr key={i}>
      <th scope="row">{g.prompt}</th>{g.options.map((o,j) => <td key={j}>
        <label><input type="radio" aria-label={g.prompt+' · '+o.text} name={'row'+i} checked={answer[i][0]===j} onChange={() => update(i,[j])}/></label>
      </td>)}
    </tr>)}</tbody>
  </table>
  if (q.type === 'cloze' || q.type === 'match') return <div className="stack">
    {q.type === 'match' && <><p>Drag a label to a row or choose from each menu.</p><div className="row">{q.groups[0].options.map(o =>
      <span className="pill" draggable key={o.text} onDragStart={e => e.dataTransfer.setData('text/plain',o.text)}>{o.text}</span>)}</div></>}
    {q.groups.map((g,i) => <label key={i} onDragOver={e => {if (q.type==='match') e.preventDefault()}}
      onDrop={e => {
        e.preventDefault()
        const n = g.options.findIndex(o => o.text === e.dataTransfer.getData('text/plain'))
        if (q.type==='match' && n >= 0) update(i,[n])
      }}>{g.prompt}
      <select value={answer[i][0] ?? ''} onChange={e => update(i,e.target.value==='' ? [] : [+e.target.value])}>
        <option value="">Choose…</option>{g.options.map((o,j) => <option key={j} value={j}>{o.text}</option>)}
      </select>
    </label>)}
  </div>
  return <div className={'groups '+q.type}>
    {q.groups.map((g,i) => {
      const max = limit(q,g), many = max > 1, chosen = answer[i]
      return <fieldset key={i}><legend>{g.prompt}{g.count && many ? ' · '+chosen.length+' of '+max : ''}</legend>
        {g.options.map((o,j) => {
          const checked = chosen.includes(j)
          const change = () => update(i,!many ? [j] : checked ? chosen.filter(n => n!==j) : [...chosen,j])
          const blocked = many && chosen.length>=max && !checked
          return q.type === 'highlight' ?
            <button key={j} aria-pressed={checked} disabled={blocked} onClick={change}>{checked?'✓ ':''}{o.text}</button> :
            <label className={'option'+(checked?' chosen':'')} key={j}>
              <input type={many?'checkbox':'radio'} name={'group'+i} checked={checked} disabled={blocked} onChange={change}/>
              <span>{o.text}</span>
            </label>
        })}
      </fieldset>
    })}
  </div>
}

const policies = {
  'exact':'One point for the complete answer.',
  'zero-one':'One point for each correct selection. Incorrect selections earn zero.',
  'plus-minus':'Add one per correct choice and subtract one per incorrect choice. The minimum is zero.',
  'rationale':'The first decision must be correct to earn any points. Each correct supporting choice then earns one.',
}
export function Explanation({q,attempt}:{q:Item,attempt?:Attempt}) {
  const result = !attempt ? 'Review' : attempt.earned === attempt.max ? 'Correct' : attempt.earned ? 'Partial credit' : 'Incorrect'
  return <div className="stack explanation">
    <div className={'feedback '+(result==='Correct'?'right':'')} role="status">
      <h3>{result}{attempt && ' · '+attempt.earned+' / '+attempt.max+' points'}</h3><p>{q.rationale}</p>
    </div>
    <p className="sub">{domains[q.domain][0]}{q.step && ' · '+q.step}</p>
    <p><b>Remember</b> · {q.pearl}</p>
    {q.groups.map((g,i) => <div key={i} className="stack reasons">
      <h3>{q.type==='order' ? 'Correct sequence' : g.prompt}</h3>
      {(q.type==='order' ? g.key : g.options.map((_,j) => j)).map(j => {
        const position = attempt?.answer[i]?.indexOf(j) ?? -1
        const selected = position >= 0, target = g.key.includes(j)
        return <div className="reason" key={j}>
          <strong>{q.type==='order' ? (g.key.indexOf(j)+1)+'. ' : target ? '✓ Correct · ' : 'Alternative · '}{g.options[j].text}</strong>
          {selected && <span className="pill">Your {q.type==='order' ? 'step '+(position+1) : 'choice'}</span>}
          <p>{g.options[j].why}</p>
        </div>
      })}
    </div>)}
    <p className="sub">{policies[q.policy]}</p>
    <div className="row">{q.sources.map(x => <a key={x.url} href={x.url} target="_blank" rel="noreferrer">{x.label} ↗</a>)}</div>
    {q.status !== 'published' && <p className="sub">AI-written, not reviewed. {q.tags.includes('check-source') ? 'The linked source doesn’t cover every detail here, so check this one with care.' : 'If an answer looks wrong, trust your course materials.'}</p>}
    <Actions q={q}/>
  </div>
}
function timer(ms:number) {
  const seconds = Math.max(0,Math.ceil(ms/1000))
  return [Math.floor(seconds/3600),Math.floor(seconds/60)%60,seconds%60].map(n => String(n).padStart(2,'0')).join(':')
}
export function SessionView({onLeave}:{onLeave:()=>void}) {
  const { s,bank,now,save } = useRoom()
  const a = s.active!
  const q = bank.items.find(x => ref(x)===a.order[a.index])!
  const length = a.target ?? a.order.length
  const last = a.index === length-1
  const marked = s.marked.includes(q.id)
  const next = () => save(advance(s,bank.items,Date.now()))
  const feedback = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (a.feedback) feedback.current?.focus()
    function key(e:KeyboardEvent) {
      if (e.code !== 'Space' || !a.feedback || a.breakAt!==null || e.repeat || e.altKey || e.ctrlKey ||
        (e.target as HTMLElement)?.closest('button,a,input,select,textarea,summary')) return
      e.preventDefault()
      save(advance(s,bank.items,Date.now()))
    }
    window.addEventListener('keydown',key)
    return () => window.removeEventListener('keydown',key)
  },[a,bank,s,save])
  return <section className="stack">
    <div className="between">
      <b>Question {a.index+1} of {length}</b>
      {a.deadline && <span role="timer" className="figure">{timer(a.deadline-now)} remaining</span>}
      <button onClick={() => save(toggleBreak(s,Date.now()))}>{a.breakAt===null?'Take a break':'Resume'}</button>
    </div>
    <progress aria-label="Answers submitted" value={a.index+Number(a.feedback)} max={length}/>
    {a.breakAt===null && <SessionTools tutor={a.mode==='Tutor'}/>}
    {a.breakAt!==null ? <div className="panel stack"><h2>On a break</h2><p>{a.deadline ? 'The clock is still running.' : 'Your response timer is paused.'}</p></div> : <>
      <div className="between"><p className="sub">{formats[q.type]}{q.caseId && ' · Case '+(steps.indexOf(q.step!)+1)+' of 6'}{q.status !== 'published' && ' · AI-written, not reviewed'}</p>
        <button aria-pressed={marked} onClick={() => save({...s,marked:marked?s.marked.filter(id => id!==q.id):[...s.marked,q.id]})}>{marked?'★ Marked':'☆ Mark'}</button>
      </div>
      <div className={q.caseId?'case-layout':'stack'} key={ref(q)}>
        <Patient q={q}/>
        <div className="panel stack">
          <h2 className="question">{q.stem}</h2>
          {a.feedback ? <div className="stack" tabIndex={-1} ref={feedback}>
            <Explanation q={q} attempt={s.attempts.at(-1)}/>
            <button className="primary" onClick={next}>{last?'See results':'Next question →'}</button>
            <span className="sub">Space advances after feedback.</span>
          </div> : <>
            <Fields q={q} answer={a.draft} pick={draft => save({...s,active:{...a,draft}})}/>
            <div className="between">
              <span className="sub">{a.mode==='Tutor' ? 'Submit for feedback' : 'Answers lock after submission.'}</span>
              <button className="primary" disabled={!ready(q,a.draft)} onClick={() => save(submit(s,bank.items,Date.now()))}>Submit answer</button>
            </div>
          </>}
        </div>
      </div>
    </>}
    <div className="row">{a.mode==='Tutor' && <button onClick={onLeave}>Save and leave</button>}
      <button onClick={() => {if (confirm('End this round and keep submitted answers? Unanswered items will be excluded from points.')) save(finish(s,Date.now(),'Ended early'))}}>End session</button>
    </div>
  </section>
}

export function Results({id,done}:{id:string,done:()=>void}) {
  const {s,bank} = useRoom()
  const a = s.attempts.filter(x => x.session===id)
  const r = s.reports.find(x => x.id===id)!
  const [misses,only] = useState(false)
  const n = a.filter(x => x.earned<x.max).length
  return <section className="panel stack">
    <p className="kicker">{r.adaptive ? 'Adaptive' : r.mode} · {r.reason}</p>
    <h2>{points(a).label}{a.length ? ' points' : ''}</h2>
    <p>{a.length} of {r.length} answered · {n} below full credit · {r.length-a.length} unanswered</p>
    <p className="sub">Unanswered items are excluded from points. Review each decision below.</p>
    {r.mode==='Simulation' && <details><summary>Actual simulation mix</summary>
      <p>Of {a.length} answers, {a.filter(x => x.caseId).length} were case items and {a.filter(x => !x.caseId && x.step).length} were stand-alone clinical judgment items. Small pools can miss targets.</p>
      {keys.map(k => <div key={k} className="between ruled">{domains[k][0]}<b>{a.filter(x => x.domain===k).length} · target {domains[k][1]}%</b></div>)}
    </details>}
    {r.adaptive && <details><summary>How this round adapted</summary>
      <p>Each answer moved the next question toward an easier or harder level. The levels are estimates from the kind of thinking each question asks for, not from exam data. They aren’t a score, and they don’t predict a pass.</p>
      {bands.map(b => <div key={b} className="between ruled">{b}<b>{a.filter(x => { const q = bank.items.find(y => ref(y)===ref(x)); return q && band(q)===b }).length}</b></div>)}
    </details>}
    <label className="check"><input type="checkbox" checked={misses} onChange={e => only(e.target.checked)}/>Only missed or partial</label>
    {a.map((x,i) => {
      if (misses && x.earned===x.max) return null
      const q = bank.items.find(y => ref(y)===ref(x))
      return <details key={i}><summary>{i+1}. {q?.title ?? 'Earlier version'} · {x.earned}/{x.max}</summary>
        {q ? <div className="stack"><Patient q={q}/><h3>{q.stem}</h3><Explanation q={q} attempt={x}/></div> : <p>This item version is no longer available.</p>}
      </details>
    })}
    <div><button className="primary" onClick={done}>Done</button></div>
  </section>
}
