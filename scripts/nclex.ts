import fs from 'node:fs'
import { resolve } from 'node:path'
import { loadBank } from '../lib/nclex/bank'
import { checkApproval, validateBank, type Bank } from '../lib/nclex/schema'
import { keys, formatKeys } from '../lib/nclex/blueprint'
import { score } from '../lib/nclex/scoring'
import { audit } from '../lib/nclex/audit'
import { targets, topicMinimum } from '../lib/nclex/topics'

const [action = 'validate',path,id,arg] = process.argv.slice(2)
const today = new Date().toISOString().slice(0,10)
function report(b:Bank, label:string) {
  console.log(label, b.items.length, 'items,', b.cases.length, 'cases,', b.videos.length, 'videos')
  console.log('Domains',keys.map(k => k+'='+b.items.filter(x => x.domain===k).length).join(' '))
  console.log('Formats',formatKeys.map(k => k+'='+b.items.filter(x => x.type===k).length).join(' '))
  for (const q of b.items) {
    const p = score(q,q.groups.map(g => g.key))
    if (p.earned !== p.max || !p.max) throw Error('Invalid full-credit path '+q.id)
    if (q.reviewDue <= today) console.warn('Review overdue',q.id)
    for (const s of q.sources) if (Date.parse(today)-Date.parse(s.checkedAt)>365*86400000) console.warn('Recheck reference',q.id,s.url)
  }
}
function topicReport(b:Bank) {
  const a = audit(b.items)
  for (const k of keys) {
    const rows = a.topics.filter(t => t.domain===k)
    console.log('\n'+k,rows.reduce((n,t) => n+t.count,0)+'/'+targets[k])
    for (const t of rows) console.log(String(t.count).padStart(4),t.count<topicMinimum ? 'below' : 'ok   ',t.topic)
  }
  if (a.unmapped.length) console.warn('\nNot a test plan topic',a.unmapped.join(' '))
  for (const p of a.pairs) console.warn('Possible duplicate',p.score.toFixed(2),p.a,p.b)
  console.log('\nSingle-answer keys by position',a.positions.join(' '),'· key is longest option',a.longest,'of',a.positions.reduce((x,y) => x+y,0))
}
if (action==='validate') {
  const live = loadBank(false)
  report(live,'Production')
  console.log('Not reviewed',live.items.filter(q => q.status!=='published').length)
  report(loadBank(true),'Review fixture')
} else {
  if (!path) throw Error('Use inspect, coverage, topics, status or version with a private JSON bank path or demo')
  const b = path==='demo' ? loadBank(true) : validateBank(JSON.parse(fs.readFileSync(path,'utf8')),false)
  if (action==='coverage') report(b,path)
  else if (action==='topics') topicReport(b)
  else {
    const q = b.items.find(x => x.id===id)
    if (!q) throw Error('Choose an item ID from '+b.items.map(x => x.id).join(', '))
    if (action==='inspect') {
      console.log(JSON.stringify({item:q,record:b.cases.find(c => c.id===q.caseId),fullCredit:score(q,q.groups.map(g => g.key))},null,2))
    } else {
      if (path==='demo' || ['published','unreviewed'].some(f => resolve(path)===resolve('content/nclex/'+f+'.json'))) throw Error('Edit a private working copy')
      if (action==='version') {
        q.version++
        Object.assign(q,{status:'draft',updatedAt:today,clinicalReviewer:null,editorialReviewer:null,lastClinicalReviewAt:null,retiredAt:null})
      } else if (action==='status') {
        const next = {draft:'clinical-review','clinical-review':'editorial-review','editorial-review':'approved',approved:'published',published:'revision-due','revision-due':'clinical-review',retired:''}
        if (arg!=='retired' && (!arg || next[q.status]!==arg)) throw Error('Invalid status transition')
        if (arg==='editorial-review' && (!q.clinicalReviewer || !q.lastClinicalReviewAt)) throw Error('Record clinical review first')
        if (arg==='approved' || arg==='published') checkApproval({...q,status:'published'},today)
        q.status=arg as typeof q.status
        if (arg==='retired') q.retiredAt=today
      } else throw Error('Unknown action')
      const output = path+'.next.json'
      fs.writeFileSync(output,JSON.stringify(validateBank(b,false),null,2)+'\n',{flag:'wx'})
      console.log('Created',output)
    }
  }
}
