import type { Domain } from './blueprint'
export type Mapping = { exam:string, item:string, topic:string, concept:string, domain: Domain }
export type Link = Mapping & { key:string }

// Explicit topical crosswalk from reviewed stems, independent of the lexical objective map.
// These are study suggestions only. Clinical sign-off is still pending.
export const mappings: Mapping[] = [
  { exam:'fundamentals/exam-1', item:'FUND-EXAM-1-MCQ-004', topic:'Fundamentals · SBAR', concept:'handoff', domain:'management' },
  { exam:'health-restoration-2/exam-1', item:'HR2-EXAM-1-SATA-019', topic:'HR 2 · Hypoglycemia', concept:'low-glucose', domain:'adaptation' },
  { exam:'health-restoration-2/exam-3', item:'HR2-EXAM-3-MCQ-053', topic:'HR 2 · Stroke', concept:'stroke-signs', domain:'risk' },
  { exam:'maternal-health/exam-2', item:'MAT-EXAM-2-MCQ-022', topic:'Maternal health · Postpartum assessment', concept:'maternal-warnings', domain:'risk' },
  { exam:'mental-health/exam-1', item:'MH-EXAM-1-MCQ-089', topic:'Mental health · Safety assessment', concept:'therapeutic-listening', domain:'psychosocial' },
  { exam:'pharmacology/exam-1', item:'PHARM-EXAM-1-MCQ-010', topic:'Pharmacology · Teach-back', concept:'teach-back', domain:'management' },
]
export function suggestions(links:Link[], get:(key:string)=>string|null) {
  return links.filter(link => {
    try {
      const v = JSON.parse(get(link.key) || '{}')?.performance?.[link.item]
      return Number.isInteger(v?.attempts) && Number.isInteger(v?.correct) && v.correct >= 0 && v.attempts > v.correct
    } catch { return false }
  })
}
