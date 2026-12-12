import { Analytics } from '@vercel/analytics/next'

export default function HubAnalytics() {
  if (process.env.VERCEL_ENV !== 'production' || process.env.NEXT_PUBLIC_TEST_BUILD === '1') {
    return null
  }

  return <Analytics />
}
