export const domains = {
  management: ['Management of Care', 18],
  safety: ['Safety and Infection Prevention and Control', 13],
  health: ['Health Promotion and Maintenance', 9],
  psychosocial: ['Psychosocial Integrity', 9],
  comfort: ['Basic Care and Comfort', 9],
  medication: ['Pharmacological and Parenteral Therapies', 16],
  risk: ['Reduction of Risk Potential', 12],
  adaptation: ['Physiological Adaptation', 14],
} as const

export type Domain = keyof typeof domains
export const keys = Object.keys(domains) as Domain[]
export const steps = ['Recognize cues', 'Analyze cues', 'Prioritize hypotheses', 'Generate solutions', 'Take action', 'Evaluate outcomes'] as const
export const formats = {
  single: 'Single best answer', multiple: 'Select all that apply', order: 'Ordered response',
  matrix: 'Matrix', cloze: 'Drop-down', highlight: 'Highlight', bowtie: 'Bow-tie',
  trend: 'Trend', match: 'Drag and drop',
}
export type Format = keyof typeof formats
export const formatKeys = Object.keys(formats) as Format[]
export const modes = ['Tutor', 'Exam', 'Simulation'] as const
export const blueprintURL = 'https://www.nclex.com/files/2026_rn_test-plan.pdf'
