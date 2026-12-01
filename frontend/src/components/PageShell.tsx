import type { ReactNode } from 'react'

import { BackgroundShapes } from './BackgroundShapes'
import { BrandLogo } from './BrandLogo'

interface PageShellProps {
  children: ReactNode
}

// Page frame: Meela's brand-pink background, their logo, the decorative yellow shards, and a centred
// column. Content sits above the decorative layer via relative + z-10.
export function PageShell({ children }: PageShellProps) {
  return (
    <div className="relative flex min-h-screen flex-col items-center px-4 py-6">
      <BackgroundShapes />
      {/* Logo pinned to the viewport top-left, mirroring Meela's `absolute top-8 left-8 mb-9`
          (mb-9 is inert on an absolutely-positioned box; kept for parity with their markup). */}
      <div className="absolute top-8 left-8 z-20 mb-9">
        <BrandLogo />
      </div>
      <main className="relative z-10 flex w-full max-w-xl flex-1 flex-col justify-center py-6">
        {children}
      </main>
    </div>
  )
}
