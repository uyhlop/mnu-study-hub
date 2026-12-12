import { notFound } from 'next/navigation'
import PlayerPage from '@/components/hub/PlayerPage'
import { getCatalog, getExam, getPlayerBank, serializeBank } from '@/lib/hub/catalog'

export const dynamicParams = false

export function generateStaticParams() {
  return getCatalog().classes.flatMap((c) =>
    c.exams.filter((e) => e.hasTerms).map((e) => ({ classSlug: c.slug, examSlug: e.slug })),
  )
}

export default async function TermsPage(props: { params: Promise<{ classSlug: string; examSlug: string }> }) {
  const params = await props.params
  const exam = getExam(params.classSlug, params.examSlug)
  const bank = getPlayerBank(params.classSlug, params.examSlug, 'terms')
  if (!exam || !bank) notFound()
  return (
    <PlayerPage
      script="/players/terms.js"
      bankJson={serializeBank(bank)}
      loading="Loading study cards…"
    />
  )
}

export async function generateMetadata(props: { params: Promise<{ classSlug: string; examSlug: string }> }) {
  const params = await props.params
  const exam = getExam(params.classSlug, params.examSlug)
  return { title: exam ? `${exam.termsTitle} · Flashcards & Quiz` : 'Flashcards & Quiz' }
}
