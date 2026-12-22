'use client'
import { useEffect, useState } from 'react'
import type { Bank } from '@/lib/nclex/schema'
import type { Link } from '@/lib/nclex/bridge'
import Workspace from './Workspace'

// The bank is too large to sit in the page. Nothing opens until every part has arrived,
// because a missing question would end a saved round.
export default function Loader({parts,total,preview,links}: {parts:number,total:number,preview:boolean,links:Link[]}) {
  const [bank,set] = useState<Bank|null>(null)
  const [failed,fail] = useState(false)
  const [tries,retry] = useState(0)
  useEffect(() => {
    let live = true
    Promise.all(Array.from({length:parts},async (_,i): Promise<Bank> => {
      const r = await fetch('/nclex-data/'+i+'.json')
      if (!r.ok) throw Error('Missing part')
      return r.json()
    })).then(list => {
      const items = list.flatMap(b => b.items)
      if (items.length !== total) throw Error('Incomplete bank')
      if (live) set({ version:1, items, cases:list.flatMap(b => b.cases), videos:list.flatMap(b => b.videos) })
    }).catch(() => { if (live) fail(true) })
    return () => { live = false }
  },[parts,total,tries])
  if (bank) return <Workspace bank={bank} preview={preview} links={links}/>
  return <div className="rn">
    <header className="rn-heading"><div><p className="kicker">NCLEX-RN · 2026</p><h1>Today’s study</h1></div></header>
    {failed ? <section className="panel stack" role="alert"><h2>The questions didn’t load</h2>
      <p>Your saved progress is safe. Check your connection, then try again. If that doesn’t work, reload the page.</p>
      <div><button className="primary" onClick={() => { fail(false); retry(tries+1) }}>Try again</button></div>
    </section> : <p role="status">Loading questions…</p>}
  </div>
}
