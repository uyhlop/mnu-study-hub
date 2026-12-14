import fs from 'node:fs'
import { resolve } from 'node:path'
import { loadBank } from '../lib/nclex/bank'
import { checkApproval, validateBank, type Bank } from '../lib/nclex/schema'
import { keys, formatKeys } from '../lib/nclex/blueprint'
import { score } from '../lib/nclex/scoring'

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
if (action==='validate') {
  report(loadBank(false),'Published')
  report(loadBank(true),'Review fixture')
} else {
  if (!path) throw Error('Use inspect, coverage, status or version with a private JSON bank path or demo')
  const b = path==='demo' ? loadBank(true) : validateBank(JSON.parse(fs.readFileSync(path,'utf8')),false)
  if (action==='coverage') report(b,path)
  else {
    const q = b.items.find(x => x.id===id)
    if (!q) throw Error('Choose an item ID from '+b.items.map(x => x.id).join(', '))
    if (action==='inspect') {
      console.log(JSON.stringify({item:q,record:b.cases.find(c => c.id===q.caseId),fullCredit:score(q,q.groups.map(g => g.key))},null,2))
    } else {
      if (path==='demo' || resolve(path)===resolve('content/nclex/published.json')) throw Error('Edit a private working copy')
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
