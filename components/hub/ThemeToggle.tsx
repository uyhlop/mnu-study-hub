'use client'
import { useEffect, useState } from 'react'

type Pref = 'light' | 'dark' | 'system'
type ThemeApi = { pref: () => Pref; set: (p: Pref) => void }
const api = () => (window as unknown as { __mnuTheme?: ThemeApi }).__mnuTheme

const OPTIONS: { value: Pref; label: string; icon: string }[] = [
  { value: 'light', label: 'Light', icon: 'M12 4V2m0 20v-2m8-8h2M2 12h2m13.66-5.66 1.41-1.41M4.93 19.07l1.41-1.41m0-11.32L4.93 4.93m14.14 14.14-1.41-1.41M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10Z' },
  { value: 'dark', label: 'Dark', icon: 'M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11Z' },
  { value: 'system', label: 'System', icon: 'M3 5h18v11H3zM8 20h8m-4-4v4' },
]

export default function ThemeToggle() {
  const [pref, setPref] = useState<Pref | null>(null)
  useEffect(() => {
    setPref(api()?.pref() ?? 'system')
    const sync = () => setPref(api()?.pref() ?? 'system')
    document.addEventListener('mnu-theme', sync)
    return () => document.removeEventListener('mnu-theme', sync)
  }, [])
  return (
    <div className="theme-switch" role="group" aria-label="Color theme">
      {OPTIONS.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={pref === o.value}
          title={o.label}
          onClick={() => api()?.set(o.value)}
        >
          <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
            <path d={o.icon} />
          </svg>
          <span className="theme-switch-label">{o.label}</span>
        </button>
      ))}
    </div>
  )
}
