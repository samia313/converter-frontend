'use client'

import { useEffect } from 'react'
import { usePathname } from 'next/navigation'

export default function AffiliateAttribution() {
  const pathname = usePathname()
  useEffect(() => {
    void fetch('/api/affiliate/attribute', { method: 'POST', credentials: 'same-origin' }).catch(() => {})
  }, [pathname])
  return null
}
