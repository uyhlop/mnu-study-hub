import { useState } from 'react'
import { domains, keys, formats, type Domain } from '@/lib/nclex/blueprint'
import { summarize } from '@/lib/nclex/metrics'
import { select, all, filter, simulate, historyOptions, type Filters } from '@/lib/nclex/select'
import { available } from '@/lib/nclex/adaptive'
import { useRoom, Empty } from './context'

export function DomainPicker({value,onChange}:{ value:Domain[],onChange:(d:Domain[])=>void }) {
  return <fieldset><legend>Blueprint areas · leave blank for all</legend><div className="choice-list">
    {keys.map(k => <label key={k}><input type="checkbox" checked={value.includes(k)}
      onChange={() => onChange(value.includes(k) ? value.filter(x => x!==k) : [...value,k])} />{domains[k][0]}</label>)}
  </div></fieldset>
}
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
  const weak = summarize(s,bank.items,now).weak.map(a => a.key)
  const weakPool = singles.filter(q => weak.includes(q.domain))
  const n = Math.min(list.length,count)
  const options = (field: 'system'|'population'|'type'|'difficulty') => [...new Set(singles.map(q => q[field]))].filter((x): x is string => !!x).sort()
  const quick = (pool:typeof singles,mixed:boolean) => launch(select(pool,s,10,Date.now(),true,now),'Tutor',0,mixed)
  const mixed = !f.domains.length && !f.format && !f.system && !f.population && !f.difficulty && f.history === 'Mixed'
  return <>
    <div className="panel stack">
      <h2>Quick start</h2>
      <div className="row">
        <button className="primary" disabled={!!s.active || !singles.length} onClick={() => quick(singles,true)}>Mixed NCLEX</button>
        <button disabled={!!s.active || !weakPool.length} onClick={() => quick(weakPool,false)}>Weak areas</button>
      </div>
      <p className="sub">Up to 10 stand-alone questions with instant feedback. {weakPool.length ? 'Weak areas use your lowest point scores.' : 'Weak areas open after a missed point in an available area.'}</p>
    </div>
    <div className="panel stack">
      <h2>Build a session</h2>
      <div className="row">{['Stand-alone','Case study'].map((label,i) => <button key={label} aria-pressed={cases===!!i} onClick={() => setCases(!!i)}>{label}</button>)}</div>
      <div className="two">
        <label>Feedback<select value={mode} onChange={e => setMode(e.target.value as typeof mode)}><option value="Tutor">Tutor · after each answer</option><option value="Exam">Exam · at the end</option></select></label>
        <label>Timing<select value={timed?'yes':'no'} onChange={e => setTimed(e.target.value==='yes')}><option value="no">Untimed</option><option value="yes">Timed · 2 min per item</option></select></label>
      </div>
      {cases ? <>
        <p>Each case unfolds in six steps. You’ll see new chart entries as the case progresses.</p>
        {!bank.cases.length && <p>No cases are available yet.</p>}
        {bank.cases.map(c => <div className="between ruled" key={c.id}><h3>{c.title}</h3><button disabled={!!s.active} onClick={() => launch(bank.items.filter(q => q.caseId === c.id),mode,timed ? 12 : 0)}>Start case</button></div>)}
      </> : <>
        <div className="two">
          <label>Questions<input type="number" min="1" max={singles.length} value={count||''} onChange={e => change(Math.max(0,Math.floor(+e.target.value)))}/></label>
          <label>Question history<select value={f.history} onChange={e => set({...f,history:e.target.value as Filters['history']})}>
            {historyOptions.map(x => <option key={x}>{x}</option>)}</select></label>
          {(['system','population','type','difficulty'] as const).map(k => {
            const name = k === 'type' ? 'format' : k
            return <label key={k}>{{system:'System or topic',population:'Population',type:'Question format',difficulty:'Difficulty'}[k]}
              <select disabled={!options(k).length} value={f[name]} onChange={e => set({...f,[name]:e.target.value})}>
                <option value="">{options(k).length ? 'All' : 'Unrated'}</option>
                {options(k).map(x => <option key={x} value={x}>{k==='type' ? formats[x as keyof typeof formats] : x}</option>)}
              </select>
            </label>
          })}
        </div>
        <details><summary>Blueprint areas · {f.domains.length || 'All'}</summary><DomainPicker value={f.domains} onChange={domains => set({...f,domains})}/></details>
        <label className="check"><input type="checkbox" checked={adaptive} onChange={e => adapt(e.target.checked)}/>Prioritize weak areas and due concepts</label>
        <div className="between"><p role="status">{list.length ? list.length+' available · '+n+' in this round' : 'No matches. Broaden your filters.'}</p>
          <button onClick={() => set(all)}>Clear filters</button></div>
        <div><button className="primary" disabled={!n||!!s.active} onClick={() => launch(select(list,s,n,Date.now(),adaptive,now),mode,timed ? n*2 : 0,mixed)}>Start {n} {n===1?'question':'questions'} →</button></div>
      </>}
    </div>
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
    <p className="kicker">Adapts as you answer</p><h2>Adaptive round</h2>
    <p>Each question depends on your last answers. The round follows the 2026 blueprint and moves to easier or harder questions as you go.</p>
    {lengths.length ? <>
      <div className="two">
        <label>Length<select value={length} onChange={e => set(+e.target.value)}>{lengths.map(n => <option key={n} value={n}>{n} questions</option>)}</select></label>
        <label>When to see answers<select value={mode} onChange={e => setMode(e.target.value as typeof mode)}><option value="Exam">At the end</option><option value="Tutor">After each question</option></select></label>
      </div>
      <label className="check"><input type="checkbox" checked={timed} onChange={e => setTimed(e.target.checked)}/>Timed · {minutes} minutes</label>
      <p className="sub">The real exam uses question difficulties measured on many test takers and stops by its own rules. This round uses estimated levels and a set length. It gives no pass prediction.</p>
      <div><button className="primary" disabled={!!s.active} onClick={() => adapt(length,mode,timed ? minutes : 0)}>Start adaptive round</button></div>
    </> : <p>An adaptive round needs at least 15 stand-alone questions.</p>}
  </section>
}

export function Simulator() {
  const { s,bank,launch,now } = useRoom()
  const max = Math.min(150,bank.items.filter(q => !q.caseId).length+18)
  const [count,set] = useState(Math.min(max,85))
  if (!bank.items.length) return <Empty/>
  const available = bank.cases.length >= 3 && max > 18
  const minutes = count >= 85 ? 300 : count*2
  return <><Adaptive/><section className="panel stack">
    <p className="kicker">Timed · One way</p><h2>{max < 85 ? 'Short simulation' : 'Fixed-length simulation'}</h2>
    <p>The real exam uses computerized adaptive testing, runs 85–150 items and allows five hours. This practice uses a fixed length and blueprint targets. It cannot reproduce the official adaptive algorithm or predict a pass.</p>
    <p>Three complete cases, one item at a time. Submitted answers lock. Breaks count against the clock, including after you close the tab. Feedback appears at the end. Every answered item counts.</p>
    {available ? <>
      {max < 85 ? <p className="notice">This bank supports {max} unique items with three cases. A full simulation requires 85. Short practice allows two minutes per item.</p> :
        <label>Number of questions<select value={count} onChange={e => set(+e.target.value)}>{Array.from({length:max-84},(_,i) => <option key={i}>{85+i}</option>)}</select></label>}
      <div><button disabled={!!s.active} className="primary" onClick={() => launch(simulate(bank.items,s,count,Date.now(),now),'Simulation',minutes,true)}>Start {count} items · {minutes} min</button></div>
    </> : <p>Simulation needs three complete cases and stand-alone questions.</p>}
  </section></>
}
