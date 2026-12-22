import { useEffect, useRef, useState } from 'react'
import { calculatorKeys, cleared, fromKeyboard, press, type CalculatorKey } from '@/lib/nclex/calculator'
import { findLabs, labGroups, labReview, labsApproved } from '@/lib/nclex/labs'
import { useRoom } from './context'

const faces: Partial<Record<CalculatorKey,[string,string]>> = { C:['C','Clear'], back:['⌫','Delete last digit'], sign:['±','Change sign'],
  '/':['÷','Divide'], '*':['×','Multiply'], '-':['−','Subtract'], '+':['+','Add'], '=':['=','Equals'], '.':['.','Decimal point'] }

function CalculatorPad() {
  const [s,set] = useState(cleared)
  const display = useRef<HTMLInputElement>(null)
  useEffect(() => display.current?.focus(),[])
  return <section className="panel calc" aria-label="Calculator" onKeyDown={e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return
    const k = e.key==='Enter' && e.target===display.current ? '=' : fromKeyboard(e.key)
    if (!k) return
    e.preventDefault()
    set(v => press(v,k))
  }}>
    <label>Calculator<input ref={display} readOnly inputMode="none" value={s.shown.replace('-','−')}/></label>
    <div className="pad">{calculatorKeys.map(k => <button key={k} type="button" className={k==='=' ? 'primary wide' : ''}
      aria-label={faces[k]?.[1]} aria-pressed={['+','-','*','/'].includes(k) ? s.op===k : undefined} onClick={() => set(v => press(v,k))}>{faces[k]?.[0] ?? k}</button>)}</div>
    <p className="sub">Works left to right. Round only at the end.</p>
  </section>
}

export function LabTable() {
  const [query,search] = useState('')
  const [group,pick] = useState('')
  const [quiz,test] = useState(false)
  const [shown,reveal] = useState<string[]>([])
  const rows = findLabs(query,group)
  return <div className="stack">
    <div className="two">
      <label>Find a lab<input type="search" value={query} onChange={e => search(e.target.value)}/></label>
      <label>Group<select value={group} onChange={e => pick(e.target.value)}><option value="">All</option>{labGroups.map(g => <option key={g}>{g}</option>)}</select></label>
    </div>
    <label className="check"><input type="checkbox" checked={quiz} onChange={e => { test(e.target.checked); reveal([]) }}/>Hide ranges to test yourself</label>
    <p className="sub" role="status">{rows.length} {rows.length===1 ? 'lab' : 'labs'}</p>
    {labGroups.filter(g => rows.some(x => x.group===g)).map(g => <section key={g}><h3>{g}</h3><ul className="lined labs">
      {rows.filter(x => x.group===g).map(x => <li key={x.name}>
        <a href={x.url} target="_blank" rel="noreferrer">{x.name}</a>
        {quiz && !shown.includes(x.name) ? <button onClick={() => reveal([...shown,x.name])} aria-label={'Show range for '+x.name}>Show range</button> :
          <span><b>{x.range}</b>{x.note && <small>{x.note}</small>}</span>}
      </li>)}</ul></section>)}
  </div>
}

export function LabValues() {
  const { preview } = useRoom()
  const approved = labsApproved(labReview)
  if (!approved && !preview) return <section className="panel stack"><h2>Lab values are in review</h2>
    <p>The table opens after a clinician and a second editor check it. Until then, MedlinePlus explains each test.</p>
    <a href="https://medlineplus.gov/lab-tests/" target="_blank" rel="noreferrer">Open MedlinePlus lab tests ↗</a></section>
  return <section className="panel stack">
    <h2>Adult reference ranges</h2>
    {!approved && <p className="notice">Draft. Clinical and editorial reviews pending.</p>}
    <p>Labs differ in their ranges. If a question or report gives its own range, use that one. Each name links to its source, checked {labReview.checkedAt}.</p>
    <LabTable/>
  </section>
}

/** Calculator in every round. Lab ranges only with instant feedback, because the exam does not supply them. */
export function SessionTools({tutor}:{tutor:boolean}) {
  const { preview } = useRoom()
  const [open,set] = useState<'calculator'|'labs'|null>(null)
  const toggle = (k: typeof open) => set(open===k ? null : k)
  const allowed = tutor && (preview || labsApproved(labReview))
  return <><div className="row">
    <button aria-expanded={open==='calculator'} onClick={() => toggle('calculator')}>Calculator</button>
    {allowed && <button aria-expanded={open==='labs'} onClick={() => toggle('labs')}>Lab values</button>}
  </div>
  {open==='calculator' && <CalculatorPad/>}
  {open==='labs' && allowed && <section className="panel" aria-label="Lab values"><LabTable/></section>}</>
}
