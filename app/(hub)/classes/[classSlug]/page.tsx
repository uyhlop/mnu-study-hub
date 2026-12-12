import Link from 'next/link'
import { notFound } from 'next/navigation'
import { examHref, getCatalog, getClass } from '@/lib/hub/catalog'
import { NOT_UPDATED_NOTICE } from '@/lib/hub/types'

export const dynamicParams = false

export function generateStaticParams() {
  return getCatalog().classes.map((c) => ({ classSlug: c.slug }))
}

export async function generateMetadata(props: { params: Promise<{ classSlug: string }> }) {
  const params = await props.params
  return { title: getClass(params.classSlug)?.title ?? 'Class' }
}

const fmt = (d: string) =>
  new Date(d + 'T12:00:00Z').toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  })

export default async function ClassPage(props: { params: Promise<{ classSlug: string }> }) {
  const params = await props.params
  const c = getClass(params.classSlug)
  if (!c) notFound()
  const q = c.exams.reduce((n, e) => n + (e.questionCount ?? 0), 0)
  const cards = c.exams.reduce((n, e) => n + (e.cardCount ?? 0), 0)
  return (
    <>
      <header className="page-head">
        <nav className="crumbs" aria-label="Breadcrumb">
          <Link href="/">Nursing Hub</Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page">{c.code ?? c.title}</span>
        </nav>
        <h1>{c.title}</h1>
        <p className="lede">Each exam has a practice exam with rationales and a terms deck with flashcards and a quiz.</p>
        <p className="head-stats">
          <span>
            <span className="num">{c.exams.length}</span> {c.exams.length === 1 ? 'exam' : 'exams'}
          </span>
          {q ? (
            <span>
              <span className="num">{q.toLocaleString('en-US')}</span> questions
            </span>
          ) : null}
          {cards ? (
            <span>
              <span className="num">{cards.toLocaleString('en-US')}</span> flashcards
            </span>
          ) : null}
        </p>
      </header>
      <ul className="exam-cards">
        {c.exams.map((e) => (
          <li key={e.slug} className="exam-card">
            <div className="exam-card-head">
              <h2>{e.title}</h2>
              <span className={'meta-pill' + (e.examDate ? ' dated' : '')}>{e.examDate ? fmt(e.examDate) : 'Review anytime'}</span>
            </div>
            <p className="exam-card-stats">
              {e.hasExam && e.questionCount ? (
                <span>
                  <span className="num">{e.questionCount.toLocaleString('en-US')}</span> questions
                </span>
              ) : null}
              {e.hasTerms && e.cardCount ? (
                <span>
                  <span className="num">{e.cardCount.toLocaleString('en-US')}</span> flashcards
                </span>
              ) : null}
            </p>
            {e.status === 'not-updated' ? <p className="hub-notice">{NOT_UPDATED_NOTICE}</p> : null}
            <div className="exam-actions">
              {e.hasExam ? (
                <a className="btn btn-primary" href={examHref(e, 'practice')}>
                  Practice exam
                </a>
              ) : null}
              {e.hasTerms ? (
                <a className="btn" href={examHref(e, 'terms')}>
                  Terms and flashcards
                </a>
              ) : null}
            </div>
          </li>
        ))}
      </ul>
    </>
  )
}
