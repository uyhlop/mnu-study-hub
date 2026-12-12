import Tracker, { type TrackerExam } from '@/components/hub/Tracker'
import { classHref, examHref, getCatalog } from '@/lib/hub/catalog'

export default function Home() {
  const { classes } = getCatalog()
  const exams: TrackerExam[] = classes.flatMap((c) =>
    c.exams.map((e) => ({
      id: e.id,
      title: e.title,
      classTitle: c.title,
      examDate: e.examDate,
      notUpdated: e.status === 'not-updated',
      practiceHref: e.hasExam ? examHref(e, 'practice') : null,
      termsHref: e.hasTerms ? examHref(e, 'terms') : null,
      classHref: classHref(c.slug),
    })),
  )
  return (
    <>
      <header className="page-head">
        <p className="eyebrow">MNU TBSN</p>
        <h1>Nursing Hub</h1>
        <p className="lede">Practice exams, flashcards and term quizzes for every course. Progress stays on this device.</p>
      </header>
      <Tracker exams={exams} />
    </>
  )
}
