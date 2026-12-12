import { notFound } from 'next/navigation'
import PlayerPage from '@/components/hub/PlayerPage'
import { getCatalog, getExam, getPlayerBank, serializeBank } from '@/lib/hub/catalog'

export const dynamicParams = false

export function generateStaticParams() {
  return getCatalog().classes.flatMap((c) =>
    c.exams.filter((e) => e.hasExam).map((e) => ({ classSlug: c.slug, examSlug: e.slug })),
  )
}

export async function generateMetadata(props: { params: Promise<{ classSlug: string; examSlug: string }> }) {
  const params = await props.params
  const exam = getExam(params.classSlug, params.examSlug)
  return { title: exam ? `${exam.classTitle} ${exam.shortTitle} · Practice Exam` : 'Practice Exam' }
}

export default async function PracticePage(props: { params: Promise<{ classSlug: string; examSlug: string }> }) {
  const params = await props.params
  const exam = getExam(params.classSlug, params.examSlug)
  const bank = getPlayerBank(params.classSlug, params.examSlug, 'exam')
  if (!exam || !bank) notFound()
  return (
    <PlayerPage
      script="/players/practice.js"
      bankJson={serializeBank(bank)}
    />
  )
}
