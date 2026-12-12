import type { ReactNode } from 'react'
import { PlayerLayout } from '@/components/hub/PlayerPage'

export const viewport = { width: 'device-width', initialScale: 1 }

export default function Layout({ children }: { children: ReactNode }) {
  return <PlayerLayout css="/players/practice.css">{children}</PlayerLayout>
}
