import assert from 'node:assert/strict'
import test from 'node:test'
import { loadBank } from '../lib/nclex/bank'
import { domains, keys, formatKeys, steps } from '../lib/nclex/blueprint'
import { validateBank, type Item } from '../lib/nclex/schema'
import { score, ready, exhibits } from '../lib/nclex/scoring'
import { advance, expire, finish, fresh, ref, start, submit, toggleBreak, type Study } from '../lib/nclex/state'
import { read, storageKey, backup, restore } from '../lib/nclex/storage'
import { historyOptions, all, filter, select, simulate } from '../lib/nclex/select'
import { card, day, due, grades, recall, schedule } from '../lib/nclex/fsrs'
import { itemAnalysis, points, median, summarize, workload } from '../lib/nclex/metrics'
import { topics, targets } from '../lib/nclex/topics'
import { audit, similarity } from '../lib/nclex/audit'
import { mappings, suggestions } from '../lib/nclex/bridge'
import { getPlayerBank } from '../lib/hub/catalog'

const b = loadBank(true)
const items=b.items
const single=items.find(x => x.type==='single')!
const bow=items.find(x => x.type==='bowtie')!
const first=items[0]
const now=Date.UTC(2026,11,12,16)
const key=(q:Item) => q.groups.map(g => g.key)
const answer=(s:Study,draft:number[][],at=now+1000) => submit({...s,active:{...s.active!,draft}},items,at)
const begin=(qs:Item[]=[single],s=fresh(),id='round') => start(s,qs,'Tutor',true,0,now,id)
const reviewed:Item={ ...single, subcategory:topics[single.domain][0], status:'published', clinicalReviewer:'Test clinician', editorialReviewer:'Test editor', lastClinicalReviewAt:'2026-12-11' }
const published={...b,items:[{...reviewed,caseId:null}],cases:[],videos:[]}

test('2026 centers sum to 100 and each domain and interaction has an example',() => {
  assert.equal(keys.reduce((n,k) => n+domains[k][1],0),100)
  assert.deepEqual(keys.map(k => domains[k][1]),[18,13,9,9,9,16,12,14])
  for(const k of keys) assert.ok(items.some(q => q.domain===k))
  for(const t of formatKeys) assert.ok(items.some(q => q.type===t))
})
test('production excludes unsigned drafts, stale and missing reviewers and duplicate questions',() => {
  assert.ok(loadBank(false).items.every(q => q.status==='published'))
  assert.throws(() => validateBank(b))
  assert.doesNotThrow(() => validateBank(published,true,'2026-12-12'))
  for (const patch of [{editorialReviewer:null},{clinicalReviewer:reviewed.editorialReviewer},{sources:[]},{reviewDue:'2026-12-12'},
    {subcategory:'Not a test plan topic'},{lastClinicalReviewAt:'2025-01-01'},{unexpected:1},{sources:[{...single.sources[0],url:'https://example.com'}]}]) {
    assert.throws(() => validateBank({...published,items:[{...published.items[0],...patch}]},true,'2026-12-12'))
  }
  assert.throws(() => validateBank({...b,items:[...items,{...single,id:'another'}]},false))
  assert.throws(() => validateBank({...b,items:[...items,single]},false))
})
test('topic audit counts each test plan topic and flags near duplicates',() => {
  assert.equal(Object.values(topics).flat().length,82)
  assert.equal(keys.reduce((n,k) => n+targets[k],0),2000)
  const a=audit([reviewed])
  assert.equal(a.topics.length,82)
  assert.equal(a.topics.find(t => t.domain===reviewed.domain && t.topic===reviewed.subcategory)!.count,1)
  assert.equal(a.unmapped.length,0)
  assert.equal(audit([single]).unmapped.length,1)
  const copy={...single,id:'near-copy',stem:single.stem+' Choose now.'}
  assert.deepEqual(audit([single,copy]).pairs.map(p => [p.a,p.b]),[[single.id,'near-copy']])
  assert.ok(similarity(single,bow)<0.5)
  assert.equal(audit(items).pairs.length,0)
})
test('strict interaction schema rejects broken keys and inadequate rationales',() => {
  for(const patch of [{groups:[{...single.groups[0],key:[99]}]},{rationale:'No.'},{version:0},{policy:'rationale'}])
    assert.throws(() => validateBank({...b,items:items.map(q => q===single ? {...q,...patch} : q)},false))
})
test('full responses earn maximum in all formats and empty, duplicate and foreign choices are rejected',() => {
  for (const q of items) {
    const full = score(q,key(q))
    assert.ok(full.max>0 && full.earned===full.max)
    assert.throws(() => score(q,[]))
    assert.equal(ready(q,q.groups.map(() => [])),false)
    assert.equal(ready(q,q.groups.map(() => [99])),false)
    assert.equal(ready(q,q.groups.map(() => [0,0])),false)
  }
})
test('exact order rejects a permutation, multiple response plus/minus floors at zero',() => {
  const q=items.find(x => x.type==='order')!
  assert.equal(score(q,[[...q.groups[0].key].reverse()]).earned,0)
  assert.deepEqual(score(first,[[0]]),{earned:1,max:2})
  assert.equal(score(first,[[1,3]]).earned,0)
  assert.equal(score(first,[[0,2,1]]).earned,1)
  assert.equal(score(first,[[2,0]]).earned,2)
})
test('zero/one awards row credit and rationale requires the anchor answer',() => {
  assert.deepEqual(score(items[1],[[0],[0],[0]]),{earned:2,max:3})
  assert.deepEqual(score(bow,[[0],[0,2],[1,3]]),{earned:0,max:4})
  assert.deepEqual(score(bow,[[1],[0,1],[1,3]]),{earned:3,max:4})
  assert.throws(() => score(bow,[[1],[0],[1,3]]))
  const pair=items.find(x => x.policy==='rationale' && x.type==='cloze')!
  assert.equal(score(pair,[[0],[0]]).earned,0)
})
test('all cases contain six ordered steps and cannot surface future chart updates',() => {
  for(const c of b.cases) {
    const series=items.filter(q => q.caseId===c.id)
    assert.deepEqual(series.map(q => q.step),steps)
    series.forEach((q,i) => assert.deepEqual(exhibits(c,q),c.entries.filter(e => e.step<=i)))
    assert.deepEqual(exhibits(c,bow),[])
    assert.throws(() => validateBank({...b,items:items.filter(q => q!==series[3])},false))
  }
})
test('adaptive selection is seeded, diverse, unique and respects all history filters',() => {
  const pick=(seed:number) => select(items,fresh(),12,seed,true,now)
  assert.deepEqual(pick(4),pick(4))
  assert.equal(new Set(pick(5).map(ref)).size,12)
  assert.equal(new Set(pick(5).map(q=>q.domain)).size,8)
  const s=answer(begin(),[[0]])
  s.marked=[single.id]
  const matches=historyOptions.map(history => filter([single],s,{...all,history}).length)
  assert.deepEqual(matches,[1,0,1,1,0])
  assert.equal(filter([single],s,{...all,domains:['psychosocial']}).length,0)
})
test('simulations never stretch the pool and insert three intact six-step blocks',() => {
  assert.equal(simulate(items,fresh(),85,7,now).length,0)
  const order=simulate(items,fresh(),35,7,now)
  assert.equal(new Set(order.map(ref)).size,35)
  for (const c of b.cases) {
    const index=order.findIndex(q => q.caseId===c.id)
    assert.deepEqual(order.slice(index,index+6).map(q => q.step),steps)
  }
  const larger=items.concat(Array.from({length:300},(_,i)=>({...single,id:'s-'+i,domain:keys[i%8],caseId:null,step:i%5 ? null : steps[1]})))
  for(const n of [85,150]) {
    const set=simulate(larger,fresh(),n,1,now)
    assert.equal(set.length,n)
    assert.equal(set.filter(q => !q.caseId && q.step).length,Math.round(n/10))
    for (const d of keys) assert.ok(Math.abs(set.filter(x => x.domain===d).length/n*100-domains[d][1]) <= 3)
    const skewed=simulate(larger.map(q => q.caseId ? q : {...q,step:['management','comfort'].includes(q.domain) ? steps[1] : null}),fresh(),n,1,now)
    assert.ok(skewed.filter(x => !x.caseId && x.step).length>Math.round(n/10))
    for (const d of keys) assert.ok(Math.abs(skewed.filter(x => x.domain===d).length/n*100-domains[d][1]) <= 3)
  }
})
test('submission locks answer, records real times, and a correct retry never closes an open concept',() => {
  const x=answer(begin(),[[0]])
  assert.equal(x.attempts[0].ms,1000)
  assert.equal(x.needs.length,1)
  assert.equal(submit(x,items,now+2000),x)
  const y=advance(x,items,now+2000)
  const r=answer(start(y,[single],'Exam',false,0,now+3000,'retry'),key(single),now+4000)
  assert.equal(r.active,null)
  assert.equal(r.needs[0].resolved,false)
  assert.equal(r.attempts[1].firstExposure,false)
  assert.equal(r.attempts[1].firstAttempt,false)
  const m=summarize(r,items,now+5000)
  assert.equal(m.firstCount,1)
  assert.equal(m.score.label,'1/2')
  assert.equal(m.first.label,'0/1')
  assert.equal(m.unused,items.length-1)
})
test('exam clock continues through breaks and reload, unanswered items earn no denominator',() => {
  let s=start(fresh(),[single,first],'Simulation',true,1,now,'case')
  s=toggleBreak(s,now+2000)
  assert.equal(submit(s,items,now+5000),s)
  s=read(JSON.stringify(toggleBreak(s,now+12000)))
  s=answer(s,key(single),now+13000)
  assert.equal(s.attempts[0].ms,3000)
  assert.equal(s.active?.index,1)
  assert.equal(s.active?.feedback,false)
  const t=expire(s,now+60000)
  assert.equal(t.active,null)
  assert.equal(t.reports[0].reason,'Time up')
  assert.equal(t.views.length,2)
  assert.equal(points(t.attempts).max,1)
})
test('versions cannot interchange active questions and a new version is still a repeat',() => {
  const s=begin()
  const changed={...single,version:2}
  assert.notEqual(ref(single),ref(changed))
  assert.throws(()=>submit(s,[changed],now+1))
  const retry=begin([changed],finish(s,now,'Ended early'),'other')
  assert.equal(retry.views.at(-1)?.firstExposure,false)
})
test('FSRS-6 initial states, recall curve and interval growth match published parameters',() => {
  const c=card('q','front','back',now)
  const rates=grades.map(g => schedule(c,g,now))
  assert.deepEqual(rates.map(x => x.stability),[0.212,1.2931,2.3065,8.2956])
  assert.equal(rates[0].state,'learning')
  assert.ok(Math.abs(recall(2,2)-0.9)<1e-10)
  assert.equal(rates[2].dueAt,now+2*day)
  assert.equal(rates[3].dueAt,now+8*day)
  const good=schedule(rates[2],'Good',now+3*day)
  assert.ok(good.stability>rates[2].stability)
  assert.ok(good.difficulty>=1 && good.difficulty<=10)
  assert.ok(schedule(rates[2],'Good',now+6*day).stability>good.stability)
  assert.equal(good.history.length,2)
})
test('relearning and suspended cards do not inflate delayed recall',() => {
  const c=schedule(card('q','front','back',now),'Good',now)
  const again=schedule(c,'Again',c.dueAt)
  assert.equal(again.state,'relearning')
  assert.equal(again.lapses,1)
  assert.throws(() => schedule(again,'Hard',c.dueAt))
  const recovered=schedule(again,'Good',again.dueAt)
  assert.ok(recovered.stability>=again.stability)
  assert.equal(due([{...recovered,suspended:true}],recovered.dueAt).length,0)
  const m=summarize({...fresh(),cards:[recovered]},items,recovered.dueAt)
  assert.deepEqual([m.delayed,m.retained],[1,0])
})
test('storage namespaces, v0 upgrade, damaged state and full round trip',() => {
  assert.notEqual(storageKey(false),storageKey(true))
  assert.ok(!storageKey(false).startsWith('mnu-hub'))
  assert.deepEqual(read(null),fresh())
  assert.deepEqual(read('{"version":0,"marked":["old"]}').marked,['old'])
  assert.throws(()=>read('{'))
  assert.throws(()=>read('{"version":4}'))
  const s=answer(begin(),key(single))
  assert.deepEqual(read(JSON.stringify(s)),s)
})
test('backup round trips active work, rejects altered points and prevents cross-mode import',() => {
  const s = answer(begin(),key(single))
  const raw = backup(s,true)
  assert.deepEqual(restore(raw,true,items),s)
  assert.throws(()=>restore(raw,false,items))
  assert.throws(()=>restore(raw,true,[]))
  assert.throws(()=>restore(backup({...s,attempts:[...s.attempts,...s.attempts]},true),true,items))
  s.attempts[0].earned=0
  assert.throws(()=>restore(backup(s,true),true,items))
})
test('empty analytics never claim a score and real activity produces denominators',() => {
  const m=summarize(fresh(),items,now)
  assert.equal(m.score.ratio,null)
  assert.equal(m.streak,0)
  assert.equal(m.weak.length,0)
  assert.equal(median([4,1,3,8]),3.5)
  const s=answer(begin([first]),[[0]])
  const result=summarize(s,items,now+1000)
  assert.equal(result.unique,1)
  assert.equal(result.areas.reduce((n,x) => n+x.unique,0),1)
  assert.equal(result.streak,1)
  assert.equal(result.score.label,'1/2')
})
test('plans cap catch-up and adjust after time away',() => {
  const s=fresh()
  s.plan.weekday=10
  s.plan.weekend=10
  s.plan.date='2026-12-17'
  assert.ok(workload(s,items,now).goal<=5)
  assert.ok(workload(s,items,now+day).remaining<workload(s,items,now).remaining)
  s.plan.days=[(new Date(now).getDay()+1)%7]
  assert.equal(workload(s,items,now).goal,0)
})
test('suppression uses independent learners, signed publication and version boundaries',() => {
  const rows=Array.from({length:120},(_,i)=>({learner:String(i),version:1,first:true,options:['a'],fraction:i%2,ms:100+i,rest:i%2}))
  assert.equal(itemAnalysis(single,rows),null)
  assert.equal(itemAnalysis(reviewed,rows.slice(0,29)),null)
  assert.equal(itemAnalysis(reviewed,rows.map(x=>({...x,learner:'same'}))),null)
  assert.equal(itemAnalysis(reviewed,rows.map(x=>({...x,version:2}))),null)
  assert.equal(itemAnalysis(reviewed,rows.slice(0,99))?.discrimination,null)
  assert.equal(itemAnalysis(reviewed,rows)?.discrimination,1)
  assert.equal(itemAnalysis(reviewed,rows)?.mean,0.5)
})
test('MNU crosswalk uses real item IDs and reads without changing existing progress',() => {
  for(const m of mappings) {
    const [c,e]=m.exam.split('/')
    const b=getPlayerBank(c,e,'exam')!
    assert.ok(Object.values(b.exam as Record<string,{id:string}[]>).flat().some(q=>q.id===m.item))
    const link={ ...m, key:String(b.storageKey) }
    const progress=JSON.stringify({performance:{[m.item]:{attempts:2,correct:1}}})
    assert.deepEqual(suggestions([link],k=>k===link.key ? progress:null),[link])
    assert.deepEqual(suggestions([link],()=>'{invalid'),[])
    assert.deepEqual(suggestions([link],()=>null),[])
  }
})
