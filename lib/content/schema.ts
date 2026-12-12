export type Question = {
  id: string
  stem: string
  difficulty: 'easy' | 'medium' | 'hard'
  status: 'draft' | 'reviewed' | 'published'
}

export type AnswerOption = {
  id: string
  question_id: string
  content: string
  is_correct: boolean
}

export type Rationale = {
  id: string
  answer_id: string
  explanation: string
}

export type Topic = {
  id: string
  name: string
}
