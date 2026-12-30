'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'

type BillingState = {
  plan: string
  status: string
  currentPeriodEnd: string | null
  entitled: boolean
}

const planNames: Record<string, string> = {
  free: 'Free',
  starter: 'Starter',
  professional: 'Professional',
  enterprise: 'Enterprise',
}

export default function BillingManagement() {
  const [billing, setBilling] = useState<BillingState | null>(null)
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')

  useEffect(() => {
    let active = true
    fetch('/api/billing/subscription')
      .then(async (response) => response.ok ? response.json() : null)
      .then((data) => { if (active && data) setBilling(data) })
      .catch(() => { if (active) setMessage('Billing details are temporarily unavailable.') })
    return () => { active = false }
  }, [])

  async function openPortal() {
    setLoading(true)
    setMessage('')
    try {
      const response = await fetch('/api/billing/portal', { method: 'POST' })
      const data = await response.json()
      if (!response.ok || !data.url) {
        setMessage(data.error || 'Billing management is unavailable.')
        return
      }
      window.location.assign(data.url)
    } catch {
      setMessage('Billing management could not be opened. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="mt-8 rounded-xl border border-gray-200 bg-white p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-semibold text-gray-900">Plan and billing</h2>
          <p className="mt-1 text-sm text-gray-600">
            {billing ? `${planNames[billing.plan] || 'Free'} plan · ${billing.status.replaceAll('_', ' ')}` : 'Loading your plan…'}
          </p>
          {billing?.currentPeriodEnd && <p className="mt-1 text-xs text-gray-500">Current billing period ends {new Date(billing.currentPeriodEnd).toLocaleDateString()}.</p>}
        </div>
        <button
          type="button"
          onClick={openPortal}
          disabled={loading || !billing?.entitled}
          className="rounded-lg bg-[#102A43] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#243F57] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? 'Opening…' : 'Manage billing'}
        </button>
      </div>
      {!billing?.entitled && <div className="mt-4"><Link href="/pricing" className="inline-flex rounded-lg border border-[#102A43] px-4 py-2 text-sm font-semibold text-[#102A43] hover:bg-slate-50">View paid plans</Link></div>}
      {message && <p role="status" className="mt-3 text-sm text-amber-700">{message}</p>}
    </section>
  )
}
