import type { ReactNode } from 'react'
import ThemeScript from './ThemeScript'
import HubAnalytics from './HubAnalytics'
import { TestGateBody, TestGateHead } from './TestGate'

// Bone & Onyx: tokens and a per-player override layer load after the engine CSS.
const overrideCss = (css: string) => css.replace('/players/', '/theme/')

export function PlayerLayout({ css, children }: { css: string; children: ReactNode }) {
  return (
    <html lang="en" data-theme="light" suppressHydrationWarning>
      {/* eslint-disable-next-line @next/next/no-head-element */}
      <head>
        <ThemeScript />
        <TestGateHead />
        <link rel="preload" href="/fonts/Geist-Variable.woff2" as="font" type="font/woff2" crossOrigin="" />
        <link rel="stylesheet" href={css} />
        {/* eslint-disable-next-line @next/next/no-css-tags */}
        <link rel="stylesheet" href="/theme/tokens.css" />
        <link rel="stylesheet" href={overrideCss(css)} />
      </head>
      <body>
        <TestGateBody />
        {children}
        <HubAnalytics />
      </body>
    </html>
  )
}

// The players are the published OB Exam 3 engine. React only ships the empty shell and the bank;
// the engine renders everything inside #view.
export default function PlayerPage({ script, bankJson, loading }: { script: string; bankJson: string; loading?: string }) {
  return (
    <>
      <main
        id="view"
        suppressHydrationWarning
        dangerouslySetInnerHTML={{ __html: loading ? `<p class="loading" role="status">${loading}</p>` : '' }}
      />
      <script id="bank-inline" type="application/json" dangerouslySetInnerHTML={{ __html: bankJson }} />
      <script src="/players/common.js" defer />
      <script src={script} defer />
    </>
  )
}
