import { useState } from 'react'
import { about, domains, keys, formats, type Domain } from '@/lib/nclex/blueprint'
import { select, all, filter, simulate, historyOptions, type Filters } from '@/lib/nclex/select'
import { available } from '@/lib/nclex/adaptive'
import { useRoom, Empty } from './context'

const historyNames: Record<Filters['history'],string> = { Mixed:'New and old questions', Unused:'Only ones I haven’t seen', Missed:'Only ones I missed',
  Marked:'Only ones I flagged', 'Previously correct':'Only ones I got right' }

export function DomainPicker({value,onChange}:{ value:Domain[],onChange:(d:Domain[])=>void }) {
  return <fieldset><legend className="sr">Subjects</legend><div className="choice-list">
    <label className={'pick'+(value.length ? '' : ' chosen')}><input type="checkbox" checked={!value.length} onChange={() => onChange([])}/><span>All subjects<small>A mix, like the real exam</small></span></label>
    {keys.map(k => <label key={k} className={'pick'+(value.includes(k) ? ' chosen' : '')}><input type="checkbox" checked={value.includes(k)}
      onChange={() => onChange(value.includes(k) ? value.filter(x => x!==k) : [...value,k])} /><span>{domains[k][0]}<small>{about[k]}</small></span></label>)}
  </div></fieldset>
}
function Pick({name,options,value,onChange}:{name:string,options:(readonly [string,string,string])[],value:string,onChange:(v:string)=>void}) {
  return <fieldset><legend className="sr">{name}</legend><div className="choice-list">{options.map(([k,label,text]) =>
    <label key={k} className={'pick'+(value===k ? ' chosen' : '')}><input type="radio" name={name} checked={value===k} onChange={() => onChange(k)}/><span>{label}<small>{text}</small></span></label>)}</div></fieldset>
}
const feedback = [['Tutor','After each question','Best for learning. See why right away.'],['Exam','At the end','Best for testing yourself.']] as const
const counts = [5,10,25,50,75]

export function Builder() {
  const { s,bank,launch,now } = useRoom()
  const [mode,setMode] = useState<'Tutor'|'Exam'>('Tutor')
  const [cases,setCases] = useState(false)
  const [timed,setTimed] = useState(false)
  const [adaptive,adapt] = useState(true)
  const [count,change] = useState(10)
  const [f,set] = useState<Filters>(all)
  if (!bank.items.length) return <Empty/>
  const singles = bank.items.filter(q => !q.caseId)
  const list = filter(singles,s,f)
  const n = Math.min(list.length,count)
  const options = (field: 'system'|'population'|'type'|'difficulty') => [...new Set(singles.map(q => q[field]))].filter((x): x is string => !!x).sort()
  const mixed = !f.domains.length && !f.format && !f.system && !f.population && !f.difficulty && f.history === 'Mixed'
  const extras = [f.system,f.population,f.format,f.difficulty].filter(Boolean).length+Number(f.history!=='Mixed')
  const finished = new Set(bank.cases.filter(c => s.attempts.some(a => a.caseId===c.id && a.step==='Evaluate outcomes')).map(c => c.id))
  const startCase = (id:string) => launch(bank.items.filter(q => q.caseId===id),mode,timed ? 12 : 0)
  const nextCase = bank.cases.find(c => !finished.has(c.id)) ?? bank.cases[0]
  const when = <><h2>When do you want to see the answers?</h2>
    <Pick name="When to see answers" options={[...feedback]} value={mode} onChange={v => setMode(v as typeof mode)}/></>
  const timer = <label className="check"><input type="checkbox" checked={timed} onChange={e => setTimed(e.target.checked)}/>Use a timer ({cases ? '12 minutes for the case' : '2 minutes a question'})</label>
  return <>
    <div className="tabs row" role="group" aria-label="Kind of test">{['Questions','Case study'].map((label,i) => <button key={label} aria-pressed={cases===!!i} onClick={() => setCases(!!i)}>{label}</button>)}</div>
    {cases ? <>
      <section className="panel stack">{when}{timer}</section>
      <section className="panel stack"><h2>Pick a case</h2>
        <p>You follow one patient through six questions. The patient’s chart updates as you go.</p>
        {nextCase ? <div><button className="primary" disabled={!!s.active} onClick={() => startCase(nextCase.id)}>Start the next case</button></div> : <p>No cases are available yet.</p>}
        {bank.cases.length>0 && <details><summary>Choose from all {bank.cases.length} cases</summary>
          {bank.cases.map(c => <div className="between ruled" key={c.id}><span>{c.title}{finished.has(c.id) && <small className="sub"> · Done</small>}</span>
            <button disabled={!!s.active} aria-label={'Start case: '+c.title} onClick={() => startCase(c.id)}>Start</button></div>)}</details>}
      </section>
    </> : <>
      <section className="panel stack">{when}</section>
      <section className="panel stack"><h2>What do you want to study?</h2>
        <DomainPicker value={f.domains} onChange={domains => set({...f,domains})}/></section>
      <section className="panel stack"><h2>How many questions?</h2>
        <div className="row counts" role="group" aria-label="Number of questions">{counts.map(k => <button key={k} aria-pressed={count===k} onClick={() => change(k)}>{k}</button>)}</div>
        {timer}
        <details><summary>More options{extras ? ' ('+extras+' on)' : ''}</summary><div className="stack">
          <div className="two">
            <label>Another number of questions<input type="number" min="1" max={singles.length} value={count||''} onChange={e => change(Math.max(0,Math.floor(+e.target.value)))}/></label>
            <label>Which questions<select value={f.history} onChange={e => set({...f,history:e.target.value as Filters['history']})}>
              {historyOptions.map(x => <option key={x} value={x}>{historyNames[x]}</option>)}</select></label>
            {(['system','population','type','difficulty'] as const).map(k => {
              const name = k === 'type' ? 'format' : k
              return options(k).length>0 && <label key={k}>{{system:'Body system or topic',population:'Patient group',type:'Kind of question',difficulty:'Difficulty'}[k]}
                <select value={f[name]} onChange={e => set({...f,[name]:e.target.value})}>
                  <option value="">All</option>
                  {options(k).map(x => <option key={x} value={x}>{k==='type' ? formats[x as keyof typeof formats] : x}</option>)}
                </select></label>
            })}
          </div>
          <label className="check"><input type="checkbox" checked={adaptive} onChange={e => adapt(e.target.checked)}/>Give me more of what I get wrong</label>
          {extras>0 && <div><button onClick={() => set({...all,domains:f.domains})}>Clear these options</button></div>}
        </div></details>
      </section>
      <div className="start-bar"><p role="status">{list.length ? list.length.toLocaleString('en-US')+(list.length===1 ? ' question matches' : ' questions match')+(list.length<count ? '. You’ll get all of them.' : '.') : 'No questions match. Pick more subjects or clear the options.'}</p>
        <button className="primary" disabled={!n||!!s.active} onClick={() => launch(select(list,s,n,Date.now(),adaptive,now),mode,timed ? n*2 : 0,mixed)}>Start {n} {n===1?'question':'questions'}</button></div>
    </>}
  </>
}

function Adaptive() {
  const { s,bank,adapt } = useRoom()
  const lengths = available(bank.items)
  const [length,set] = useState(lengths.includes(25) ? 25 : lengths[0])
  const [mode,setMode] = useState<'Tutor'|'Exam'>('Exam')
  const [timed,setTimed] = useState(false)
  const minutes = length >= 85 ? 300 : length*2
  return <section className="panel stack">
    <h2>Adaptive exam</h2>
    <p>Works most like the real NCLEX. Get one right and the next question tends to be harder. Get one wrong and it tends to be easier.</p>
    {lengths.length ? <>
      <div className="two">
        <label>Number of questions<select value={length} onChange={e => set(+e.target.value)}>{lengths.map(n => <option key={n} value={n}>{n} questions</option>)}</select></label>
        <label>When to see answers<select value={mode} onChange={e => setMode(e.target.value as typeof mode)}><option value="Exam">At the end</option><option value="Tutor">After each question</option></select></label>
      </div>
      <label className="check"><input type="checkbox" checked={timed} onChange={e => setTimed(e.target.checked)}/>Use a timer ({clock(minutes)})</label>
      <div><button className="primary" disabled={!!s.active} onClick={() => adapt(length,mode,timed ? minutes : 0)}>Start adaptive exam</button></div>
    </> : <p>This opens when there are at least 15 single questions.</p>}
  </section>
}
const clock = (m:number) => m>=60 && m%60===0 ? m/60+(m===60 ? ' hour' : ' hours') : m+' minutes'

export function Simulator() {
  const { s,bank,launch,now } = useRoom()
  const max = Math.min(150,bank.items.filter(q => !q.caseId).length+18)
  const [count,set] = useState(Math.min(max,85))
  if (!bank.items.length) return <Empty/>
  const available = bank.cases.length >= 3 && max > 18
  const minutes = count >= 85 ? 300 : count*2
  return <><Adaptive/><section className="panel stack">
    <h2>{max < 85 ? 'Short timed exam' : 'Full-length exam'}</h2>
    <p>{count} questions in {clock(minutes)}, including three case studies. You see your answers at the end, and you can’t go back to change one.</p>
    <p>The clock keeps running if you pause or close the page, so start when you have time to finish.</p>
    {available ? <>
      {max >= 85 && <label>Number of questions<select value={count} onChange={e => set(+e.target.value)}>{[85,100,125,150].filter(n => n<=max).map(n => <option key={n} value={n}>{n} questions</option>)}</select></label>}
      <div><button disabled={!!s.active} className="primary" onClick={() => launch(simulate(bank.items,s,count,Date.now(),now),'Simulation',minutes,true)}>Start {count}-question exam</button></div>
    </> : <p>This opens when there are three case studies and enough single questions.</p>}
  </section>
  <details className="panel"><summary>How is this different from the real NCLEX?</summary>
    <p>The real exam has 85 to 150 questions and a five-hour limit. It knows how hard each question is from many test takers, and it decides when to stop. Here the difficulty is an estimate and you choose the length. Your result can’t tell you if you would pass.</p></details></>
}
