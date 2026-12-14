import { DISCLAIMER, NOT_UPDATED_NOTICE } from '@/lib/hub/types'

export const metadata = { title: 'About' }

export default function About() {
  return (
    <section className="prose">
      <p className="eyebrow">About</p>
      <h1>About this hub</h1>
      <p className="disclaimer">{DISCLAIMER}</p>
      <p>
        This is a free study site made by a nursing student for classmates. Every practice exam and terms deck is built
        from that course&apos;s class materials. There are no accounts and nothing to buy.
      </p>
      <h2>Exams marked not updated</h2>
      <p>Some older exams show this note:</p>
      <blockquote>{NOT_UPDATED_NOTICE}</blockquote>
      <p>Use those for review, and check your current syllabus and objectives for what will be tested.</p>
      <h2>Your progress</h2>
      <p>
        NCLEX practice is independent of your class scores and unaffiliated with NCSBN. Its local history is separate from
        course progress. Anyone using the same browser profile can see it. Use a separate profile on shared devices.
        You can export or clear NCLEX history under Progress.
      </p>
      <p>
        Answers, scores and the last day you studied are saved only in this browser. Clearing site data or switching
        devices starts fresh. Each player has an export button if you want a backup.
      </p>
      <h2>Not medical advice</h2>
      <p>These are study aids. Follow your instructors, clinical sites and current references for patient care.</p>
    </section>
  )
}
