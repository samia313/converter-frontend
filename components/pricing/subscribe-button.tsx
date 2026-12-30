'use client'

import Link from 'next/link'
import { useState } from 'react'

type Plan = 'starter' | 'professional' | 'enterprise'

export default function SubscribeButton({ plan }: { plan: Plan }) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [needsLogin, setNeedsLogin] = useState(false)

  async function startCheckout() {
    setLoading(true)
    setError('')
    setNeedsLogin(false)

    try {
      const response = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ plan }),
      })
      const data = await response.json().catch(() => ({}))

      if (!response.ok) {
        setError(data.error || 'Unable to start checkout. Please try again.')
        setNeedsLogin(response.status === 401)
        return
      }

      if (typeof data.url !== 'string' || !data.url.startsWith('https://')) {
        setError('Stripe did not return a valid secure Checkout link.')
        return
      }

      window.location.assign(data.url)
    } catch {
      setError('A network error occurred. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="mt-7">
      <button
        type="button"
        onClick={startCheckout}
        disabled={loading}
        className="w-full rounded-lg bg-blue-600 px-5 py-3 font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {loading ? 'Opening secure checkout…' : 'Subscribe monthly'}
      </button>
      {error && (
        <p role="alert" className="mt-3 text-sm text-red-700" aria-live="polite">
          {error}{needsLogin && <> <Link href="/login" className="font-semibold underline">Sign in</Link> or <Link href="/signup" className="font-semibold underline">create an account</Link>.</>}
        </p>
      )}
    </div>
  )
}
