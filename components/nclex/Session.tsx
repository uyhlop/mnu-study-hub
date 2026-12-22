import { useEffect, useRef, useState, type ReactNode } from 'react'
import { domains, formatHelp, formats, keys, modeNames, steps } from '@/lib/nclex/blueprint'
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
    <summary>Patient chart: {chart.title}</summary>
    <dl>{entries.map((e,i) => <div key={i}>
      <dt>{e.time} · {e.kind}{steps[e.step]===q.step && <span className="new">New</span>}</dt><dd>{e.text}</dd>
    </div>)}</dl>
  </details>
}

function Fields({q,answer,pick}:{q:Item,answer:Response,pick:(v:Response)=>void}) {
  function update(i:number,a:number[]) { pick(answer.map((v,j) => i===j ? a : v)) }
  if (q.type === 'order') {
    const g = q.groups[0], chosen=answer[0]
    return <fieldset className="stack"><legend className="sr">Steps</legend>
      <ol aria-live="polite" className="order">{chosen.map((n,i) => <li key={n}><button onClick={() => update(0,chosen.filter(v => v!==n))}>
        <b>{i+1}</b><span>{g.options[n].text}</span><small>Undo</small></button></li>)}</ol>
      {g.options.map((o,i) => !chosen.includes(i) && <button key={i} className="option" onClick={() => update(0,[...chosen,i])}>{o.text}</button>)}
    </fieldset>
  }
  if (q.type === 'matrix') return <table className="matrix">
    <caption className="sr">Choose one answer in each row</caption>
    <thead><tr><th scope="col"><span className="sr">Item</span></th>{q.groups[0].options.map((o,i) => <th key={i} scope="col">{o.text}</th>)}</tr></thead>
    <tbody>{q.groups.map((g,i) => <tr key={i}>
      <th scope="row">{g.prompt}</th>{g.options.map((o,j) => <td key={j}>
        <label><input type="radio" aria-label={g.prompt+' · '+o.text} name={'row'+i} checked={answer[i][0]===j} onChange={() => update(i,[j])}/></label>
      </td>)}
    </tr>)}</tbody>
  </table>
  if (q.type === 'cloze' || q.type === 'match') return <div className="stack">
        {q.groups.map((g,i) => <label key={i}>{g.prompt}
      <select value={answer[i][0] ?? ''} onChange={e => update(i,e.target.value==='' ? [] : [+e.target.value])}>
        <option value="">Choose an answer</option>{g.options.map((o,j) => <option key={j} value={j}>{o.text}</option>)}
      </select>
    </label>)}
  </div>
  return <div className={'groups '+q.type}>
    {q.groups.map((g,i) => {
      const max = limit(q,g), many = max > 1, chosen = answer[i]
      return <fieldset key={i}><legend className={q.groups.length===1 ? 'sr' : undefined}>{g.prompt}{g.count && many ? ' · Choose '+max+' ('+chosen.length+' chosen)' : ''}</legend>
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
  'exact':'You earn the point only when the whole answer is right.',
  'zero-one':'Each right choice earns one point.',
  'plus-minus':'Each right choice adds a point and each wrong choice takes one away. You can’t go below zero.',
  'rationale':'The first part must be right to earn any points. After that, each right choice earns one.',
}

function Reason({mark,label,text,why}:{mark?:'right'|'wrong',label?:string,text:string,why:string}) {
  return <div className={'reason '+(mark ?? '')}>
    <span className="mark" aria-hidden="true">{mark==='right' ? '✓' : mark==='wrong' ? '✗' : ''}</span>
    <div>{label && <b className="tag">{label}</b>}<strong>{text}</strong><p>{why}</p></div>
  </div>
}
/** The student's own choices, marked, with the reason for each one. */
function Choices({q,attempt}:{q:Item,attempt?:Attempt}) {
  if (q.type==='order') return <div className="stack compact"><h3>The right order</h3>
    {q.groups[0].key.map((n,i) => {
      const at = attempt?.answer[0].indexOf(n) ?? -1
      return <Reason key={n} mark={at<0 ? undefined : at===i ? 'right' : 'wrong'} label={at>=0 && at!==i ? 'You put this at step '+(at+1) : undefined}
        text={(i+1)+'. '+q.groups[0].options[n].text} why={q.groups[0].options[n].why}/>
    })}</div>
  if (q.groups.length===1) return <div className="stack compact">{q.groups[0].options.map((o,j) => {
    const chosen = !!attempt?.answer[0].includes(j), target = q.groups[0].key.includes(j)
    return <Reason key={j} mark={target ? 'right' : chosen ? 'wrong' : undefined} text={o.text} why={o.why}
      label={target ? chosen ? 'Correct · You chose this' : attempt ? 'Correct · You missed this' : 'Correct answer' : chosen ? 'Incorrect · You chose this' : undefined}/>
  })}</div>
  return <div className="stack">{q.groups.map((g,i) => {
    const chosen = attempt?.answer[i] ?? []
    const main = g.options.map((_,j) => j).filter(j => g.key.includes(j) || chosen.includes(j))
    // A matrix row gives every column the same reason, so there is nothing more to show.
    const rest = g.options.map((_,j) => j).filter(j => !main.includes(j) && !main.some(k => g.options[k].why===g.options[j].why))
    return <section key={i} className="stack compact"><h3>{g.prompt}</h3>
      {main.map(j => <Reason key={j} mark={g.key.includes(j) ? 'right' : 'wrong'} text={g.options[j].text} why={g.options[j].why}
        label={g.key.includes(j) ? chosen.includes(j) ? 'Correct · You chose this' : 'Correct answer' : 'Incorrect · You chose this'}/>)}
      {rest.length>0 && <details><summary>Why not the others?</summary><div className="stack compact">
        {rest.map(j => <Reason key={j} text={g.options[j].text} why={g.options[j].why}/>)}</div></details>}
    </section>
  })}</div>
}
export function Explanation({q,attempt,children}:{q:Item,attempt?:Attempt,children?:ReactNode}) {
  const result = !attempt ? '' : attempt.earned === attempt.max ? 'Correct' : attempt.earned ? 'Partly correct' : 'Incorrect'
  return <div className="explanation">
    <div className="stack">
      {children}
      {attempt && <p className={'result '+(result==='Correct' ? 'right' : result==='Incorrect' ? 'wrong' : 'part')} role="status">
        <b>{result}</b>{attempt.max>1 && <span>{attempt.earned} of {attempt.max} points</span>}</p>}
      {attempt && attempt.max>1 && attempt.earned<attempt.max && <p className="sub">{policies[q.policy]}</p>}
      <Choices q={q} attempt={attempt}/>
    </div>
    <div className="stack why">
      <h3>Explanation</h3><p>{q.rationale}</p>
      <p className="remember"><b>Remember</b>{q.pearl}</p>
      <p className="sub">Subject: {domains[q.domain][0]}{q.step && ' · Skill: '+q.step}</p>
      <div className="sources"><span className="sub">Source</span>{q.sources.map(x => <a key={x.url} href={x.url} target="_blank" rel="noreferrer">{x.label} ↗</a>)}</div>
      {q.status !== 'published' && <p className="sub"><b>AI-written, not reviewed.</b> {q.tags.includes('check-source') ? 'The source doesn’t cover every detail here, so check this one with care.' : 'If an answer looks wrong, trust your course materials.'}</p>}
      <Actions q={q}/>
    </div>
  </div>
}
function timer(ms:number) {
  const seconds = Math.max(0,Math.ceil(ms/1000))
  return [Math.floor(seconds/3600),Math.floor(seconds/60)%60,seconds%60].map(n => String(n).padStart(2,'0')).join(':')
}
/** Numbers down the side, as on a test. In practice, a finished question opens for another look. */
function Rail({length,index,at,attempts,open}:{length:number,index:number,at:number,attempts:Attempt[],open?:(i:number)=>void}) {
  const here = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    const el = here.current, box = el?.closest('.rail')
    if (el && box) box.scrollTop = el.offsetTop-box.clientHeight/2
  },[at])
  return <nav className="rail" aria-label="Questions in this test"><ol>{Array.from({length},(_,i) => {
    const a = attempts.find(x => x.index===i)
    const mark = !a || !open ? '' : a.earned===a.max ? 'right' : a.earned ? 'part' : 'wrong'
    const note = i===index && !a ? 'current' : !a ? 'not reached' : mark ? {right:'correct',part:'partly correct',wrong:'incorrect'}[mark] : 'answered'
    return <li key={i}><button ref={i===at ? here : undefined} className={mark} aria-current={i===at ? 'step' : undefined}
      disabled={!open || (i!==index && !a)} aria-label={'Question '+(i+1)+', '+note} onClick={() => open?.(i)}>
      {i+1}<span aria-hidden="true">{mark==='right' ? '✓' : mark==='wrong' ? '✗' : mark==='part' ? '◐' : a ? '•' : ''}</span></button></li>
  })}</ol></nav>
}
export function SessionView({onLeave}:{onLeave:()=>void}) {
  const { s,bank,now,save } = useRoom()
  const a = s.active!
  const tutor = a.mode==='Tutor'
  const [look,peek] = useState<number|null>(null)
  const done = s.attempts.filter(x => x.session===a.id)
  const at = look ?? a.index
  const q = bank.items.find(x => ref(x)===a.order[at])!
  const attempt = done.find(x => x.index===at)
  const showing = look!==null || a.feedback
  const length = a.target ?? a.order.length
  const last = a.index === length-1
  const marked = s.marked.includes(q.id)
  const paused = a.breakAt!==null
  const complete = ready(q,a.draft)
  const next = () => { peek(null); save(advance(s,bank.items,Date.now())) }
  const open = (i:number) => peek(i===a.index ? null : i)
  const feedback = useRef<HTMLDivElement>(null)
  useEffect(() => { if (showing) { feedback.current?.focus({preventScroll:true}); window.scrollTo(0,0) } },[showing,at])
  useEffect(() => {
    function key(e:KeyboardEvent) {
      if (e.code !== 'Space' || !a.feedback || look!==null || a.breakAt!==null || e.repeat || e.altKey || e.ctrlKey ||
        (e.target as HTMLElement)?.closest('button,a,input,select,textarea,summary')) return
      e.preventDefault()
      save(advance(s,bank.items,Date.now()))
    }
    window.addEventListener('keydown',key)
    return () => window.removeEventListener('keydown',key)
  },[a,bank,s,save,look])
  const exit = () => {
    if (tutor) return onLeave()
    if (confirm(a.deadline ? 'Leave this test? Your answers are saved, but the clock keeps running. Open NCLEX again to continue.' :
      'Leave this test? Your answers are saved. Open NCLEX again to continue.')) location.href = '/'
  }
  const left = length-done.length
  return <section className="rn-test" aria-label="Test">
    <div className="test-top">
      <div className="test-where"><b>Question {at+1} of {length}</b>
        {a.deadline && <span role="timer" className="figure"><span className="sr">Time left </span>{timer(a.deadline-now)}</span>}</div>
      <div className="test-tools">
        {!paused && <SessionTools tutor={tutor}/>}
        {!paused && <button aria-pressed={marked} onClick={() => save({...s,marked:marked?s.marked.filter(id => id!==q.id):[...s.marked,q.id]})}>{marked?'★ Flagged':'☆ Flag'}</button>}
        <button onClick={() => save(toggleBreak(s,Date.now()))}>{paused ? 'Resume' : 'Pause'}</button>
        <button onClick={exit}>Save and exit</button>
      </div>
      <progress aria-label="Questions answered" value={done.length} max={length}/>
    </div>
    <div className="test-body">
      <Rail length={length} index={a.index} at={at} attempts={done} open={tutor && !paused ? open : undefined}/>
      <div className="test-page">
        {paused ? <div className="panel stack"><h2>Paused</h2><p>{a.deadline ? 'The clock is still running, as it does on exam day.' : 'Take your time. Your answers are saved.'}</p></div> :
        <div className={q.caseId ? 'case-layout' : 'stack'} key={ref(q)}>
          <Patient q={q}/>
          <div className={'panel stack'+(showing ? ' answered' : ' asking')}>
            {showing ? <div tabIndex={-1} ref={feedback} role="group" aria-label="Your answer and the explanation">
              <Explanation q={q} attempt={attempt}><Kind q={q}/><h2 className="question">{q.stem}</h2></Explanation>
            </div> : <>
              <Kind q={q}/>
              <h2 className="question">{q.stem}</h2>
              <p className="how">{formatHelp[q.type]}</p>
              <Fields q={q} answer={a.draft} pick={draft => save({...s,active:{...a,draft}})}/>
            </>}
          </div>
        </div>}
      </div>
    </div>
    {/* Submit comes first for the keyboard. CSS places it on the right. */}
    <div className="test-bar">
      {!paused && (look!==null ? <button className="primary" onClick={() => open(at+1)}>Next</button> :
        a.feedback ? <button className="primary" onClick={next}>{last ? 'See results' : 'Next question'}</button> :
        <button className="primary" disabled={!complete} onClick={() => save(submit(s,bank.items,Date.now()))}>Submit answer</button>)}
      {!paused && tutor && at>0 && <button onClick={() => open(at-1)}>Back</button>}
      <span className="hint" role="status">{!paused && !showing && !complete && (q.type==='order' ? 'Place every step to continue' : q.groups.length>1 ? 'Answer every part to continue' : 'Choose an answer to continue')}</span>
      <button onClick={() => {if (confirm(left ? 'End this test now? You still have '+left+(left===1 ? ' question' : ' questions')+' left. They won’t count against you.' : 'End this test and see your results?')) save(finish(s,Date.now(),'Ended early'))}}>End test</button>
    </div>
  </section>
}
function Kind({q}:{q:Item}) {
  return <p className="sub kind">{q.caseId && 'Case study, part '+(steps.indexOf(q.step!)+1)+' of 6 · '}{formats[q.type]}{q.status !== 'published' && ' · AI-written, not reviewed'}</p>
}

export function Results({id,done}:{id:string,done:()=>void}) {
  const {s,bank} = useRoom()
  const a = s.attempts.filter(x => x.session===id)
  const r = s.reports.find(x => x.id===id)!
  const [misses,only] = useState(false)
  const missed = a.filter(x => x.earned<x.max).length, right = a.length-missed
  const partly = a.filter(x => x.earned && x.earned<x.max).length
  const areas = keys.map(k => ({ k, rows:a.filter(x => x.domain===k) })).filter(x => x.rows.length)
    .sort((x,y) => points(x.rows).ratio!-points(y.rows).ratio!)
  return <>
    <section className="panel stack">
      <p className="kicker">{r.adaptive ? 'Adaptive exam' : modeNames[r.mode]} · {r.reason}</p>
      <h2 className="large">{a.length ? 'You got '+right+' of '+a.length+' right' : 'No questions answered'}</h2>
      {a.length>0 && <progress aria-label="Questions right" value={right} max={a.length}/>}
      <p>{partly>0 && partly+(partly===1 ? ' answer was' : ' answers were')+' partly right. '}{r.length>a.length && (r.length-a.length)+' not answered. These don’t count against you. '}{missed>0 && 'The ones you missed are saved in Missed questions.'}</p>
      <div className="row"><button className="primary" onClick={done}>Done</button><a className="action" href="#practice" onClick={done}>Start another</a></div>
    </section>
    {areas.length>1 && <section className="panel stack"><h2>By subject</h2>
      {areas.map(x => <div key={x.k} className="stack compact"><div className="between"><span>{domains[x.k][0]}</span><b>{x.rows.filter(y => y.earned===y.max).length} of {x.rows.length} right</b></div>
        <progress aria-hidden="true" value={points(x.rows).earned} max={points(x.rows).max}/></div>)}
    </section>}
    <section className="panel stack"><div className="between"><h2>Your answers</h2>
      <label className="check"><input type="checkbox" checked={misses} onChange={e => only(e.target.checked)}/>Only show ones I missed</label></div>
      {misses && !missed && <p>You didn’t miss any.</p>}
      {a.map((x,i) => {
        if (misses && x.earned===x.max) return null
        const q = bank.items.find(y => ref(y)===ref(x))
        const mark = x.earned===x.max ? 'right' : x.earned ? 'part' : 'wrong'
        return <details key={i} className="answer-row"><summary><span className={'badge '+mark}>{{right:'✓ Correct',part:'◐ Partly',wrong:'✗ Missed'}[mark]}</span> {i+1}. {q?.stem ?? 'This question has since changed'}</summary>
          {q ? <div className="stack"><Patient q={q}/><Explanation q={q} attempt={x}/></div> : <p>The version you answered is no longer available.</p>}
        </details>
      })}
    </section>
    {(r.mode==='Simulation' || r.adaptive) && <section className="panel stack"><h2>About this exam</h2>
      <p>This is practice, not a prediction. It can’t tell you if you would pass the NCLEX.</p>
      {r.mode==='Simulation' && <details><summary>Mix of questions</summary>
        <p>{a.filter(x => x.caseId).length} came from case studies and {a.filter(x => !x.caseId && x.step).length} were single clinical judgment questions.</p>
        {keys.map(k => <div key={k} className="between ruled">{domains[k][0]}<b>{a.filter(x => x.domain===k).length} · exam target {domains[k][1]}%</b></div>)}
      </details>}
      {r.adaptive && <details><summary>How this exam adapted</summary>
        <p>Each answer moved the next question toward an easier or harder level. The levels are estimates from the kind of thinking each question asks for, not from exam data. They aren’t a score, and they don’t predict a pass.</p>
        {bands.map(b => <div key={b} className="between ruled">{b}<b>{a.filter(x => { const q = bank.items.find(y => ref(y)===ref(x)); return q && band(q)===b }).length}</b></div>)}
      </details>}
    </section>}
  </>
}
