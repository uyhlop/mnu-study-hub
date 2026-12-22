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
  trend: 'Trend', match: 'Matching',
}
/** One plain instruction per format. Shown under every question. */
export const formatHelp: Record<keyof typeof formats, string> = {
  single: 'Choose one answer.', multiple: 'Choose every answer that is correct.', order: 'Tap the steps in the order you would do them.',
  matrix: 'Choose one answer in each row.', cloze: 'Fill in each blank from its list.', highlight: 'Choose every finding that fits.',
  bowtie: 'Answer all three parts. The first part must be right to earn points.', trend: 'Look at what changes over time, then choose one answer.',
  match: 'Choose the best match for each one.',
}
/** What each area covers, for students who don't know the official names. */
export const about: Record<Domain, string> = {
  management: 'Who to see first, delegation, legal and ethical care', safety: 'Infection control, falls, emergencies',
  health: 'Pregnancy, newborns, growth, screening', psychosocial: 'Mental health, coping, communication',
  comfort: 'Nutrition, mobility, hygiene, sleep', medication: 'Medicines, IVs, blood products, dosage math',
  risk: 'Lab values, tests, watching for complications', adaptation: 'Illnesses, emergencies, fluids and electrolytes',
}
export const modeNames = { Tutor: 'Practice', Exam: 'Test', Simulation: 'Practice exam' } as const
export type Format = keyof typeof formats
export const formatKeys = Object.keys(formats) as Format[]
export const modes = ['Tutor', 'Exam', 'Simulation'] as const
export const blueprintURL = 'https://www.nclex.com/files/2026_rn_test-plan.pdf'
